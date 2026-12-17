// SL-117: draft until the owner approves the copy (src/lib/wellness-gate.ts).
import WellnessArticlePage, { wellnessMetadata } from "@/components/WellnessArticlePage";

export const generateMetadata = () => wellnessMetadata("infrared-vs-red-light");

export default function Page() {
  return <WellnessArticlePage slug="infrared-vs-red-light" />;
}
