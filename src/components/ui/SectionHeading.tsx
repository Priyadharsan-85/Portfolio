"use client";

import { motion } from "framer-motion";

const ease = [0.22, 1, 0.36, 1] as const;

/** Numbered section heading with a masked, word-by-word rise-in. */
export default function SectionHeading({
  index,
  kicker,
  title,
  accent,
}: {
  index: string;
  kicker: string;
  title: string;
  accent?: string;
}) {
  const words = title.split(" ");
  return (
    <div className="mb-14 md:mb-20">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease }}
        className="mb-5 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-mute"
      >
        <span className="text-amber">{index}</span>
        <span className="h-px w-12 bg-gradient-to-r from-amber to-transparent" />
        {kicker}
      </motion.div>
      <h2 className="font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl lg:text-8xl">
        {words.map((w, i) => (
          <span key={i} className="mr-[0.25em] inline-block overflow-hidden pb-2 align-bottom">
            <motion.span
              className="inline-block"
              initial={{ y: "110%", rotate: 4 }}
              whileInView={{ y: 0, rotate: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.9, ease, delay: i * 0.07 }}
            >
              {w}
            </motion.span>
          </span>
        ))}
        {accent && (
          <span className="inline-block overflow-hidden pb-2 align-bottom">
            <motion.span
              className="text-sunset inline-block italic"
              initial={{ y: "110%", rotate: 4 }}
              whileInView={{ y: 0, rotate: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.9, ease, delay: words.length * 0.07 }}
            >
              {accent}
            </motion.span>
          </span>
        )}
      </h2>
    </div>
  );
}
