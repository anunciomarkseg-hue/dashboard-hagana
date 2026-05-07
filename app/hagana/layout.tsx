import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import RotateOverlay from "./components/RotateOverlay";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Hagana Dashboard",
  description: "Dashboard de marketing Hagana",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${montserrat.variable} h-full`}>
      <body className="min-h-full">
        <RotateOverlay />
        {children}
      </body>
    </html>
  );
}
