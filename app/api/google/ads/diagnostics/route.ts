import { NextResponse } from "next/server";

const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const REFRESH_TOKEN = (process.env.GOOGLE_ADS_REFRESH_TOKEN || "").trim();
const DEVELOPER_TOKEN = (process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "").trim();
const CUSTOMER_ID = (process.env.GOOGLE_ADS_CUSTOMER_ID || "").trim();
const MCC_ID = (process.env.GOOGLE_ADS_MCC_ID || "").trim();

function mask(val: string) {
  if (!val) return "AUSENTE";
  if (val.length <= 8) return "***";
  return `${val.slice(0, 4)}...${val.slice(-4)}`;
}

export async function GET() {
  const envStatus = {
    GOOGLE_CLIENT_ID: mask(CLIENT_ID),
    GOOGLE_CLIENT_SECRET: mask(CLIENT_SECRET),
    GOOGLE_ADS_REFRESH_TOKEN: mask(REFRESH_TOKEN),
    GOOGLE_ADS_DEVELOPER_TOKEN: mask(DEVELOPER_TOKEN),
    GOOGLE_ADS_CUSTOMER_ID: CUSTOMER_ID || "AUSENTE",
    GOOGLE_ADS_MCC_ID: MCC_ID || "AUSENTE",
  };

  // 1. Testa OAuth
  let accessToken: string | null = null;
  let oauthError: string | null = null;
  try {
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
    if (data.access_token) {
      accessToken = data.access_token;
    } else {
      oauthError = `${data.error}: ${data.error_description}`;
    }
  } catch (e: any) {
    oauthError = String(e);
  }

  if (!accessToken) {
    return NextResponse.json({
      status: "OAUTH_FAILED",
      envStatus,
      oauthError,
    }, { status: 200 });
  }

  // 2. Testa developer token — tenta versões da mais nova para a mais antiga
  const API_VERSIONS = ["v22", "v21", "v20", "v19", "v18", "v17"];
  let adsRes: Response | null = null;
  let adsBody: any = null;
  let versionUsed = "";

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
        body: JSON.stringify({ query: "SELECT customer.id FROM customer LIMIT 1" }),
      }
    );
    if (res.status === 404) continue;
    const text = await res.text();
    try {
      adsBody = JSON.parse(text);
    } catch {
      adsBody = { error: { message: `Resposta não-JSON (${res.status}): ${text.slice(0, 200)}` } };
    }
    adsRes = res;
    versionUsed = version;
    break;
  }

  if (!adsRes || !adsBody) {
    return NextResponse.json({
      status: "ERRO",
      diagnosis: "Nenhuma versão da Google Ads API respondeu (v17–v22) — pode ser bloqueio de rede ou API indisponível",
      oauthStatus: "OK",
      envStatus,
    }, { status: 200 });
  }

  // Extrai detalhes do erro se houver
  const adsError = adsBody?.error || null;
  const adsFailure = adsBody?.error?.details?.find(
    (d: any) => d["@type"]?.includes("GoogleAdsFailure")
  ) || null;
  const errorCode = adsFailure?.errors?.[0]?.errorCode || null;
  const errorMessage = adsFailure?.errors?.[0]?.message || null;

  let diagnosis = "OK";
  if (adsRes.status === 200) {
    diagnosis = "DEVELOPER_TOKEN_VÁLIDO";
  } else if (errorCode?.authenticationError === "DEVELOPER_TOKEN_INVALID") {
    diagnosis = "DEVELOPER_TOKEN_INVÁLIDO — pode estar pendente de aprovação ou incorreto";
  } else if (errorCode?.authenticationError === "CUSTOMER_NOT_FOUND") {
    diagnosis = "CUSTOMER_ID_INVÁLIDO";
  } else if (adsError) {
    diagnosis = `ERRO_DESCONHECIDO: ${adsError.message}`;
  }

  return NextResponse.json({
    status: adsRes.status === 200 ? "OK" : "ERRO",
    diagnosis,
    oauthStatus: "OK",
    adsHttpStatus: adsRes.status,
    apiVersionUsed: versionUsed,
    errorCode,
    errorMessage,
    envStatus,
    rawAdsError: adsError,
  }, { status: 200 });
}
