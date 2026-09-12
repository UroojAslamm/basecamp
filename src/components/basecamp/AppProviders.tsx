"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "./Toast";
import { ShellProvider } from "./shell/ShellProvider";
import { RecorderProvider } from "./recorder/RecorderProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ShellProvider>
          <RecorderProvider>{children}</RecorderProvider>
        </ShellProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
