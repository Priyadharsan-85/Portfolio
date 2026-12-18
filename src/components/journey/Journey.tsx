"use client";

import dynamic from "next/dynamic";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { STAGES } from "./path";
import { journey } from "./store";

const SpaceScene = dynamic(() => import("./SpaceScene"), { ssr: false });

const subscribeNoop = () => () => {};
const isLowPower = () =>
  window.matchMedia("(max-width: 767px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;

function fmt(n: number) {
  return Math.round(n).toLocaleString("en-IN");
}

/** Flight readout and clickable waypoints, updated straight from the render loop's store. */
function Hud() {
  const lenis = useLenis();
  const root = useRef<HTMLDivElement>(null);
  const alt = useRef<HTMLSpanElement>(null);
  const spd = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const mAlt = useRef<HTMLSpanElement>(null);
  const mStage = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = -1;
    let lastY = -1;
    let movedAt = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!journey.ready) return;
      // step aside for the footer at the very bottom of the page
      const nearEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 160;
      if (panel.current) panel.current.style.opacity = nearEnd ? "0" : "1";
      // mobile pill only shows while flying (scrolling) so it never sits over text you're reading
      const now = performance.now();
      if (window.scrollY !== lastY) { lastY = window.scrollY; movedAt = now; }
      if (pill.current) pill.current.style.opacity = !nearEnd && now - movedAt < 1400 ? "1" : "0";
      const i = Math.min(STAGES.length - 1, Math.round(journey.s));
      const altText = journey.altitudeKm > 2000 ? `${fmt(journey.altitudeKm)} km` : `${journey.altitudeKm.toFixed(0)} km`;
      if (alt.current) alt.current.textContent = altText;
      if (mAlt.current) mAlt.current.textContent = altText;
      if (spd.current) spd.current.textContent = `${journey.speedKms > 99 ? fmt(journey.speedKms) : journey.speedKms.toFixed(1)} km/s`;
      if (bar.current) bar.current.style.transform = `scaleY(${journey.s / (STAGES.length - 1)})`;
      if (i !== last) {
        last = i;
        if (stage.current) stage.current.textContent = STAGES[i].name;
        if (mStage.current) mStage.current.textContent = STAGES[i].name;
        root.current?.querySelectorAll<HTMLElement>("[data-stage]").forEach((el) => {
          el.dataset.active = String(Number(el.dataset.stage) <= i);
          el.dataset.current = String(Number(el.dataset.stage) === i);
        });
        if (root.current) root.current.dataset.ready = "1";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const go = (section: string) => {
    if (lenis) lenis.scrollTo(section === "home" ? 0 : `#${section}`, { offset: -40, duration: 2.2 });
    else document.getElementById(section)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-30 opacity-0 transition-opacity duration-1000 data-[ready=1]:opacity-100">
      {/* desktop: waypoint rail on the left edge */}
      <nav aria-label="Journey waypoints" className="pointer-events-auto absolute left-5 top-1/2 hidden -translate-y-1/2 xl:block">
        <div className="relative flex flex-col gap-7 pl-4">
          <div className="absolute bottom-1 left-[3px] top-1 w-px bg-white/10" />
          <div ref={bar} className="absolute left-[3px] top-1 h-[calc(100%-0.5rem)] w-px origin-top bg-gradient-to-b from-sky via-amber to-coral" style={{ transform: "scaleY(0)" }} />
          {STAGES.map((s, i) => (
            <button
              key={s.section}
              type="button"
              data-stage={i}
              onClick={() => go(s.section)}
              className="group relative flex items-center gap-3 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-mute transition-colors hover:text-cream data-[current=true]:text-amber"
            >
              <span className="absolute -left-4 h-[7px] w-[7px] -translate-x-[0.5px] rounded-full border border-white/30 bg-ink transition-all group-data-[active=true]:border-amber group-data-[active=true]:bg-amber group-data-[current=true]:shadow-[0_0_10px_#ffb547]" />
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-500 group-hover:max-w-[160px] group-hover:opacity-100 group-data-[current=true]:max-w-[160px] group-data-[current=true]:opacity-100">
                {s.name}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* desktop: telemetry bottom-left */}
      <div ref={panel} className="glass absolute bottom-6 left-6 hidden rounded-2xl px-4 py-3 font-mono text-[11px] text-mute transition-opacity duration-500 lg:block">
        <div className="mb-1.5 flex items-center gap-2 text-[10px] uppercase tracking-[0.25em]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> flight · <span ref={stage} className="text-cream">{STAGES[0].name}</span>
        </div>
        <div className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
          <span>altitude</span>
          <span ref={alt} className="text-right text-amber">—</span>
          <span>velocity</span>
          <span ref={spd} className="text-right text-cream">—</span>
          <span>target</span>
          <span className="text-right text-cream">13.08°N 80.27°E</span>
        </div>
      </div>

      {/* mobile: one compact line */}
      <div ref={pill} className="glass absolute bottom-4 left-1/2 flex opacity-0 transition-opacity duration-500 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.15em] text-mute lg:hidden">
        <span className="h-1.5 w-1.5 rounded-full bg-mint" />
        <span ref={mStage} className="text-cream">{STAGES[0].name}</span>
        <span>·</span>
        <span ref={mAlt} className="text-amber">—</span>
      </div>
    </div>
  );
}

export default function Journey() {
  const low = useSyncExternalStore(subscribeNoop, isLowPower, () => true);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  return (
    <>
      <div aria-hidden className="fixed inset-0 -z-30">
        {mounted && <SpaceScene low={low} />}
      </div>
      {/* keeps text readable over bright Earth: darker on the left where copy sits */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 bg-[linear-gradient(90deg,rgba(7,8,15,0.72)_0%,rgba(7,8,15,0.35)_45%,rgba(7,8,15,0.1)_100%)] max-lg:bg-[rgba(7,8,15,0.45)]" />
      <Hud />
    </>
  );
}
