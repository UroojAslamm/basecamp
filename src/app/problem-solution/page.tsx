import type { Metadata } from "next";
import { ProblemSolution } from "@/components/landing/ProblemSolution";

export const metadata: Metadata = {
  title: "Problem & Solution — BaseCamp",
  description:
    "The problem BaseCamp addresses, the research behind it, the solution, and why it matters for students juggling notes, deadlines, and money across disconnected apps.",
};

export default function ProblemSolutionPage() {
  return <ProblemSolution />;
}
