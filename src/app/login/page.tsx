import type { Metadata } from "next";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "Log in — BaseCamp",
  description: "Log in or create a BaseCamp account.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { mode } = await searchParams;
  return <LoginClient initialMode={mode === "signup" ? "signup" : "login"} />;
}
