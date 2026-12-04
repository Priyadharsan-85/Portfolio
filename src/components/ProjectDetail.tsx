"use client";

import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiGithub, FiMaximize2, FiStar, FiX } from "react-icons/fi";
import type { ProjectWithStats } from "@/lib/github";
import { projectDetails, type Shot } from "@/data/projectDetails";
import ArchDiagram from "./ArchDiagram";

const SIZE: Record<Shot["device"], { w: number; h: number }> = {
  desktop: { w: 1280, h: 800 },
  mobile: { w: 560, h: 1147 },
  terminal: { w: 980, h: 614 },
};

const ease = [0.22, 1, 0.36, 1] as const;

function ShotImage({ shot, priority, className = "" }: { shot: Shot; priority?: boolean; className?: string }) {
  const s = SIZE[shot.device];
  return (
    <Image
      src={shot.src}
      alt={shot.caption}
      width={s.w}
      height={s.h}
      priority={priority}
      unoptimized={shot.src.endsWith(".svg")}
      sizes="(min-width: 1024px) 900px, 100vw"
      className={`block h-auto w-full select-none ${className}`}
      draggable={false}
    />
  );
}

function DeviceFrame({ shot, hue }: { shot: Shot; hue: string }) {
  if (shot.device === "mobile") {
    return (
      <div className="relative mx-auto w-[220px] rounded-[38px] border border-white/15 bg-[#05060b] p-2.5 shadow-2xl md:w-[250px]" style={{ boxShadow: `0 40px 80px -30px ${hue}66` }}>
        <div className="absolute left-1/2 top-4 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <div className="overflow-hidden rounded-[30px]">
          <ShotImage shot={shot} />
        </div>
      </div>
    );
  }
  if (shot.device === "terminal") {
    // the terminal capture already carries its own window chrome
    return (
      <div className="overflow-hidden rounded-xl" style={{ boxShadow: `0 50px 100px -40px ${hue}80` }}>
        <ShotImage shot={shot} />
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0d16]" style={{ boxShadow: `0 50px 100px -40px ${hue}80` }}>
      <div className="flex items-center gap-2 border-b border-white/5 bg-white/[0.03] px-4 py-2.5">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 flex-1 truncate rounded-md bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-mute">
          localhost · preview
        </span>
      </div>
      <ShotImage shot={shot} />
    </div>
  );
}

