"use client";

import { useEffect, useRef } from "react";
import { useScrollState } from "@/lib/use-active-section";
import { pondStore } from "./pondStore";

export function usePondSection() {
  const { activeSection, progress } = useScrollState();
  const prevSectionRef = useRef(activeSection);

  useEffect(() => {
    pondStore.setMood(activeSection);

    if (prevSectionRef.current !== activeSection) {
      prevSectionRef.current = activeSection;
      if (typeof window !== "undefined") {
        pondStore.ripple(
          window.innerWidth * 0.5,
          window.innerHeight * 0.36,
          0.65,
          "emerald"
        );
      }
    }
  }, [activeSection]);

  return { activeSection, progress };
}
