// app/api/leads/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { prospectLead, qualifyLead, notifyN8n } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, company, role, message, source, organization_id } = body;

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
        organization_id: organization_id || null,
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

    // 2. Prospecção: valida e enriquece os dados brutos (Lead Prospector Agent),
    //    best-effort — se falhar, segue direto para a qualificação com os dados originais
    let effectiveName = name;
    try {
      const prospectResult = await prospectLead({
        name,
        email,
        phone,
        company,
        message,
        source: source || "form",
      });

      if (prospectResult.success) {
        if (prospectResult.cleanedName) {
          effectiveName = prospectResult.cleanedName;
          await supabaseAdmin
            .from("leads")
            .update({ name: prospectResult.cleanedName })
            .eq("id", lead.id);
        }

        await supabaseAdmin.from("lead_interactions").insert({
          lead_id: lead.id,
          channel: "system",
          direction: "inbound",
          message: `Prospecção: ${
            prospectResult.isValid === false ? "dados suspeitos — revisar." : "dados validados."
          } ${prospectResult.inferredCompany ? `Empresa inferida: ${prospectResult.inferredCompany}.` : ""} ${prospectResult.notes || ""}`.trim(),
          agent: "lead-prospector",
        });
      }
    } catch {
      // Prospecção é best-effort — não bloqueia o fluxo
    }

    // 3. Qualifica automaticamente com o Lead Qualifier Agent (best-effort,
    //    não bloqueia a resposta se a IA falhar)
    let qualification = null;
    try {
      const result = await qualifyLead({
        name: effectiveName,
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

        // Notifica o n8n para leads quentes (best-effort — não bloqueia a resposta)
        if (result.tier === "hot") {
          notifyN8n("hot_lead_qualified", {
            leadId: lead.id,
            name: effectiveName || lead.name,
            email,
            phone,
            score: result.score,
            reasoning: result.reasoning,
            source: source || "form",
          }).catch(() => {});
        }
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
