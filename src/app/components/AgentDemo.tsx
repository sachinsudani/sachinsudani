"use client";

import { MotionConfig } from "framer-motion";
import { useState } from "react";
import DemoPlayer from "./demo/DemoPlayer";
import { BRAIN } from "./demo/brain";
import { EDUFORGE } from "./demo/eduforge";
import { MONO } from "./demo/parts";

const DEMOS = [BRAIN, EDUFORGE];

export default function AgentDemo() {
  const [which, setWhich] = useState(0);
  const demo = DEMOS[which];

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + 1) % DEMOS.length;
    setWhich(n);
    document.getElementById(`demo-tab-${n}`)?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="agent"
        style={{ padding: "100px 0 110px", position: "relative" }}
      >
        <div
          className="agent-wrap"
          style={{
            maxWidth: "var(--max-width)",
            margin: "0 auto",
            padding: "0 40px",
          }}
        >
          {/* demo switcher */}
          <div
            role="tablist"
            aria-label="Choose a demo"
            className="demo-switch"
          >
            {DEMOS.map((d, i) => (
              <button
                key={d.id}
                id={`demo-tab-${i}`}
                role="tab"
                aria-selected={i === which}
                tabIndex={i === which ? 0 : -1}
                onClick={() => setWhich(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                {d.tabLabel}
              </button>
            ))}
          </div>

          <div
            style={{
              textAlign: "center",
              maxWidth: 700,
              margin: "0 auto 34px",
            }}
          >
            <div
              style={{
                fontFamily: MONO,
                fontSize: 11,
                color: "var(--accent)",
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                fontWeight: 500,
                marginBottom: 12,
              }}
            >
              {demo.eyebrow}
            </div>
            <h2
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "clamp(28px, 3.6vw, 38px)",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                marginBottom: 14,
              }}
            >
              {demo.title} <span className="grad-text">{demo.titleAccent}</span>
            </h2>
            <p
              style={{
                fontSize: 16,
                color: "var(--text-secondary)",
                lineHeight: 1.7,
                margin: "0 auto",
              }}
            >
              {demo.sub}
            </p>
            <div
              style={{
                display: "flex",
                gap: 8,
                justifyContent: "center",
                flexWrap: "wrap",
                marginTop: 18,
              }}
            >
              {demo.chips.map((c) => (
                <span
                  key={c}
                  style={{
                    fontFamily: MONO,
                    fontSize: 11.5,
                    fontWeight: 500,
                    padding: "5px 12px",
                    borderRadius: 999,
                    background: "var(--accent-light)",
                    color: "var(--accent)",
                    border:
                      "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          <DemoPlayer key={demo.id} demo={demo} />
        </div>
      </section>
    </MotionConfig>
  );
}
