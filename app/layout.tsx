import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import { GeneratorProvider } from "@/components/GeneratorProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pathforge — AI roadmaps & career transitions",
  description:
    "Turn any goal into a week-by-week roadmap, or find out exactly how your existing skills transfer into a new field.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <ClerkProvider>
          <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,247,95,0.10),transparent_65%)] blur-2xl" />
            <div className="absolute -bottom-52 right-0 h-[460px] w-[620px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(125,211,252,0.07),transparent_65%)] blur-2xl" />
          </div>

          <GeneratorProvider>
            <SiteHeader />

            <main>{children}</main>

            <footer className="mt-24 border-t border-line/70 py-8">
              <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-mist sm:flex-row sm:px-5 sm:text-left">
                <p>Pathforge — structured plans, honest transitions.</p>
                <p>Plans are AI-generated. Verify resources before you rely on them.</p>
              </div>
            </footer>
          </GeneratorProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
