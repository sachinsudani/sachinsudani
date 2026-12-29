"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ApprovalView, QuestionView, SourcesView, UploadView } from "./cards";
import { MONO, TraceRow, ease } from "./parts";
import type { Demo } from "./types";
import { useReplay } from "./useReplay";

export default function DemoPlayer({ demo }: { demo: Demo }) {
  const {
    s,
    idx,
    runId,
    chooseTab,
    replay,
    decideRef,
    frameRef,
    barRef,
    chatRef,
    traceRef,
  } = useReplay(demo);
  const [flowIdx, setFlowIdx] = useState(demo.defaultFlow);
  const [open, setOpen] = useState<number | null>(null);
  const toggle = (n: number) => setOpen((o) => (o === n ? null : n));

  useEffect(() => {
    setOpen(null);
  }, [idx, runId]);

  const toolCalls = s.trace.filter((t) => t.kind === "tool").length;
  const steps = s.trace.filter((t) => t.kind !== "note").length;
  const card = s.card;

  const statusMeta =
    s.status === "waiting"
      ? { label: "Waiting for you", color: "#f59e0b" }
      : s.status === "done"
        ? { label: "Run complete", color: "#10b981" }
        : s.status === "running"
          ? { label: "Running", color: "#3b82f6" }
          : { label: "Ready", color: "#94a3b8" };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n =
      (i + (e.key === "ArrowRight" ? 1 : demo.scenarios.length - 1)) %
      demo.scenarios.length;
    chooseTab(n);
    (document.getElementById(`agent-tab-${n}`) as HTMLElement | null)?.focus();
  };

  return (
    <>
      {/* scenario tabs */}
      <div
        role="tablist"
        aria-label={demo.scenariosLabel}
        className="agent-tabs"
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          justifyContent: "center",
          marginBottom: 16,
        }}
      >
        {demo.scenarios.map((sc, i) => {
          const on = i === idx;
          return (
            <button
              key={sc.id}
              id={`agent-tab-${i}`}
              role="tab"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => chooseTab(i)}
              onKeyDown={(e) => onTabKey(e, i)}
              style={{
                cursor: "pointer",
                textAlign: "left",
                padding: "10px 18px",
                borderRadius: 12,
                border: on
                  ? "1.5px solid transparent"
                  : "1.5px solid var(--border)",
                background: on ? "var(--gradient)" : "var(--bg-elevated)",
                color: on ? "var(--on-accent)" : "var(--text)",
                boxShadow: on
                  ? "0 6px 20px color-mix(in srgb, var(--accent) 28%, transparent)"
                  : "var(--shadow-sm)",
                transition: "all 0.25s",
                fontFamily: "var(--font-body)",
              }}
            >
              <span style={{ display: "block", fontSize: 14, fontWeight: 700 }}>
                {sc.label}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: 12,
                  opacity: on ? 0.9 : 0.7,
                  marginTop: 1,
                  color: on ? "inherit" : "var(--text-secondary)",
                }}
              >
                {sc.hint}
              </span>
            </button>
          );
        })}
      </div>

      {/* window */}
      <div
        ref={frameRef}
        style={{
          border: "1px solid var(--border)",
          borderRadius: 18,
          background: "var(--bg-elevated)",
          boxShadow:
            "var(--shadow-lg), 0 0 0 6px color-mix(in srgb, var(--accent) 6%, transparent)",
          overflow: "hidden",
        }}
      >
        {/* title bar */}
        <div
          ref={barRef}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "11px 16px",
            borderBottom: "1px solid var(--border)",
            background: "var(--bg-subtle)",
            flexWrap: "wrap",
          }}
        >
          <span aria-hidden style={{ display: "inline-flex", gap: 6 }}>
            {["#f87171", "#fbbf24", "#34d399"].map((c) => (
              <span
                key={c}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: c,
                }}
              />
            ))}
          </span>
          <span
            style={{
              fontFamily: MONO,
              fontSize: 12,
              color: "var(--text-secondary)",
            }}
          >
            {demo.windowTitle}
          </span>
          <span
            aria-live="polite"
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              fontFamily: MONO,
              fontSize: 11,
              fontWeight: 600,
              color: statusMeta.color,
            }}
          >
            <span
              aria-hidden
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: statusMeta.color,
                boxShadow: `0 0 0 3px color-mix(in srgb, ${statusMeta.color} 25%, transparent)`,
              }}
            />
            {statusMeta.label}
          </span>
        </div>

        <div className="agent-grid">
          {/* chat */}
          <div
            ref={chatRef}
            className="agent-panel agent-chat"
            aria-label="Chat"
            style={{
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                fontFamily: MONO,
                fontSize: 10.5,
                letterSpacing: "0.12em",
                color: "var(--text-muted)",
                textTransform: "uppercase",
              }}
            >
              Chat
            </div>

            {s.userText && (
              <motion.div
                key={`u-${idx}-${runId}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease }}
                style={{ alignSelf: "flex-end", maxWidth: "88%" }}
              >
                <div
                  style={{
                    background: "var(--gradient)",
                    color: "var(--on-accent)",
                    padding: "11px 15px",
                    borderRadius: "16px 16px 4px 16px",
                    fontSize: 14.5,
                    lineHeight: 1.55,
                    fontWeight: 500,
                  }}
                >
                  {s.attachment && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontFamily: MONO,
                        fontSize: 11.5,
                        background: "rgba(255,255,255,0.22)",
                        padding: "4px 9px",
                        borderRadius: 8,
                        marginBottom: 8,
                        maxWidth: "100%",
                        overflowWrap: "anywhere",
                      }}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden
                      >
                        <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
                        <path d="M14 3v5h5" />
                      </svg>
                      {s.attachment}
                    </span>
                  )}
                  <div>{s.userText}</div>
                </div>
              </motion.div>
            )}

            {(s.reply || s.streaming) && (
              <div
                style={{ display: "flex", gap: 10, alignItems: "flex-start" }}
              >
                <span
                  aria-hidden
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 9,
                    background: "var(--gradient)",
                    color: "var(--on-accent)",
                    fontFamily: "var(--font-heading)",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {demo.avatar}
                </span>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14.5,
                    lineHeight: 1.65,
                    color: "var(--text)",
                    whiteSpace: "pre-wrap",
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    padding: "10px 14px",
                    borderRadius: "4px 16px 16px 16px",
                    minWidth: 0,
                  }}
                >
                  {s.reply.split(/(\[#\d+\])/).map((part, i) => {
                    const m = part.match(/^\[#(\d+)\]$/);
                    if (!m) return part;
                    const n = Number(m[1]);
                    return (
                      <button
                        key={i}
                        className="edu-cite"
                        aria-label={`Show source ${n}`}
                        onClick={() => setOpen(n)}
                      >
                        #{n}
                      </button>
                    );
                  })}
                  {s.streaming && <span className="agent-caret" aria-hidden />}
                </p>
              </div>
            )}

            {/* cards */}
            <AnimatePresence mode="popLayout">
              {card && (
                <motion.div
                  key={card.kind}
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4, ease }}
                >
                  {card.kind === "question" && (
                    <QuestionView card={card} decideRef={decideRef} />
                  )}
                  {card.kind === "approval" && (
                    <ApprovalView card={card} decideRef={decideRef} />
                  )}
                  {card.kind === "sources" && (
                    <SourcesView card={card} open={open} onToggle={toggle} />
                  )}
                  {card.kind === "upload" && (
                    <UploadView card={card} onJump={() => chooseTab(0)} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* trace (always dark, reads like a terminal) */}
          <div
            ref={traceRef}
            className="agent-panel"
            aria-label={demo.traceTitle}
            style={{ padding: 20, background: "#0b1020", color: "#e2e8f0" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: 10.5,
                  letterSpacing: "0.12em",
                  color: "#94a3b8",
                  textTransform: "uppercase",
                }}
              >
                {demo.traceTitle}
              </span>
              <span
                style={{ fontFamily: MONO, fontSize: 10.5, color: "#64748b" }}
              >
                sample data
              </span>
            </div>
            {s.trace.length === 0 ? (
              <p
                style={{
                  fontFamily: MONO,
                  fontSize: 12.5,
                  color: "#64748b",
                  margin: 0,
                }}
              >
                {"> waiting for a prompt"}
                <span
                  className="agent-caret"
                  aria-hidden
                  style={{ background: "#60a5fa" }}
                />
              </p>
            ) : (
              <ol style={{ margin: 0, padding: 0, display: "grid", gap: 8 }}>
                {s.trace.map((it) => (
                  <TraceRow key={it.id} it={it} />
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* stats + replay */}
        <div
          className="agent-stats"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            flexWrap: "wrap",
            padding: "12px 18px",
            borderTop: "1px solid var(--border)",
            background: "var(--bg-subtle)",
          }}
        >
          {[
            ["Steps", String(steps)],
            [demo.callsLabel, String(toolCalls)],
            ["Time", `${(s.elapsed / 1000).toFixed(1)}s`],
          ].map(([k, v]) => (
            <span
              key={k}
              style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}
            >
              <span
                style={{
                  fontSize: 12,
                  color: "var(--text-muted)",
                  fontWeight: 500,
                }}
              >
                {k}
              </span>
              <span
                className="grad-text"
                style={{
                  fontFamily: MONO,
                  fontSize: 17,
                  fontWeight: 700,
                  minWidth: 24,
                }}
              >
                {v}
              </span>
            </span>
          ))}
          <button
            onClick={replay}
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
              padding: "8px 16px",
              borderRadius: 10,
              border: "1.5px solid var(--border-hover)",
              background: "var(--bg-elevated)",
              color: "var(--text)",
              fontSize: 13.5,
              fontWeight: 600,
              fontFamily: "var(--font-body)",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Replay
          </button>
        </div>

        {/* honesty label */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "11px 18px",
            borderTop:
              "1px solid color-mix(in srgb, var(--accent-2) 30%, transparent)",
            background:
              "color-mix(in srgb, var(--accent-2) 10%, var(--bg-elevated))",
            fontSize: 13.5,
            lineHeight: 1.5,
            fontWeight: 600,
            color: "var(--text)",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--accent-2)"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden
            style={{ flexShrink: 0 }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 7.5v.5" />
          </svg>
          <span>
            {demo.honesty}
            {demo.repo && (
              <>
                {" "}
                <a
                  href={demo.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "var(--accent)",
                    textDecoration: "underline",
                    whiteSpace: "nowrap",
                  }}
                >
                  View code on GitHub
                </a>
              </>
            )}
          </span>
        </div>
      </div>

      {/* how it is built */}
      <div style={{ marginTop: 44 }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 14,
            flexWrap: "wrap",
          }}
        >
          <h3
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              margin: 0,
            }}
          >
            How it is built
          </h3>
          <span
            style={{
              fontFamily: MONO,
              fontSize: 11.5,
              color: "var(--text-muted)",
            }}
          >
            Hover or tap a card
          </span>
        </div>
        <div
          className={`agent-flow${demo.flow.length > 6 ? " agent-flow-7" : ""}`}
        >
          {demo.flow.map((f, i) => {
            const on = i === flowIdx;
            const side = i === demo.flow.length - 1;
            return (
              <button
                key={f.title}
                className={`spot agent-flow-card${i < demo.flow.length - 2 ? " agent-flow-arrow" : ""}`}
                onMouseEnter={() => setFlowIdx(i)}
                onFocus={() => setFlowIdx(i)}
                onClick={() => setFlowIdx(i)}
                aria-pressed={on}
                style={{
                  textAlign: "left",
                  cursor: "pointer",
                  padding: "14px 14px 15px",
                  borderRadius: 14,
                  border: side
                    ? "1.5px dashed var(--border-hover)"
                    : "1.5px solid var(--border)",
                  background: on
                    ? "color-mix(in srgb, var(--accent) 9%, var(--bg-elevated))"
                    : "var(--bg-elevated)",
                  borderColor: on
                    ? "var(--accent)"
                    : side
                      ? "var(--border-hover)"
                      : "var(--border)",
                  boxShadow: on
                    ? "0 8px 24px color-mix(in srgb, var(--accent) 16%, transparent)"
                    : "var(--shadow-sm)",
                  transform: on ? "translateY(-3px)" : "none",
                  transition: "all 0.25s",
                  color: "var(--text)",
                  fontFamily: "var(--font-body)",
                }}
              >
                <span
                  style={{
                    display: "block",
                    fontFamily: MONO,
                    fontSize: 10.5,
                    letterSpacing: "0.1em",
                    color: on ? "var(--accent-2)" : "var(--text-muted)",
                    textTransform: "uppercase",
                    marginBottom: 6,
                    fontWeight: 600,
                  }}
                >
                  {f.tag}
                </span>
                <span
                  style={{
                    display: "block",
                    fontFamily: "var(--font-heading)",
                    fontSize: 15,
                    fontWeight: 700,
                    lineHeight: 1.25,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {f.title}
                </span>
              </button>
            );
          })}
        </div>
        <p
          aria-live="polite"
          style={{
            margin: "14px 0 0",
            minHeight: 52,
            padding: "13px 16px",
            borderRadius: 12,
            background: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            borderLeft: "3px solid var(--accent)",
            fontSize: 14.5,
            lineHeight: 1.6,
            color: "var(--text-secondary)",
          }}
        >
          <strong style={{ color: "var(--text)" }}>
            {demo.flow[flowIdx].title}.
          </strong>{" "}
          {demo.flow[flowIdx].line}
        </p>
      </div>
    </>
  );
}
