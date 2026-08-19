// packages/ai-core/social-engagement-client.ts
// Lê comentários de posts publicados e permite responder via Meta Graph API
// (Facebook Page / Instagram Business Account)

const META_API_VERSION = "v20.0";

export interface Comment {
  id: string;
  text: string;
  from?: string;
  createdAt: string;
  alreadyReplied: boolean;
}

export interface GetCommentsResult {
  success: boolean;
  comments?: Comment[];
  error?: string;
}

/**
 * Busca os comentários de um post publicado (Facebook ou Instagram).
 * `alreadyReplied` é heurístico: a Graph API não marca isso diretamente,
 * então o chamador deve cruzar com o histórico salvo no banco (ver
 * `social-media` docs) para saber quais comentários já foram respondidos.
 */
export async function getPostComments(postId: string): Promise<GetCommentsResult> {
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: "META_ACCESS_TOKEN não configurado" };
  }

  try {
    const params = new URLSearchParams({
      access_token: accessToken,
      fields: "id,message,from,created_time",
    });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${postId}/comments?${params.toString()}`,
      { method: "GET" }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Meta API error: ${errorBody}` };
    }

    const data = await response.json();
    const comments: Comment[] = (data.data || []).map((c: any) => ({
      id: c.id,
      text: c.message || "",
      from: c.from?.name,
      createdAt: c.created_time,
      alreadyReplied: false, // cruzar com banco no chamador
    }));

    return { success: true, comments };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao buscar comentários",
    };
  }
}

export interface ReplyToCommentInput {
  commentId: string;
  message: string;
}

export interface ReplyToCommentResult {
  success: boolean;
  replyId?: string;
  error?: string;
}

/**
 * Responde a um comentário específico (funciona tanto para Facebook quanto
 * Instagram, já que ambos expõem o mesmo endpoint de reply na Graph API).
 */
export async function replyToComment(
  input: ReplyToCommentInput
): Promise<ReplyToCommentResult> {
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: "META_ACCESS_TOKEN não configurado" };
  }

  try {
    const params = new URLSearchParams({
      access_token: accessToken,
      message: input.message,
    });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${input.commentId}/comments?${params.toString()}`,
      { method: "POST" }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Meta API error: ${errorBody}` };
    }

    const data = await response.json();
    return { success: true, replyId: data.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao responder comentário",
    };
  }
}
