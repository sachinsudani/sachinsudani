"use client";

import { AnimatePresence, MotionConfig, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const ease = [0.4, 0, 0.2, 1] as const;
const MONO = "var(--font-mono)";

/* ---------- types ---------- */

type Draft = { vendor: string; date: string; amount: string; account: string; memo: string };

type TraceItem = {
  id: number;
  kind: "plan" | "tool" | "note";
  text?: string;
  name?: string;
  args?: string;
  result?: string;
  dur?: number;
  status: "running" | "done" | "skip";
};

type ApprovalCard = {
  kind: "approval";
  draft: Draft;
  status: "pending" | "approved" | "posted" | "rejected";
  left: number;
  postedTitle?: string;
  postedDetail?: string;
};

type QuestionCard = {
  kind: "question";
  q: string;
  options: { label: string; detail: string }[];
  chosen: number | null;
  left: number;
};

type RunState = {
  userText: string;
  attachment: string;
  reply: string;
  streaming: boolean;
  trace: TraceItem[];
  card: ApprovalCard | QuestionCard | null;
  elapsed: number;
  status: "idle" | "running" | "waiting" | "done";
};

const EMPTY: RunState = {
  userText: "",
  attachment: "",
  reply: "",
  streaming: false,
  trace: [],
  card: null,
  elapsed: 0,
  status: "idle",
};

type Api = {
  user(text: string, attachment?: string): Promise<void>;
  plan(text: string): Promise<void>;
  tool(name: string, args: string, result: string, dur: number): Promise<void>;
  note(text: string): void;
  say(text: string): Promise<void>;
  approve(draft: Draft): Promise<boolean>;
  posted(title: string, detail: string): void;
  ask(q: string, options: { label: string; detail: string }[]): Promise<number>;
  finish(): void;
};

type Scenario = { id: string; label: string; hint: string; run: (a: Api) => Promise<void> };

/* ---------- scripted runs (all data is invented) ---------- */

const BILL: Draft = {
  vendor: "Northwind Supplies",
  date: "2026-08-14",
  amount: "$1,240.00",
  account: "Packaging & Supplies",
  memo: "Invoice NW-20418",
};

const SCENARIOS: Scenario[] = [
  {
    id: "ask",
    label: "Ask the books",
    hint: "Read-only tools, no write",
    run: async (a) => {
      await a.user("How much did Maple Street Bakery spend on packaging last quarter? Is it up?");
      await a.plan("Pull Q3 and Q2 expenses, then find the biggest entry. Read-only, so no approval needed.");
      await a.tool(
        "get_financial_report",
        '{ client: "maple-street-bakery", report: "expenses_by_account", period: "2026-Q3" }',
        "Packaging & Supplies: $3,862.40",
        214,
      );
      await a.tool(
        "get_financial_report",
        '{ client: "maple-street-bakery", report: "expenses_by_account", period: "2026-Q2" }',
        "Packaging & Supplies: $3,448.10",
        198,
      );
      await a.tool(
        "find_ledger_entries",
        '{ account: "Packaging & Supplies", period: "2026-Q3", sort: "amount_desc", limit: 1 }',
        "41 entries. Largest: Northwind Supplies, $1,240.00, Aug 14",
        163,
      );
      await a.say(
        "Maple Street Bakery spent $3,862.40 on Packaging & Supplies in Q3 2026. That is $414.30 (12%) more than Q2.",
      );
      await a.say("The largest entry was $1,240.00 to Northwind Supplies on Aug 14. I only read the books. Nothing was changed.");
      a.finish();
    },
  },
  {
    id: "bill",
    label: "Bill PDF to draft entry",
    hint: "Read, check, draft, approve, post",
    run: async (a) => {
      await a.user("Please enter this bill for Maple Street Bakery.", "northwind-bill-0814.pdf");
      await a.plan("Read the PDF, check for a duplicate, create a draft bill, then ask before posting.");
      await a.tool(
        "read_document",
        '{ file: "northwind-bill-0814.pdf" }',
        "Northwind Supplies, $1,240.00, dated Aug 14, due Sep 13",
        842,
      );
      await a.tool(
        "check_duplicate",
        '{ vendor: "Northwind Supplies", amount: 1240.00, window_days: 90 }',
        "No matching bill or payment found",
        121,
      );
      await a.tool(
        "create_draft_bill",
        '{ vendor: "Northwind Supplies", date: "2026-08-14", amount: 1240.00, account: "Packaging & Supplies" }',
        "Draft DR-0071 created. Not posted yet",
        176,
      );
      await a.say("I read the bill and found no duplicate. I made a draft. Please check it before I post.");
      const ok = await a.approve(BILL);
      if (ok) {
        await a.tool("post_to_ledger", '{ draft: "DR-0071", target: "quickbooks" }', "Bill posted. PDF attached", 389);
        a.posted("Posted to QuickBooks", "Bill DR-0071 for Northwind Supplies, $1,240.00");
        await a.say("Done. The bill is posted to QuickBooks with the PDF attached.");
      } else {
        a.note("Rejected by the user. No write was made.");
        await a.say("Nothing was posted. The draft stays open so you can edit it.");
      }
      a.finish();
    },
  },
  {
    id: "ask-first",
    label: "Asks instead of guessing",
    hint: "Two vendors match, so it asks",
    run: async (a) => {
      await a.user("Record the $86.20 supplier charge from last Tuesday for Maple Street Bakery.");
      await a.plan("Two vendors could be named 'supplier'. Look them up first. Do not guess.");
      await a.tool(
        "find_ledger_entries",
        '{ query: "supplier", amount: 86.20, date: "2026-08-11" }',
        "2 vendors match: Northwind Supplies, Northgate Supply Co.",
        148,
      );
      const pick = await a.ask("Which vendor is this charge from?", [
        { label: "Northwind Supplies", detail: "Packaging. Last paid Aug 2" },
        { label: "Northgate Supply Co.", detail: "Cleaning. Last paid Jun 19" },
      ]);
      const vendor = pick === 0 ? "Northwind Supplies" : "Northgate Supply Co.";
      const account = pick === 0 ? "Packaging & Supplies" : "Cleaning & Sanitation";
      await a.tool(
        "check_duplicate",
        `{ vendor: "${vendor}", amount: 86.20, window_days: 30 }`,
        "No matching entry found",
        109,
      );
      await a.tool(
        "create_draft_bill",
        `{ vendor: "${vendor}", date: "2026-08-11", amount: 86.20, account: "${account}" }`,
        "Draft DR-0072 created. Not posted yet",
        171,
      );
      await a.say(`Thanks. I used ${vendor}. The draft is ready for your approval.`);
      const ok = await a.approve({
        vendor,
        date: "2026-08-11",
        amount: "$86.20",
        account,
        memo: "Supplier charge",
      });
      if (ok) {
        await a.tool("post_to_ledger", '{ draft: "DR-0072", target: "quickbooks" }', "Entry posted", 342);
        a.posted("Posted to QuickBooks", `Entry DR-0072 for ${vendor}, $86.20`);
        await a.say("Done. The charge is posted.");
      } else {
        a.note("Rejected by the user. No write was made.");
        await a.say("Nothing was posted. The draft stays open.");
      }
      a.finish();
    },
  },
];

const APPROVE_SECS = 6;
const ASK_SECS = 8;

/* ---------- pipeline cards ---------- */

const FLOW = [
  { tag: "01", title: "Chat over SSE", line: "Replies stream to the browser word by word over server-sent events, so the chat feels instant." },
  { tag: "02", title: "Agent loop", line: "Claude, through the Vercel AI SDK, picks a tool, reads the result and repeats until the job is done." },
  { tag: "03", title: "70+ tenant-scoped tools", line: "Every tool is limited to one tenant, so the agent only sees the client you are working on." },
  { tag: "04", title: "Approval gate", line: "Writes stop here. Duplicate checks run first, then a person approves or rejects. Nothing posts without a yes." },
  { tag: "05", title: "Ledger", line: "Approved entries post to QuickBooks or Xero. Posted entries can be edited in bulk, field by field, or unlinked from payments." },
  { tag: "Side lane", title: "BullMQ workers", line: "Uploaded statements, bills and receipts are read by BullMQ and Redis workers. One image runs in two modes, api and worker." },
];

/* ---------- small pieces ---------- */

function Tick({ color = "#34d399" }: { color?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Dash() {
  return <span aria-hidden style={{ width: 10, height: 2, borderRadius: 2, background: "#94a3b8", display: "inline-block" }} />;
}

function StatusIcon({ status }: { status: TraceItem["status"] }) {
  return (
    <span style={{ width: 16, height: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {status === "running" ? <span className="agent-spin" /> : status === "done" ? <Tick /> : <Dash />}
    </span>
  );
}

function TraceRow({ it }: { it: TraceItem }) {
  const label = it.kind === "plan" ? "PLAN" : it.kind === "note" ? "NOTE" : null;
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
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <StatusIcon status={it.status} />
        {label ? (
          <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: "#c4b5fd", fontWeight: 600 }}>{label}</span>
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
          <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 11, color: "#94a3b8", flexShrink: 0 }}>{it.dur} ms</span>
        )}
      </div>
      {it.text && <p style={{ margin: "7px 0 0 25px", fontSize: 13, lineHeight: 1.55, color: "#e2e8f0" }}>{it.text}</p>}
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
        <div style={{ margin: "6px 0 0 25px", fontSize: 12.5, lineHeight: 1.5, color: "#86efac", overflowWrap: "anywhere" }}>
          <span aria-hidden style={{ color: "#94a3b8" }}>{"-> "}</span>
          {it.result}
        </div>
      )}
    </motion.li>
  );
}

