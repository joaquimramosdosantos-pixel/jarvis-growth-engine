// packages/ai-core/tiktok-ads-client.ts
// Cliente para a TikTok Marketing API (criação e leitura de campanhas de
// anúncios). Registro de app separado do Content Posting API — ver
// docs/TIKTOK_INTEGRATION.md.

const TIKTOK_ADS_API_VERSION = "v1.3";
const TIKTOK_ADS_BASE_URL = `https://business-api.tiktok.com/open_api/${TIKTOK_ADS_API_VERSION}`;

export interface CreateTikTokAdCampaignInput {
  name: string;
  objective:
    | "REACH"
    | "TRAFFIC"
    | "VIDEO_VIEWS"
    | "LEAD_GENERATION"
    | "ENGAGEMENT"
    | "CONVERSIONS";
  dailyBudgetCents: number; // em centavos — convertido pra reais na chamada
}

export interface TikTokAdCampaignResult {
  success: boolean;
  campaignId?: string;
  error?: string;
}

/**
 * Cria uma campanha na TikTok Marketing API, sempre em status DISABLE
 * (pausada) por segurança — mesma regra do cliente da Meta. Precisa ser
 * ativada manualmente no TikTok Ads Manager após revisão.
 */
export async function createTikTokAdCampaign(
  input: CreateTikTokAdCampaignInput
): Promise<TikTokAdCampaignResult> {
  const advertiserId = process.env.TIKTOK_ADVERTISER_ID;
  const accessToken = process.env.TIKTOK_MARKETING_ACCESS_TOKEN;

  if (!advertiserId || !accessToken) {
    return {
      success: false,
      error: "TIKTOK_ADVERTISER_ID ou TIKTOK_MARKETING_ACCESS_TOKEN não configurados",
    };
  }

  try {
    const response = await fetch(`${TIKTOK_ADS_BASE_URL}/campaign/create/`, {
      method: "POST",
      headers: {
        "Access-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        advertiser_id: advertiserId,
        campaign_name: input.name,
        objective_type: input.objective,
        budget_mode: "BUDGET_MODE_DAY",
        budget: input.dailyBudgetCents / 100,
        operation_status: "DISABLE",
      }),
    });

    const data = await response.json();

    if (!response.ok || data.code !== 0) {
      return { success: false, error: `TikTok Ads API error: ${JSON.stringify(data)}` };
    }

    return { success: true, campaignId: data.data?.campaign_id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao criar campanha de anúncios no TikTok",
    };
  }
}

export interface TikTokAdInsights {
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
}

export interface GetTikTokAdInsightsResult {
  success: boolean;
  insights?: TikTokAdInsights;
  error?: string;
}

export async function getTikTokAdInsights(campaignId: string): Promise<GetTikTokAdInsightsResult> {
  const advertiserId = process.env.TIKTOK_ADVERTISER_ID;
  const accessToken = process.env.TIKTOK_MARKETING_ACCESS_TOKEN;

  if (!advertiserId || !accessToken) {
    return { success: false, error: "TIKTOK_ADVERTISER_ID ou TIKTOK_MARKETING_ACCESS_TOKEN não configurados" };
  }

  try {
    const params = new URLSearchParams({
      advertiser_id: advertiserId,
      report_type: "BASIC",
      dimensions: JSON.stringify(["campaign_id"]),
      metrics: JSON.stringify(["impressions", "clicks", "spend", "conversion"]),
      filters: JSON.stringify([
        { field_name: "campaign_ids", filter_type: "IN", filter_value: JSON.stringify([campaignId]) },
      ]),
    });

    const response = await fetch(`${TIKTOK_ADS_BASE_URL}/report/integrated/get/?${params.toString()}`, {
      headers: { "Access-Token": accessToken },
    });

    const data = await response.json();
    if (!response.ok || data.code !== 0) {
      return { success: false, error: `TikTok Ads API error: ${JSON.stringify(data)}` };
    }

    const row = data.data?.list?.[0]?.metrics;
    if (!row) return { success: false, error: "Nenhum dado retornado para essa campanha" };

    return {
      success: true,
      insights: {
        impressions: Number(row.impressions || 0),
        clicks: Number(row.clicks || 0),
        spend: Number(row.spend || 0),
        conversions: Number(row.conversion || 0),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao buscar métricas da campanha no TikTok",
    };
  }
}

export interface UpdateTikTokCampaignStatusInput {
  campaignId: string;
  status: "ENABLE" | "DISABLE";
}

export async function updateTikTokCampaignStatus(
  input: UpdateTikTokCampaignStatusInput
): Promise<{ success: boolean; error?: string }> {
  const advertiserId = process.env.TIKTOK_ADVERTISER_ID;
  const accessToken = process.env.TIKTOK_MARKETING_ACCESS_TOKEN;

  if (!advertiserId || !accessToken) {
    return { success: false, error: "TIKTOK_ADVERTISER_ID ou TIKTOK_MARKETING_ACCESS_TOKEN não configurados" };
  }

  try {
    const response = await fetch(`${TIKTOK_ADS_BASE_URL}/campaign/update/status/`, {
      method: "POST",
      headers: {
        "Access-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        advertiser_id: advertiserId,
        campaign_ids: [input.campaignId],
        operation_status: input.status,
      }),
    });

    const data = await response.json();
    if (!response.ok || data.code !== 0) {
      return { success: false, error: `TikTok Ads API error: ${JSON.stringify(data)}` };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao atualizar status da campanha no TikTok",
    };
  }
}
