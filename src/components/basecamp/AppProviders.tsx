"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "./Toast";
import { ShellProvider } from "./shell/ShellProvider";
import { RecorderProvider } from "./recorder/RecorderProvider";
import { IslandHost } from "@/components/landing/island/IslandHost";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ShellProvider>
          <RecorderProvider>
            {children}
            {/* Single shared island canvas, moved into whichever page shows the island. */}
            <IslandHost />
          </RecorderProvider>
        </ShellProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
