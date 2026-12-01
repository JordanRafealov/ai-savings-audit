import type { Metadata, Viewport } from "next";
import { Bebas_Neue, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "The 60-Second AI Savings Audit",
  description: "Move 4 sliders. See the hours and dollars AI automation could give back to your business, live.",
  openGraph: {
    title: "The 60-Second AI Savings Audit",
    description: "How much is busywork costing you? Move 4 sliders and see your hours and dollars back, live.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07060D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bebas.variable} ${grotesk.variable} ${mono.variable}`}>
      <body>
        <div className="bg-grid" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
