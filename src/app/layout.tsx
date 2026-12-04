import type { Metadata, Viewport } from "next";
import { Syne, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/ui/Cursor";

const syne = Syne({ subsets: ["latin"], variable: "--font-syne", weight: ["500", "600", "700", "800"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "G Priyadharsan — Full Stack Developer",
  description:
    "Portfolio of G Priyadharsan, a full stack developer from Chennai building developer tools, real-time apps and AI agents.",
};

export const viewport: Viewport = {
  themeColor: "#07080f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${syne.variable} ${manrope.variable} ${jetbrains.variable} antialiased`}>
        <div className="aurora" aria-hidden />
        <div className="grain" aria-hidden />
        <SmoothScroll>
          <Cursor />
          <Navbar />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
