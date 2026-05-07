"use client";

import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";

function CreativePreview({ creative, nome }: { creative: any; nome: string }) {
  const [playing, setPlaying] = useState(false);

  if (creative.isVideo) {
    if (creative.videoSource && playing) {
      return (
        <video
          src={creative.videoSource}
          className="w-full h-full object-cover"
          autoPlay
          muted
          controls
        />
      );
    }
    return (
      <div className="relative w-full h-full">
        {creative.thumbnailUrl ? (
          <img src={creative.thumbnailUrl} className="w-full h-full object-cover" alt={nome} />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
            <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>Vídeo</span>
          </div>
        )}
        {creative.videoSource && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.3)" }}
          >
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.9)" }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="#000">
                <polygon points="4,2 14,8 4,14" />
              </svg>
            </div>
          </button>
        )}
      </div>
    );
  }

  const imgSrc = creative.imageUrl || creative.thumbnailUrl;
  if (imgSrc) {
    return <img src={imgSrc} className="w-full h-full object-cover" alt={nome} />;
  }

  return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
      <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>sem preview</span>
    </div>
  );
}

export default function Criativos({ metaData }: { metaData: any }) {
  const ads: any[] = metaData?.ads || [];

  if (ads.length === 0) {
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

  // Agrupa por conjunto de anúncios
  const conjuntos = ads.reduce((acc: Record<string, any[]>, ad: any) => {
    const key = ad.adsetNome || "Sem conjunto";
    if (!acc[key]) acc[key] = [];
    acc[key].push(ad);
    return acc;
  }, {});

  // Dados para o gráfico comparativo (top 8)
  const comparativo = ads.slice(0, 8).map((ad: any) => ({
    nome: ad.nome.length > 14 ? ad.nome.slice(0, 14) + "…" : ad.nome,
    resultados: ad.metrics?.resultado || 0,
    custo: Number((ad.metrics?.custoRes || 0).toFixed(2)),
  }));

  const melhorCustoRes = ads[0]?.metrics?.custoRes || 0;

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-5">
        <h2 className="text-xl font-bold text-white">Criativos</h2>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>Criativos ativos · Meta Ads</span>
      </div>

      {/* Gráfico comparativo */}
      {comparativo.length > 0 && (
        <div className="glass rounded-2xl p-5 mb-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-yellow-400" />
            <p className="text-sm font-semibold text-white">Comparativo — Resultados vs Custo por Resultado</p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={comparativo} margin={{ left: -10 }}>
              <XAxis dataKey="nome" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
              <Tooltip contentStyle={{ background: "#0c1628", border: "1px solid rgba(58,123,255,0.2)", borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }} />
              <Bar yAxisId="left" dataKey="resultados" name="Resultados" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="right" dataKey="custo" name="Custo/Res. (R$)" fill="#f5c518" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Cards por conjunto */}
      {Object.entries(conjuntos).map(([nomeConjunto, adsConjunto]) => (
        <div key={nomeConjunto} className="mb-6">
          <p className="text-sm font-semibold text-white mb-3">{nomeConjunto}</p>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {(adsConjunto as any[]).map((ad: any) => {
              const tipo = ad.creative.isVideo ? "Vídeo" : "Estático";
              const custoRes = ad.metrics?.custoRes || 0;
              const custoAlto = melhorCustoRes > 0 && custoRes > melhorCustoRes * 2;

              return (
                <div
                  key={ad.id}
                  className="glass glass-hover rounded-2xl flex-shrink-0 overflow-hidden cursor-pointer transition-all"
                  style={{ width: 200 }}
                >
                  {/* Preview */}
                  <div className="relative" style={{ height: 200 }}>
                    <CreativePreview creative={ad.creative} nome={ad.nome} />
                    <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                      {ad.top && (
                        <span className="px-2 py-0.5 rounded text-xs font-bold" style={{ background: "#22c55e", color: "#000" }}>TOP</span>
                      )}
                      <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "rgba(0,0,0,0.7)", color: "rgba(255,255,255,0.8)" }}>{tipo}</span>
                      {custoAlto && (
                        <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "rgba(239,68,68,0.8)", color: "#fff" }}>Custo Alto</span>
                      )}
                    </div>
                  </div>

                  {/* Métricas */}
                  <div className="p-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                    <p className="text-xs font-semibold text-white mb-2 truncate" title={ad.nome}>{ad.nome}</p>
                    <div className="grid grid-cols-3 gap-1.5 text-center mb-2">
                      {[
                        { l: "Alcance", v: (ad.metrics?.reach ?? 0) > 0 ? ad.metrics.reach.toLocaleString("pt-BR") : "—" },
                        { l: "Impressões", v: (ad.metrics?.impressoes ?? 0) > 0 ? ad.metrics.impressoes.toLocaleString("pt-BR") : "—" },
                        { l: "Resultado", v: (ad.metrics?.resultado ?? 0) > 0 ? String(ad.metrics.resultado) : "—" },
                      ].map((m) => (
                        <div key={m.l} className="rounded-lg p-1.5" style={{ background: "rgba(255,255,255,0.04)" }}>
                          <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }} className="uppercase">{m.l}</p>
                          <p className="text-xs font-semibold text-white">{m.v}</p>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      {[
                        {
                          l: "Custo/Res.",
                          v: custoRes > 0 ? `R$${custoRes.toFixed(2)}` : "—",
                          color: custoAlto ? "#ef4444" : "#22c55e",
                        },
                        {
                          l: "Cliques",
                          v: (ad.metrics?.clicks ?? 0) > 0 ? String(ad.metrics.clicks) : "—",
                          color: "rgba(255,255,255,0.7)",
                        },
                        {
                          l: "Gasto",
                          v: (ad.metrics?.spend ?? 0) > 0 ? `R$${ad.metrics.spend.toFixed(2)}` : "—",
                          color: "rgba(255,255,255,0.7)",
                        },
                      ].map((m) => (
                        <div key={m.l} className="rounded-lg p-1.5" style={{ background: "rgba(255,255,255,0.04)" }}>
                          <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }} className="uppercase">{m.l}</p>
                          <p className="text-xs font-semibold" style={{ color: m.color }}>{m.v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
