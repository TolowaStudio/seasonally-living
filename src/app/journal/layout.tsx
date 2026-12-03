import type { Metadata } from "next";
import { getSettings } from "@/lib/sanity";
import { sectionsLive } from "@/lib/sections";

// TS-5000: dark at launch. Pages still render, but stay noindex until Site settings turns the sections on.
export async function generateMetadata(): Promise<Metadata> {
  return sectionsLive(await getSettings()) ? {} : { robots: { index: false, follow: true } };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
