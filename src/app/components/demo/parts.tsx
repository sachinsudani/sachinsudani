"use client";

import { motion } from "framer-motion";
import type { TraceItem } from "./types";

export const ease = [0.4, 0, 0.2, 1] as const;
export const MONO = "var(--font-mono)";

export const APPROVE_SECS = 6;
export const ASK_SECS = 8;

export function Tick({ color = "#34d399" }: { color?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Dash() {
  return (
    <span
      aria-hidden
      style={{
        width: 10,
        height: 2,
        borderRadius: 2,
        background: "#94a3b8",
        display: "inline-block",
      }}
    />
  );
}

function StatusIcon({ status }: { status: TraceItem["status"] }) {
  return (
    <span
      style={{
        width: 16,
        height: 16,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {status === "running" ? (
        <span className="agent-spin" />
      ) : status === "done" ? (
        <Tick />
      ) : (
        <Dash />
      )}
    </span>
  );
}

export function TraceRow({ it }: { it: TraceItem }) {
  const label =
    it.kind === "plan" ? "PLAN" : it.kind === "note" ? "NOTE" : null;
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease }}
      style={{
        listStyle: "none",
        padding: "10px 12px",
        borderRadius: 10,
        background: "rgba(148,163,184,0.07)",
        border: "1px solid rgba(148,163,184,0.16)",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}
      >
        <StatusIcon status={it.status} />
        {label ? (
          <span
            style={{
              fontFamily: MONO,
              fontSize: 10,
              letterSpacing: "0.12em",
              color: "#c4b5fd",
              fontWeight: 600,
            }}
          >
            {label}
          </span>
        ) : (
          <span
            style={{
              fontFamily: MONO,
              fontSize: 12.5,
              fontWeight: 600,
              color: "#93c5fd",
              background: "rgba(96,165,250,0.14)",
              padding: "2px 8px",
              borderRadius: 6,
              minWidth: 0,
              overflowWrap: "anywhere",
            }}
          >
            {it.name}
          </span>
        )}
        {it.kind === "tool" && it.status === "done" && it.dur !== undefined && (
          <span
            style={{
              marginLeft: "auto",
              fontFamily: MONO,
              fontSize: 11,
              color: "#94a3b8",
              flexShrink: 0,
            }}
          >
            {it.dur} ms
          </span>
        )}
      </div>
      {it.text && (
        <p
          style={{
            margin: "7px 0 0 25px",
            fontSize: 13,
            lineHeight: 1.55,
            color: "#e2e8f0",
          }}
        >
          {it.text}
        </p>
      )}
      {it.args && (
        <code
          style={{
            display: "block",
            margin: "7px 0 0 25px",
            fontFamily: MONO,
            fontSize: 11.5,
            lineHeight: 1.55,
            color: "#c4b5fd",
            overflowWrap: "anywhere",
          }}
        >
          {it.args}
        </code>
      )}
      {it.result && it.status === "done" && (
        <div
          style={{
            margin: "6px 0 0 25px",
            fontSize: 12.5,
            lineHeight: 1.5,
            color: "#86efac",
            overflowWrap: "anywhere",
          }}
        >
          <span aria-hidden style={{ color: "#94a3b8" }}>
            {"-> "}
          </span>
          {it.result}
        </div>
      )}
      {it.ranks && it.status === "done" && (
        <ol
          aria-label="Retrieved passages by similarity score"
          style={{
            listStyle: "none",
            margin: "8px 0 0 25px",
            padding: 0,
            display: "grid",
            gap: 4,
          }}
        >
          {it.ranks.map((r) => (
            <li
              key={r.ref}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) 36px 52px",
                gap: 8,
                alignItems: "center",
                fontFamily: MONO,
                fontSize: 11,
                color: r.kept ? "#e2e8f0" : "#94a3b8",
              }}
            >
              <span
                style={{
                  position: "relative",
                  padding: "2px 6px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${(r.score / 0.3) * 100}%`,
                    borderRadius: 4,
                    background: r.kept
                      ? "rgba(52,211,153,0.2)"
                      : "rgba(148,163,184,0.14)",
                  }}
                />
                <span style={{ position: "relative" }}>{r.ref}</span>
              </span>
              <span style={{ fontWeight: 700 }}>{r.score.toFixed(2)}</span>
              <span style={{ color: r.kept ? "#86efac" : "#fca5a5" }}>
                {r.kept ? "kept" : "dropped"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </motion.li>
  );
}

export function Countdown({
  left,
  total,
  color,
}: {
  left: number;
  total: number;
  color: string;
}) {
  return (
    <span
      aria-hidden
      style={{
        position: "absolute",
        left: 0,
        bottom: 0,
        height: 3,
        width: `${(Math.max(left - 1, 0) / total) * 100}%`,
        background: color,
        opacity: 0.55,
        transition: "width 1s linear",
      }}
    />
  );
}
