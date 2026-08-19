// packages/ai-core/meta-ads-client.ts
// Cliente para a Meta Marketing API (criação e leitura de campanhas de anúncios)

const META_API_VERSION = "v20.0";

export interface CreateAdCampaignInput {
  name: string;
  objective:
    | "OUTCOME_LEADS"
    | "OUTCOME_TRAFFIC"
    | "OUTCOME_ENGAGEMENT"
    | "OUTCOME_AWARENESS"
    | "OUTCOME_SALES";
  dailyBudgetCents: number; // em centavos, ex: 5000 = R$ 50,00/dia
}

export interface AdCampaignResult {
  success: boolean;
  campaignId?: string;
  error?: string;
}

/**
 * Cria uma campanha no nível mais alto (Campaign) da Meta Marketing API,
 * em status PAUSED por segurança — precisa ser ativada manualmente no
 * Meta Ads Manager após revisão, ou via updateCampaignStatus().
 */
export async function createAdCampaign(
  input: CreateAdCampaignInput
): Promise<AdCampaignResult> {
  const adAccountId = process.env.META_AD_ACCOUNT_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!adAccountId || !accessToken) {
    return {
      success: false,
      error: "META_AD_ACCOUNT_ID ou META_ACCESS_TOKEN não configurados",
    };
  }

  try {
    const params = new URLSearchParams({
      access_token: accessToken,
      name: input.name,
      objective: input.objective,
      status: "PAUSED",
      special_ad_categories: "[]",
    });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/act_${adAccountId}/campaigns?${params.toString()}`,
      { method: "POST" }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Meta Ads API error: ${errorBody}` };
    }

    const data = await response.json();
    return { success: true, campaignId: data.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao criar campanha de anúncios",
    };
  }
}

export interface AdInsights {
  campaignId: string;
  impressions: number;
  clicks: number;
  spend: number;
  ctr: number; // click-through rate (%)
  cpc: number; // custo por clique
}

export interface GetAdInsightsResult {
  success: boolean;
  insights?: AdInsights;
  error?: string;
}

/**
 * Busca métricas de performance de uma campanha (impressões, cliques, gasto, CTR, CPC)
 * para o Traffic Manager Agent decidir se otimiza ou pausa.
 */
export async function getAdInsights(campaignId: string): Promise<GetAdInsightsResult> {
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: "META_ACCESS_TOKEN não configurado" };
  }

  try {
    const fields = "impressions,clicks,spend,ctr,cpc";
    const params = new URLSearchParams({ access_token: accessToken, fields });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${campaignId}/insights?${params.toString()}`,
      { method: "GET" }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Meta Ads API error: ${errorBody}` };
    }

    const data = await response.json();
    const row = data.data?.[0];

    if (!row) {
      // Campanha sem dados ainda (recém-criada ou sem veiculação)
      return {
        success: true,
        insights: { campaignId, impressions: 0, clicks: 0, spend: 0, ctr: 0, cpc: 0 },
      };
    }

    return {
      success: true,
      insights: {
        campaignId,
        impressions: Number(row.impressions || 0),
        clicks: Number(row.clicks || 0),
        spend: Number(row.spend || 0),
        ctr: Number(row.ctr || 0),
        cpc: Number(row.cpc || 0),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao buscar insights da campanha",
    };
  }
}

export interface UpdateCampaignStatusInput {
  campaignId: string;
  status: "ACTIVE" | "PAUSED";
}

export interface UpdateCampaignStatusResult {
  success: boolean;
  error?: string;
}

/**
 * Ativa ou pausa uma campanha existente. Usado pelo Traffic Manager para
 * pausar campanhas com performance ruim, ou ativar após revisão humana.
 */
export async function updateCampaignStatus(
  input: UpdateCampaignStatusInput
): Promise<UpdateCampaignStatusResult> {
  const accessToken = process.env.META_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: "META_ACCESS_TOKEN não configurado" };
  }

  try {
    const params = new URLSearchParams({
      access_token: accessToken,
      status: input.status,
    });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${input.campaignId}?${params.toString()}`,
      { method: "POST" }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `Meta Ads API error: ${errorBody}` };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao atualizar status da campanha",
    };
  }
}
