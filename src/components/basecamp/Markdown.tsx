"use client";
// Editorial markdown renderer for lecture notes and agent replies (GFM: tables, task lists, strikethrough).

import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";

const base: Components = {
  h1: ({ children }) => <h2 className="font-headline-md text-[24px] leading-8 text-secondary mt-6 first:mt-0 mb-2">{children}</h2>,
  h2: ({ children }) => (
    <h3 className="flex items-center gap-2 font-label-kicker text-label-kicker uppercase text-primary-container mt-6 first:mt-0 mb-2.5 after:content-[''] after:flex-1 after:h-px after:bg-border/70">{children}</h3>
  ),
  h3: ({ children }) => <h4 className="font-headline-sm text-[18px] text-secondary mt-4 mb-1.5">{children}</h4>,
  h4: ({ children }) => <h5 className="font-semibold text-secondary mt-3 mb-1">{children}</h5>,
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children, className }) => <ul className={`my-2 space-y-1.5 ${className?.includes("contains-task-list") ? "pl-0" : "pl-0"}`}>{children}</ul>,
  ol: ({ children }) => <ol className="my-2 space-y-1.5 pl-5 list-decimal marker:text-primary-container marker:font-semibold marker:tabular-nums">{children}</ol>,
  li: ({ children, className }) =>
    className?.includes("task-list-item") ? (
      <li className="flex items-start gap-2 list-none">{children}</li>
    ) : (
      <li className="relative pl-4 [ol_&]:pl-1 before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-1.5 before:h-1.5 before:rounded-[1px] before:bg-primary-container/70 [ol_&]:before:hidden">{children}</li>
    ),
  strong: ({ children }) => <strong className="font-semibold text-on-surface">{children}</strong>,
  em: ({ children }) => <em className="italic text-on-surface-variant">{children}</em>,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className="text-primary-container underline decoration-primary-container/30 underline-offset-2 hover:decoration-primary-container">{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer" className="text-primary-container underline decoration-primary-container/30 underline-offset-2 hover:decoration-primary-container">{children}</a>
    ),
  blockquote: ({ children }) => <blockquote className="my-3 border-l-2 border-primary-container/60 bg-surface-container-low/60 pl-4 pr-3 py-2 italic text-on-surface-variant">{children}</blockquote>,
  code: ({ children, className }) =>
    className ? (
      <code className={`${className} block`}>{children}</code>
    ) : (
      <code className="px-1.5 py-0.5 rounded-[2px] bg-surface-container text-[0.88em] font-mono text-tertiary">{children}</code>
    ),
  pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-[2px] border border-border bg-inverse-surface text-inverse-on-surface p-4 text-[13px] leading-relaxed font-mono">{children}</pre>,
  hr: () => <hr className="my-5 border-border/70" />,
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-[2px] border border-border">
      <table className="w-full text-[13px] border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-surface-container-high/70 text-left">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 font-label-kicker text-label-kicker uppercase text-foreground-muted font-medium border-b border-border">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 border-b border-border/60 tabular-nums">{children}</td>,
  input: ({ checked }) => (
    <span className={`mt-1 w-3.5 h-3.5 shrink-0 rounded-[2px] border flex items-center justify-center ${checked ? "bg-primary-container border-primary-container" : "border-border"}`}>
      {checked && <span className="material-symbols-outlined text-[11px] text-surface-container-high">check</span>}
    </span>
  ),
};

function MarkdownImpl({ children, className = "", compact = false }: { children: string; className?: string; compact?: boolean }) {
  return (
    <div className={`md text-on-surface ${compact ? "text-[14px] leading-[1.65]" : "text-[15px] leading-[1.75]"} ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={base}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

export const Markdown = memo(MarkdownImpl);
