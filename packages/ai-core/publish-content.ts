// packages/ai-core/publish-content.ts
// Publica uma peça de conteúdo no canal correspondente.
// Hoje suporta Instagram/Facebook via Meta Graph API (texto). Outros canais ficam
// como "manual" — o texto é gerado mas a publicação é feita fora do sistema.

export type PublishChannel = "instagram" | "facebook" | "email" | "blog" | "whatsapp";

export interface PublishContentInput {
  channel: PublishChannel;
  text: string;
  imageUrl?: string; // opcional, para posts com imagem
}

export interface PublishContentResult {
  success: boolean;
  externalId?: string;
  requiresManualAction?: boolean;
  error?: string;
}

/**
 * Publica conteúdo no canal indicado. Meta (Instagram/Facebook) usa a Graph API
 * diretamente. Os demais canais (email, blog, whatsapp) ainda não têm publicação
 * automática neste MVP — retornam requiresManualAction=true para o usuário copiar
 * o texto e publicar manualmente.
 */
export async function publishContent(
  input: PublishContentInput
): Promise<PublishContentResult> {
  if (input.channel === "facebook") {
    return publishToFacebook(input);
  }

  if (input.channel === "instagram") {
    return publishToInstagram(input);
  }

  // Email, blog, whatsapp: sem publicação automática neste MVP
  return {
    success: true,
    requiresManualAction: true,
  };
}

async function publishToFacebook(
  input: PublishContentInput
): Promise<PublishContentResult> {
  const pageId = process.env.META_BUSINESS_ACCOUNT_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!pageId || !accessToken) {
    return {
      success: false,
      error: "META_BUSINESS_ACCOUNT_ID ou META_ACCESS_TOKEN não configurados",
    };
  }

  try {
    const endpoint = input.imageUrl
      ? `https://graph.facebook.com/v20.0/${pageId}/photos`
      : `https://graph.facebook.com/v20.0/${pageId}/feed`;

    const params = new URLSearchParams({
      access_token: accessToken,
      ...(input.imageUrl
        ? { url: input.imageUrl, caption: input.text }
        : { message: input.text }),
    });

    const response = await fetch(`${endpoint}?${params.toString()}`, {
      method: "POST",
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Facebook API error: ${errorBody}` };
    }

    const data = await response.json();
    return { success: true, externalId: data.id || data.post_id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao publicar no Facebook",
    };
  }
}

async function publishToInstagram(
  input: PublishContentInput
): Promise<PublishContentResult> {
  const igUserId = process.env.META_BUSINESS_ACCOUNT_ID; // Instagram Business Account ID
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!igUserId || !accessToken) {
    return {
      success: false,
      error: "META_BUSINESS_ACCOUNT_ID ou META_ACCESS_TOKEN não configurados",
    };
  }

  if (!input.imageUrl) {
    return {
      success: false,
      error: "Instagram exige imageUrl (posts de texto puro não são suportados pela API)",
    };
  }

  try {
    // Etapa 1: cria o container de mídia
    const createParams = new URLSearchParams({
      access_token: accessToken,
      image_url: input.imageUrl,
      caption: input.text,
    });

    const createResponse = await fetch(
      `https://graph.facebook.com/v20.0/${igUserId}/media?${createParams.toString()}`,
      { method: "POST" }
    );

    if (!createResponse.ok) {
      const errorBody = await createResponse.text();
      return { success: false, error: `Instagram API error (criação): ${errorBody}` };
    }

    const createData = await createResponse.json();
    const creationId = createData.id;

    // Etapa 2: publica o container criado
    const publishParams = new URLSearchParams({
      access_token: accessToken,
      creation_id: creationId,
    });

    const publishResponse = await fetch(
      `https://graph.facebook.com/v20.0/${igUserId}/media_publish?${publishParams.toString()}`,
      { method: "POST" }
    );

    if (!publishResponse.ok) {
      const errorBody = await publishResponse.text();
      return { success: false, error: `Instagram API error (publicação): ${errorBody}` };
    }

    const publishData = await publishResponse.json();
    return { success: true, externalId: publishData.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao publicar no Instagram",
    };
  }
}

// ─────────────────────────────────────────────
// CARROSSEL — fluxo de publicação diferente de post único: cada imagem
// vira um "item" de carrossel primeiro, depois um container-pai agrupa
// todos os itens, e só então é publicado.
// ─────────────────────────────────────────────

export interface PublishCarouselInput {
  imageUrls: string[]; // URLs públicas (não base64) — mínimo 2, máximo 10 (limite da API)
  caption: string;
}

