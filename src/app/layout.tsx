import type { Metadata } from "next";
import { Caveat, Instrument_Sans } from "next/font/google";
import "./globals.css";
import Snow from "@/components/Snow";
import EasterEggs from "@/components/EasterEggs";

const caveat = Caveat({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-caveat" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata: Metadata = {
  title: "Super Secret Santa",
  description: "Le tirage au sort du père Noël secret, avec des énigmes.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${caveat.variable} ${instrument.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <Snow />
        <EasterEggs />
      </body>
    </html>
  );
}
