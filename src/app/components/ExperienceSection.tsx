"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import { ScrollLine } from "./Interactive";

const ease = [0.4, 0, 0.2, 1] as const;

const EXPERIENCE = [
  {
    role: "Software Developer (Mid-Senior Full Stack & AI)",
    company: "Xenett",
    period: "2024 — Present",
    desc: "Practice management software for accounting workflow automation.",
    highlights: [
      "Built **Xenett Brain**, an in-product AI agent for bookkeepers: first commit to production in **6 weeks**, **70+ tools** over QuickBooks & Xero books, and every write gated on user approval",
      "Architected real-time email sync for Outlook & Gmail: a serverless pipeline (Lambda, SQS FIFO, Pub/Sub) with hand-built HMAC/OIDC verification and **zero mail lost** in production",
      "Led secrets & IAM hardening on AWS: centralized secrets in **SSM Parameter Store** and moved services to **least-privilege** execution roles",
      "Keep improving Brain on a release-every-few-weeks cadence: **bulk updates** to entries already in the books, **edit any field** of a posted entry, **unlink payments**, reusable **firm & client skills**, and question cards that ask instead of guessing",
      "Also: a firm-wide trial balance report that reconciles **to the penny**, Google & Microsoft OAuth, CRM integrations, and core accounting features",
    ],
  },
  {
    role: "Junior Full Stack Developer",
    company: "BKSoftech",
    period: "2022 — 2024",
    desc: "IT services & software development company.",
    highlights: [
      "Built the REST API behind **The Patidars**, a global community app serving **1M+ users**, on Node.js and **Neo4j**",
      "Designed **graph data models** and optimized **Cypher queries** for the Business & People modules, speeding up data-heavy endpoints",
      "Integrated **notifications, real-time messaging & logging** (OneSignal, Pusher, Slack) and kept high-traffic endpoints stable",
      "Shipped features for **live client projects**, including dynamic business feeds, with validation and error-handling best practices",
      "Finished the **100 Days of Code** challenge in **50 days**",
    ],
  },
];

export default function ExperienceSection() {
  const timelineRef = useRef<HTMLDivElement>(null);
  return (
    <section id="experience" style={{ padding: "120px 0" }}>
      <div style={{ maxWidth: "var(--max-width)", margin: "0 auto", padding: "0 40px" }}>
        <div
          className="sec-grid-responsive"
          style={{ display: "grid", gridTemplateColumns: "0.38fr 1fr", gap: "72px" }}
        >
          {/* Left */}
          <div>
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease }}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "var(--accent)",
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                fontWeight: 500,
                marginBottom: "12px",
              }}
            >
              01 — Experience
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, ease, delay: 0.1 }}
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "32px",
                fontWeight: 700,
                letterSpacing: "-0.025em",
                lineHeight: 1.15,
              }}
            >
              Where I&apos;ve
              <br />
              worked
              <div className="sec-underline" />
            </motion.div>
          </div>

          {/* Right — timeline */}
          <div ref={timelineRef} style={{ position: "relative" }}>
            {/* Timeline line fills as you scroll */}
            <ScrollLine targetRef={timelineRef} />
            {EXPERIENCE.map((exp, i) => (
              <motion.div
                key={exp.company}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.6, ease, delay: i * 0.12 }}
                style={{
                  position: "relative",
                  paddingLeft: "36px",
                  paddingBottom: i < EXPERIENCE.length - 1 ? "48px" : 0,
                }}
              >
                {/* Timeline dot */}
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "5px",
                    width: "12px",
                    height: "12px",
                    borderRadius: "50%",
                    background: "var(--gradient)",
                    boxShadow: "0 0 0 4px var(--accent-light)",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    marginBottom: "6px",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-heading)",
                      fontSize: "18px",
                      fontWeight: 600,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {exp.role}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "12px",
                      color: "var(--text-muted)",
                    }}
                  >
                    {exp.period}
                  </span>
                </div>
                <div
                  style={{ fontSize: "14px", color: "var(--accent)", fontWeight: 600, marginBottom: "10px" }}
                >
                  {exp.company}
                </div>
                <div style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.65 }}>
                  {exp.desc}
                </div>

                {/* Highlights — staggered */}
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-20px" }}
                  variants={{ visible: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } }}
                  style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "6px" }}
                >
                  {exp.highlights.map((hl) => (
                    <motion.div
                      key={hl}
                      variants={{
                        hidden: { opacity: 0, x: -12 },
                        visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease } },
                      }}
                      style={{
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                        paddingLeft: "16px",
                        position: "relative",
                        lineHeight: 1.6,
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          left: 0,
                          top: "8px",
                          width: "4px",
                          height: "4px",
                          borderRadius: "50%",
                          background: "var(--accent)",
                          display: "block",
                        }}
                      />
                      {hl.split("**").map((part, j) =>
                        j % 2 ? (
                          <strong key={j} style={{ color: "var(--text)", fontWeight: 600 }}>
                            {part}
                          </strong>
                        ) : (
                          part
                        ),
                      )}
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
