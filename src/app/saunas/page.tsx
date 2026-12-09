// Content: Sanity document "page-saunas" (fallback: src/content/pages.ts).
import LinePage, { lineMetadata } from "@/components/LinePage";

export const generateMetadata = () => lineMetadata("/saunas");

export default function SaunasPage() {
  return <LinePage pageId="/saunas" />;
}