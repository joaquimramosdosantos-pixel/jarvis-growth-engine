// app/api/proposals/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { generateProposal, createPaymentLink, notifyN8n } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, planName, price, billingPeriod, leadNeed } = body;

    if (!leadId || !planName || !price) {
      return NextResponse.json(
        { error: "leadId, planName e price são obrigatórios" },
        { status: 400 }
      );
    }

    // 1. Busca dados do lead
    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: "Lead não encontrado" }, { status: 404 });
    }

    // 2. Gera o texto da proposta com o Sales Agent
    const proposalResult = await generateProposal({
      leadName: lead.name,
      leadCompany: undefined,
      leadNeed,
      planName,
      price,
      billingPeriod: billingPeriod || "mensal",
    });

    // 3. Cria o link de pagamento no Stripe (best-effort — segue mesmo se falhar)
    const paymentResult = await createPaymentLink({
      planName,
      price,
      billingPeriod: billingPeriod || "mensal",
      leadEmail: lead.email,
    });

    // 4. Salva a proposta no banco
    const { data: proposal, error: insertError } = await supabaseAdmin
      .from("proposals")
      .insert({
        lead_id: leadId,
        plan_name: planName,
        price,
        payment_link: paymentResult.success ? paymentResult.url : null,
        status: "draft",
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // 5. Atualiza o estágio do lead no pipeline
    await supabaseAdmin
      .from("leads")
      .update({ pipeline_stage: "proposal" })
      .eq("id", leadId);

    // 6. Registra a interação
    await supabaseAdmin.from("lead_interactions").insert({
      lead_id: leadId,
      channel: "system",
      direction: "outbound",
      message: `Proposta gerada: ${planName} — R$ ${price}`,
      agent: "sales-agent",
    });

    // 7. Notifica o n8n (best-effort — não bloqueia a resposta)
    notifyN8n("proposal_sent", {
      leadId,
      leadName: lead.name,
      leadEmail: lead.email,
      planName,
      price,
      paymentLink: paymentResult.success ? paymentResult.url : null,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      proposal,
      proposalText: proposalResult.success ? proposalResult.proposalText : null,
      proposalTextError: proposalResult.success ? null : proposalResult.error,
      paymentLinkError: paymentResult.success ? null : paymentResult.error,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