function Gallery({ shots, hue }: { shots: Shot[]; hue: string }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [zoom, setZoom] = useState(false);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 18 });
  const sry = useSpring(ry, { stiffness: 150, damping: 18 });
  const go = (d: number) => {
    setDir(d);
    setI((v) => (v + d + shots.length) % shots.length);
  };
  const shot = shots[i];
  const mobileSet = shots.every((s) => s.device === "mobile");

  if (mobileSet) {
    // phones look best side by side, fanned out
    return (
      <div className="flex flex-wrap items-end justify-center gap-6 py-4 md:gap-10" style={{ perspective: 1400 }}>
        {shots.map((s, k) => {
          const mid = (shots.length - 1) / 2;
          return (
            <motion.figure
              key={s.src}
              initial={{ opacity: 0, y: 60, rotateY: (k - mid) * -18 }}
              whileInView={{ opacity: 1, y: (Math.abs(k - mid) * 24), rotateY: (k - mid) * -10 }}
              whileHover={{ y: -12, rotateY: 0, scale: 1.04 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: k * 0.12, ease }}
              className="text-center"
            >
              <DeviceFrame shot={s} hue={hue} />
              <figcaption className="mx-auto mt-4 max-w-[240px] text-xs text-mute">{s.caption}</figcaption>
            </motion.figure>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <div
        className="relative"
        style={{ perspective: 1600 }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 8);
          rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6);
        }}
        onPointerLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
      >
        <motion.div style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }} className="relative">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.button
              type="button"
              key={shot.src}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: d * 80, rotateY: d * -12, scale: 0.96 }),
                center: { opacity: 1, x: 0, rotateY: 0, scale: 1 },
                exit: (d: number) => ({ opacity: 0, x: d * -80, rotateY: d * 12, scale: 0.96 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.55, ease }}
              onClick={() => setZoom(true)}
              className="group relative block w-full cursor-zoom-in text-left"
              aria-label={`Enlarge: ${shot.caption}`}
            >
              <DeviceFrame shot={shot} hue={hue} />
              <span className="absolute right-4 top-14 flex h-9 w-9 items-center justify-center rounded-full bg-ink/70 text-cream opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                <FiMaximize2 />
              </span>
            </motion.button>
          </AnimatePresence>
        </motion.div>
        {shots.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous screenshot"
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-ink/70 backdrop-blur transition-colors hover:border-amber hover:text-amber md:-left-5"
            >
              <FiArrowLeft />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next screenshot"
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-ink/70 backdrop-blur transition-colors hover:border-amber hover:text-amber md:-right-5"
            >
              <FiArrowRight />
            </button>
          </>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <AnimatePresence mode="wait">
          <motion.p key={shot.caption} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="text-sm text-mute">
            <span className="mr-2 font-mono text-amber">
              {String(i + 1).padStart(2, "0")}/{String(shots.length).padStart(2, "0")}
            </span>
            {shot.caption}
          </motion.p>
        </AnimatePresence>
        {shots.length > 1 && (
          <div className="flex gap-2">
            {shots.map((s, k) => (
              <button
                key={s.src}
                type="button"
                onClick={() => {
                  setDir(k > i ? 1 : -1);
                  setI(k);
                }}
                aria-label={`Show screenshot ${k + 1}`}
                className={`relative h-12 w-20 overflow-hidden rounded-lg border transition-all ${k === i ? "border-amber opacity-100" : "border-white/10 opacity-50 hover:opacity-90"}`}
              >
                <ShotImage shot={s} className="h-full object-cover object-top" />
              </button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {zoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex cursor-zoom-out items-center justify-center bg-black/90 p-4 backdrop-blur-md md:p-12"
            onClick={() => setZoom(false)}
          >
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.92 }} transition={{ duration: 0.4, ease }} className="w-full max-w-6xl">
              <ShotImage shot={shot} className="rounded-xl" />
              <p className="mt-4 text-center text-sm text-mute">{shot.caption}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ k, title, children }: { k: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-white/5 py-14 md:py-20">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease }}
        className="mb-8 flex items-baseline gap-4"
      >
        <span className="font-mono text-xs text-amber">{k}</span>
        <h3 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h3>
      </motion.div>
      {children}
    </section>
  );
}

type Props = {
  projects: ProjectWithStats[];
  index: number | null;
  origin: { x: number; y: number };
  onClose: () => void;
  onNavigate: (i: number) => void;
};

export default function ProjectDetail({ projects, index, origin, onClose, onNavigate }: Props) {
  const lenis = useLenis();
  const open = index !== null;

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
      lenis?.start();
    };
  }, [open, lenis]);

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div
          key="detail"
          className="fixed inset-0 z-[90]"
          initial={{ clipPath: `circle(0% at ${origin.x}px ${origin.y}px)` }}
          animate={{ clipPath: `circle(150% at ${origin.x}px ${origin.y}px)` }}
          exit={{ clipPath: `circle(0% at ${origin.x}px ${origin.y}px)` }}
          transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={projects[index].title}
        >
          <DetailBody
            key={projects[index].repo}
            p={projects[index]}
            index={index}
            total={projects.length}
            next={projects[(index + 1) % projects.length]}
            onClose={onClose}
            onNavigate={onNavigate}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DetailBody({
  p,
  index,
  total,
  next,
  onClose,
  onNavigate,
}: {
  p: ProjectWithStats;
  index: number;
  total: number;
  next: ProjectWithStats;
  onClose: () => void;
  onNavigate: (i: number) => void;
}) {
  const detail = projectDetails[p.repo];
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scroller });
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });
  const heroY = useTransform(scrollYProgress, [0, 0.25], [0, -80]);
  const heroFade = useTransform(scrollYProgress, [0, 0.2], [1, 0.2]);
  const blobRotate = useTransform(scrollYProgress, [0, 1], [0, 220]);

  const goto = useCallback((d: number) => onNavigate((index + d + total) % total), [index, total, onNavigate]);

  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && e.altKey) goto(1);
      else if (e.key === "ArrowLeft" && e.altKey) goto(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, goto]);

  return (
    <div ref={scroller} tabIndex={-1} data-lenis-prevent className="relative h-full overflow-y-auto overflow-x-hidden overscroll-contain bg-ink outline-none">
      {/* top bar */}
      <div className="sticky top-0 z-20 border-b border-white/5 bg-ink/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 md:px-10">
          <span className="font-mono text-xs text-mute">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <span className="truncate font-display text-sm font-semibold">{p.title}</span>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => goto(-1)} aria-label="Previous project" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 transition-colors hover:border-amber hover:text-amber">
              <FiArrowLeft />
            </button>
            <button type="button" onClick={() => goto(1)} aria-label="Next project" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 transition-colors hover:border-amber hover:text-amber">
              <FiArrowRight />
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-amber">
              <FiX />
            </button>
          </div>
        </div>
        <motion.div className="h-[2px] origin-left bg-gradient-to-r from-amber via-coral to-rose" style={{ scaleX: progress }} />
      </div>

      {/* hero */}
      <header className="relative">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full opacity-40 blur-[110px]"
          style={{ background: `conic-gradient(from 0deg, ${p.hue}, #ff6b4a, #7aa2ff, ${p.hue})`, rotate: blobRotate }}
        />
        <div aria-hidden className="grid-floor pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-40" />
        <motion.div style={{ y: heroY, opacity: heroFade }} className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 md:px-10 md:pb-24 md:pt-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.6, ease }} className="mb-6 flex flex-wrap items-center gap-3 font-mono text-xs text-mute">
            <span className="rounded-full border border-white/10 px-3 py-1">{p.language}</span>
            {p.stars !== null && (
              <span className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1">
                <FiStar /> {p.stars}
              </span>
            )}
            <span className="rounded-full border border-white/10 px-3 py-1">github.com/{p.url.split("github.com/")[1]}</span>
          </motion.div>
          <h2
            className={`font-display font-extrabold leading-[0.9] tracking-[-0.04em] ${p.title.length > 11 ? "text-[10vw] md:text-[5.6rem]" : "text-[13vw] md:text-[7.5rem]"}`}
          >
            {/* break only between words or after a hyphen, never mid-word */}
            {p.title.split(/(?<=-)|(?<= )/).map((word, w, words) => {
              const offset = words.slice(0, w).join("").length;
              return (
                <span key={w} className="inline-block whitespace-nowrap">
                  {word.trimEnd().split("").map((ch, k) => (
                    <motion.span
                      key={k}
                      className="inline-block"
                      initial={{ opacity: 0, y: "60%", rotateX: -80 }}
                      animate={{ opacity: 1, y: 0, rotateX: 0 }}
                      transition={{ delay: 0.4 + (offset + k) * 0.035, duration: 0.7, ease }}
                    >
                      {ch}
                    </motion.span>
                  ))}
                  {word.endsWith(" ") && "\u00a0"}
                </span>
              );
            })}
          </h2>
          {detail && (
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.7, ease }} className="text-sunset mt-6 max-w-3xl font-display text-2xl font-semibold leading-snug md:text-3xl">
              {detail.tagline}
            </motion.p>
          )}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7, ease }} className="mt-10 flex flex-wrap gap-3">
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm font-semibold transition-colors hover:border-amber hover:text-amber">
              <FiGithub /> Source code
            </a>
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full bg-gradient-to-r from-amber to-coral px-5 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]">
                Live demo <FiArrowUpRight />
              </a>
            )}
          </motion.div>
        </motion.div>
      </header>

      <div className="mx-auto max-w-6xl px-5 md:px-10">
        {!detail ? (
          <p className="py-20 text-mute">{p.blurb}</p>
        ) : (
          <>
            <Section k="01" title="The problem">
              <motion.p
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease }}
                className="max-w-4xl text-lg leading-relaxed text-cream/85 md:text-2xl md:leading-relaxed"
              >
                {detail.problem}
              </motion.p>
            </Section>

            <Section k="02" title="What it does">
              <div className="grid gap-4 md:grid-cols-2">
                {detail.highlights.map((h, k) => (
                  <motion.div
                    key={h.title}
                    initial={{ opacity: 0, y: 40, rotateX: 12 }}
                    whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.7, delay: (k % 2) * 0.1, ease }}
                    whileHover={{ y: -6 }}
                    className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-2/80 p-6 md:p-7"
                  >
                    <div aria-hidden className="absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-40" style={{ background: p.hue }} />
                    <span className="font-mono text-xs text-amber">{String(k + 1).padStart(2, "0")}</span>
                    <h4 className="relative mt-3 font-display text-xl font-bold">{h.title}</h4>
                    <p className="relative mt-2 leading-relaxed text-mute">{h.body}</p>
                  </motion.div>
                ))}
              </div>
            </Section>

            <Section k="03" title="Architecture">
              <p className="-mt-4 mb-8 text-mute">{detail.diagram.title}</p>
              <div className="rounded-3xl border border-white/[0.07] bg-[radial-gradient(ellipse_at_top,rgba(255,181,71,0.06),transparent_60%)] p-4 md:p-8">
                <ArchDiagram nodes={detail.diagram.nodes} edges={detail.diagram.edges} />
              </div>
            </Section>

            {detail.shots.length > 0 && (
              <Section k="04" title="Inside the app">
                <Gallery shots={detail.shots} hue={p.hue} />
              </Section>
            )}

            <Section k={detail.shots.length > 0 ? "05" : "04"} title="Built with">
              <div className="flex flex-wrap gap-3">
                {p.tags.map((t, k) => (
                  <motion.span
                    key={t}
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: k * 0.06, type: "spring", stiffness: 260, damping: 18 }}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm"
                  >
                    {t}
                  </motion.span>
                ))}
              </div>
            </Section>
          </>
        )}
      </div>

      {/* next project */}
      <button type="button" onClick={() => goto(1)} className="group relative block w-full overflow-hidden border-t border-white/5 py-20 text-center md:py-28">
        <div aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" style={{ background: `radial-gradient(ellipse at center, ${next.hue}33, transparent 65%)` }} />
        <span className="relative font-mono text-xs uppercase tracking-[0.3em] text-mute">Next project</span>
        <span className="relative mt-4 flex items-center justify-center gap-4 font-display text-5xl font-extrabold tracking-tight transition-transform duration-500 group-hover:scale-[1.04] md:text-7xl">
          {next.title}
          <FiArrowRight className="text-amber transition-transform duration-500 group-hover:translate-x-3" />
        </span>
      </button>
    </div>
  );
}
