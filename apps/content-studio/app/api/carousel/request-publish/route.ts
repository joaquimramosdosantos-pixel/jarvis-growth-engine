// app/api/carousel/request-publish/route.ts
//
// Ponto de entrada correto para publicar um carrossel gerado. Consulta
// o Governance Engine (jarvis-core) ANTES de executar qualquer coisa —
// nenhum módulo decide sozinho se pode publicar automaticamente. Ver
// AUTOMATION-ARCHITECTURE-REFERENCE.md.

import { NextRequest, NextResponse } from "next/server";
import { getAutomationDecisionServer, createApprovalQueueItemServer } from "@jarvis/platform-data-client";
import { executeCarouselPublish, SlideImage } from "@/lib/executeCarouselPublish";

const ACTION_TYPE = "content.publish";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { organizationId, channel, caption, slideImages, topic } = body as {
      organizationId: string;
      channel: "instagram" | "facebook";
      caption: string;
      slideImages: SlideImage[];
      topic?: string;
    };

    if (!organizationId || !channel || !caption || !slideImages?.length) {
      return NextResponse.json(
        { error: "organizationId, channel, caption e slideImages são obrigatórios" },
        { status: 400 }
      );
    }

    // 1. Consulta o Governance Engine — a decisão é dele, não nossa
    const decision = await getAutomationDecisionServer(organizationId, ACTION_TYPE, { channel });

    if (decision.decision === "DENY") {
      return NextResponse.json(
        { published: false, held: false, denied: true, reason: decision.reason },
        { status: 403 }
      );
    }

    if (decision.decision === "REQUIRE_APPROVAL") {
      // 2a. Segura para aprovação — guarda tudo que é necessário pra
      // retomar a execução depois, sem perder nenhum dado
      const { item } = await createApprovalQueueItemServer({
        organizationId,
        actionType: ACTION_TYPE,
        payload: { channel, caption, slideImages, topic },
        reason: decision.reason,
        riskLevel: decision.riskLevel || "medium",
        correlationId: decision.correlationId,
        expiresInHours: 48,
      });

      return NextResponse.json({
        published: false,
        held: true,
        approvalQueueId: item.id,
        reason: decision.reason,
      });
    }

    // 2b. ALLOW — executa de verdade agora
    const result = await executeCarouselPublish(channel, caption, slideImages);

    if (!result.success) {
      return NextResponse.json(
        { published: false, held: false, error: result.error, uploadErrors: result.uploadErrors },
        { status: 502 }
      );
    }

    return NextResponse.json({
      published: true,
      held: false,
      externalId: result.externalId,
      imagesPublished: result.imagesPublished,
      decisionReason: decision.reason,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
