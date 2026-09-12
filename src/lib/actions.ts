"use client";
// Executes one-tap actions attached to notifications / proactive cards.

import { getDB, update, type NotificationAction } from "./db";
import { addDaysISO, isoDate } from "./date";
import { createStudyPlanFor, money, payObligation } from "./tools";

export type ActionOutcome = { ok: boolean; message: string; href?: string };

export function performAction(notificationId: string | null, action: NotificationAction): ActionOutcome {
  const resolve = (label: string) => {
    if (!notificationId) return;
    update((d) => {
      const n = d.notifications.find((x) => x.id === notificationId);
      if (n) {
        n.resolved = label;
        n.read = true;
      }
    });
  };
  switch (action.type) {
    case "payObligation": {
      const o = getDB().obligations.find((x) => x.id === action.obligationId);
      const t = payObligation(action.obligationId);
      if (!t || !o) return { ok: false, message: "Couldn't find that bill" };
      resolve(`Paid · ${money(o.amount)} added to expenses`);
      return { ok: true, message: `${o.title} logged · ${money(o.amount)}` };
    }
    case "snoozeObligation": {
      const until = addDaysISO(isoDate(), action.days);
      update((d) => {
        const o = d.obligations.find((x) => x.id === action.obligationId);
        if (o) o.snoozedUntil = until;
        // Let the "due" reminder fire again after the snooze.
        for (const n of d.notifications) if (n.id === notificationId) n.dedupeKey = `${n.dedupeKey}:snoozed:${until}`;
      });
      resolve(`Snoozed until ${new Date(until + "T00:00").toLocaleDateString("en-US", { weekday: "short" })}`);
      return { ok: true, message: `I'll ask again in ${action.days} day${action.days === 1 ? "" : "s"}` };
    }
    case "createStudyPlan": {
      const plan = createStudyPlanFor(action.examEventId);
      if (!plan) return { ok: false, message: "That exam is too close to plan for" };
      resolve(`Plan created · ${plan.sessions.length} sessions`);
      return { ok: true, message: `${plan.sessions.length} study sessions added to your calendar`, href: "/calendar" };
    }
    case "navigate":
      if (notificationId) update((d) => void d.notifications.forEach((n) => n.id === notificationId && (n.read = true)));
      return { ok: true, message: "", href: action.href };
    case "askAgent":
      if (notificationId) update((d) => void d.notifications.forEach((n) => n.id === notificationId && (n.read = true)));
      return { ok: true, message: "", href: `/agent?prompt=${encodeURIComponent(action.prompt)}` };
    case "dismiss":
      update((d) => void d.notifications.forEach((n) => n.id === notificationId && ((n.dismissed = true), (n.read = true))));
      return { ok: true, message: "" };
  }
}
