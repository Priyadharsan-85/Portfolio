"use client";

import { ReactLenis } from "lenis/react";

// Lenis honours prefers-reduced-motion on its own (respectReducedMotion defaults to true).
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.09, anchors: { offset: -40 }, stopInertiaOnNavigate: true }}>
      {children}
    </ReactLenis>
  );
}
