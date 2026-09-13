"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { btnLg, btnPrimary, btnSecondary, kicker } from "../ui";
import { TourCardBody } from "./TourCard";
import { STOPS } from "./tour";

const IslandCanvas = dynamic(() => import("./IslandCanvas"), { ssr: false, loading: () => null });

/**
 * Reduced-motion / no-WebGL version of the tour: same content, normal document flow.
 * With WebGL it shows one still frame of the island; without, the reference illustration.
 */
export function StaticTour({ webgl }: { webgl: boolean }) {
  return (
    <>
      <section id="tour" className="relative overflow-hidden pt-16">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-4 items-center gap-gutter px-container-padding-mobile py-space-3xl md:grid-cols-8 lg:grid-cols-12 lg:px-container-padding-desktop">
          <div className="col-span-4 flex flex-col gap-space-lg md:col-span-8 lg:col-span-5">
            <p className={`flex items-center gap-space-sm text-foreground-muted ${kicker}`}>
              <span className="h-px w-8 bg-primary-container" aria-hidden />
              AI student assistant · One island
            </p>
            <h1 className="font-display text-display-mobile text-secondary lg:text-display">
              Everything starts at <span className="text-primary-container">BaseCamp.</span>
            </h1>
            <p className="max-w-[48ch] font-body-lg text-body-lg text-on-surface-variant">
              One small island holds your whole semester: a library for learning, a clock tower for time, a vault for money, and a campfire that answers when you ask.
            </p>
            <div className="flex flex-wrap items-center gap-space-md">
              <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg}`}>
                Get started
              </Link>
              <a href="#learn" className={`${btnSecondary} ${btnLg}`}>
                Tour the island
              </a>
            </div>
          </div>
          <div className="relative col-span-4 aspect-[16/10] md:col-span-8 lg:col-span-7">
            {webgl ? (
              <IslandCanvas active lite still />
            ) : (
              <Image
                src="/landing/island-poster.png"
                alt="Illustrated floating island with a library, a clock tower, a vault and a campfire connected by wooden paths"
                fill
                sizes="(min-width: 1024px) 58vw, 100vw"
                className="object-contain"
                preload
              />
            )}
          </div>
        </div>
      </section>

      <section aria-label="The four areas" className="border-t border-border bg-surface-container-low">
        <ol className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-gutter px-container-padding-mobile py-space-3xl md:grid-cols-2 lg:px-container-padding-desktop">
          {STOPS.map((s) => (
            <li key={s.id} id={s.id} className="flex scroll-mt-20 flex-col gap-space-md rounded-[2px] border border-border bg-surface-container-lowest p-space-lg">
              <TourCardBody stop={s} headingLevel="h2" />
            </li>
          ))}
        </ol>
      </section>

      <section id="get-started" aria-labelledby="get-started-heading" className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-space-lg px-container-padding-mobile py-[7rem] text-center lg:px-container-padding-desktop">
          <p className={`text-foreground-muted ${kicker}`}>Ready when you are</p>
          <h2 id="get-started-heading" className="max-w-[18ch] font-display text-display-mobile text-secondary lg:text-display">
            Set up your island <span className="text-primary-container">in a minute.</span>
          </h2>
          <p className="max-w-[44ch] font-body-lg text-body-lg text-on-surface-variant">
            Pick your courses, record your next lecture, and let the campfire handle the rest.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-space-md">
            <Link href="/login?mode=signup" className={`${btnPrimary} ${btnLg}`}>
              Get started
            </Link>
            <Link href="/login" className={`${btnSecondary} ${btnLg}`}>
              Log in
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
