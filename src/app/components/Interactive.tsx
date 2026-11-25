"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** Gradient bar across the top that tracks page scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "3px",
        background: "var(--gradient)",
        transformOrigin: "0 50%",
        scaleX,
        zIndex: 200,
      }}
    />
  );
}

/**
 * One document-level listener that feeds --mx / --my to the hovered `.spot`
 * element, so CSS can paint a cursor-following glow on any card.
 */
export function SpotlightTracker() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(".spot") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}

/** Soft gradient blob that trails the cursor inside its (relative) parent. */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-600);
  const y = useMotionValue(-600);
  const sx = useSpring(x, { stiffness: 90, damping: 20 });
  const sy = useSpring(y, { stiffness: 90, damping: 20 });

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent || window.matchMedia("(pointer: coarse)").matches) return;
    const onMove = (e: PointerEvent) => {
      const r = parent.getBoundingClientRect();
      x.set(e.clientX - r.left - 260);
      y.set(e.clientY - r.top - 260);
    };
    parent.addEventListener("pointermove", onMove);
    return () => parent.removeEventListener("pointermove", onMove);
  }, [x, y]);

  return (
    <motion.div
      ref={ref}
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "520px",
        height: "520px",
        borderRadius: "50%",
        background: "var(--gradient)",
        opacity: 0.16,
        filter: "blur(90px)",
        pointerEvents: "none",
        x: sx,
        y: sy,
        zIndex: 0,
      }}
    />
  );
}

/** Counts the numeric part of a label like "3,000+", "~80%" or "6 wks" up from 0 when it scrolls into view. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const match = value.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  const target = match ? parseFloat(match[2].replace(/,/g, "")) : 0;
  const hasComma = match ? match[2].includes(",") : false;
  const [text, setText] = useState(match ? `${match[1]}0${match[3]}` : value);

  useEffect(() => {
    if (!match || !inView) return;
    const controls = animate(0, target, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        const n = Math.round(v);
        setText(`${match[1]}${hasComma ? n.toLocaleString("en-US") : n}${match[3]}`);
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return <span ref={ref}>{match ? text : value}</span>;
}

/** Vertical timeline line that fills top-to-bottom as its container scrolls through the viewport. */
export function ScrollLine({ targetRef }: { targetRef: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: targetRef, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const glowTop = useTransform(scaleY, (v) => `${Math.min(v, 1) * 100}%`);
  return (
    <>
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: "5px",
          top: "10px",
          bottom: "10px",
          width: "2px",
          borderRadius: "2px",
          background: "var(--border)",
        }}
      />
      <div aria-hidden style={{ position: "absolute", left: "5px", top: "10px", bottom: "10px", width: "2px" }}>
        <motion.div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "2px",
            background: "linear-gradient(180deg, var(--accent) 0%, var(--accent-2) 100%)",
            transformOrigin: "50% 0",
            scaleY,
          }}
        />
        <motion.span
          style={{
            position: "absolute",
            left: "-5px",
            top: glowTop,
            width: "12px",
            height: "12px",
            marginTop: "-6px",
            borderRadius: "50%",
            background: "var(--accent-2)",
            boxShadow: "0 0 18px 4px var(--accent-2)",
          }}
        />
      </div>
    </>
  );
}

/** Returns the id of the section currently in the middle of the viewport. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string>("");
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const onScroll = () => window.scrollY < 200 && setActive("");
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return active;
}
