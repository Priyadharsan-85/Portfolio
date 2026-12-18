"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion, useInView, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import { allSkills } from "@/data/skills";
import Magnetic from "./ui/Magnetic";

const HeroScene = dynamic(() => import("./three/HeroScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-40 w-40 animate-pulse rounded-full bg-gradient-to-br from-amber/20 to-coral/10 blur-2xl" />
    </div>
  ),
});

const ease = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -10% 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const sceneScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);

  const [roleIdx, setRoleIdx] = useState(0);
  const [boosts, setBoosts] = useState(0);
  const thrust = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = setInterval(() => setRoleIdx((i) => (i + 1) % profile.roles.length), 2800);
    return () => clearInterval(id);
  }, []);

  const letters = profile.firstName.split("");

  return (
    <section ref={ref} id="home" className="relative min-h-[100svh] overflow-hidden">
      <div className="grid-floor pointer-events-none absolute inset-x-0 bottom-0 h-[60%] [transform:perspective(600px)_rotateX(60deg)] origin-bottom opacity-60" />

      <div className="relative mx-auto grid min-h-[100svh] max-w-7xl grid-cols-1 items-center gap-4 px-6 pt-28 md:px-10 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        {/* Copy */}
        <motion.div style={{ y: textY, opacity: textOpacity }} className="relative z-10 order-2 min-w-0 pb-10 lg:order-1 lg:pb-0">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease }}
            className="mb-6 inline-flex items-center gap-3 rounded-full border border-line bg-white/[0.03] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.25em] text-mute"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            Hello, I&apos;m G.
          </motion.p>

          <h1 className="whitespace-nowrap font-display text-[12.5vw] font-bold leading-[0.95] tracking-[-0.04em] lg:text-[6.9vw] xl:text-[5.5rem]">
            <span className="sr-only">{profile.name}</span>
            <span aria-hidden className="inline-block">
              {letters.map((l, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <motion.span
                    className="inline-block bg-clip-text text-transparent"
                    // one continuous sunset gradient across the whole word
                    style={{
                      backgroundImage: "linear-gradient(100deg, #f4ede2 0%, #ffd27a 30%, #ffb547 55%, #ff6b4a 80%, #ff5d73 100%)",
                      backgroundSize: `${letters.length * 100}% 100%`,
                      backgroundPosition: `${(i / (letters.length - 1)) * 100}% 0`,
                    }}
                    initial={{ y: "110%", rotateX: -80 }}
                    animate={{ y: 0, rotateX: 0 }}
                    transition={{ duration: 1, delay: 0.4 + i * 0.045, ease }}
                    whileHover={{ y: -10, transition: { duration: 0.2 } }}
                  >
                    {l}
                  </motion.span>
                </span>
              ))}
            </span>
          </h1>

          <div className="mt-6 flex h-9 items-center gap-3 overflow-hidden text-lg text-cream/80 md:text-2xl">
            <span className="font-mono text-amber">{"//"}</span>
            <AnimatePresence mode="wait">
              <motion.span
                key={roleIdx}
                initial={{ y: 30, opacity: 0, filter: "blur(6px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -30, opacity: 0, filter: "blur(6px)" }}
                transition={{ duration: 0.5, ease }}
                className="inline-block font-display font-semibold"
              >
                {profile.roles[roleIdx]}
              </motion.span>
            </AnimatePresence>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1, ease }}
            className="mt-6 max-w-md text-base leading-relaxed text-mute md:text-lg"
          >
            {profile.tagline} Based in {profile.location}.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.15, ease }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Magnetic>
              <a
                href="#work"
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-amber to-coral px-7 py-4 font-semibold text-ink shadow-[0_10px_40px_-10px_rgba(255,120,60,0.7)]"
              >
                <span className="relative z-10">See my work</span>
                <span className="relative z-10 transition-transform group-hover:translate-x-1">→</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line px-7 py-4 font-semibold text-cream transition-colors hover:border-amber/60 hover:bg-white/[0.04]"
              >
                GitHub ↗
              </a>
            </Magnetic>
          </motion.div>
        </motion.div>

        {/* the ship for the journey: steer with the cursor, click to boost */}
        <motion.div
          style={{ scale: sceneScale }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, delay: 0.2 }}
          className="relative order-1 h-[52svh] w-full min-w-0 lg:order-2 lg:h-[88svh]"
          data-cursor="hover"
        >
          {/* feather the canvas edges so the scene melts into the page */}
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_78%)]">
            <HeroScene progress={scrollYProgress} active={inView} thrustRef={thrust} onBoost={() => setBoosts((b) => b + 1)} />
          </div>
          <div className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 whitespace-nowrap">
            <div className="flex items-center gap-3 font-mono text-xs text-cream/80">
              <span className="text-amber">GP-01</span>
              <span className="text-mute">thrust</span>
              <span className="relative h-[3px] w-20 overflow-hidden rounded-full bg-white/15">
                <span ref={thrust} className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-amber to-coral" style={{ transform: "scaleX(0.28)" }} />
              </span>
              <AnimatePresence mode="wait">
                <motion.span key={boosts} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
                  {boosts === 0 ? "ready for launch" : `boost ×${boosts}`}
                </motion.span>
              </AnimatePresence>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-mute">move to steer · click to boost</span>
          </div>
        </motion.div>
      </div>

      {/* Marquee */}
      <div className="relative z-10 -mt-6 border-y border-line bg-ink/60 py-4 backdrop-blur-sm">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-2xl font-semibold text-cream/30 md:text-3xl">
          {[...allSkills, ...allSkills].map((s, i) => (
            <span key={i} className="flex items-center gap-10">
              {s}
              <span className="text-amber/60">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