function Countdown({ left, total, color }: { left: number; total: number; color: string }) {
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

/* ---------- main component ---------- */

export default function AgentDemo() {
  const [idx, setIdx] = useState(0);
  const [runId, setRunId] = useState(0);
  const [s, setS] = useState<RunState>(EMPTY);
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [started, setStarted] = useState(false);
  const [flowIdx, setFlowIdx] = useState(1);

  const frameRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const traceRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(true);
  const decideRef = useRef<((v: number) => void) | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef, { amount: "some" });
  const barInView = useInView(barRef, { amount: 0.6 });

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    pausedRef.current = !inView;
  }, [inView]);

  useEffect(() => {
    if (barInView) setStarted(true);
  }, [barInView]);

  useEffect(() => {
    if (reduced === null) return;
    if (!reduced && !started) return;
    const instant = reduced;
    const token = { cancelled: false };
    const CANCEL = new Error("cancelled");
    let elapsed = 0;
    let nextId = 1;
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    const patch = (p: Partial<RunState>) => {
      if (!token.cancelled) setS((prev) => ({ ...prev, ...p }));
    };
    const upItem = (id: number, p: Partial<TraceItem>) => {
      if (!token.cancelled) setS((prev) => ({ ...prev, trace: prev.trace.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
    };
    const pushItem = (it: Omit<TraceItem, "id">) => {
      const id = nextId++;
      if (!token.cancelled) setS((prev) => ({ ...prev, trace: [...prev.trace, { ...it, id }] }));
      return id;
    };
    const wait = async (ms: number) => {
      if (instant) {
        elapsed += ms;
        return;
      }
      let left = ms;
      while (left > 0) {
        if (token.cancelled) throw CANCEL;
        const step = Math.min(50, left);
        await sleep(step);
        if (!pausedRef.current) {
          left -= step;
          elapsed += step;
          patch({ elapsed });
        }
      }
      if (token.cancelled) throw CANCEL;
    };
    const setCard = (fn: (c: RunState["card"]) => RunState["card"]) => {
      if (!token.cancelled) setS((prev) => ({ ...prev, card: fn(prev.card) }));
    };

    const api: Api = {
      async user(text, attachment = "") {
        patch({ status: "running", userText: text, attachment });
        await wait(instant ? 0 : 700);
      },
      async plan(text) {
        const id = pushItem({ kind: "plan", text, status: "running" });
        await wait(750);
        upItem(id, { status: "done" });
      },
      async tool(name, args, result, dur) {
        const id = pushItem({ kind: "tool", name, args, status: "running" });
        await wait(450 + dur);
        upItem(id, { status: "done", result, dur });
      },
      note(text) {
        pushItem({ kind: "note", text, status: "skip" });
      },
      async say(text) {
        const prefix = "";
        if (instant) {
          setS((prev) => ({ ...prev, reply: (prev.reply ? prev.reply + "\n\n" : prefix) + text }));
          return;
        }
        patch({ streaming: true });
        setS((prev) => ({ ...prev, reply: prev.reply ? prev.reply + "\n\n" : "" }));
        const tokens = text.match(/\S+\s*/g) ?? [];
        for (const t of tokens) {
          await wait(45);
          setS((prev) => ({ ...prev, reply: prev.reply + t }));
        }
        patch({ streaming: false });
        await wait(250);
      },
      async approve(draft) {
        if (instant) {
          setCard(() => ({ kind: "approval", draft, status: "approved", left: 0 }));
          return true;
        }
        let decision: boolean | null = null;
        decideRef.current = (v) => {
          decision = v === 1;
        };
        patch({ status: "waiting" });
        setCard(() => ({ kind: "approval", draft, status: "pending", left: APPROVE_SECS }));
        for (let sec = APPROVE_SECS; sec > 0 && decision === null; sec--) {
          setCard((c) => (c && c.kind === "approval" ? { ...c, left: sec } : c));
          for (let i = 0; i < 10 && decision === null; i++) await wait(100);
        }
        decideRef.current = null;
        const ok = decision === null ? true : decision;
        setCard((c) => (c && c.kind === "approval" ? { ...c, status: ok ? "approved" : "rejected", left: 0 } : c));
        patch({ status: "running" });
        await wait(500);
        return ok;
      },
      posted(title, detail) {
        setCard((c) => (c && c.kind === "approval" ? { ...c, status: "posted", postedTitle: title, postedDetail: detail } : c));
      },
      async ask(q, options) {
        if (instant) {
          setCard(() => ({ kind: "question", q, options, chosen: 0, left: 0 }));
          return 0;
        }
        let pick: number | null = null;
        decideRef.current = (v) => {
          pick = v;
        };
        patch({ status: "waiting" });
        setCard(() => ({ kind: "question", q, options, chosen: null, left: ASK_SECS }));
        for (let sec = ASK_SECS; sec > 0 && pick === null; sec--) {
          setCard((c) => (c && c.kind === "question" ? { ...c, left: sec } : c));
          for (let i = 0; i < 10 && pick === null; i++) await wait(100);
        }
        decideRef.current = null;
        const chosen: number = pick === null ? 0 : pick;
        setCard((c) => (c && c.kind === "question" ? { ...c, chosen, left: 0 } : c));
        patch({ status: "running" });
        await wait(600);
        return chosen;
      },
      finish() {
        patch({ status: "done", streaming: false, elapsed });
      },
    };

    setS(EMPTY);
    SCENARIOS[idx].run(api).catch((e) => {
      if (e !== CANCEL) console.error(e);
    });
    return () => {
      token.cancelled = true;
      decideRef.current = null;
    };
  }, [idx, runId, started, reduced]);

  // keep the newest content in view inside each panel (never scrolls the page)
  useEffect(() => {
    for (const el of [chatRef.current, traceRef.current]) {
      if (el && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
    }
  }, [s.trace.length, s.reply, s.card, s.userText]);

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

  const chooseTab = (i: number) => {
    setIdx(i);
    setRunId((n) => n + 1);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : SCENARIOS.length - 1)) % SCENARIOS.length;
    chooseTab(n);
    (document.getElementById(`agent-tab-${n}`) as HTMLElement | null)?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="agent" style={{ padding: "100px 0 110px", position: "relative" }}>
        <div className="agent-wrap" style={{ maxWidth: "var(--max-width)", margin: "0 auto", padding: "0 40px" }}>
          {/* header */}
          <div style={{ textAlign: "center", maxWidth: 700, margin: "0 auto 34px" }}>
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
              Agent in production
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
              Watch my agent <span className="grad-text">do the books.</span>
            </h2>
            <p style={{ fontSize: 16, color: "var(--text-secondary)", lineHeight: 1.7, margin: "0 auto" }}>
              Xenett Brain reads a client&apos;s books, drafts entries, and posts only after a person says yes. Pick a run. Click the buttons.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 18 }}>
              {["Live since Oct 2026", "70+ tools", "3,000+ unit tests"].map((c) => (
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
                    border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* scenario tabs */}
          <div
            role="tablist"
            aria-label="Agent scenarios"
            className="agent-tabs"
            style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 16 }}
          >
            {SCENARIOS.map((sc, i) => {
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
                    border: on ? "1.5px solid transparent" : "1.5px solid var(--border)",
                    background: on ? "var(--gradient)" : "var(--bg-elevated)",
                    color: on ? "var(--on-accent)" : "var(--text)",
                    boxShadow: on ? "0 6px 20px color-mix(in srgb, var(--accent) 28%, transparent)" : "var(--shadow-sm)",
                    transition: "all 0.25s",
                    fontFamily: "var(--font-body)",
                  }}
                >
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700 }}>{sc.label}</span>
                  <span style={{ display: "block", fontSize: 12, opacity: on ? 0.9 : 0.7, marginTop: 1, color: on ? "inherit" : "var(--text-secondary)" }}>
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
              boxShadow: "var(--shadow-lg), 0 0 0 6px color-mix(in srgb, var(--accent) 6%, transparent)",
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
                  <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
                ))}
              </span>
              <span style={{ fontFamily: MONO, fontSize: 12, color: "var(--text-secondary)" }}>xenett-brain / run / Maple Street Bakery</span>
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
              <div ref={chatRef} className="agent-panel agent-chat" aria-label="Chat" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.12em", color: "var(--text-muted)", textTransform: "uppercase" }}>Chat</div>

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
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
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
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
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
                      XB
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
                      {s.reply}
                      {s.streaming && <span className="agent-caret" aria-hidden />}
                    </p>
                  </div>
                )}

                {/* cards */}
                <AnimatePresence mode="popLayout">
                  {card?.kind === "question" && (
                    <motion.div
                      key="q"
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.4, ease }}
                      style={{
                        border: "1.5px solid color-mix(in srgb, var(--accent-2) 55%, transparent)",
                        borderRadius: 14,
                        padding: 16,
                        background: "color-mix(in srgb, var(--accent-2) 7%, var(--bg-elevated))",
                      }}
                    >
                      <div style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.12em", color: "var(--accent-2)", fontWeight: 600, marginBottom: 6 }}>
                        QUESTION
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>{card.q}</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        {card.options.map((o, i) => {
                          const picked = card.chosen === i;
                          const locked = card.chosen !== null;
                          return (
                            <button
                              key={o.label}
                              disabled={locked}
                              onClick={() => decideRef.current?.(i)}
                              style={{
                                position: "relative",
                                overflow: "hidden",
                                textAlign: "left",
                                cursor: locked ? "default" : "pointer",
                                padding: "10px 14px",
                                borderRadius: 10,
                                border: picked ? "1.5px solid var(--accent-2)" : "1.5px solid var(--border)",
                                background: picked ? "color-mix(in srgb, var(--accent-2) 14%, var(--bg-elevated))" : "var(--bg-elevated)",
                                color: "var(--text)",
                                opacity: locked && !picked ? 0.5 : 1,
                                fontFamily: "var(--font-body)",
                                transition: "all 0.2s",
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600 }}>
                                {o.label}
                                {picked && <Tick color="#7c3aed" />}
                              </span>
                              <span style={{ display: "block", fontSize: 12.5, color: "var(--text-secondary)", marginTop: 1 }}>{o.detail}</span>
                              {i === 0 && !locked && <Countdown left={card.left} total={ASK_SECS} color="#7c3aed" />}
                            </button>
                          );
                        })}
                      </div>
                      {card.chosen === null && (
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 9 }}>
                          Click a choice. The first one is picked in {card.left}s.
                        </div>
                      )}
                    </motion.div>
                  )}

                  {card?.kind === "approval" && (
                    <motion.div
                      key="a"
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.4, ease }}
                      style={{
                        border:
                          card.status === "posted"
                            ? "1.5px solid #10b981"
                            : card.status === "rejected"
                              ? "1.5px solid var(--border-hover)"
                              : "1.5px solid color-mix(in srgb, var(--accent) 55%, transparent)",
                        borderRadius: 14,
                        padding: 16,
                        background:
                          card.status === "posted"
                            ? "color-mix(in srgb, #10b981 9%, var(--bg-elevated))"
                            : "color-mix(in srgb, var(--accent) 6%, var(--bg-elevated))",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                        <span
                          style={{
                            fontFamily: MONO,
                            fontSize: 10.5,
                            letterSpacing: "0.12em",
                            color: card.status === "posted" ? "#059669" : "var(--accent)",
                            fontWeight: 600,
                          }}
                        >
                          {card.status === "posted" || card.status === "approved" ? "APPROVED" : card.status === "rejected" ? "REJECTED" : "APPROVAL NEEDED"}
                        </span>
                        <span style={{ fontFamily: MONO, fontSize: 10.5, color: "var(--text-muted)" }}>
                          {card.status === "posted" ? "posted" : card.status === "approved" ? "posting" : card.status === "rejected" ? "nothing posted" : "draft, not posted"}
                        </span>
                      </div>
                      <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 14px", margin: 0, fontSize: 13.5 }}>
                        {(
                          [
                            ["Vendor", card.draft.vendor],
                            ["Date", card.draft.date],
                            ["Amount", card.draft.amount],
                            ["Account", card.draft.account],
                            ["Memo", card.draft.memo],
                          ] as const
                        ).map(([k, v]) => (
                          <div key={k} style={{ display: "contents" }}>
                            <dt style={{ color: "var(--text-muted)", fontSize: 12.5 }}>{k}</dt>
                            <dd
                              style={{
                                margin: 0,
                                fontWeight: k === "Amount" ? 700 : 500,
                                fontFamily: k === "Amount" || k === "Date" ? MONO : "inherit",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {v}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {card.status === "pending" && (
                        <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                          <button
                            onClick={() => decideRef.current?.(1)}
                            style={{
                              position: "relative",
                              overflow: "hidden",
                              cursor: "pointer",
                              padding: "10px 20px",
                              borderRadius: 10,
                              border: "none",
                              background: "var(--gradient)",
                              color: "var(--on-accent)",
                              fontSize: 14,
                              fontWeight: 700,
                              fontFamily: "var(--font-body)",
                              boxShadow: "0 4px 14px color-mix(in srgb, var(--accent) 30%, transparent)",
                            }}
                          >
                            Approve
                            <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 500, opacity: 0.8, marginLeft: 8 }}>{card.left}s</span>
                            <Countdown left={card.left} total={APPROVE_SECS} color="#ffffff" />
                          </button>
                          <button
                            onClick={() => decideRef.current?.(0)}
                            style={{
                              cursor: "pointer",
                              padding: "10px 20px",
                              borderRadius: 10,
                              border: "1.5px solid var(--border-hover)",
                              background: "transparent",
                              color: "var(--text)",
                              fontSize: 14,
                              fontWeight: 600,
                              fontFamily: "var(--font-body)",
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {card.status === "pending" && (
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 9 }}>
                          In the real app nothing posts without a click. Here it auto-approves so the replay keeps going.
                        </div>
                      )}
                      {card.status === "approved" && (
                        <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600, color: "var(--accent)" }}>
                          <span className="agent-spin agent-spin-light" /> Approved. Posting...
                        </div>
                      )}
                      {card.status === "posted" && (
                        <div style={{ marginTop: 12, display: "flex", alignItems: "flex-start", gap: 9, color: "#059669" }}>
                          <span style={{ marginTop: 2 }}>
                            <Tick color="#10b981" />
                          </span>
                          <span style={{ fontSize: 14, fontWeight: 700 }}>
                            {card.postedTitle}
                            <span style={{ display: "block", fontSize: 12.5, fontWeight: 500, color: "var(--text-secondary)" }}>{card.postedDetail}</span>
                          </span>
                        </div>
                      )}
                      {card.status === "rejected" && (
                        <div style={{ marginTop: 12, fontSize: 14, fontWeight: 700, color: "var(--text-secondary)" }}>Nothing was posted.</div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* trace (always dark, reads like a terminal) */}
              <div
                ref={traceRef}
                className="agent-panel"
                aria-label="Agent trace"
                style={{ padding: 20, background: "#0b1020", color: "#e2e8f0" }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.12em", color: "#94a3b8", textTransform: "uppercase" }}>
                    Agent trace
                  </span>
                  <span style={{ fontFamily: MONO, fontSize: 10.5, color: "#64748b" }}>sample data</span>
                </div>
                {s.trace.length === 0 ? (
                  <p style={{ fontFamily: MONO, fontSize: 12.5, color: "#64748b", margin: 0 }}>
                    {"> waiting for a prompt"}
                    <span className="agent-caret" aria-hidden style={{ background: "#60a5fa" }} />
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
                ["Tool calls", String(toolCalls)],
                ["Time", `${(s.elapsed / 1000).toFixed(1)}s`],
              ].map(([k, v]) => (
                <span key={k} style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
                  <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>{k}</span>
                  <span className="grad-text" style={{ fontFamily: MONO, fontSize: 17, fontWeight: 700, minWidth: 24 }}>
                    {v}
                  </span>
                </span>
              ))}
              <button
                onClick={() => setRunId((n) => n + 1)}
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
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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
                borderTop: "1px solid color-mix(in srgb, var(--accent-2) 30%, transparent)",
                background: "color-mix(in srgb, var(--accent-2) 10%, var(--bg-elevated))",
                fontSize: 13.5,
                lineHeight: 1.5,
                fontWeight: 600,
                color: "var(--text)",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-2)" strokeWidth="2.2" strokeLinecap="round" aria-hidden style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 7.5v.5" />
              </svg>
              <span>Simulated replay with sample data. The real agent runs inside Xenett.</span>
            </div>
          </div>

          {/* how it is built */}
          <div style={{ marginTop: 44 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
              <h3 style={{ fontFamily: "var(--font-heading)", fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", margin: 0 }}>How it is built</h3>
              <span style={{ fontFamily: MONO, fontSize: 11.5, color: "var(--text-muted)" }}>Hover or tap a card</span>
            </div>
            <div className="agent-flow">
              {FLOW.map((f, i) => {
                const on = i === flowIdx;
                const side = i === FLOW.length - 1;
                return (
                  <button
                    key={f.title}
                    className={`spot agent-flow-card${i < 4 ? " agent-flow-arrow" : ""}`}
                    onMouseEnter={() => setFlowIdx(i)}
                    onFocus={() => setFlowIdx(i)}
                    onClick={() => setFlowIdx(i)}
                    aria-pressed={on}
                    style={{
                      textAlign: "left",
                      cursor: "pointer",
                      padding: "14px 14px 15px",
                      borderRadius: 14,
                      border: side ? "1.5px dashed var(--border-hover)" : "1.5px solid var(--border)",
                      background: on ? "color-mix(in srgb, var(--accent) 9%, var(--bg-elevated))" : "var(--bg-elevated)",
                      borderColor: on ? "var(--accent)" : undefined,
                      boxShadow: on ? "0 8px 24px color-mix(in srgb, var(--accent) 16%, transparent)" : "var(--shadow-sm)",
                      transform: on ? "translateY(-3px)" : "none",
                      transition: "all 0.25s",
                      color: "var(--text)",
                      fontFamily: "var(--font-body)",
                    }}
                  >
                    <span style={{ display: "block", fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.1em", color: on ? "var(--accent-2)" : "var(--text-muted)", textTransform: "uppercase", marginBottom: 6, fontWeight: 600 }}>
                      {f.tag}
                    </span>
                    <span style={{ display: "block", fontFamily: "var(--font-heading)", fontSize: 15, fontWeight: 700, lineHeight: 1.25, letterSpacing: "-0.01em" }}>{f.title}</span>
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
              <strong style={{ color: "var(--text)" }}>{FLOW[flowIdx].title}.</strong> {FLOW[flowIdx].line}
            </p>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
