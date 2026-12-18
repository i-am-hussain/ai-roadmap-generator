import type { Metadata } from "next";
import Library from "@/components/Library";

export const metadata: Metadata = {
  title: "Library — Pathforge",
  description: "Your saved roadmaps, transitions and progress.",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-12">
      <div className="mb-8">
        <p className="eyebrow">Your account</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[34px]">
          Your <span className="heading-serif text-accent">library</span>
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-mist">
          Every plan you generate is saved to your account with its task progress, so it is here on any device you sign
          in from. Open a plan to tick tasks off or download it as a PDF.
        </p>
      </div>
      <Library />
    </div>
  );
}
