import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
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
            <div className="grid-bg absolute inset-0 opacity-[0.35] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,black,transparent_75%)]" />
            <div className="animate-aurora absolute -top-48 left-1/2 h-[620px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,247,95,0.13),transparent_62%)] blur-2xl" />
            <div className="animate-float-slow absolute top-1/3 -right-40 h-[520px] w-[680px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(125,211,252,0.09),transparent_65%)] blur-2xl" />
            <div className="animate-aurora absolute -bottom-64 -left-32 h-[520px] w-[700px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(179,157,255,0.08),transparent_65%)] blur-2xl [animation-delay:-6s]" />
          </div>

          <GeneratorProvider>
            <SiteHeader />

            <main>{children}</main>

            <footer className="mt-28 border-t border-line/70">
              <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5">
                <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
                  <div className="max-w-sm">
                    <p className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-chalk">
                      <span className="grid h-7 w-7 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-[11px] font-bold text-accent">
                        P
                      </span>
                      Pathforge
                    </p>
                    <p className="mt-3 text-[12.5px] leading-relaxed text-mist">
                      Structured plans, honest transitions. Week-by-week roadmaps and transferable-skill analysis,
                      saved to your account and ready to export.
                    </p>
                  </div>

                  <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 text-[12.5px] text-mist">
                    <Link href="/" className="transition-colors hover:text-chalk">
                      Generate
                    </Link>
                    <Link href="/library" className="transition-colors hover:text-chalk">
                      Library
                    </Link>
                    <Link href="/account" className="transition-colors hover:text-chalk">
                      Account
                    </Link>
                  </nav>
                </div>

                <div className="hairline my-7" />

                <div className="flex flex-col items-center justify-between gap-2 text-center text-[11.5px] text-mist/70 sm:flex-row sm:text-left">
                  <p>© {new Date().getFullYear()} Pathforge. Built for people who ship.</p>
                  <p>Plans are AI-generated. Verify resources before you rely on them.</p>
                </div>
              </div>
            </footer>
          </GeneratorProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
