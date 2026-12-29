"use client";

import { APPROVE_SECS, ASK_SECS, Countdown, MONO, Tick } from "./parts";
import type {
  ApprovalCard,
  QuestionCard,
  SourcesCard,
  UploadCard,
} from "./types";

type Decide = { current: ((v: number) => void) | null };

export function QuestionView({
  card,
  decideRef,
}: {
  card: QuestionCard;
  decideRef: Decide;
}) {
  return (
    <div
      style={{
        border:
          "1.5px solid color-mix(in srgb, var(--accent-2) 55%, transparent)",
        borderRadius: 14,
        padding: 16,
        background:
          "color-mix(in srgb, var(--accent-2) 7%, var(--bg-elevated))",
      }}
    >
      <div
        style={{
          fontFamily: MONO,
          fontSize: 10.5,
          letterSpacing: "0.12em",
          color: "var(--accent-2)",
          fontWeight: 600,
          marginBottom: 6,
        }}
      >
        QUESTION
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
        {card.q}
      </div>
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
                border: picked
                  ? "1.5px solid var(--accent-2)"
                  : "1.5px solid var(--border)",
                background: picked
                  ? "color-mix(in srgb, var(--accent-2) 14%, var(--bg-elevated))"
                  : "var(--bg-elevated)",
                color: "var(--text)",
                opacity: locked && !picked ? 0.5 : 1,
                fontFamily: "var(--font-body)",
                transition: "all 0.2s",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                {o.label}
                {picked && <Tick color="#7c3aed" />}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: 12.5,
                  color: "var(--text-secondary)",
                  marginTop: 1,
                }}
              >
                {o.detail}
              </span>
              {i === 0 && !locked && (
                <Countdown left={card.left} total={ASK_SECS} color="#7c3aed" />
              )}
            </button>
          );
        })}
      </div>
      {card.chosen === null && (
        <div
          style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 9 }}
        >
          Click a choice. The first one is picked in {card.left}s.
        </div>
      )}
    </div>
  );
}

export function ApprovalView({
  card,
  decideRef,
}: {
  card: ApprovalCard;
  decideRef: Decide;
}) {
  return (
    <div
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontFamily: MONO,
            fontSize: 10.5,
            letterSpacing: "0.12em",
            color: card.status === "posted" ? "#059669" : "var(--accent)",
            fontWeight: 600,
          }}
        >
          {card.status === "posted" || card.status === "approved"
            ? "APPROVED"
            : card.status === "rejected"
              ? "REJECTED"
              : "APPROVAL NEEDED"}
        </span>
        <span
          style={{
            fontFamily: MONO,
            fontSize: 10.5,
            color: "var(--text-muted)",
          }}
        >
          {card.status === "posted"
            ? "posted"
            : card.status === "approved"
              ? "posting"
              : card.status === "rejected"
                ? "nothing posted"
                : "draft, not posted"}
        </span>
      </div>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "6px 14px",
          margin: 0,
          fontSize: 13.5,
        }}
      >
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
        <div
          style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}
        >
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
              boxShadow:
                "0 4px 14px color-mix(in srgb, var(--accent) 30%, transparent)",
            }}
          >
            Approve
            <span
              style={{
                fontFamily: MONO,
                fontSize: 11,
                fontWeight: 500,
                opacity: 0.8,
                marginLeft: 8,
              }}
            >
              {card.left}s
            </span>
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
        <div
          style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 9 }}
        >
          In the real app nothing posts without a click. Here it auto-approves
          so the replay keeps going.
        </div>
      )}
      {card.status === "approved" && (
        <div
          style={{
            marginTop: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13.5,
            fontWeight: 600,
            color: "var(--accent)",
          }}
        >
          <span className="agent-spin agent-spin-light" /> Approved. Posting...
        </div>
      )}
      {card.status === "posted" && (
        <div
          style={{
            marginTop: 12,
            display: "flex",
            alignItems: "flex-start",
            gap: 9,
            color: "#059669",
          }}
        >
          <span style={{ marginTop: 2 }}>
            <Tick color="#10b981" />
          </span>
          <span style={{ fontSize: 14, fontWeight: 700 }}>
            {card.postedTitle}
            <span
              style={{
                display: "block",
                fontSize: 12.5,
                fontWeight: 500,
                color: "var(--text-secondary)",
              }}
            >
              {card.postedDetail}
            </span>
          </span>
        </div>
      )}
      {card.status === "rejected" && (
        <div
          style={{
            marginTop: 12,
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text-secondary)",
          }}
        >
          Nothing was posted.
        </div>
      )}
    </div>
  );
}

