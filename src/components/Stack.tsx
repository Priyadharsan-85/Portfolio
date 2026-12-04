"use client";

import dynamic from "next/dynamic";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { skillGroups } from "@/data/skills";
import SectionHeading from "./ui/SectionHeading";

const StackScene = dynamic(() => import("./three/StackScene"), { ssr: false });

export default function Stack() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "100px" });

  return (
    <section id="stack" className="relative py-32 md:py-44">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeading index="03" kicker="Toolbox" title="My" accent="stack." />

        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div
            ref={ref}
            initial={{ opacity: 0, scale: 0.85 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-[460px] cursor-grab active:cursor-grabbing md:h-[600px]"
            data-cursor="hover"
          >
            <StackScene active={inView} />
            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-mute">
              drag to spin
            </div>
          </motion.div>

          <div className="space-y-7">
            {skillGroups.map((g, i) => (
              <motion.div
                key={g.label}
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-amber">{g.label}</div>
                <div className="font-display text-xl leading-relaxed text-cream/85 md:text-2xl">
                  {g.items.join(" · ")}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
