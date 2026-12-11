import LinePage, { lineMetadata } from "@/components/LinePage";
import HearthSuppliesVentingPromo from "@/components/HearthSuppliesVentingPromo";

// Content: Sanity document "page-hearth-supplies" (fallback: src/content/pages.ts).
export const revalidate = 60;
export const generateMetadata = () => lineMetadata("/hearth-supplies");

export default function Page() {
  return <LinePage pageId="/hearth-supplies" afterHero={<HearthSuppliesVentingPromo />} />;
}
