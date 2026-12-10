import LinePage, { lineMetadata } from "@/components/LinePage";

// Content: Sanity document "page-fireplaces-electric" (fallback: src/content/pages.ts).
export const revalidate = 60;
export const generateMetadata = () => lineMetadata("/fireplaces/electric");

export default function Page() {
  return <LinePage pageId="/fireplaces/electric" />;
}