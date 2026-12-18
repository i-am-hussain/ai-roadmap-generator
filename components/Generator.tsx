"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Mode } from "@/lib/types";
import { PREFERENCES, useGenerator } from "./GeneratorProvider";
import ResultView from "./ResultView";
import { AlertIcon, ArrowIcon, SparkIcon, TargetIcon } from "./ui";

const GOAL_SUGGESTIONS = [
  "Become a frontend developer",
  "Data analyst with Python and SQL",
  "Pass the AWS Solutions Architect exam",
  "Product design from scratch",
  "Machine learning engineer",
  "Master motion design",
];

export default function Generator() {
  const {
    mode,
    setMode,
    roadmapForm,
    transitionForm,
    updateRoadmap,
    updateTransition,
    togglePreference,
    loading,
    startedAt,
    error,
    setError,
    result,
    setResult,
    me,
    paywalled,
    status,
    submit,
    loadExample,
  } = useGenerator();
  const resultRef = useRef<HTMLDivElement>(null);

  // Scroll to the result once it arrives, even if the user navigated away
  // while it was generating and has just come back.
  useEffect(() => {
    if (!loading && result) {
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }, [loading, result]);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    void submit();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!loading && isConfigured) void submit();
    }
  }

  const isConfigured = status?.configured ?? true;
  const quota = me?.user ? me.quota : null;

  return (
    <div id="generate" className="scroll-mt-24">
      {status && !isConfigured ? (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] px-4 py-3.5">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="text-[12.5px] leading-relaxed text-amber-100/90">
            <p className="font-semibold">No AI provider configured</p>
            <p className="mt-1 text-amber-100/70">
              Add a provider API key to{" "}
              <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">.env.local</code>, or point the
              app at a local model with{" "}
              <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">AI_PROVIDER=ollama</code>, then
              restart the dev server.
            </p>
          </div>
        </div>
      ) : null}

      {me && !me.user ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent/[0.06] px-4 py-3">
          <p className="text-[12.5px] leading-relaxed text-chalk/90">
            Sign in to generate. Every account gets <strong className="font-semibold text-chalk">3 free plans</strong>.
          </p>
          <Link href="/sign-in?redirect_url=/" className="btn btn-primary text-xs">
            Sign in
          </Link>
        </div>
      ) : null}

      {quota ? (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-mist">
          <span className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                quota.unlimited || quota.remaining > 0 ? "bg-accent" : "bg-amber-300"
              }`}
            />
            {quota.unlimited
              ? "Unlimited plans on your account"
              : `${quota.remaining} of ${quota.limit} free plans left`}
          </span>
          {!quota.unlimited ? (
            <span className="h-1 w-24 overflow-hidden rounded-full bg-white/[0.07]">
              <span
                className="block h-full rounded-full bg-accent/80 transition-[width] duration-500"
                style={{ width: `${Math.round((quota.used / Math.max(1, quota.limit)) * 100)}%` }}
              />
            </span>
          ) : null}
          {status?.label ? (
            <span className="ml-auto hidden items-center gap-1.5 text-mist/70 sm:flex">
              <SparkIcon className="h-3 w-3 text-accent/80" />
              {status.label} · free, no daily cap
            </span>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={onSubmit} onKeyDown={onKeyDown} className="panel overflow-hidden">
        <div className="grid gap-2 border-b border-line/80 bg-black/20 p-3 sm:grid-cols-2">
          <ModeTab
            active={mode === "roadmap"}
            onClick={() => {
              setMode("roadmap");
              setError(null);
            }}
            icon={<SparkIcon className="h-4 w-4" />}
            title="Build a roadmap"
            description="Any skill or role, sequenced week by week"
          />
          <ModeTab
            active={mode === "transition"}
            onClick={() => {
              setMode("transition");
              setError(null);
            }}
            icon={<ArrowIcon className="h-4 w-4" />}
            title="Switch careers"
            description="What carries over, what you must learn"
          />
        </div>

        <div className="p-5 sm:p-7">
          {mode === "roadmap" ? (
            <div className="animate-fade-in space-y-5">
              <div>
                <label className="label" htmlFor="goal">
                  What do you want to become good at?
                </label>
                <input
                  id="goal"
                  className="field"
                  placeholder="e.g. Become a frontend developer, master motion design, pass the AWS SAA exam"
                  value={roadmapForm.goal}
                  maxLength={200}
                  onChange={(event) => updateRoadmap({ goal: event.target.value })}
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 text-[11px] text-mist/60">Ideas:</span>
                  {GOAL_SUGGESTIONS.slice(0, 4).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => updateRoadmap({ goal: suggestion })}
                      className="rounded-full border border-line bg-white/[0.02] px-2.5 py-1 text-[11px] text-mist transition-colors hover:border-accent/35 hover:bg-accent/[0.06] hover:text-chalk"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="level">
                    Starting point
                  </label>
                  <select
                    id="level"
                    className="field"
                    value={roadmapForm.level}
                    onChange={(event) =>
                      updateRoadmap({
                        level: event.target.value as typeof roadmapForm.level,
                      })
                    }
                  >
                    <option value="absolute beginner">Absolute beginner</option>
                    <option value="some basics">I know some basics</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="hours">
                    Hours per week
                  </label>
                  <input
                    id="hours"
                    type="number"
                    min={1}
                    max={60}
                    className="field"
                    value={roadmapForm.hoursPerWeek}
                    onChange={(event) =>
                      updateRoadmap({
                        hoursPerWeek: Number(event.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label" htmlFor="weeks">
                    Weeks available
                  </label>
                  <input
                    id="weeks"
                    type="number"
                    min={2}
                    max={104}
                    className="field"
                    value={roadmapForm.durationWeeks}
                    onChange={(event) =>
                      updateRoadmap({
                        durationWeeks: Number(event.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <span className="label">How do you like to learn?</span>
                <div className="flex flex-wrap gap-2">
                  {PREFERENCES.map((preference) => {
                    const active = roadmapForm.preferences.includes(preference);
                    return (
                      <button
                        key={preference}
                        type="button"
                        onClick={() => togglePreference(preference)}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                          active
                            ? "border-accent/50 bg-accent/15 text-accent"
                            : "border-line bg-white/[0.02] text-mist hover:border-line-strong hover:text-chalk"
                        }`}
                      >
                        {preference}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="background">
                  Anything else we should know?{" "}
                  <span className="font-normal text-mist/70">optional, but makes the plan sharper</span>
                </label>
                <textarea
                  id="background"
                  className="field min-h-[84px] resize-y"
                  placeholder="Your current job, what you have already tried, a deadline, a project you want to build..."
                  value={roadmapForm.background}
                  maxLength={1500}
                  onChange={(event) => updateRoadmap({ background: event.target.value })}
                />
              </div>
            </div>
          ) : (
            <div className="animate-fade-in space-y-5">
              <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                <div>
                  <label className="label" htmlFor="currentRole">
                    Where you are now
                  </label>
                  <input
                    id="currentRole"
                    className="field"
                    placeholder="e.g. Primary school teacher, warehouse supervisor, QA tester"
                    value={transitionForm.currentRole}
                    maxLength={160}
                    onChange={(event) => updateTransition({ currentRole: event.target.value })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="years">
                    Years of experience
                  </label>
                  <input
                    id="years"
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    className="field"
                    value={transitionForm.yearsExperience}
                    onChange={(event) =>
                      updateTransition({
                        yearsExperience: Number(event.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="skills">
                  What can you already do?
                </label>
                <textarea
                  id="skills"
                  className="field min-h-[104px] resize-y"
                  placeholder="List tools, responsibilities, projects, certifications and soft skills. e.g. Excel modelling, stakeholder updates, Python basics, managing a team of 6..."
                  value={transitionForm.currentSkills}
                  maxLength={2500}
                  onChange={(event) => updateTransition({ currentSkills: event.target.value })}
                />
                <p className="mt-1.5 text-[11px] text-mist/70">
                  Be generous here — the analysis is only as good as this list. Soft skills count too.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="targetRole">
                    Where you want to go
                  </label>
                  <input
                    id="targetRole"
                    className="field"
                    placeholder="e.g. Product designer, data analyst, DevOps engineer"
                    value={transitionForm.targetRole}
                    maxLength={160}
                    onChange={(event) => updateTransition({ targetRole: event.target.value })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="targetIndustry">
                    Industry or context <span className="font-normal text-mist/70">optional</span>
                  </label>
                  <input
                    id="targetIndustry"
                    className="field"
                    placeholder="e.g. Fintech, healthcare, a startup"
                    value={transitionForm.targetIndustry}
                    maxLength={160}
                    onChange={(event) => updateTransition({ targetIndustry: event.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="transitionHours">
                    Hours per week you can study
                  </label>
                  <input
                    id="transitionHours"
                    type="number"
                    min={1}
                    max={60}
                    className="field"
                    value={transitionForm.hoursPerWeek}
                    onChange={(event) =>
                      updateTransition({
                        hoursPerWeek: Number(event.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label" htmlFor="timelineMonths">
                    Months you want this to take
                  </label>
                  <input
                    id="timelineMonths"
                    type="number"
                    min={1}
                    max={60}
                    className="field"
                    value={transitionForm.timelineMonths}
                    onChange={(event) =>
                      updateTransition({
                        timelineMonths: Number(event.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="constraints">
                  Constraints <span className="font-normal text-mist/70">optional</span>
                </label>
                <textarea
                  id="constraints"
                  className="field min-h-[72px] resize-y"
                  placeholder="Can't quit your job, no budget for courses, need a visa-eligible role, family commitments..."
                  value={transitionForm.constraints}
                  maxLength={1200}
                  onChange={(event) => updateTransition({ constraints: event.target.value })}
                />
              </div>
            </div>
          )}

          {error ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-400/[0.07] px-4 py-3 text-[12.5px] leading-relaxed text-rose-100">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading || !isConfigured}>
              {loading ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black/80" />
                  Working on your plan…
                </>
              ) : (
                <>
                  {mode === "roadmap" ? <SparkIcon className="h-4 w-4" /> : <TargetIcon className="h-4 w-4" />}
                  {mode === "roadmap" ? "Generate my roadmap" : "Analyse my transition"}
                </>
              )}
            </button>
            <button type="button" className="btn btn-ghost" onClick={loadExample} disabled={loading}>
              Try an example
            </button>
            <p className="text-[11px] text-mist/70">
              {mode === "roadmap"
                ? `${roadmapForm.hoursPerWeek * roadmapForm.durationWeeks || 0}h of planned work`
                : "Honest feasibility read"}
              <span className="mx-1.5 text-mist/40">·</span>
              <kbd className="rounded border border-line bg-white/[0.03] px-1 py-0.5 font-sans text-[10px] text-mist/80">
                Ctrl/⌘ + Enter
              </kbd>{" "}
              to submit
            </p>
          </div>
        </div>
      </form>

      {paywalled ? (
        <div className="panel mt-6 border-amber-400/30 bg-amber-400/[0.05] p-6">
          <p className="text-[15px] font-semibold text-chalk">You have used your 3 free plans</p>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-mist">
            Paid plans are not live yet, so checkout is disabled. Everything you have already generated stays in your
            library and can still be downloaded as a PDF.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href="/account" className="btn btn-primary text-xs">
              See plans
            </Link>
            <Link href="/library" className="btn btn-ghost text-xs">
              Open your library
            </Link>
          </div>
        </div>
      ) : null}

      <div className="mt-8 scroll-mt-24" ref={resultRef}>
        {loading ? <GeneratingState mode={mode} startedAt={startedAt} label={status?.label} /> : null}
        {!loading && result ? (
          <ResultView item={result} onDeleted={() => setResult(null)} onClose={() => setResult(null)} />
        ) : null}
      </div>
    </div>
  );
}

function ModeTab({
  active,
  onClick,
  icon,
  title,
  description,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-200 ${
        active
          ? "border-accent/35 bg-accent/[0.07] shadow-[0_0_0_1px_rgba(201,247,95,0.08),0_18px_40px_-28px_rgba(201,247,95,0.5)]"
          : "border-transparent bg-transparent hover:border-line hover:bg-white/[0.025]"
      }`}
    >
      <span
        className={`flex items-center gap-2.5 text-[13.5px] font-semibold ${active ? "text-accent" : "text-chalk/85"}`}
      >
        <span
          className={`grid h-7 w-7 place-items-center rounded-lg border transition-colors ${
            active
              ? "border-accent/35 bg-accent/10"
              : "border-line bg-white/[0.03] text-mist group-hover:text-chalk"
          }`}
        >
          {icon}
        </span>
        {title}
      </span>
      <span className="mt-1.5 block pl-[38px] text-[11.5px] text-mist">{description}</span>
      {active ? (
        <span className="absolute inset-x-4 bottom-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
      ) : null}
    </button>
  );
}

function GeneratingState({
  mode,
  startedAt,
  label,
}: {
  mode: Mode;
  startedAt: number | null;
  label?: string;
}) {
  const steps =
    mode === "roadmap"
      ? [
          "Reading your goal",
          "Sequencing the phases",
          "Picking high-signal resources",
          "Sizing the weekly load",
        ]
      : [
          "Auditing your existing skills",
          "Mapping what transfers",
          "Finding the real gaps",
          "Building the plan around them",
        ];

  const [seconds, setSeconds] = useState(() =>
    startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0,
  );

  useEffect(() => {
    const clock = window.setInterval(() => {
      setSeconds(
        startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : (current) => current + 1,
      );
    }, 1000);
    return () => window.clearInterval(clock);
  }, [startedAt]);

  const step = Math.min(steps.length - 1, Math.floor(seconds / 4.5));
  const progress = Math.min(92, 12 + step * 22 + seconds * 0.6);

  return (
    <div className="panel animate-fade-in relative overflow-hidden p-8 sm:p-10">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24">
        <div className="animate-scan h-12 w-full bg-gradient-to-b from-transparent via-accent/[0.06] to-transparent" />
      </div>

      <div className="relative mx-auto max-w-md">
        <div className="flex items-center gap-3">
          <span className="relative grid h-10 w-10 place-items-center rounded-full border border-accent/35 bg-accent/10">
            <span className="absolute inset-0 animate-ping rounded-full border border-accent/20" />
            <SparkIcon className="h-4 w-4 text-accent" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-chalk">
              {mode === "roadmap" ? "Designing your roadmap" : "Analysing your transition"}
            </p>
            <p className="text-[11px] text-mist">
              {label ? `${label} · ` : ""}
              Building your plan · {seconds}s{seconds > 60 ? " · complex plans can take a few minutes" : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          {steps.map((text, index) => {
            const state = index < step ? "done" : index === step ? "active" : "pending";
            return (
              <div key={text} className="flex items-center gap-3">
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${
                    state === "done"
                      ? "border-accent/50 bg-accent/20 text-accent"
                      : state === "active"
                        ? "border-accent/40 bg-transparent text-accent"
                        : "border-line text-mist/40"
                  }`}
                >
                  {state === "done" ? "✓" : state === "active" ? "•" : ""}
                </span>
                <span
                  className={`text-[12.5px] ${
                    state === "pending" ? "text-mist/45" : state === "active" ? "text-chalk" : "text-mist"
                  }`}
                >
                  {text}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-accent/70 to-accent transition-[width] duration-1000 ease-out"
            style={{ width: `${progress}%` }}
          >
            <span className="animate-shimmer absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] bg-[length:200%_100%]" />
          </div>
        </div>

        <p className="mt-3 text-[11px] text-mist/60">
          Structured output is validated before it reaches you. Your plan is saved automatically.
        </p>
      </div>
    </div>
  );
}
