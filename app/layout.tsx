import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Crypto Price Aggregator | Real-time Multi-Exchange Comparison",
  description: "Compare cryptocurrency prices across Binance, CoinDCX, and CoinSwitch in real-time. Track BTC, ETH, SOL, and more with live WebSocket updates.",
  keywords: ["crypto", "cryptocurrency", "price comparison", "bitcoin", "ethereum", "trading"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased bg-dark-gradient min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
