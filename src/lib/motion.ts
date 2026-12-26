export const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export const DURATION_FAST = 0.18;
export const DURATION_BASE = 0.32;
export const DURATION_SLOW = 0.52;

export const GSAP_EASE = "power3.out";

export const MOTION_TRANSITION = {
  duration: DURATION_BASE,
  ease: EASE_CALM,
} as const;
