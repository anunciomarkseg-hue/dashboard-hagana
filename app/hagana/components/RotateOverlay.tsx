"use client";

import { useEffect, useState } from "react";

export default function RotateOverlay() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    function check() {
      const portrait = window.innerHeight > window.innerWidth;
      const mobile = window.innerWidth < 900 && window.innerHeight < 900;
      setShow(portrait && mobile);
    }
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", () => setTimeout(check, 100));
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
    };
  }, []);

  if (!show) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "#060d1f",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        padding: 40,
        textAlign: "center",
      }}
    >
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none" style={{ opacity: 0.75 }}>
        <rect x="14" y="4" width="28" height="48" rx="5" stroke="white" strokeWidth="2.5" />
        <circle cx="28" cy="46" r="2.5" fill="white" />
        <path d="M38 24 L48 14 M48 14 L48 24 M48 14 L38 14" stroke="#3A7BFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 32 L8 42 M8 42 L8 32 M8 42 L18 42" stroke="#3A7BFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div>
        <p style={{ color: "white", fontSize: 20, fontWeight: 700, marginBottom: 12 }}>
          Vire o celular
        </p>
        <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, lineHeight: 1.6, maxWidth: 260 }}>
          O dashboard foi projetado para tela horizontal. Gire o dispositivo para ter a melhor experiência.
        </p>
      </div>
    </div>
  );
}
