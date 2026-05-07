"use client";

export default function RotateOverlay() {
  return (
    <div
      className="rotate-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "#060d1f",
        display: "none",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        padding: 32,
        textAlign: "center",
      }}
    >
      <svg
        width="52"
        height="52"
        viewBox="0 0 52 52"
        fill="none"
        style={{ opacity: 0.7 }}
      >
        <rect x="13" y="4" width="26" height="44" rx="4" stroke="white" strokeWidth="2.5" />
        <circle cx="26" cy="43" r="2" fill="white" />
        <path d="M36 22 L44 14 M44 14 L44 22 M44 14 L36 14" stroke="#3A7BFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 30 L0 38 M0 38 L0 30 M0 38 L8 38" stroke="#3A7BFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p style={{ color: "white", fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>
        Vire o celular
      </p>
      <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 13, lineHeight: 1.6, maxWidth: 240 }}>
        O dashboard foi projetado para tela horizontal. Gire o dispositivo para a melhor experiência.
      </p>
      <style>{`
        @media screen and (max-width: 900px) and (orientation: portrait) {
          .rotate-overlay { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
