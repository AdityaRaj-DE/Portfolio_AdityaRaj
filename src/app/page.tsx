import { SeamLine } from "@/components/ui/SeamLine";
import { Intro } from "@/components/sections/Intro";
import { WhatIWorkOn } from "@/components/sections/WhatIWorkOn";
import { Projects } from "@/components/sections/Projects";
import { Contact } from "@/components/sections/Contact";

export default function HomePage() {
  return (
    <div className="relative">
      <SeamLine />
      <main>
        <Intro />
        <WhatIWorkOn />
        <Projects />
        <Contact />
      </main>
    </div>
  );
}
