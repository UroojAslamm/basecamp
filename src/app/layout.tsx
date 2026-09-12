import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BaseCamp",
  description: "BaseCamp Study Management",
};

import AuthInit from "@/components/basecamp/AuthInit";
import { AppProviders } from "@/components/basecamp/AppProviders";
import { Header } from "@/components/basecamp/Header";
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" rel="stylesheet" />
      </head>
      <body className="min-h-full bg-background font-body-md text-on-surface antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <AppProviders>
          <AuthInit />
          <Header />
          <div id="main-content" className="min-h-[calc(100vh-4rem)]">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
