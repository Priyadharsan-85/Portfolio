"use client";

import { motion, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { FiArrowUpRight, FiGithub, FiPlus, FiStar } from "react-icons/fi";
import type { GitHubSummary, ProjectWithStats } from "@/lib/github";
import { GITHUB_USERNAME, profile } from "@/data/profile";
import SectionHeading from "./ui/SectionHeading";
import TiltCard from "./ui/TiltCard";
import ProjectDetail from "./ProjectDetail";

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#7aa2ff",
  JavaScript: "#ffd166",
  Java: "#ff6b4a",
  Python: "#5ef2c6",
  HTML: "#ff9f6b",
  CSS: "#9b8cff",
  Rust: "#ffb547",
  "C++": "#ff5d73",
  Solidity: "#c3f73a",
  Other: "#9aa0b4",
};

function timeAgo(iso: string | null) {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "today";
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function ProjectCard({ p, i, onOpen }: { p: ProjectWithStats; i: number; onOpen: (e: { clientX: number; clientY: number }) => void }) {
  const updated = timeAgo(p.pushedAt);
  return (
    <TiltCard className="h-full rounded-[28px]" max={8}>
      <article
        role="button"
        tabIndex={0}
        aria-label={`Open ${p.title} case study`}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const r = e.currentTarget.getBoundingClientRect();
            onOpen({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
          }
        }}
        className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[28px] border border-line bg-ink-2/80 p-7 outline-none transition-colors hover:border-white/20 focus-visible:border-amber md:p-8"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          aria-hidden
          className="absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-25 blur-3xl transition-opacity duration-500 group-hover:opacity-50"
          style={{ background: p.hue }}
        />
        <div className="relative flex items-start justify-between" style={{ transform: "translateZ(30px)" }}>
          <span className="font-mono text-xs text-mute">{String(i + 1).padStart(2, "0")}</span>
          <div className="flex items-center gap-2">
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`${p.title} on GitHub`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition-colors hover:border-amber hover:text-amber"
            >
              <FiGithub />
            </a>
            {p.liveUrl && (
              <a
                href={p.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${p.title} live`}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-amber"
              >
                <FiArrowUpRight />
              </a>
            )}
          </div>
        </div>

        <span
          aria-hidden
          className="text-outline pointer-events-none absolute right-6 top-[46%] select-none font-display text-[7.5rem] font-extrabold leading-none opacity-30 transition-opacity duration-500 group-hover:opacity-80"
          style={{ transform: "translateZ(10px)" }}
        >
          {String(i + 1).padStart(2, "0")}
        </span>
        <h3
          className="relative mt-10 font-display text-3xl font-bold tracking-tight md:text-4xl"
          style={{ transform: "translateZ(50px)" }}
        >
          {p.title}
        </h3>
        <p className="relative mt-4 flex-1 leading-relaxed text-mute" style={{ transform: "translateZ(25px)" }}>
          {p.blurb}
        </p>

        <div className="relative mt-6 flex flex-wrap gap-2" style={{ transform: "translateZ(20px)" }}>
          {p.tags.map((t) => (
            <span key={t} className="rounded-full border border-line bg-white/[0.03] px-3 py-1 text-xs text-cream/80">
              {t}
            </span>
          ))}
        </div>

        <div className="relative mt-6 flex items-center gap-5 border-t border-line pt-5 font-mono text-xs text-mute">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[p.language] ?? p.hue }} />
            {p.language}
          </span>
          {p.stars !== null && (
            <span className="flex items-center gap-1">
              <FiStar /> {p.stars}
            </span>
          )}
          {updated && <span>pushed {updated}</span>}
          <span className="ml-auto flex items-center gap-2 text-cream transition-colors group-hover:text-amber">
            <span className="hidden sm:inline">Case study</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line transition-all duration-500 group-hover:rotate-90 group-hover:border-amber group-hover:bg-amber group-hover:text-ink">
              <FiPlus />
            </span>
          </span>
        </div>
      </article>
    </TiltCard>
  );
}

function GitHubStrip({ data }: { data: GitHubSummary }) {
  return (
    <div className="mb-16 grid gap-4 lg:grid-cols-[auto_1fr]">
      <a
        href={profile.github}
        target="_blank"
        rel="noopener noreferrer"
        className="glass group flex items-center gap-4 rounded-2xl px-6 py-5 transition-colors hover:border-amber/40"
      >
        <FiGithub className="text-3xl text-amber" />
        <div>
          <div className="font-display text-lg font-semibold">@{GITHUB_USERNAME}</div>
          <div className="font-mono text-xs text-mute">
            {data.publicRepos !== null ? `${data.publicRepos} public repos` : "Open-source on GitHub"}
            {data.totalStars !== null ? ` · ${data.totalStars} ★` : ""}
          </div>
        </div>
        <FiArrowUpRight className="ml-2 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </a>
      <div className="glass rounded-2xl px-6 py-5">
        <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.25em] text-mute">
          <span>Language mix</span>
          <span className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full ${data.live ? "bg-mint" : "bg-mute"}`} />
            {data.live ? "live from GitHub" : "snapshot"}
          </span>
        </div>
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5">
          {data.languages.map((l, i) => (
            <motion.div
              key={l.name}
              initial={{ width: 0 }}
              whileInView={{ width: `${l.share * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              style={{ background: LANG_COLORS[l.name] ?? "#9aa0b4" }}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-mute">
          {data.languages.map((l) => (
            <span key={l.name} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: LANG_COLORS[l.name] ?? "#9aa0b4" }} />
              {l.name} <span className="text-cream/50">{Math.round(l.share * 100)}%</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const DESKTOP = "(min-width: 1024px)";
const subscribeDesktop = (cb: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function Work({ data }: { data: GitHubSummary }) {
  const pinned = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP).matches, () => false);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    if (!pinned) return;
    const measure = () => {
      const track = trackRef.current;
      if (track) setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pinned]);

  const { scrollYProgress } = useScroll({ target: pinRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const smoothX = useSpring(x, { stiffness: 120, damping: 30, mass: 0.4 });
  const velocity = useVelocity(scrollYProgress);
  const skew = useSpring(useTransform(velocity, [-2, 0, 2], [6, 0, -6]), { stiffness: 200, damping: 30 });

  return (
    <section id="work" className="relative pt-32 md:pt-44">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeading index="02" kicker="Selected work · from GitHub" title="Things I've" accent="shipped." />
        <GitHubStrip data={data} />
      </div>

      <div ref={pinRef} style={{ height: pinned ? `calc(100vh + ${distance}px)` : "auto" }} className="relative">
        <div className={pinned ? "sticky top-0 flex h-screen items-center overflow-hidden" : ""}>
          <motion.div
            ref={trackRef}
            style={pinned ? { x: smoothX, rotateY: skew } : undefined}
            className={
              pinned
                ? "flex w-max gap-8 pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] pr-[10vw] [perspective:1400px]"
                : "mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 md:grid-cols-2 md:px-10"
            }
          >
            {data.projects.map((p, i) => (
              <motion.div
                key={p.repo}
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.8, delay: pinned ? Math.min(i, 3) * 0.08 : 0, ease: [0.22, 1, 0.36, 1] }}
                className={pinned ? "h-[64vh] min-h-[460px] w-[400px] shrink-0 xl:w-[440px]" : "min-h-[400px]"}
              >
                <ProjectCard
                  p={p}
                  i={i}
                  onOpen={(e) => {
                    setOrigin({ x: e.clientX, y: e.clientY });
                    setOpenIdx(i);
                  }}
                />
              </motion.div>
            ))}
            {pinned && (
              <a
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-[64vh] min-h-[460px] w-[340px] shrink-0 flex-col items-center justify-center gap-4 rounded-[28px] border border-dashed border-line text-center transition-colors hover:border-amber/50"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber to-coral text-3xl text-ink transition-transform duration-500 group-hover:rotate-45">
                  <FiArrowUpRight />
                </span>
                <span className="font-display text-2xl font-bold">More on GitHub</span>
                <span className="font-mono text-xs text-mute">@{GITHUB_USERNAME}</span>
              </a>
            )}
          </motion.div>
        </div>
      </div>

      <ProjectDetail
        projects={data.projects}
        index={openIdx}
        origin={origin}
        onClose={() => setOpenIdx(null)}
        onNavigate={setOpenIdx}
      />
    </section>
  );
}
