"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { mockLogin } from "@/lib/auth";
import { IslandScene } from "@/components/basecamp/three/IslandScene";
import "@/components/landing/landing.css";
import { btnLg, btnPrimary, btnSecondary, kicker } from "@/components/landing/ui";

type Mode = "login" | "signup";

const COPY = {
  login: { title: "Welcome back", sub: "Pick up where you left off — your notes, deadlines and budget are waiting.", cta: "Log in" },
  signup: { title: "Create your account", sub: "One conversation for lectures, deadlines and money. Set up takes a minute.", cta: "Create account" },
} as const;

const input =
  "h-11 w-full rounded-[2px] border border-border bg-surface-container-lowest px-space-md font-body-md text-body-md text-secondary placeholder:text-foreground-muted outline-none transition-[border-color,box-shadow] duration-200 focus:border-primary-container focus:ring-1 focus:ring-primary-container";

export default function LoginClient({ initialMode }: { initialMode: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [entering, setEntering] = useState(false);

  // Designathon build: there is no real auth — every path simply grants access.
  const enter = (e?: FormEvent) => {
    e?.preventDefault();
    if (entering) return;
    setEntering(true);
    mockLogin();
    router.push("/agent");
  };

  const copy = COPY[mode];

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-2">
      {/* Editorial panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface-container-low p-container-padding-desktop lg:flex">
        <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-secondary">
          BaseCamp
        </Link>
        <IslandScene className="-mx-container-padding-desktop h-[min(58vh,520px)]" />
        <div className="flex flex-col gap-space-md">
          <p className="max-w-[24ch] font-headline-md text-headline-md text-secondary">
            One agent in front of your notes, deadlines and budget.
          </p>
          <p className={`text-foreground-muted ${kicker}`}>Study · Finance · Calendar</p>
        </div>
      </aside>

      {/* Form */}
      <main className="flex flex-col px-container-padding-mobile py-space-xl sm:px-container-padding-desktop">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-secondary lg:invisible">
            BaseCamp
          </Link>
          <Link href="/" className="inline-flex items-center gap-space-xs font-label-md text-label-md text-foreground-muted transition-colors hover:text-primary">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Back to home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center gap-space-lg py-space-2xl">
          <div role="tablist" aria-label="Account" className="flex w-fit gap-1 rounded-[2px] border border-border bg-surface-container p-1">
            {(["login", "signup"] as const).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m)}
                  className="relative isolate h-8 px-3.5 font-label-md text-label-md"
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab"
                      className="absolute inset-0 -z-10 rounded-[2px] bg-primary-container shadow-sm"
                      transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }}
                    />
                  )}
                  <span className={active ? "text-surface-container-high" : "text-secondary"}>{m === "login" ? "Log in" : "Sign up"}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-space-sm">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={copy.title}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="font-headline-lg text-headline-lg-mobile text-secondary sm:text-headline-lg"
              >
                {copy.title}
              </motion.h1>
            </AnimatePresence>
            <p className="font-body-md text-body-md text-on-surface-variant">{copy.sub}</p>
          </div>

          {/* Designathon fast lane */}
          <div className="flex flex-col gap-space-md rounded-[2px] border border-border bg-surface-container-low p-space-lg">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-[18px] text-primary-container">bolt</span>
              <span className={`text-secondary ${kicker}`}>Designathon access</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Accounts aren’t wired up for the demo. Skip the form and go straight in as Julian Vance.
            </p>
            <button type="button" onClick={() => enter()} disabled={entering} className={`${btnPrimary} ${btnLg} w-full disabled:opacity-70`}>
              <span className="material-symbols-outlined text-[18px]">login</span>
              {entering ? "Entering…" : "Enter BaseCamp"}
            </button>
          </div>

          <div className="flex items-center gap-space-md" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span className={`text-foreground-muted ${kicker}`}>or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={enter} noValidate className="flex flex-col gap-space-md">
            <AnimatePresence initial={false}>
              {mode === "signup" && (
                <motion.label
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-space-xs overflow-hidden"
                >
                  <span className="font-label-md text-label-md text-secondary">Full name</span>
                  <input className={input} name="name" autoComplete="name" placeholder="Julian Vance" />
                </motion.label>
              )}
            </AnimatePresence>
            <label className="flex flex-col gap-space-xs">
              <span className="font-label-md text-label-md text-secondary">Email</span>
              <input className={input} type="email" name="email" autoComplete="email" placeholder="you@university.edu" />
            </label>
            <label className="flex flex-col gap-space-xs">
              <span className="font-label-md text-label-md text-secondary">Password</span>
              <input className={input} type="password" name="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="••••••••" />
            </label>
            <button type="submit" disabled={entering} className={`${btnSecondary} ${btnLg} mt-space-sm w-full disabled:opacity-70`}>
              {copy.cta}
            </button>
          </form>

          <p className="text-center font-body-sm text-body-sm text-foreground-muted">
            {mode === "login" ? "New to BaseCamp? " : "Already have an account? "}
            <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="font-label-lg text-label-lg text-primary-container underline-offset-4 hover:underline">
              {mode === "login" ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
