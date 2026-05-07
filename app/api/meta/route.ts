import { NextRequest, NextResponse } from "next/server";

const TOKEN = (process.env.META_ACCESS_TOKEN || "").trim();
const ACCOUNT = (process.env.META_ACCOUNT_ID || "").trim();

const RESULT_PRIORITY = [
  "purchase", "lead", "complete_registration",
  "landing_page_view", "link_click",
];

function extractResult(actions: any[]): number {
  if (!actions?.length) return 0;
  for (const type of RESULT_PRIORITY) {
    const a = actions.find((a: any) => a.action_type === type);
    if (a) return Number(a.value || 0);
  }
  return Number(actions[0]?.value || 0);
}

function extractResultType(actions: any[]): string {
  if (!actions?.length) return "cliques";
  for (const type of RESULT_PRIORITY) {
    if (actions.find((a: any) => a.action_type === type)) return type;
  }
  return actions[0]?.action_type || "cliques";
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since");
  const until = searchParams.get("until");

  if (!since || !until) {
    return NextResponse.json({ error: "since e until são obrigatórios" }, { status: 400 });
  }

  const timeRange = JSON.stringify({ since, until });
  const tr = encodeURIComponent(timeRange);

  try {
    const [insightsRes, campanhasRes, adSetsRes, adsRes] = await Promise.all([
      fetch(`https://graph.facebook.com/v19.0/${ACCOUNT}/insights?fields=spend,reach,impressions,actions,clicks,ctr,date_start&time_increment=1&time_range=${tr}&access_token=${TOKEN}`),
      fetch(`https://graph.facebook.com/v19.0/${ACCOUNT}/campaigns?fields=id,name,status,insights.time_range(${tr}){spend,reach,impressions,actions,clicks,ctr}&access_token=${TOKEN}`),
      fetch(`https://graph.facebook.com/v19.0/${ACCOUNT}/adsets?fields=id,name,status,insights.time_range(${tr}){spend,reach,impressions,actions,clicks,ctr}&access_token=${TOKEN}`),
      fetch(`https://graph.facebook.com/v19.0/${ACCOUNT}/ads?fields=id,name,status,campaign_id,campaign{name,objective},creative{thumbnail_url,image_url,video_id,title},insights.time_range(${tr}){spend,reach,impressions,actions,clicks,ctr}&limit=100&access_token=${TOKEN}`),
    ]);

    const [insightsJson, campanhasJson, adSetsJson, adsJson] = await Promise.all([
      insightsRes.json(),
      campanhasRes.json(),
      adSetsRes.json(),
      adsRes.json(),
    ]);

    if (insightsJson.error) {
      return NextResponse.json({ meta_error: insightsJson.error, token_loaded: !!TOKEN }, { status: 502 });
    }
    if (adsJson.error) {
      return NextResponse.json({ meta_error: adsJson.error, context: "ads endpoint", token_loaded: !!TOKEN }, { status: 502 });
    }

    const rawAds: any[] = adsJson.data || [];

    // Busca source de vídeo para cada ad com video_id
    const videoIds = [...new Set(
      rawAds
        .filter((ad: any) => ad.creative?.video_id)
        .map((ad: any) => String(ad.creative.video_id))
    )];

    const videoSources: Record<string, string> = {};
    if (videoIds.length > 0) {
      await Promise.all(
        videoIds.map(async (videoId: string) => {
          try {
            const res = await fetch(
              `https://graph.facebook.com/v19.0/${videoId}?fields=source&access_token=${TOKEN}`
            );
            const data = await res.json();
            if (data.source) videoSources[videoId] = data.source;
          } catch {}
        })
      );
    }

    // Mapa de status das campanhas
    const campStatusMap: Record<string, string> = {};
    for (const c of campanhasJson.data || []) {
      campStatusMap[c.id] = c.status || "UNKNOWN";
    }

    // Processa e rankeia ads por resultado
    const processedAds = rawAds
      .map((ad: any) => {
        const videoId = ad.creative?.video_id ? String(ad.creative.video_id) : null;
        const insightRow = ad.insights?.data?.[0];
        const actions = insightRow?.actions || [];
        const resultado = extractResult(actions);
        const spend = Number(insightRow?.spend || 0);
        const custoRes = resultado > 0 ? spend / resultado : 0;

        return {
          id: ad.id,
          nome: ad.name,
          status: ad.status,
          adsetId: ad.adset_id,
          adsetNome: ad.adset?.name || "Sem conjunto",
          campanhaId: ad.campaign_id,
          campanhaNome: ad.campaign?.name || "Sem campanha",
          campanhaObjective: ad.campaign?.objective || "",
          campanhaStatus: campStatusMap[ad.campaign_id] || ad.campaign?.status || "UNKNOWN",
          creative: {
            thumbnailUrl: ad.creative?.thumbnail_url || null,
            imageUrl: ad.creative?.image_url || null,
            videoId,
            videoSource: videoId ? (videoSources[videoId] || null) : null,
            title: ad.creative?.title || ad.name,
            isVideo: !!videoId,
          },
          metrics: insightRow ? {
            spend,
            reach: Number(insightRow.reach || 0),
            impressoes: Number(insightRow.impressions || 0),
            clicks: Number(insightRow.clicks || 0),
            ctr: Number(insightRow.ctr || 0),
            resultado,
            custoRes,
            resultType: extractResultType(actions),
          } : null,
          top: false,
        };
      })
      .sort((a: any, b: any) => (b.metrics?.resultado ?? -1) - (a.metrics?.resultado ?? -1));

    if (processedAds.length > 0) processedAds[0].top = true;

    return NextResponse.json({
      insights: insightsJson.data || [],
      campanhas: campanhasJson.data || [],
      adSets: adSetsJson.data || [],
      ads: processedAds,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err), token_loaded: !!TOKEN }, { status: 500 });
  }
}
