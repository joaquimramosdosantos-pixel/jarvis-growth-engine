// app/api/cron/follow-ups/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { runFollowUpForLead, LeadForFollowUp } from "@jarvis/ai-core";

/**
 * Endpoint pensado para ser chamado 1x por dia por um scheduler externo
 * (Vercel Cron, n8n, cron-job.org, etc.) com o header:
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Para configurar no Vercel: adicionar em vercel.json um "crons" apontando
 * para esta rota, ou usar um serviço externo de cron chamando a URL.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    // 1. Busca leads ativos (não ganhos, não perdidos)
    const { data: leads, error: leadsError } = await supabaseAdmin
      .from("leads")
      .select("id, name, email, phone, pipeline_stage, score_tier")
      .not("pipeline_stage", "in", "(won,lost)");

    if (leadsError) {
      return NextResponse.json({ error: leadsError.message }, { status: 500 });
    }

    if (!leads || leads.length === 0) {
      return NextResponse.json({ processed: 0, followUpsSent: 0 });
    }

    // 2. Para cada lead, calcula dias desde a última interação
    const results = [];
    let followUpsSent = 0;

    for (const lead of leads) {
      const { data: lastInteraction } = await supabaseAdmin
        .from("lead_interactions")
        .select("created_at")
        .eq("lead_id", lead.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const referenceDate = lastInteraction?.created_at
        ? new Date(lastInteraction.created_at)
        : new Date(); // se nunca houve interação, não dispara ainda hoje

      const daysSinceLastInteraction = Math.floor(
        (Date.now() - referenceDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      const leadForFollowUp: LeadForFollowUp = {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        pipeline_stage: lead.pipeline_stage,
        score_tier: lead.score_tier,
        daysSinceLastInteraction,
      };

      const followUpResult = await runFollowUpForLead(leadForFollowUp);
      results.push(followUpResult);

      if (followUpResult.channel !== "none" && followUpResult.success) {
        followUpsSent++;

        // Registra a interação (mesmo quando o canal é "email" e o envio
        // real ainda depende de um provedor externo não configurado)
        await supabaseAdmin.from("lead_interactions").insert({
          lead_id: lead.id,
          channel: followUpResult.channel === "whatsapp" ? "whatsapp" : "email",
          direction: "outbound",
          message: followUpResult.message,
          agent: "follow-up-agent",
        });
      }
    }

    return NextResponse.json({
      processed: leads.length,
      followUpsSent,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
