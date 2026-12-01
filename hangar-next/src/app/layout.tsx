import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { CartProvider } from "@/lib/cart";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hangar — Tactile Garment Rail",
  description:
    "Explore structured outerwear and knitwear on an interactive 3D rail, inspect every angle, and build your bag.",
};

export const viewport: Viewport = {
  themeColor: "#d7ddd2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-sage text-wine selection:bg-ember selection:text-sage-pale">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
