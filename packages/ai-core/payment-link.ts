// packages/ai-core/payment-link.ts
// Cria um Payment Link no Stripe para uma proposta

import Stripe from "stripe";

export interface CreatePaymentLinkInput {
  planName: string;
  price: number; // em reais (ex: 297.00)
  billingPeriod: "mensal" | "anual" | "avulso";
  leadEmail?: string;
}

export interface PaymentLinkResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Cria um Payment Link no Stripe (pagamento avulso ou assinatura) para uma proposta.
 * Requer STRIPE_SECRET_KEY nas variáveis de ambiente.
 */
export async function createPaymentLink(
  input: CreatePaymentLinkInput
): Promise<PaymentLinkResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    return { success: false, error: "STRIPE_SECRET_KEY não configurada" };
  }

  try {
    const stripe = new Stripe(secretKey, { apiVersion: "2024-06-20" });

    // Cria um Price ad-hoc (preço único, não precisa de Product pré-cadastrado)
    const priceObj = await stripe.prices.create({
      currency: "brl",
      unit_amount: Math.round(input.price * 100),
      product_data: { name: `Jarvis Growth Engine — ${input.planName}` },
      ...(input.billingPeriod !== "avulso" && {
        recurring: {
          interval: input.billingPeriod === "anual" ? "year" : "month",
        },
      }),
    });

    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: priceObj.id, quantity: 1 }],
      ...(input.billingPeriod === "avulso"
        ? {}
        : { subscription_data: { trial_period_days: undefined } }),
    });

    return { success: true, url: paymentLink.url };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao criar link de pagamento",
    };
  }
}
