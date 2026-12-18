import Link from "next/link";
import Generator from "@/components/Generator";
import { ArrowIcon, CheckIcon, ClockIcon, SparkIcon, TargetIcon } from "@/components/ui";

const STATS = [
  { value: "3–6", label: "phases per plan" },
  { value: "Week", label: "sized tasks and hours" },
  { value: "2", label: "modes: roadmap & transition" },
  { value: "PDF", label: "plus Markdown export" },
];

const STEPS = [
  {
    n: "01",
    title: "Describe the move",
    body: "Name the goal — or your current role and target role. Add your weekly hours so the plan fits your real week.",
  },
  {
    n: "02",
    title: "The AI builds a validated plan",
    body: "Structured output is checked against a strict schema, repaired if needed, and saved to your account.",
  },
  {
    n: "03",
    title: "Follow it week by week",
    body: "Tick tasks off as you go. Progress is saved, and you can export the whole plan as a PDF or Markdown file.",
  },
];

const CAPABILITIES = [
  {
    title: "Week-by-week planning",
    body: "Every phase has objectives, sized tasks, resources, a build and an objective checkpoint — not just a list of courses.",
    icon: <ClockIcon className="h-4 w-4" />,
  },
  {
    title: "Honest skill transfer",
    body: "Your existing skills are classified as direct, strong or partial transfers, with exactly where each one helps in the new field.",
    icon: <ArrowIcon className="h-4 w-4" />,
  },
  {
    title: "Gap-first roadmaps",
    body: "Transition plans spend your hours closing the gaps that actually block hiring, instead of re-teaching what you already know.",
    icon: <TargetIcon className="h-4 w-4" />,
  },
  {
    title: "Proof, not vibes",
    body: "Each phase ends with a shipped artifact, a clear checkpoint and observable milestones with real proof.",
    icon: <SparkIcon className="h-4 w-4" />,
  },
  {
    title: "Progress that sticks",
    body: "Task checkboxes save to your account automatically. Open any plan from your library on any device.",
    icon: <CheckIcon className="h-4 w-4" />,
  },
  {
    title: "Fast and reliable AI",
    body: "Repeated requests return instantly from cache, and generation fails over to another configured provider when one is busy.",
    icon: <SparkIcon className="h-4 w-4" />,
  },
];

