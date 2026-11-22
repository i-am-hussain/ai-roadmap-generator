"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/", label: "Generate" },
  { href: "/library", label: "Library" },
  { href: "/account", label: "Account" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && headerRef.current && !headerRef.current.contains(target)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-line/80 bg-ink/70 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-accent/30 bg-accent/10">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M5 19V7.5L12 4l7 3.5V19"
                stroke="var(--color-accent)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M9 19v-5h6v5" stroke="var(--color-accent)" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight">Pathforge</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-mist transition-colors hover:bg-white/5 hover:text-chalk"
            >
              {link.label}
            </Link>
          ))}
          <Suspense
            fallback={<span className="ml-2 h-7 w-7 rounded-full border border-line bg-white/[0.03]" aria-hidden />}
          >
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className="ml-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-[12px] font-semibold text-accent transition-colors hover:bg-accent/15"
              >
                Sign in
              </Link>
            </Show>
            <Show when="signed-in">
              <span className="ml-2 flex items-center">
                <UserButton />
              </span>
            </Show>
          </Suspense>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls="site-mobile-nav"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-white/[0.03] text-chalk transition-colors hover:border-line-strong hover:bg-white/[0.06] md:hidden"
        >
          <span className="relative block h-4 w-5" aria-hidden>
            <span
              className={`absolute left-0 block h-[1.5px] w-5 rounded-full bg-current transition-all duration-200 ${
                open ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 top-1/2 block h-[1.5px] w-5 -translate-y-1/2 rounded-full bg-current transition-opacity duration-200 ${
                open ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`absolute left-0 block h-[1.5px] w-5 rounded-full bg-current transition-all duration-200 ${
                open ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"
              }`}
            />
          </span>
        </button>
      </div>

      {open ? (
        <div
          className="absolute inset-x-0 top-full h-[100dvh] bg-black/40 md:hidden"
          aria-hidden
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div
        id="site-mobile-nav"
        hidden={!open}
        className="animate-fade-in absolute inset-x-0 top-full border-b border-line bg-surface/95 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl md:hidden"
      >
        <nav aria-label="Mobile" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-5">
          {LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active ? "bg-white/[0.06] text-chalk" : "text-mist hover:bg-white/5 hover:text-chalk"
                }`}
              >
                {link.label}
                {active ? <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden /> : null}
              </Link>
            );
          })}

          <div className="mt-2 border-t border-line/70 pt-3">
            <Suspense
              fallback={<div className="h-9 w-full rounded-lg border border-line bg-white/[0.03]" aria-hidden />}
            >
              <Show when="signed-out">
                <Link
                  href="/sign-in"
                  onClick={() => setOpen(false)}
                  className="btn btn-primary w-full text-sm"
                >
                  Sign in
                </Link>
              </Show>
              <Show when="signed-in">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white/[0.02] px-3 py-2.5">
                  <span className="text-xs text-mist">Signed in</span>
                  <UserButton />
                </div>
              </Show>
            </Suspense>
          </div>
        </nav>
      </div>
    </header>
  );
}
