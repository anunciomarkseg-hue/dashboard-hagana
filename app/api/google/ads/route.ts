import { NextRequest, NextResponse } from "next/server";

const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const REFRESH_TOKEN = (process.env.GOOGLE_ADS_REFRESH_TOKEN || "").trim();
const DEVELOPER_TOKEN = (process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "").trim();
const CUSTOMER_ID = (process.env.GOOGLE_ADS_CUSTOMER_ID || "").trim();
const MCC_ID = (process.env.GOOGLE_ADS_MCC_ID || "").trim();

async function getAccessToken() {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`OAuth refresh failed: ${data.error} — ${data.error_description}`);
  }
  return data.access_token as string;
}

// Tenta versões da mais nova para mais antiga até encontrar uma válida
const API_VERSIONS = ["v22", "v21", "v20", "v19", "v18"];

async function queryGoogleAds(accessToken: string, query: string) {
  for (const version of API_VERSIONS) {
    const res = await fetch(
      `https://googleads.googleapis.com/${version}/customers/${CUSTOMER_ID}/googleAds:search`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "developer-token": DEVELOPER_TOKEN,
          "login-customer-id": MCC_ID,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      }
    );
    if (res.status === 404) continue;
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`Google Ads API ${version} (${res.status}): ${text.slice(0, 300)}`);
    }
  }
  throw new Error("Nenhuma versão da Google Ads API respondeu (tentou v17-v21)");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since");
  const until = searchParams.get("until");

  if (!since || !until) {
    return NextResponse.json({ error: "since e until obrigatórios" }, { status: 400 });
  }

  // Diagnóstico: verifica env vars
  const envCheck = {
    CLIENT_ID: !!CLIENT_ID,
    CLIENT_SECRET: !!CLIENT_SECRET,
    REFRESH_TOKEN: !!REFRESH_TOKEN,
    DEVELOPER_TOKEN: !!DEVELOPER_TOKEN,
    CUSTOMER_ID: CUSTOMER_ID || "MISSING",
    MCC_ID: MCC_ID || "MISSING",
  };
  if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN || !DEVELOPER_TOKEN || !CUSTOMER_ID || !MCC_ID) {
    return NextResponse.json({ error: "Env vars faltando", envCheck }, { status: 500 });
  }

  try {
    const accessToken = await getAccessToken();

    // Métricas gerais da conta
    const metricsQuery = `
      SELECT
        metrics.cost_micros,
        metrics.impressions,
        metrics.clicks,
        metrics.ctr,
        metrics.average_cpc,
        metrics.conversions,
        metrics.cost_per_conversion
      FROM customer
      WHERE segments.date BETWEEN '${since}' AND '${until}'
    `;

    // Campanhas
    const campanhasQuery = `
      SELECT
        campaign.id,
        campaign.name,
        campaign.status,
        metrics.cost_micros,
        metrics.impressions,
        metrics.clicks,
        metrics.ctr,
        metrics.average_cpc,
        metrics.conversions,
        metrics.cost_per_conversion
      FROM campaign
      WHERE segments.date BETWEEN '${since}' AND '${until}'
        AND campaign.status = 'ENABLED'
      ORDER BY metrics.cost_micros DESC
    `;

    // Palavras-chave
    const keywordsQuery = `
      SELECT
        ad_group_criterion.keyword.text,
        ad_group_criterion.keyword.match_type,
        metrics.clicks,
        metrics.impressions,
        metrics.ctr,
        metrics.cost_micros,
        metrics.average_cpc,
        metrics.conversions
      FROM keyword_view
      WHERE segments.date BETWEEN '${since}' AND '${until}'
        AND ad_group_criterion.status = 'ENABLED'
      ORDER BY metrics.clicks DESC
      LIMIT 10
    `;

    // Termos de pesquisa
    const termosQuery = `
      SELECT
        search_term_view.search_term,
        metrics.clicks,
        metrics.impressions,
        metrics.cost_micros,
        metrics.conversions,
        segments.keyword.info.match_type
      FROM search_term_view
      WHERE segments.date BETWEEN '${since}' AND '${until}'
      ORDER BY metrics.clicks DESC
      LIMIT 10
    `;

    const [metricsData, campanhasData, keywordsData, termosData] = await Promise.all([
      queryGoogleAds(accessToken, metricsQuery),
      queryGoogleAds(accessToken, campanhasQuery),
      queryGoogleAds(accessToken, keywordsQuery),
      queryGoogleAds(accessToken, termosQuery),
    ]);

    // Expõe erros da Google Ads API no body da resposta
    if (metricsData.error) {
      return NextResponse.json({ error: `Google Ads API: ${JSON.stringify(metricsData.error)}`, raw: metricsData }, { status: 502 });
    }

    // Agrega métricas de todos os dias (query retorna uma linha por dia)
    const rows: any[] = metricsData.results || [];
    const metrics = rows.length > 0 ? {
      spend: rows.reduce((s: number, r: any) => s + Number(r.metrics.costMicros || 0), 0) / 1_000_000,
      impressions: rows.reduce((s: number, r: any) => s + Number(r.metrics.impressions || 0), 0),
      clicks: rows.reduce((s: number, r: any) => s + Number(r.metrics.clicks || 0), 0),
      ctr: rows.reduce((s: number, r: any) => s + Number(r.metrics.clicks || 0), 0) /
           Math.max(rows.reduce((s: number, r: any) => s + Number(r.metrics.impressions || 0), 0), 1) * 100,
      cpc: rows.reduce((s: number, r: any) => s + Number(r.metrics.costMicros || 0), 0) /
           Math.max(rows.reduce((s: number, r: any) => s + Number(r.metrics.clicks || 0), 0), 1) / 1_000_000,
      conversoes: rows.reduce((s: number, r: any) => s + Number(r.metrics.conversions || 0), 0),
      custoConv: rows.reduce((s: number, r: any) => s + Number(r.metrics.costMicros || 0), 0) /
                 Math.max(rows.reduce((s: number, r: any) => s + Number(r.metrics.conversions || 0), 0), 1) / 1_000_000,
    } : null;

    // Processa campanhas
    const campanhas = (campanhasData.results || []).map((r: any) => ({
      id: r.campaign.id,
      nome: r.campaign.name,
      spend: Number(r.metrics.costMicros || 0) / 1_000_000,
      impressions: Number(r.metrics.impressions || 0),
      clicks: Number(r.metrics.clicks || 0),
      ctr: Number(r.metrics.ctr || 0) * 100,
      cpc: Number(r.metrics.averageCpc || 0) / 1_000_000,
      conversoes: Number(r.metrics.conversions || 0),
    }));

    // Processa keywords
    const keywords = (keywordsData.results || []).map((r: any) => ({
      termo: r.adGroupCriterion.keyword.text,
      tipo: r.adGroupCriterion.keyword.matchType,
      clicks: Number(r.metrics.clicks || 0),
      impressions: Number(r.metrics.impressions || 0),
      ctr: Number(r.metrics.ctr || 0) * 100,
      custo: Number(r.metrics.costMicros || 0) / 1_000_000,
      cpc: Number(r.metrics.averageCpc || 0) / 1_000_000,
      conversoes: Number(r.metrics.conversions || 0),
    }));

    // Processa termos de pesquisa
    const termos = (termosData.results || []).map((r: any) => ({
      termo: r.searchTermView.searchTerm,
      tipo: r.segments?.keyword?.info?.matchType || "—",
      clicks: Number(r.metrics.clicks || 0),
      custo: Number(r.metrics.costMicros || 0) / 1_000_000,
      conversoes: Number(r.metrics.conversions || 0),
    }));

    return NextResponse.json({ metrics, campanhas, keywords, termos });

  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
