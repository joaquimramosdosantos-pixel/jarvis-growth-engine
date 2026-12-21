// app/api/engagement/[postId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { triageComments, sendAutoReplies } from "@jarvis/ai-core";
import { createAgentLogServer } from "@jarvis/platform-data-client";

/**
 * GET: apenas triagem (sem responder) — útil para revisar antes de enviar.
 * POST: triagem + envio automático das respostas marcadas como shouldAutoReply.
 */
export async function GET(
  req: NextRequest,
  { params: paramsPromise }: { params: Promise<{ postId: string }> }
) {
  const params = await paramsPromise;
  const result = await triageComments(params.postId);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  return NextResponse.json({ triaged: result.triaged });
}

export async function POST(
  req: NextRequest,
  { params: paramsPromise }: { params: Promise<{ postId: string }> }
) {
  const params = await paramsPromise;
  try {
    const triageResult = await triageComments(params.postId);

    if (!triageResult.success || !triageResult.triaged) {
      return NextResponse.json({ error: triageResult.error }, { status: 502 });
    }

    const replyResults = await sendAutoReplies(triageResult.triaged);

    await createAgentLogServer({
      agent_role: "social-media-agent",
      event: "comments_triaged_and_replied",
      metadata: {
        postId: params.postId,
        totalComments: triageResult.triaged.length,
        autoRepliesSent: replyResults.filter((r) => r.success).length,
        autoRepliesFailed: replyResults.filter((r) => !r.success).length,
      },
    });

    return NextResponse.json({
      triaged: triageResult.triaged,
      replyResults,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