const PREVIEW_PHASES = [
  { title: "SQL foundations", weeks: "Weeks 1–3", state: "done" },
  { title: "Python analysis workflow", weeks: "Weeks 4–6", state: "active" },
  { title: "Dashboard portfolio", weeks: "Weeks 7–9", state: "next" },
  { title: "Capstone & job search", weeks: "Weeks 10–12", state: "next" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-5 sm:pt-20 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.06] px-3 py-1.5 text-[11px] font-semibold text-chalk">
                <span className="animate-pulse-soft h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_3px_rgba(201,247,95,0.5)]" />
                Two modes · one clear path
              </div>

              <h1 className="mt-6 text-balance text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-[4.1rem]">
                Your next move,
                <br />
                <span className="heading-serif text-gradient">mapped to the week.</span>
              </h1>

              <p className="mt-6 max-w-xl text-pretty text-[15px] leading-relaxed text-mist sm:text-[16.5px]">
                Turn any goal into a sequenced roadmap you can start tonight. Or tell Pathforge what you already know
                and where you want to be — it shows you what carries over, what gaps stand in the way, and how to close
                them.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="#generate" className="btn btn-primary btn-lg">
                  <SparkIcon className="h-4 w-4" />
                  Build my roadmap
                </Link>
                <Link href="#how" className="btn btn-ghost btn-lg">
                  How it works
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </div>

              <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mist">
                <li className="flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-accent" />
                  3 free plans per account
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-accent" />
                  Structured, week-by-week tasks
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-accent" />
                  Saved library · PDF export
                </li>
              </ul>
            </div>

            {/* Decorative plan preview */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden>
              <div className="pointer-events-none absolute -inset-8 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,rgba(201,247,95,0.14),transparent_68%)] blur-2xl" />

              <div className="animate-float relative">
                <div className="panel overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line/80 px-5 py-4">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                        Learning roadmap
                      </p>
                      <p className="mt-1 text-[14px] font-semibold tracking-tight text-chalk">
                        Data analyst in 12 weeks
                      </p>
                    </div>
                    <div className="grid h-12 w-12 place-items-center rounded-full border border-accent/30 bg-accent/[0.08] text-[12px] font-semibold tabular-nums text-accent">
                      25%
                    </div>
                  </div>

                  <div className="space-y-2 p-4">
                    {PREVIEW_PHASES.map((phase, index) => (
                      <div
                        key={phase.title}
                        className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 ${
                          phase.state === "active"
                            ? "border-accent/30 bg-accent/[0.06]"
                            : "border-line/70 bg-black/20"
                        }`}
                      >
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-[10px] font-semibold ${
                            phase.state === "done"
                              ? "border-accent/50 bg-accent/15 text-accent"
                              : phase.state === "active"
                                ? "border-accent/40 bg-transparent text-accent"
                                : "border-line text-mist/60"
                          }`}
                        >
                          {phase.state === "done" ? <CheckIcon className="h-3.5 w-3.5" /> : `0${index + 1}`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium text-chalk/90">{phase.title}</p>
                          <p className="text-[10.5px] text-mist/70">{phase.weeks}</p>
                        </div>
                        {phase.state === "active" ? (
                          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.07]">
                            <span className="block h-full w-2/5 rounded-full bg-accent/80" />
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-line/80 px-5 py-3.5 text-[10.5px] text-mist/70">
                    <span className="chip">8 h / week</span>
                    <span className="chip">12 weeks</span>
                    <span className="chip">4 phases</span>
                    <span className="chip !border-accent/25 !text-accent">PDF ready</span>
                  </div>
                </div>

                <div className="animate-float-slow absolute -bottom-7 -left-4 hidden rounded-2xl border border-line bg-surface/90 px-4 py-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur sm:block [animation-delay:1.2s]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mist">
                    Validated output
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-chalk">
                    <CheckIcon className="h-3.5 w-3.5 text-accent" />
                    Schema-checked · saved
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-5">
        <div className="panel grid grid-cols-2 divide-line/70 overflow-hidden sm:grid-cols-4 sm:divide-x">
          {STATS.map((stat) => (
            <div key={stat.label} className="px-5 py-5 text-center sm:py-6">
              <p className="text-2xl font-semibold tracking-tight text-chalk sm:text-[28px]">{stat.value}</p>
              <p className="mt-1 text-[11.5px] text-mist">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-5 sm:pt-20">
        <div className="mb-6 text-center">
          <p className="eyebrow justify-center">Start here</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[32px]">
            Tell us where you are going
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-mist">
            Pick a mode, fill in the short form, and get a complete plan saved to your account.
          </p>
        </div>

        <Generator />
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-20 sm:px-5">
        <div className="mb-8 max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[32px]">
            From a sentence to a plan you can follow
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n} className="panel panel-hover p-6">
              <span className="heading-serif text-3xl text-accent">{step.n}</span>
              <h3 className="mt-3 text-[16px] font-semibold tracking-tight text-chalk">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-mist">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-5">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow">Why Pathforge</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[32px]">
              Built to be useful, not just impressive
            </h2>
          </div>
          <Link href="#generate" className="btn btn-ghost text-xs">
            Try it free
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((capability, index) => (
            <div key={capability.title} className="panel panel-hover group p-5">
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/25 bg-accent/[0.08] text-accent transition-colors group-hover:bg-accent/15">
                  {capability.icon}
                </span>
                <span className="text-[11px] font-semibold tabular-nums text-mist/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 text-[14.5px] font-semibold tracking-tight text-chalk">{capability.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist">{capability.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-5">
        <div className="panel-glow relative overflow-hidden p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-accent/[0.12] blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="eyebrow">Try it now</p>
              <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-[34px]">
                Start with a goal.
                <span className="heading-serif text-accent"> Leave with a plan.</span>
              </h2>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-mist">
                Sign in to generate. Every account gets 3 free plans, shared across both modes. Your plans stay in your
                library with task progress, and you can export them any time.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href="#generate" className="btn btn-primary">
                  <SparkIcon className="h-4 w-4" />
                  Generate a plan
                </Link>
                <Link href="/library" className="btn btn-ghost">
                  Open library
                </Link>
              </div>
            </div>

            <ul className="space-y-2.5">
              {[
                "Week-by-week phases with concrete deliverables",
                "Transfer audit for career switchers",
                "Progress saved to your account",
                "Download as PDF or Markdown",
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-center gap-3 rounded-xl border border-line/80 bg-black/25 px-4 py-3 text-[13px] text-chalk/90"
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-accent/35 bg-accent/10 text-accent">
                    <CheckIcon className="h-3 w-3" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
