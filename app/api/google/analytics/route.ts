import { NextRequest, NextResponse } from "next/server";

const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const REFRESH_TOKEN = (process.env.GOOGLE_ADS_REFRESH_TOKEN || "").trim();
const PROPERTY_ID = (process.env.GOOGLE_GA4_PROPERTY_ID || "").trim();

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

async function runReport(accessToken: string, body: object) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY_ID}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  return res.json();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since");
  const until = searchParams.get("until");

  if (!since || !until) {
    return NextResponse.json({ error: "since e until obrigatórios" }, { status: 400 });
  }

  if (!PROPERTY_ID) {
    return NextResponse.json({ error: "GOOGLE_GA4_PROPERTY_ID não configurado" }, { status: 500 });
  }

  try {
    const accessToken = await getAccessToken();
    const dateRange = { startDate: since, endDate: until };

    // Métricas gerais
    const [geralData, paginasData, canaisData, dispositivosData] = await Promise.all([
      runReport(accessToken, {
        dateRanges: [dateRange],
        metrics: [
          { name: "sessions" },
          { name: "totalUsers" },
          { name: "newUsers" },
          { name: "screenPageViews" },
          { name: "bounceRate" },
          { name: "averageSessionDuration" },
          { name: "engagedSessions" },
          { name: "engagementRate" },
        ],
      }),

      // Top páginas
      runReport(accessToken, {
        dateRanges: [dateRange],
        dimensions: [{ name: "pagePath" }, { name: "pageTitle" }],
        metrics: [
          { name: "screenPageViews" },
          { name: "totalUsers" },
          { name: "averageSessionDuration" },
          { name: "bounceRate" },
        ],
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
        limit: 10,
      }),

      // Canais de aquisição
      runReport(accessToken, {
        dateRanges: [dateRange],
        dimensions: [{ name: "sessionDefaultChannelGrouping" }],
        metrics: [
          { name: "sessions" },
          { name: "totalUsers" },
          { name: "bounceRate" },
          { name: "engagementRate" },
        ],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      }),

      // Dispositivos
      runReport(accessToken, {
        dateRanges: [dateRange],
        dimensions: [{ name: "deviceCategory" }],
        metrics: [{ name: "sessions" }, { name: "totalUsers" }],
      }),
    ]);

    // Checa erros da GA4 API
    if (geralData.error) {
      return NextResponse.json({ ga4_error: geralData.error }, { status: 502 });
    }

    // Processa métricas gerais
    const gRow = geralData.rows?.[0]?.metricValues || [];
    const geral = {
      sessions: Number(gRow[0]?.value || 0),
      users: Number(gRow[1]?.value || 0),
      newUsers: Number(gRow[2]?.value || 0),
      pageviews: Number(gRow[3]?.value || 0),
      bounceRate: Number(gRow[4]?.value || 0) * 100,
      avgDuration: Number(gRow[5]?.value || 0),
      engagedSessions: Number(gRow[6]?.value || 0),
      engagementRate: Number(gRow[7]?.value || 0) * 100,
    };

    // Processa top páginas
    const paginas = (paginasData.rows || []).map((r: any) => ({
      path: r.dimensionValues[0]?.value || "/",
      title: r.dimensionValues[1]?.value || "",
      pageviews: Number(r.metricValues[0]?.value || 0),
      users: Number(r.metricValues[1]?.value || 0),
      avgDuration: Number(r.metricValues[2]?.value || 0),
      bounceRate: Number(r.metricValues[3]?.value || 0) * 100,
    }));

    // Processa canais
    const canais = (canaisData.rows || []).map((r: any) => ({
      canal: r.dimensionValues[0]?.value || "Direto",
      sessions: Number(r.metricValues[0]?.value || 0),
      users: Number(r.metricValues[1]?.value || 0),
      bounceRate: Number(r.metricValues[2]?.value || 0) * 100,
      engagementRate: Number(r.metricValues[3]?.value || 0) * 100,
    }));

    // Processa dispositivos
    const DEVICE_LABEL: Record<string, string> = { mobile: "Mobile", desktop: "Desktop", tablet: "Tablet" };
    const dispositivos = (dispositivosData.rows || []).map((r: any) => ({
      tipo: DEVICE_LABEL[r.dimensionValues[0]?.value] || r.dimensionValues[0]?.value,
      sessions: Number(r.metricValues[0]?.value || 0),
      users: Number(r.metricValues[1]?.value || 0),
    }));

    return NextResponse.json({ geral, paginas, canais, dispositivos });
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
