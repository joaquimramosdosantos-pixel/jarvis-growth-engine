// app/api/whatsapp/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { qualifyLead, sendWhatsAppMessage, parseIncomingWhatsAppMessage, notifyN8n } from "@jarvis/ai-core";

/**
 * Verificação do webhook exigida pela Meta ao cadastrar a URL no painel
 * do WhatsApp Cloud API (hub.challenge deve ser ecoado de volta).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && token === verifyToken) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

/**
 * Recebe mensagens do WhatsApp, cria/atualiza o lead, qualifica automaticamente
 * e envia uma resposta inicial de confirmação.
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const incoming = parseIncomingWhatsAppMessage(payload);

    // Payload sem mensagem de texto válida (ex: status de entrega) — apenas confirma recebimento
    if (!incoming) {
      return NextResponse.json({ received: true });
    }

    const { from, text, profileName } = incoming;

    // 1. Busca lead existente por telefone, ou cria um novo
    const { data: existingLead } = await supabaseAdmin
      .from("leads")
      .select("*")
      .eq("phone", from)
      .maybeSingle();

    let lead = existingLead;

    if (!lead) {
      const { data: newLead, error: insertError } = await supabaseAdmin
        .from("leads")
        .insert({
          name: profileName || null,
          phone: from,
          source: "whatsapp",
          pipeline_stage: "new",
        })
        .select()
        .single();

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
      lead = newLead;
    }

    // 2. Registra a mensagem recebida
    await supabaseAdmin.from("lead_interactions").insert({
      lead_id: lead.id,
      channel: "whatsapp",
      direction: "inbound",
      message: text,
    });

    // 3. Qualifica automaticamente (apenas na primeira mensagem, quando ainda não há score)
    if (!existingLead || lead.pipeline_stage === "new") {
      const qualification = await qualifyLead({
        name: profileName,
        message: text,
        source: "whatsapp",
      });

      if (qualification.success) {
        await supabaseAdmin
          .from("leads")
          .update({
            score: qualification.score,
            score_tier: qualification.tier,
            pipeline_stage: "qualifying",
          })
          .eq("id", lead.id);

        await supabaseAdmin.from("lead_interactions").insert({
          lead_id: lead.id,
          channel: "system",
          direction: "inbound",
          message: `Qualificação automática: score ${qualification.score} (${qualification.tier}). ${qualification.reasoning}`,
          agent: "lead-qualifier",
        });

        if (qualification.tier === "hot") {
          notifyN8n("hot_lead_qualified", {
            leadId: lead.id,
            name: profileName || lead.name,
            phone: from,
            score: qualification.score,
            reasoning: qualification.reasoning,
            source: "whatsapp",
          }).catch(() => {});
        }
      }
    }

    // 4. Envia resposta automática de confirmação (best-effort)
    const replyResult = await sendWhatsAppMessage({
      to: from,
      message:
        "Obrigado pelo contato! Recebemos sua mensagem e em breve alguém da nossa equipe vai te responder. 🚀",
    });

    if (replyResult.success) {
      await supabaseAdmin.from("lead_interactions").insert({
        lead_id: lead.id,
        channel: "whatsapp",
        direction: "outbound",
        message: "Mensagem automática de confirmação enviada",
        agent: "follow-up-agent",
      });
    }

    return NextResponse.json({ received: true, leadId: lead.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
