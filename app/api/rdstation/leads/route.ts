import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since");
  const until = searchParams.get("until");

  // Usa rd_created_at (data real no RD Station) se disponível, senão criado_em
  // Busca todos e filtra em JS para compatibilidade com ambas as colunas
  const { data, error, count } = await supabase
    .from("rd_leads")
    .select("*", { count: "exact" })
    .order("criado_em", { ascending: false })
    .limit(20000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const sinceDate = since ? new Date(since + "T00:00:00.000Z") : null;
  const untilDate = until ? new Date(until + "T23:59:59.999Z") : null;

  const leads = (data || []).filter((l: any) => {
    // Usa rd_created_at se existir, senão criado_em
    const dataLead = new Date(l.rd_created_at || l.criado_em);
    if (isNaN(dataLead.getTime())) return true; // sem data, inclui
    if (sinceDate && dataLead < sinceDate) return false;
    if (untilDate && dataLead > untilDate) return false;
    return true;
  });

  // Agrupa por origem — tenta derivar da origem real no payload_raw quando utm_source veio vazio
  const porOrigem = leads.reduce((acc: any, l: any) => {
    const o = derivarOrigem(l);
    acc[o] = (acc[o] || 0) + 1;
    return acc;
  }, {});

  // Agrupa por lifecycle/etapa do funil
  const porEtapa = leads.reduce((acc: any, l: any) => {
    const e = l.lifecycle || "Lead";
    acc[e] = (acc[e] || 0) + 1;
    return acc;
  }, {});

  return NextResponse.json({
    total: leads.length,
    totalNaBase: count ?? leads.length,
    leads,
    porOrigem,
    porEtapa,
  });
}

function derivarOrigem(lead: any): string {
  if (lead.origem && lead.origem !== "Direto" && lead.origem !== "") return lead.origem;

  const cf = lead.payload_raw?.custom_fields || {};
  const crmOrigem = (cf["Origem da Oportunidade no CRM (última atualização)"] || "").toLowerCase();
  if (crmOrigem.includes("google")) return "Google Ads";
  if (crmOrigem.includes("meta") || crmOrigem.includes("facebook") || crmOrigem.includes("social pago")) return "Meta Ads";

  const source = (lead.payload_raw?.traffic_source || lead.utm_source || "").toLowerCase();
  if (source.includes("google") || source.includes("cpc")) return "Google Ads";
  if (source.includes("facebook") || source.includes("instagram") || source.includes("meta")) return "Meta Ads";
  if (source.includes("organic")) return "Orgânico";

  return lead.origem || "Direto";
}
