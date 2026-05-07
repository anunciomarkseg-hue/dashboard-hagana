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
  const res = await fetch(
    `https://api.rd.guru/platform/contacts?auth_token=${RD_TOKEN}&page=${page}&page_size=100`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`RD Station API ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

export async function GET() {
  if (!RD_TOKEN) {
    return NextResponse.json({ error: "RD_TOKEN_PRIVADO não configurado" }, { status: 500 });
  }

  try {
    let page = 1;
    let total = 0;
    let importados = 0;
    let erros = 0;

    // Busca primeira página para saber o total
    const first = await fetchPage(1);
    total = first.total || first.contacts?.length || 0;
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
          // Email já existe — atualiza sem sobrescrever criado_em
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

    // Processa primeira página
    await processar(first.contacts || []);

    // Processa páginas restantes
    for (page = 2; page <= totalPages; page++) {
      const { contacts } = await fetchPage(page);
      await processar(contacts || []);
    }

    return NextResponse.json({
      ok: true,
      total_rd_station: total,
      importados,
      erros,
      paginas: totalPages,
    });
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
