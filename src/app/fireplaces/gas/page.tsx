import LinePage, { lineMetadata } from "@/components/LinePage";

// Content: Sanity document "page-fireplaces-gas" (fallback: src/content/pages.ts).
export const revalidate = 60;
export const generateMetadata = () => lineMetadata("/fireplaces/gas");

export default function Page() {
  return <LinePage pageId="/fireplaces/gas" />;
}