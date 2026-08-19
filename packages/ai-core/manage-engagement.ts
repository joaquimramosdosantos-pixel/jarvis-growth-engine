// packages/ai-core/manage-engagement.ts
// Usa o Social Media Agent para triar comentários (é lead? é dúvida? é spam?)
// e gerar/enviar respostas automáticas dentro do tom de voz da marca.

import { runAgent } from "./run-agent";
import { SocialMediaAgent } from "../../agents/social-media-agent";
import { getPostComments, replyToComment, Comment } from "./social-engagement-client";

export interface TriagedComment {
  comment: Comment;
  category: "lead_interest" | "question" | "praise" | "complaint" | "spam";
  suggestedReply: string | null;
  shouldAutoReply: boolean;
}

export interface TriageCommentsResult {
  success: boolean;
  triaged?: TriagedComment[];
  error?: string;
}

/**
 * Busca os comentários de um post e usa o Social Media Agent para classificar
 * cada um e sugerir uma resposta. Comentários classificados como "lead_interest"
 * ou "question" recebem shouldAutoReply=true (resposta simples e segura);
 * "complaint" nunca é auto-respondido (precisa de humano).
 */
export async function triageComments(postId: string): Promise<TriageCommentsResult> {
  const commentsResult = await getPostComments(postId);

  if (!commentsResult.success || !commentsResult.comments) {
    return { success: false, error: commentsResult.error || "Sem comentários disponíveis" };
  }

  if (commentsResult.comments.length === 0) {
    return { success: true, triaged: [] };
  }

  const commentsList = commentsResult.comments
    .map((c, i) => `${i + 1}. "${c.text}" (de: ${c.from || "anônimo"})`)
    .join("\n");

  const taskDescription = `Classifique cada comentário abaixo e sugira uma resposta curta e natural
(no tom de uma marca acessível, sem parecer robótico). Retorne SOMENTE um JSON válido (sem markdown,
sem texto extra), um array na mesma ordem dos comentários, no formato:
[{"category": "<lead_interest|question|praise|complaint|spam>", "suggestedReply": "<resposta ou null>", "shouldAutoReply": <true|false>}]

Comentários:
${commentsList}

Regras: "complaint" deve ter shouldAutoReply=false (precisa de humano). "spam" deve ter
suggestedReply=null e shouldAutoReply=false. "praise" pode ter uma resposta curta de agradecimento
com shouldAutoReply=true. "lead_interest" e "question" devem ter shouldAutoReply=true com resposta
que direciona para o WhatsApp/DM sem soar como venda forçada.`;

  const result = await runAgent({
    agent: SocialMediaAgent,
    taskDescription,
    maxTokens: 900,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  try {
    const cleaned = result.output.replace(/```json|```/g, "").trim();
    const classifications: {
      category: TriagedComment["category"];
      suggestedReply: string | null;
      shouldAutoReply: boolean;
    }[] = JSON.parse(cleaned);

    const triaged: TriagedComment[] = commentsResult.comments.map((comment, i) => ({
      comment,
      category: classifications[i]?.category || "spam",
      suggestedReply: classifications[i]?.suggestedReply || null,
      shouldAutoReply: classifications[i]?.shouldAutoReply || false,
    }));

    return { success: true, triaged };
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }
}

export interface AutoReplyResult {
  commentId: string;
  success: boolean;
  error?: string;
}

/**
 * Envia as respostas automáticas para os comentários marcados com
 * shouldAutoReply=true (resultado de triageComments()).
 */
export async function sendAutoReplies(
  triaged: TriagedComment[]
): Promise<AutoReplyResult[]> {
  const toReply = triaged.filter((t) => t.shouldAutoReply && t.suggestedReply);

  const results: AutoReplyResult[] = [];
  for (const item of toReply) {
    const replyResult = await replyToComment({
      commentId: item.comment.id,
      message: item.suggestedReply as string,
    });
    results.push({
      commentId: item.comment.id,
      success: replyResult.success,
      error: replyResult.error,
    });
  }

  return results;
}
