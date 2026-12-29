"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { APPROVE_SECS, ASK_SECS } from "./parts";
import type { Api, Demo, RunState, TraceItem, UploadCard } from "./types";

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

const EMPTY_UPLOAD: UploadCard = { kind: "upload", file: "", cues: [0, 0], windows: [0, 0], embedded: [0, 0], upserted: [0, 0], ready: false };

export function useReplay(demo: Demo) {
    const [idx, setIdx] = useState(0);
    const [runId, setRunId] = useState(0);
    const [s, setS] = useState<RunState>(EMPTY);
    const [reduced, setReduced] = useState<boolean | null>(null);
    const [started, setStarted] = useState(false);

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
            async tool(name, args, result, dur, extra) {
                const id = pushItem({ kind: "tool", name, args, status: "running" });
                if (extra?.progress) {
                    const frames = instant ? 1 : 20;
                    for (let f = 1; f <= frames; f++) {
                        await wait((extra.animMs ?? 1400) / frames);
                        extra.progress(f / frames);
                    }
                } else {
                    await wait(450 + dur);
                }
                upItem(id, { status: "done", result, dur, ranks: extra?.ranks });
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
            sources(items) {
                setCard(() => ({ kind: "sources", items }));
            },
            upload(p) {
                setCard((c) => ({ ...(c?.kind === "upload" ? c : EMPTY_UPLOAD), ...p }));
            },
            pause: wait,
            finish() {
                patch({ status: "done", streaming: false, elapsed });
            },
        };

        setS(EMPTY);
        demo.scenarios[idx].run(api).catch((e) => {
            if (e !== CANCEL) console.error(e);
        });
        return () => {
            token.cancelled = true;
            decideRef.current = null;
        };
    }, [demo, idx, runId, started, reduced]);

    // keep the newest content in view inside each panel (never scrolls the page)
    useEffect(() => {
        for (const el of [chatRef.current, traceRef.current]) {
            if (el && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
        }
    }, [s.trace.length, s.reply, s.card, s.userText]);

    const chooseTab = (i: number) => {
        setIdx(i);
        setRunId((n) => n + 1);
    };
    const replay = () => setRunId((n) => n + 1);

    return { s, idx, runId, chooseTab, replay, decideRef, frameRef, barRef, chatRef, traceRef };
}
