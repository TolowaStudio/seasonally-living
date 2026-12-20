// SL-117: draft until the owner approves the copy (src/lib/wellness-gate.ts).
import WellnessArticlePage, { wellnessMetadata } from "@/components/WellnessArticlePage";

export const generateMetadata = () => wellnessMetadata("research");

export default function Page() {
  return <WellnessArticlePage slug="research" />;
}