export function SourcesView({
  card,
  open,
  onToggle,
}: {
  card: SourcesCard;
  open: number | null;
  onToggle: (n: number) => void;
}) {
  return (
    <div style={{ marginLeft: 38 }}>
      <div
        style={{
          fontFamily: MONO,
          fontSize: 10.5,
          letterSpacing: "0.12em",
          color: "var(--text-muted)",
          marginBottom: 8,
          textTransform: "uppercase",
        }}
      >
        {card.items.length} cited sources
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {card.items.map((src) => {
          const on = open === src.n;
          return (
            <button
              key={src.n}
              className="edu-source"
              aria-expanded={on}
              onClick={() => onToggle(src.n)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                padding: "10px 12px",
                borderRadius: 12,
                border: on
                  ? "1.5px solid var(--accent)"
                  : "1.5px solid var(--border)",
                background: "var(--bg-elevated)",
                color: "var(--text)",
                fontFamily: "var(--font-body)",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  fontSize: 13,
                }}
              >
                <span
                  style={{
                    fontFamily: MONO,
                    fontWeight: 700,
                    color: "var(--accent)",
                  }}
                >
                  #{src.n}
                </span>
                <span
                  style={{ fontWeight: 600, flex: "1 1 150px", minWidth: 0 }}
                >
                  {src.lecture}
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 11,
                    padding: "2px 9px",
                    borderRadius: 999,
                    background: "var(--accent-light)",
                    color: "var(--accent)",
                  }}
                >
                  {src.range}
                </span>
              </span>
              <span
                style={{
                  display: "block",
                  marginTop: 6,
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: "var(--text-secondary)",
                }}
              >
                {on ? src.text : src.text.slice(0, 58) + "..."}
              </span>
              <span
                style={{
                  display: "block",
                  marginTop: 4,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "var(--accent)",
                }}
              >
                {on ? "Hide passage" : "Show passage"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function UploadView({
  card,
  onJump,
}: {
  card: UploadCard;
  onJump: () => void;
}) {
  const rows: [string, [number, number]][] = [
    ["Parse cues", card.cues],
    ["Merge into ~45s windows", card.windows],
    ["Embed in batches of up to 100", card.embedded],
    ["Upsert vectors to Pinecone", card.upserted],
  ];
  return (
    <div
      style={{
        border: card.ready
          ? "1.5px solid #10b981"
          : "1.5px solid color-mix(in srgb, var(--accent) 45%, transparent)",
        borderRadius: 14,
        padding: 16,
        background: card.ready
          ? "color-mix(in srgb, #10b981 9%, var(--bg-elevated))"
          : "color-mix(in srgb, var(--accent) 6%, var(--bg-elevated))",
      }}
    >
      <div
        style={{
          fontFamily: MONO,
          fontSize: 10.5,
          letterSpacing: "0.12em",
          color: "var(--accent)",
          fontWeight: 600,
          marginBottom: 4,
        }}
      >
        WORKER JOB
      </div>
      <div
        style={{
          fontFamily: MONO,
          fontSize: 12,
          color: "var(--text-secondary)",
          marginBottom: 12,
          overflowWrap: "anywhere",
        }}
      >
        {card.file}
      </div>
      <div style={{ display: "grid", gap: 11 }}>
        {rows.map(([label, [done, total]]) => {
          const full = total > 0 && done === total;
          return (
            <div key={label}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 5,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {label}
                  {full && <Tick color="#10b981" />}
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 12,
                    color: "var(--text-secondary)",
                    flexShrink: 0,
                  }}
                >
                  {total ? `${done} / ${total}` : "waiting"}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={total || 1}
                aria-valuenow={done}
                style={{
                  height: 6,
                  borderRadius: 4,
                  background: "var(--border)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${total ? (done / total) * 100 : 0}%`,
                    background: full ? "#10b981" : "var(--gradient)",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {card.ready && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            marginTop: 14,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 14.5,
              fontWeight: 700,
            }}
          >
            <Tick color="#10b981" />
            Ready to answer
          </span>
          <button
            onClick={onJump}
            style={{
              cursor: "pointer",
              padding: "9px 16px",
              borderRadius: 10,
              border: "none",
              background: "var(--gradient)",
              color: "var(--on-accent)",
              fontSize: 13.5,
              fontWeight: 700,
              fontFamily: "var(--font-body)",
            }}
          >
            Ask the course
          </button>
        </div>
      )}
    </div>
  );
}
