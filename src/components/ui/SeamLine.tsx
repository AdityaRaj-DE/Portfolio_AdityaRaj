"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function SeamLine() {
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || !trackRef.current || !fillRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        fillRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: trackRef.current,
            start: "top 18%",
            end: "bottom 82%",
            scrub: 0.25,
          },
        }
      );
    }, trackRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-4 sm:left-8 lg:left-[max(1.5rem,calc(50%-40rem))] z-10 w-px"
    >
      <div className="h-full w-px bg-[var(--border)]" />
      <div
        ref={fillRef}
        className={
          reducedMotion
            ? "absolute inset-0 w-px origin-top scale-y-100 bg-[var(--emerald)] shadow-[0_0_12px_var(--emerald-glow)]"
            : "absolute inset-0 w-px origin-top scale-y-0 bg-[var(--emerald)] shadow-[0_0_12px_var(--emerald-glow)]"
        }
      />
    </div>
  );
}
