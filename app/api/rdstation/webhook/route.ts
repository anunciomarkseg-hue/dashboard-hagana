import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// RD Station envia um POST com os dados do lead
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Estrutura do payload do RD Station Webhook
    const leads = body.leads || [body];

    for (const lead of leads) {
      const origem = detectarOrigem(lead);
      const rdCreatedAt = lead.created_at || null;
      const agora = new Date().toISOString();

      // Tenta inserir primeiro — preserva criado_em e rd_created_at originais
      const { error: insertErr } = await supabase.from("rd_leads").insert({
        email: lead.email,
        nome: lead.name || lead.nome || "",
        telefone: lead.mobile_phone || lead.phone || "",
        origem,
        utm_source: lead.traffic_source || lead.utm_source || "",
        utm_campaign: lead.traffic_campaign || lead.utm_campaign || "",
        lifecycle: lead.lifecycle_stage || "",
        oportunidade: lead.opportunity || false,
        convertido_em: lead.converted_at || null,
        criado_em: rdCreatedAt || agora,
        rd_created_at: rdCreatedAt,
        atualizado_em: agora,
        payload_raw: lead,
      });

      // Se email já existe, atualiza tudo EXCETO criado_em e rd_created_at
      if (insertErr) {
        await supabase.from("rd_leads").update({
          nome: lead.name || lead.nome || "",
          telefone: lead.mobile_phone || lead.phone || "",
          origem,
          utm_source: lead.traffic_source || lead.utm_source || "",
          utm_campaign: lead.traffic_campaign || lead.utm_campaign || "",
          lifecycle: lead.lifecycle_stage || "",
          oportunidade: lead.opportunity || false,
          convertido_em: lead.converted_at || null,
          atualizado_em: agora,
          payload_raw: lead,
        }).eq("email", lead.email);
      }
    }

    return NextResponse.json({ ok: true, leads: leads.length });
  } catch (err) {
    console.error("Webhook RD Station erro:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// GET para validação do webhook pelo RD Station
export async function GET() {
  return NextResponse.json({ status: "webhook ativo" });
}

function detectarOrigem(lead: any): string {
  const source = (lead.traffic_source || lead.utm_source || "").toLowerCase();
  const campaign = (lead.traffic_campaign || lead.utm_campaign || "").toLowerCase();

  if (source.includes("google") || source.includes("cpc")) return "Google Ads";
  if (source.includes("facebook") || source.includes("instagram") || source.includes("meta")) return "Meta Ads";
  if (campaign.includes("google")) return "Google Ads";
  if (campaign.includes("meta") || campaign.includes("facebook")) return "Meta Ads";
  if (source.includes("organic")) return "Orgânico";

  // Tenta custom fields do RD Station quando utm_source veio vazio
  const cf = lead.custom_fields || {};
  const crmOrigem = (cf["Origem da Oportunidade no CRM (última atualização)"] || "").toLowerCase();
  if (crmOrigem.includes("google")) return "Google Ads";
  if (crmOrigem.includes("meta") || crmOrigem.includes("facebook") || crmOrigem.includes("social pago")) return "Meta Ads";

  return source || "Direto";
}
