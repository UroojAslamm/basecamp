"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Recording } from "@/lib/db";
import { getAudio } from "@/lib/audioStore";
import { fmtDuration } from "@/lib/date";
import { Icon } from "../ui";

/** Static waveform from stored peaks, with a played-progress overlay and click-to-seek. */
export function Waveform({ peaks, progress = 0, onSeek, className = "", dim = false, bars }: { peaks: number[]; progress?: number; onSeek?: (p: number) => void; className?: string; dim?: boolean; bars?: number }) {
  const data = bars && bars < peaks.length ? peaks.filter((_, i) => i % Math.ceil(peaks.length / bars) === 0) : peaks;
  return (
    <div
      className={`relative flex items-center gap-[2px] ${onSeek ? "cursor-pointer" : ""} ${className}`}
      onClick={(e) => {
        if (!onSeek) return;
        const r = e.currentTarget.getBoundingClientRect();
        onSeek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
      }}
      role={onSeek ? "slider" : undefined}
      aria-valuenow={onSeek ? Math.round(progress * 100) : undefined}
      aria-label={onSeek ? "Seek" : undefined}
    >
      {data.map((p, i) => {
        const played = i / data.length < progress;
        return (
          <motion.span
            key={i}
            initial={{ scaleY: 0.2 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: i * 0.006, duration: 0.4 }}
            className={`flex-1 rounded-[1px] transition-colors duration-150 ${dim ? "bg-border" : played ? "bg-primary-container" : "bg-[#DAC2B6]"}`}
            style={{ height: `${Math.max(10, p * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

export function RecordingPlayer({ rec }: { rec: Recording }) {
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(rec.durationSec);
  const [rate, setRate] = useState(1);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let u: string | null = null;
    let alive = true;
    if (rec.hasAudio)
      getAudio(rec.id).then((b) => {
        if (b && alive) {
          u = URL.createObjectURL(b);
          setUrl(u);
        }
      });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [rec.id, rec.hasAudio]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  };
  const seek = (p: number) => {
    const a = audio.current;
    if (a && dur) a.currentTime = p * dur;
  };
  const available = rec.hasAudio && !!url;

  return (
    <div className="flex items-center gap-3 rounded-[2px] border border-border bg-surface-container-lowest px-3 py-2.5 shadow-sm">
      <motion.button
        whileTap={{ scale: 0.92 }}
        type="button"
        onClick={toggle}
        disabled={!available}
        aria-label={playing ? "Pause recording" : "Play recording"}
        className="w-9 h-9 shrink-0 rounded-full bg-primary-container text-surface-container-high flex items-center justify-center disabled:bg-surface-container disabled:text-foreground-muted hover:bg-primary transition-colors"
      >
        <Icon name={playing ? "pause" : "play_arrow"} className="text-[20px]" filled />
      </motion.button>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <Waveform peaks={rec.peaks} progress={dur ? t / dur : 0} onSeek={available ? seek : undefined} className="h-8" dim={!available} />
        <div className="flex items-center justify-between text-[11px] text-foreground-muted tabular-nums">
          <span>{available ? fmtDuration(t) : rec.hasAudio ? "Loading audio…" : "Transcript only — audio wasn't stored for this sample"}</span>
          <span>{fmtDuration(dur)}</span>
        </div>
      </div>
      {available && (
        <button
          type="button"
          onClick={() => {
            const next = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
            setRate(next);
            if (audio.current) audio.current.playbackRate = next;
          }}
          className="shrink-0 h-7 px-2 rounded-[2px] border border-border text-[11px] font-semibold text-secondary tabular-nums hover:border-outline"
          aria-label="Playback speed"
        >
          {rate}×
        </button>
      )}
      {url && (
        <audio
          ref={audio}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      )}
    </div>
  );
}
