"use client";

import { useState, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";

const OBJECTIVE_LABEL: Record<string, string> = {
  OUTCOME_TRAFFIC: "Tráfego",
  OUTCOME_LEADS: "Leads",
  OUTCOME_SALES: "Vendas",
  OUTCOME_ENGAGEMENT: "Engajamento",
  OUTCOME_AWARENESS: "Reconhecimento",
  OUTCOME_APP_PROMOTION: "App",
  LINK_CLICKS: "Tráfego",
  CONVERSIONS: "Conversões",
  LEAD_GENERATION: "Leads",
  BRAND_AWARENESS: "Reconhecimento",
  REACH: "Alcance",
  VIDEO_VIEWS: "Visualizações",
};

function VideoCard({ src, thumb }: { src: string; thumb: string | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function handlePlay() {
    setPlaying(true);
    setTimeout(() => videoRef.current?.play(), 50);
  }

  return (
    <div className="relative w-full h-full">
      <video
        ref={videoRef}
        src={src}
        className="w-full h-full object-cover"
        style={{ display: playing ? "block" : "none" }}
        controls
        playsInline
      />
      {!playing && (
        <>
          {thumb ? (
            <img src={thumb} className="w-full h-full object-cover" alt="thumb" />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
              <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>Vídeo</span>
            </div>
          )}
          <button
            onClick={handlePlay}
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.35)" }}
          >
            <div className="flex items-center justify-center w-11 h-11 rounded-full" style={{ background: "rgba(255,255,255,0.92)" }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="#000">
                <polygon points="5,2 16,9 5,16" />
              </svg>
            </div>
          </button>
        </>
      )}
    </div>
  );
}

function CreativePreview({ creative, nome }: { creative: any; nome: string }) {
  if (creative.isVideo && creative.videoSource) {
    return <VideoCard src={creative.videoSource} thumb={creative.thumbnailUrl} />;
  }
  if (creative.thumbnailUrl) {
    return <img src={creative.thumbnailUrl} className="w-full h-full object-cover" alt={nome} />;
  }
  return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
      <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>sem preview</span>
    </div>
  );
}

function CreativeCard({ ad, isTop, melhorCusto }: { ad: any; isTop: boolean; melhorCusto: number }) {
  const tipo = ad.creative.isVideo ? "Vídeo" : "Imagem";
  const custoRes = ad.metrics?.custoRes || 0;
  const custoAlto = melhorCusto > 0 && custoRes > melhorCusto * 2;

  return (
    <div className="glass glass-hover rounded-2xl flex-shrink-0 overflow-hidden transition-all" style={{ width: 196 }}>
      <div className="relative" style={{ height: 196 }}>
        <CreativePreview creative={ad.creative} nome={ad.nome} />
        <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
          {isTop && (
            <span className="px-2 py-0.5 rounded text-xs font-bold" style={{ background: "#f5c518", color: "#000" }}>
              TOP
            </span>
          )}
          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "rgba(0,0,0,0.65)", color: "rgba(255,255,255,0.85)" }}>
            {tipo}
          </span>
          {custoAlto && (
            <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "rgba(239,68,68,0.8)", color: "#fff" }}>
              Custo Alto
            </span>
          )}
        </div>
      </div>

      <div className="p-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <p className="text-xs font-semibold text-white mb-2 truncate" title={ad.nome}>{ad.nome}</p>
        <div className="grid grid-cols-3 gap-1 text-center mb-1.5">
          {[
            { l: "Resultado", v: (ad.metrics?.resultado ?? 0) > 0 ? String(ad.metrics.resultado) : "—" },
            { l: "Alcance", v: (ad.metrics?.reach ?? 0) > 0 ? ad.metrics.reach.toLocaleString("pt-BR") : "—" },
            { l: "Impressões", v: (ad.metrics?.impressoes ?? 0) > 0 ? ad.metrics.impressoes.toLocaleString("pt-BR") : "—" },
          ].map((m) => (
            <div key={m.l} className="rounded-lg p-1.5" style={{ background: "rgba(255,255,255,0.04)" }}>
              <p style={{ fontSize: 8, color: "rgba(255,255,255,0.3)" }} className="uppercase">{m.l}</p>
              <p className="text-xs font-semibold text-white">{m.v}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1 text-center">
          {[
            { l: "Custo/Res.", v: custoRes > 0 ? `R$${custoRes.toFixed(2)}` : "—", color: custoAlto ? "#ef4444" : "#22c55e" },
            { l: "Cliques", v: (ad.metrics?.clicks ?? 0) > 0 ? String(ad.metrics.clicks) : "—", color: "rgba(255,255,255,0.7)" },
            { l: "Gasto", v: (ad.metrics?.spend ?? 0) > 0 ? `R$${ad.metrics.spend.toFixed(2)}` : "—", color: "rgba(255,255,255,0.7)" },
          ].map((m) => (
            <div key={m.l} className="rounded-lg p-1.5" style={{ background: "rgba(255,255,255,0.04)" }}>
              <p style={{ fontSize: 8, color: "rgba(255,255,255,0.3)" }} className="uppercase">{m.l}</p>
              <p className="text-xs font-semibold" style={{ color: m.color }}>{m.v}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Criativos({ metaData }: { metaData: any }) {
  const allAds: any[] = metaData?.ads || [];

  if (allAds.length === 0) {
    return (
      <div>
        <div className="flex items-baseline gap-3 mb-5">
          <h2 className="text-xl font-bold text-white">Criativos</h2>
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>Meta Ads</span>
        </div>
        <div className="glass rounded-2xl p-8 text-center">
          <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 14 }}>Nenhum criativo com dados no período selecionado</p>
        </div>
      </div>
    );
  }

  // Ad com melhor custo/resultado (para referência de badge Custo Alto)
  const melhorCusto = allAds.reduce((best: number, ad: any) => {
    const c = ad.metrics?.custoRes || 0;
    return c > 0 && (best === 0 || c < best) ? c : best;
  }, 0);

  // Ad TOP global (maior resultado)
  const topAdId = allAds.reduce((topId: string | null, ad: any) => {
    const r = ad.metrics?.resultado ?? 0;
    const topR = allAds.find((a: any) => a.id === topId)?.metrics?.resultado ?? 0;
    return r > topR ? ad.id : topId;
  }, null);

  // Agrupa: campanha → conjunto → ads (dedup por thumbnail, top 3)
  const campanhas: Record<string, { objective: string; conjuntos: Record<string, any[]> }> = {};

  for (const ad of allAds) {
    const campNome = ad.campanhaNome || "Sem campanha";
    const campObj = ad.campanhaObjective || "";
    const conjNome = ad.adsetNome || "Sem conjunto";

    if (!campanhas[campNome]) campanhas[campNome] = { objective: campObj, conjuntos: {} };
    if (!campanhas[campNome].conjuntos[conjNome]) campanhas[campNome].conjuntos[conjNome] = [];
    campanhas[campNome].conjuntos[conjNome].push(ad);
  }

  // Para cada conjunto: dedup por thumbnail, sort por resultado, top 3
  function processConjunto(ads: any[]) {
    const seen = new Set<string>();
    return ads
      .sort((a, b) => (b.metrics?.resultado ?? 0) - (a.metrics?.resultado ?? 0))
      .filter((ad) => {
        const key = ad.creative?.thumbnailUrl || ad.id;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 3);
  }

  // Dados para o gráfico (top 6 por resultado)
  const comparativo = allAds
    .filter((ad) => (ad.metrics?.resultado ?? 0) > 0)
    .slice(0, 6)
    .map((ad) => ({
      nome: ad.nome.length > 12 ? ad.nome.slice(0, 12) + "…" : ad.nome,
      resultados: ad.metrics.resultado,
      custo: Number((ad.metrics.custoRes || 0).toFixed(2)),
    }));

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-5">
        <h2 className="text-xl font-bold text-white">Criativos</h2>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>Top 3 por conjunto · Meta Ads</span>
      </div>

      {/* Gráfico comparativo */}
      {comparativo.length > 0 && (
        <div className="glass rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-yellow-400" />
            <p className="text-sm font-semibold text-white">Comparativo — Resultados vs Custo por Resultado</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={comparativo} margin={{ left: -10 }}>
              <XAxis dataKey="nome" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
              <Tooltip contentStyle={{ background: "#0c1628", border: "1px solid rgba(58,123,255,0.2)", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Legend wrapperStyle={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }} />
              <Bar yAxisId="left" dataKey="resultados" name="Resultados" fill="#22c55e" radius={[4, 4, 0, 0]} activeBar={{ fill: "#22c55e", stroke: "rgba(255,255,255,0.18)", strokeWidth: 1.5 }} />
              <Bar yAxisId="right" dataKey="custo" name="Custo/Res. (R$)" fill="#f5c518" radius={[4, 4, 0, 0]} activeBar={{ fill: "#f5c518", stroke: "rgba(255,255,255,0.18)", strokeWidth: 1.5 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Campanhas → Conjuntos → Top 3 */}
      {Object.entries(campanhas).map(([campNome, campData]) => {
        const label = OBJECTIVE_LABEL[campData.objective] || campData.objective || "";
        return (
          <div key={campNome} className="mb-8">
            {/* Header campanha */}
            <div className="flex items-center gap-2 mb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", paddingBottom: 10 }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#3a7bff", flexShrink: 0 }} />
              <p className="text-sm font-bold text-white">{campNome}</p>
              {label && (
                <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "rgba(58,123,255,0.15)", color: "#7aaeff" }}>
                  {label}
                </span>
              )}
            </div>

            {/* Conjuntos */}
            {Object.entries(campData.conjuntos).map(([conjNome, conjAds]) => {
              const top3 = processConjunto(conjAds);
              if (top3.length === 0) return null;
              return (
                <div key={conjNome} className="mb-5 ml-3">
                  <p className="text-xs font-semibold mb-3" style={{ color: "rgba(255,255,255,0.45)" }}>
                    {conjNome}
                  </p>
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {top3.map((ad) => (
                      <CreativeCard
                        key={ad.id}
                        ad={ad}
                        isTop={ad.id === topAdId}
                        melhorCusto={melhorCusto}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
