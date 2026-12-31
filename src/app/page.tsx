import { PondScrollExperience } from "@/components/scroll/PondScrollExperience";
import { DisplayModeOverlay } from "@/components/scroll/DisplayModeOverlay";

export default function HomePage() {
  return (
    <main className="relative">
      <PondScrollExperience />
      <DisplayModeOverlay />
    </main>
  );
}
