"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const CANAL_COR: Record<string, string> = {
  "Organic Search": "#22c55e",
  "Paid Search": "#f5c518",
  "Paid Social": "#3A7BFF",
  "Organic Social": "#a78bfa",
  "Direct": "#6b7280",
  "Email": "#ec4899",
  "Referral": "#14b8a6",
  "Unassigned": "#374151",
  "Display": "#f97316",
  "Cross-network": "#06b6d4",
  "Affiliates": "#84cc16",
};

const CANAL_PT: Record<string, string> = {
  "Organic Search": "Busca Orgânica",
  "Paid Search": "Busca Paga",
  "Paid Social": "Social Pago",
  "Organic Social": "Social Orgânico",
  "Direct": "Direto",
  "Email": "E-mail",
  "Referral": "Referência",
  "Unassigned": "Não atribuído",
  "Display": "Display",
  "Cross-network": "Cross-network",
  "Affiliates": "Afiliados",
};

function fmt(n: number) {
  return n.toLocaleString("pt-BR");
}

function fmtDur(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

function KpiCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p style={{ fontSize: 9, letterSpacing: "0.1em", color: "rgba(255,255,255,0.35)" }} className="uppercase mb-2">{label}</p>
      <p className="text-2xl font-bold leading-tight" style={{ color: color || "#ffffff" }}>{value}</p>
      {sub && <p style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

export default function GoogleAnalytics({ since, until }: { since: string; until: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!since || !until) return;
    setLoading(true);
    setErro(null);
    fetch(`/api/google/analytics?since=${since}&until=${until}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error || d.ga4_error) setErro(JSON.stringify(d.error || d.ga4_error));
        else setData(d);
        setLoading(false);
      })
      .catch((e) => { setErro(String(e)); setLoading(false); });
  }, [since, until]);

  const g = data?.geral;
  const paginas: any[] = data?.paginas || [];
  const canais: any[] = data?.canais || [];
  const dispositivos: any[] = data?.dispositivos || [];
  const totalSessions = canais.reduce((s: number, c: any) => s + c.sessions, 0);

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-5">
        <h2 className="text-xl font-bold text-white">Google Analytics</h2>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>GA4 · Haganá</span>
      </div>

      {erro && (
        <div className="glass rounded-2xl p-4 mb-5" style={{ border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.06)" }}>
          <p className="text-xs font-semibold" style={{ color: "#ef4444" }}>Erro ao carregar Analytics:</p>
          <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.5)", wordBreak: "break-all" }}>{erro}</p>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        <KpiCard label="Sessões" value={loading ? "—" : fmt(g?.sessions || 0)} sub="no período" color="#3A7BFF" />
        <KpiCard label="Usuários" value={loading ? "—" : fmt(g?.users || 0)} sub={loading ? "" : `${fmt(g?.newUsers || 0)} novos`} color="#22c55e" />
        <KpiCard label="Visualizações" value={loading ? "—" : fmt(g?.pageviews || 0)} sub="páginas vistas" color="#ffffff" />
        <KpiCard label="Duração Média" value={loading ? "—" : fmtDur(g?.avgDuration || 0)} sub="por sessão" color="#f5c518" />
      </div>
      <div className="grid grid-cols-4 gap-3 mb-5">
        <KpiCard label="Taxa de Rejeição" value={loading ? "—" : `${(g?.bounceRate || 0).toFixed(1)}%`} sub="" color={(g?.bounceRate || 0) > 60 ? "#ef4444" : "#22c55e"} />
        <KpiCard label="Engajamento" value={loading ? "—" : `${(g?.engagementRate || 0).toFixed(1)}%`} sub="sessões engajadas" color="#a78bfa" />
        <KpiCard label="Sessões Engajadas" value={loading ? "—" : fmt(g?.engagedSessions || 0)} sub="" color="#14b8a6" />
        <KpiCard label="Usuários Novos" value={loading ? "—" : `${g && g.users > 0 ? Math.round(g.newUsers / g.users * 100) : 0}%`} sub="do total de usuários" color="#ec4899" />
      </div>

      {/* Canais + Dispositivos */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        {/* Canais de aquisição */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            <p className="text-sm font-semibold text-white">Canais de Aquisição</p>
          </div>
          {loading ? (
            <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>Carregando...</p>
          ) : canais.length === 0 ? (
            <p style={{ color: "rgba(255,255,255,0.25)", fontSize: 12 }}>Sem dados</p>
          ) : (
            <div className="space-y-2">
              {canais.map((c, i) => {
                const pct = totalSessions > 0 ? (c.sessions / totalSessions * 100) : 0;
                const cor = CANAL_COR[c.canal] || "#6b7280";
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cor }} />
                        <span className="text-xs text-white">{CANAL_PT[c.canal] || c.canal}</span>
                      </div>
                      <span className="text-xs font-semibold" style={{ color: cor }}>{fmt(c.sessions)} sess.</span>
                    </div>
                    <div className="h-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: cor }} />
                    </div>
                    <p style={{ fontSize: 9, color: "rgba(255,255,255,0.25)", marginTop: 2 }}>{pct.toFixed(1)}% · Rejeição {c.bounceRate.toFixed(0)}%</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dispositivos */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <p className="text-sm font-semibold text-white">Dispositivos</p>
          </div>
          {loading ? (
            <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>Carregando...</p>
          ) : dispositivos.length === 0 ? (
            <p style={{ color: "rgba(255,255,255,0.25)", fontSize: 12 }}>Sem dados</p>
          ) : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={140} height={140}>
                <PieChart>
                  <Pie data={dispositivos} dataKey="sessions" nameKey="tipo" innerRadius={40} outerRadius={60} stroke="none">
                    {dispositivos.map((_: any, i: number) => (
                      <Cell key={i} fill={["#3A7BFF", "#22c55e", "#f5c518"][i % 3]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#0c1628", border: "1px solid rgba(58,123,255,0.2)", borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {dispositivos.map((d: any, i: number) => {
                  const total = dispositivos.reduce((s: number, x: any) => s + x.sessions, 0);
                  const pct = total > 0 ? (d.sessions / total * 100).toFixed(1) : "0";
                  const cor = ["#3A7BFF", "#22c55e", "#f5c518"][i % 3];
                  return (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: cor }} />
                        <span className="text-xs text-white">{d.tipo}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold" style={{ color: cor }}>{fmt(d.sessions)}</span>
                        <span className="text-xs ml-1" style={{ color: "rgba(255,255,255,0.3)" }}>{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top Páginas */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="w-2 h-2 rounded-full bg-green-400" />
          <p className="text-sm font-semibold text-white">Top Páginas</p>
        </div>
        {loading ? (
          <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>Carregando...</p>
        ) : paginas.length === 0 ? (
          <p style={{ color: "rgba(255,255,255,0.25)", fontSize: 12 }}>Sem dados</p>
        ) : (
          <table className="w-full" style={{ fontSize: 12 }}>
            <thead>
              <tr style={{ color: "rgba(255,255,255,0.3)", fontSize: 10, letterSpacing: "0.08em", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <th className="text-left pb-2 font-medium uppercase">Página</th>
                <th className="pb-2 text-right font-medium uppercase">Views</th>
                <th className="pb-2 text-right font-medium uppercase">Usuários</th>
                <th className="pb-2 text-right font-medium uppercase">Duração</th>
                <th className="pb-2 text-right font-medium uppercase">Rejeição</th>
              </tr>
            </thead>
            <tbody>
              {paginas.map((p, i) => (
                <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="py-2 pr-4">
                    <p className="text-white text-xs font-medium truncate" style={{ maxWidth: 320 }} title={p.title || p.path}>{p.title || p.path}</p>
                    <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>{p.path}</p>
                  </td>
                  <td className="py-2 text-right font-semibold text-white">{fmt(p.pageviews)}</td>
                  <td className="py-2 text-right" style={{ color: "rgba(255,255,255,0.6)" }}>{fmt(p.users)}</td>
                  <td className="py-2 text-right" style={{ color: "#f5c518" }}>{fmtDur(p.avgDuration)}</td>
                  <td className="py-2 text-right" style={{ color: p.bounceRate > 60 ? "#ef4444" : "#22c55e" }}>{p.bounceRate.toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
