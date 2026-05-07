import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const RD_TOKEN = process.env.RD_TOKEN_PRIVADO || "";

function detectarOrigem(lead: any): string {
  const source = (lead.traffic_source || lead.utm_source || "").toLowerCase();
  const campaign = (lead.traffic_campaign || lead.utm_campaign || "").toLowerCase();

  if (source.includes("google") || source.includes("cpc")) return "Google Ads";
  if (source.includes("facebook") || source.includes("instagram") || source.includes("meta")) return "Meta Ads";
  if (campaign.includes("google")) return "Google Ads";
  if (campaign.includes("meta") || campaign.includes("facebook")) return "Meta Ads";
  if (source.includes("organic")) return "Orgânico";

  const cf = lead.custom_fields || {};
  const crmOrigem = (cf["Origem da Oportunidade no CRM (última atualização)"] || "").toLowerCase();
  if (crmOrigem.includes("google")) return "Google Ads";
  if (crmOrigem.includes("meta") || crmOrigem.includes("facebook") || crmOrigem.includes("social pago")) return "Meta Ads";

  return source || "Direto";
}

async function fetchPage(page: number): Promise<{ contacts: any[]; total: number }> {
  // Tenta API 1.3 do RD Station
  const url = `https://api.rd.guru/platform/contacts?auth_token=${RD_TOKEN}&page=${page}&page_size=100`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`RD Station ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  return data;
}

export async function GET(req: Request) {
  if (!RD_TOKEN) {
    return NextResponse.json({ error: "RD_TOKEN_PRIVADO não configurado" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const diagnostico = searchParams.get("diagnostico") === "1";

  // Modo diagnóstico: testa múltiplos endpoints sem salvar nada
  if (diagnostico) {
    const endpoints = [
      `https://api.rd.guru/platform/contacts?auth_token=${RD_TOKEN}&page=1&page_size=2`,
      `https://app.rdstation.com.br/api/1.3/contacts?auth_token=${RD_TOKEN}`,
      `https://api.rdstation.com.br/platform/contacts?auth_token=${RD_TOKEN}&page=1&page_size=2`,
    ];

    const resultados: any[] = [];
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(10000),
        });
        const text = await res.text();
        resultados.push({
          url: url.replace(RD_TOKEN, "***"),
          status: res.status,
          ok: res.ok,
          preview: text.slice(0, 300),
        });
        if (res.ok) break; // para no primeiro que funcionar
      } catch (err: any) {
        resultados.push({
          url: url.replace(RD_TOKEN, "***"),
          erro: String(err),
          causa: err?.cause ? String(err.cause) : undefined,
        });
      }
    }
    return NextResponse.json({ resultados });
  }

  try {
    let total = 0;
    let importados = 0;
    let erros = 0;

    const first = await fetchPage(1);
    total = first.total || (first as any).contacts?.length || 0;
    const totalPages = Math.ceil(total / 100);

    const processar = async (contacts: any[]) => {
      for (const lead of contacts) {
        if (!lead.email) continue;

        const origem = detectarOrigem(lead);
        const rdCreatedAt = lead.created_at || null;
        const agora = new Date().toISOString();

        const { error: insertErr } = await supabase.from("rd_leads").insert({
          email: lead.email,
          nome: lead.name || "",
          telefone: lead.mobile_phone || lead.phone || "",
          origem,
          utm_source: lead.traffic_source || "",
          utm_campaign: lead.traffic_campaign || "",
          lifecycle: lead.lifecycle_stage || "",
          oportunidade: lead.opportunity || false,
          convertido_em: lead.converted_at || null,
          criado_em: rdCreatedAt || agora,
          rd_created_at: rdCreatedAt,
          atualizado_em: agora,
          payload_raw: lead,
        });

        if (insertErr) {
          const { error: updErr } = await supabase.from("rd_leads").update({
            nome: lead.name || "",
            telefone: lead.mobile_phone || lead.phone || "",
            origem,
            utm_source: lead.traffic_source || "",
            utm_campaign: lead.traffic_campaign || "",
            lifecycle: lead.lifecycle_stage || "",
            oportunidade: lead.opportunity || false,
            convertido_em: lead.converted_at || null,
            atualizado_em: agora,
            payload_raw: lead,
          }).eq("email", lead.email);

          if (updErr) erros++;
          else importados++;
        } else {
          importados++;
        }
      }
    };

    await processar(first.contacts || []);

    for (let page = 2; page <= totalPages; page++) {
      const { contacts } = await fetchPage(page);
      await processar(contacts || []);
    }

    return NextResponse.json({ ok: true, total_rd_station: total, importados, erros, paginas: totalPages });
  } catch (err: any) {
    return NextResponse.json({
      error: String(err),
      causa: err?.cause ? String(err.cause) : undefined,
    }, { status: 500 });
  }
}
