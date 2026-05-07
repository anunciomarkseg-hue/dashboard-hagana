"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push("/hagana");
    } else {
      setError("Senha incorreta");
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: "#060d1e", fontFamily: "var(--font-montserrat), Inter, sans-serif" }}
    >
      {/* Orbs */}
      <div className="fixed inset-0 overflow-hidden" style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: "-18%", left: "3%", width: 700, height: 700, background: "radial-gradient(circle, rgba(58,123,255,0.12) 0%, transparent 65%)", borderRadius: "50%" }} />
        <div style={{ position: "absolute", bottom: "-12%", right: "5%", width: 580, height: 580, background: "radial-gradient(circle, rgba(0,85,204,0.09) 0%, transparent 65%)", borderRadius: "50%" }} />
      </div>

      <div className="relative w-full max-w-sm px-6">
        <div className="flex justify-center mb-8">
          <img src="/haganaa-logo.png" className="h-10 object-contain" />
        </div>

        <div
          className="rounded-2xl p-8"
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(58,123,255,0.18)",
            backdropFilter: "blur(20px)",
          }}
        >
          <p className="text-white font-semibold text-lg mb-1">Dashboard</p>
          <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }} className="mb-6">
            Digite a senha para acessar
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Senha"
                autoFocus
                className="w-full px-4 py-3 rounded-xl text-white text-sm outline-none transition-all"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: error ? "1px solid rgba(239,68,68,0.5)" : "1px solid rgba(255,255,255,0.1)",
                  colorScheme: "dark",
                }}
                onFocus={(e) => (e.target.style.border = "1px solid rgba(58,123,255,0.5)")}
                onBlur={(e) =>
                  (e.target.style.border = error
                    ? "1px solid rgba(239,68,68,0.5)"
                    : "1px solid rgba(255,255,255,0.1)")
                }
              />
              {error && (
                <p style={{ color: "#ef4444", fontSize: 12, marginTop: 6 }}>{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !password}
              className="w-full py-3 rounded-xl text-sm font-semibold transition-all"
              style={{
                background: loading || !password ? "rgba(58,123,255,0.3)" : "rgba(58,123,255,0.85)",
                color: loading || !password ? "rgba(255,255,255,0.4)" : "#ffffff",
                cursor: loading || !password ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
