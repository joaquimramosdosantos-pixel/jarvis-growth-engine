// app/api/leads/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { qualifyLead } from "@jarvis/ai-core/qualify-lead";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, company, role, message, source, company_id } = body;

    if (!email && !phone) {
      return NextResponse.json(
        { error: "Informe pelo menos email ou telefone" },
        { status: 400 }
      );
    }

    // 1. Cria o lead com status inicial "new"
    const { data: lead, error: insertError } = await supabaseAdmin
      .from("leads")
      .insert({
        company_id: company_id || null,
        name: name || null,
        email: email || null,
        phone: phone || null,
        source: source || "form",
        pipeline_stage: "new",
      })
      .select()
      .single();

    if (insertError || !lead) {
      return NextResponse.json(
        { error: insertError?.message || "Erro ao criar lead" },
        { status: 500 }
      );
    }

    // 2. Qualifica automaticamente com o Lead Qualifier Agent (best-effort,
    //    não bloqueia a resposta se a IA falhar)
    let qualification = null;
    try {
      const result = await qualifyLead({
        name,
        email,
        company,
        role,
        message,
        source: source || "form",
      });

      if (result.success) {
        qualification = result;
        await supabaseAdmin
          .from("leads")
          .update({
            score: result.score,
            score_tier: result.tier,
            pipeline_stage: "qualifying",
          })
          .eq("id", lead.id);

        await supabaseAdmin.from("lead_interactions").insert({
          lead_id: lead.id,
          channel: "system",
          direction: "inbound",
          message: `Qualificação automática: score ${result.score} (${result.tier}). ${result.reasoning}`,
          agent: "lead-qualifier",
        });
      }
    } catch {
      // Qualificação é best-effort — o lead já foi salvo mesmo se isso falhar
    }

    return NextResponse.json({
      success: true,
      leadId: lead.id,
      qualification,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