export async function publishCarouselToInstagram(
  input: PublishCarouselInput
): Promise<PublishContentResult> {
  const igUserId = process.env.META_BUSINESS_ACCOUNT_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!igUserId || !accessToken) {
    return {
      success: false,
      error: "META_BUSINESS_ACCOUNT_ID ou META_ACCESS_TOKEN não configurados",
    };
  }

  if (input.imageUrls.length < 2) {
    return { success: false, error: "Carrossel exige pelo menos 2 imagens" };
  }
  if (input.imageUrls.length > 10) {
    return { success: false, error: "Carrossel aceita no máximo 10 imagens (limite da API do Instagram)" };
  }

  try {
    // Etapa 1: cria um container de mídia PARA CADA imagem (is_carousel_item=true)
    const childIds: string[] = [];

    for (const imageUrl of input.imageUrls) {
      const params = new URLSearchParams({
        access_token: accessToken,
        image_url: imageUrl,
        is_carousel_item: "true",
      });

      const res = await fetch(`https://graph.facebook.com/v20.0/${igUserId}/media?${params.toString()}`, {
        method: "POST",
      });

      if (!res.ok) {
        const errorBody = await res.text();
        return { success: false, error: `Instagram API error (item do carrossel): ${errorBody}` };
      }

      const data = await res.json();
      childIds.push(data.id);
    }

    // Etapa 2: cria o container "pai" do carrossel, referenciando os itens
    const carouselParams = new URLSearchParams({
      access_token: accessToken,
      media_type: "CAROUSEL",
      children: childIds.join(","),
      caption: input.caption,
    });

    const carouselRes = await fetch(
      `https://graph.facebook.com/v20.0/${igUserId}/media?${carouselParams.toString()}`,
      { method: "POST" }
    );

    if (!carouselRes.ok) {
      const errorBody = await carouselRes.text();
      return { success: false, error: `Instagram API error (container do carrossel): ${errorBody}` };
    }

    const carouselData = await carouselRes.json();
    const carouselCreationId = carouselData.id;

    // Etapa 3: publica o carrossel
    const publishParams = new URLSearchParams({
      access_token: accessToken,
      creation_id: carouselCreationId,
    });

    const publishRes = await fetch(
      `https://graph.facebook.com/v20.0/${igUserId}/media_publish?${publishParams.toString()}`,
      { method: "POST" }
    );

    if (!publishRes.ok) {
      const errorBody = await publishRes.text();
      return { success: false, error: `Instagram API error (publicação do carrossel): ${errorBody}` };
    }

    const publishData = await publishRes.json();
    return { success: true, externalId: publishData.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao publicar carrossel no Instagram",
    };
  }
}

export async function publishCarouselToFacebook(
  input: PublishCarouselInput
): Promise<PublishContentResult> {
  const pageId = process.env.META_BUSINESS_ACCOUNT_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!pageId || !accessToken) {
    return {
      success: false,
      error: "META_BUSINESS_ACCOUNT_ID ou META_ACCESS_TOKEN não configurados",
    };
  }

  try {
    // Etapa 1: sobe cada foto sem publicar ainda (published=false), coletando o fbid de cada uma
    const mediaFbids: string[] = [];

    for (const imageUrl of input.imageUrls) {
      const params = new URLSearchParams({
        access_token: accessToken,
        url: imageUrl,
        published: "false",
      });

      const res = await fetch(`https://graph.facebook.com/v20.0/${pageId}/photos?${params.toString()}`, {
        method: "POST",
      });

      if (!res.ok) {
        const errorBody = await res.text();
        return { success: false, error: `Facebook API error (upload de foto): ${errorBody}` };
      }

      const data = await res.json();
      mediaFbids.push(data.id);
    }

    // Etapa 2: cria o post no feed, anexando todas as fotos já enviadas
    const attachedMedia = mediaFbids.map((id) => ({ media_fbid: id }));
    const feedParams = new URLSearchParams({
      access_token: accessToken,
      message: input.caption,
      attached_media: JSON.stringify(attachedMedia),
    });

    const feedRes = await fetch(`https://graph.facebook.com/v20.0/${pageId}/feed?${feedParams.toString()}`, {
      method: "POST",
    });

    if (!feedRes.ok) {
      const errorBody = await feedRes.text();
      return { success: false, error: `Facebook API error (publicação do álbum): ${errorBody}` };
    }

    const feedData = await feedRes.json();
    return { success: true, externalId: feedData.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao publicar carrossel no Facebook",
    };
  }
}

// ─────────────────────────────────────────────
// TIKTOK — Content Posting API. Diferente da Meta: fluxo assíncrono
// (init → status), e apps novos só conseguem postar como PRIVADO
// (SELF_ONLY) até o app passar por auditoria do TikTok — não existe
// jeito de contornar isso, é uma trava da própria plataforma.
// ─────────────────────────────────────────────

export interface PublishTikTokVideoInput {
  videoUrl: string; // URL pública do vídeo (mesma exigência da Meta — não aceita base64)
  caption: string;
  privacyLevel?: "SELF_ONLY" | "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS";
  // 'SELF_ONLY' é o único valor que funciona antes do app ser auditado —
  // ver docs/TIKTOK_INTEGRATION.md. Não usar outro valor sem confirmar
  // que o app já foi aprovado, ou a chamada falha.
}

export async function publishVideoToTikTok(
  input: PublishTikTokVideoInput
): Promise<PublishContentResult> {
  const accessToken = process.env.TIKTOK_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: "TIKTOK_ACCESS_TOKEN não configurado" };
  }

  const privacyLevel = input.privacyLevel || "SELF_ONLY";

  try {
    // Etapa 1: inicia a publicação (o TikTok processa o vídeo de forma
    // assíncrona — essa chamada só agenda, não publica na hora)
    const initRes = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        post_info: {
          title: input.caption,
          privacy_level: privacyLevel,
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
        },
        source_info: {
          source: "PULL_FROM_URL",
          video_url: input.videoUrl,
        },
      }),
    });

    if (!initRes.ok) {
      const body = await initRes.text();
      return { success: false, error: `TikTok API error (início da publicação): ${body}` };
    }

    const initData = await initRes.json();
    const publishId = initData.data?.publish_id;

    if (!publishId) {
      return { success: false, error: `TikTok não retornou publish_id: ${JSON.stringify(initData)}` };
    }

    // Etapa 2: consulta o status (o processamento do vídeo pode levar
    // alguns segundos a minutos — aqui só confirmamos que foi aceito
    // para processamento, não esperamos terminar)
    const statusRes = await fetch("https://open.tiktokapis.com/v2/post/publish/status/fetch/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({ publish_id: publishId }),
    });

    const statusData = statusRes.ok ? await statusRes.json() : null;

    return {
      success: true,
      externalId: publishId,
      // status inicial normalmente é 'PROCESSING_UPLOAD' — não é garantia
      // de que já está no ar, só que foi aceito
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao publicar vídeo no TikTok",
    };
  }
}
