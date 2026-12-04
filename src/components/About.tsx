"use client";

import { animate, motion, useInView, useScroll, useTransform, type MotionValue } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { achievements, education, experience, profile, stats } from "@/data/profile";
import SectionHeading from "./ui/SectionHeading";
import TiltCard from "./ui/TiltCard";

const ease = [0.22, 1, 0.36, 1] as const;

function Word({ children, range, progress }: { children: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  const highlight = /^(full|stack|developer|tools|AI|agents|Next.js|TypeScript)/i.test(children);
  return (
    <motion.span style={{ opacity }} className={`mr-[0.28em] inline-block ${highlight ? "text-amber" : ""}`}>
      {children}
    </motion.span>
  );
}

function ScrubText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className="font-display text-2xl font-medium leading-snug md:text-4xl lg:text-[2.6rem]">
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
        </Word>
      ))}
    </p>
  );
}

function Counter({ value, decimals = 0, suffix }: { value: number; decimals?: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 2, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v.toFixed(decimals)}
      <span className="text-amber">{suffix}</span>
    </span>
  );
}

export default function About() {
  return (
    <section id="about" className="relative py-32 md:py-44">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeading index="01" kicker="About" title="A bit about" accent="me." />

        <div className="grid gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 60, rotateX: 20 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1.1, ease }}
            className="mx-auto w-full max-w-sm lg:sticky lg:top-28 lg:self-start"
          >
            <TiltCard className="aspect-[3/4] rounded-[28px]" max={10}>
              <div className="relative h-full w-full overflow-hidden rounded-[28px] border border-line">
                <Image
                  src="/profile.jpeg"
                  alt={`Portrait of ${profile.name}`}
                  fill
                  sizes="(min-width: 1024px) 384px, 90vw"
                  className="object-cover"
                  priority={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6" style={{ transform: "translateZ(40px)" }}>
                  <div className="font-display text-2xl font-bold">{profile.name}</div>
                  <div className="font-mono text-xs uppercase tracking-[0.2em] text-amber">{profile.role}</div>
                </div>
                <div
                  className="glass absolute right-4 top-4 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest"
                  style={{ transform: "translateZ(60px)" }}
                >
                  {profile.location}
                </div>
              </div>
            </TiltCard>
          </motion.div>

          <div>
            <ScrubText text={profile.bio} />

            <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
              {stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: i * 0.08, ease }}
                  className="bg-ink-2 p-6"
                >
                  <div className="font-display text-4xl font-bold md:text-5xl">
                    <Counter value={s.value} decimals={s.decimals} suffix={s.suffix} />
                  </div>
                  <div className="mt-2 text-xs uppercase tracking-widest text-mute">{s.label}</div>
                </motion.div>
              ))}
            </div>

            <div className="mt-16">
              <div className="mb-4 font-mono text-xs uppercase tracking-[0.3em] text-mute">Experience</div>
              <ul>
                {experience.map((e, i) => (
                  <motion.li
                    key={e.company}
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, delay: i * 0.1, ease }}
                    className="group relative grid grid-cols-1 gap-1 border-t border-line py-6 md:grid-cols-[1fr_auto] md:items-baseline"
                  >
                    <span className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-amber to-coral transition-transform duration-700 group-hover:scale-x-100" />
                    <div>
                      <div className="font-display text-xl font-semibold transition-colors group-hover:text-amber md:text-2xl">
                        {e.role}
                      </div>
                      <div className="text-mute">
                        {e.company} — <span className="text-cream/70">{e.focus}</span>
                      </div>
                    </div>
                    <div className="font-mono text-xs uppercase tracking-widest text-mute">{e.period}</div>
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <div className="glass rounded-2xl p-6">
                <div className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-mute">Education</div>
                <div className="font-display text-lg font-semibold">{education.degree}</div>
                <div className="text-sm text-mute">
                  {education.school} · {education.period}
                </div>
              </div>
              <div className="glass rounded-2xl p-6">
                <div className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-mute">Highlights</div>
                <ul className="space-y-1 text-sm text-cream/80">
                  {achievements.map((a) => (
                    <li key={a} className="flex gap-2">
                      <span className="text-amber">✦</span>
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
