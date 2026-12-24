"use client";

import { motion } from "framer-motion";
import { CountUp, CursorGlow } from "./Interactive";

const ease = [0.4, 0, 0.2, 1] as const;

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.11, delayChildren: 0.15 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.72, ease } },
};

const fadeDown = {
  hidden: { opacity: 0, y: -16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};

const btnStagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.55 } },
};

const btnItem = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
};

export default function HeroSection() {
  return (
    <section
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      {/* Dot-grid texture */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(circle, var(--border-hover) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "radial-gradient(ellipse 65% 60% at 50% 42%, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 65% 60% at 50% 42%, black 30%, transparent 75%)",
          opacity: 0.6,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      <CursorGlow />

      {/* Ambient orbs */}
      <motion.div
        aria-hidden
        style={{
          position: "absolute",
          width: "700px",
          height: "700px",
          borderRadius: "50%",
          background: "var(--accent)",
          opacity: 0.12,
          filter: "blur(140px)",
          top: "-200px",
          left: "-180px",
          pointerEvents: "none",
          zIndex: 0,
        }}
        animate={{ x: [0, 50, 0], y: [0, -40, 0] }}
        transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        style={{
          position: "absolute",
          width: "500px",
          height: "500px",
          borderRadius: "50%",
          background: "var(--accent-2)",
          opacity: 0.1,
          filter: "blur(120px)",
          bottom: "-100px",
          right: "-100px",
          pointerEvents: "none",
          zIndex: 0,
        }}
        animate={{ x: [0, -40, 0], y: [0, 30, 0] }}
        transition={{ repeat: Infinity, duration: 11, ease: "easeInOut", delay: 2 }}
      />

      {/* Content */}
      <div
        style={{
          maxWidth: "var(--max-width)",
          margin: "0 auto",
          padding: "100px 40px 60px",
          width: "100%",
          position: "relative",
          zIndex: 1,
        }}
      >
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          style={{ textAlign: "center", maxWidth: "760px", margin: "0 auto" }}
        >
          {/* Availability badge */}
          <motion.div
            variants={fadeDown}
            style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}
          >
            <span
              className="hero-badge"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "9px",
                whiteSpace: "nowrap",
                padding: "7px 16px",
                borderRadius: "100px",
                border: "1px solid var(--border)",
                background: "var(--bg-elevated)",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                fontWeight: 500,
                color: "var(--text-secondary)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: "#10b981",
                  position: "relative",
                  display: "inline-block",
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    inset: "-3px",
                    borderRadius: "50%",
                    background: "#10b981",
                    opacity: 0.4,
                    animation: "pulse-ring 2s ease-out infinite",
                  }}
                />
              </span>
              Open to opportunities
              <span style={{ color: "var(--border-hover)" }}>·</span>
              <span style={{ color: "var(--accent)" }}>AI Engineer</span>
            </span>
          </motion.div>

          {/* Heading — each line staggered */}
          <motion.h1
            variants={fadeUp}
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(36px, 4.2vw, 54px)",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              marginBottom: "24px",
            }}
          >
            Sachin Sudani
            <br />
            <span className="grad-text">ships AI agents to production.</span>
          </motion.h1>

          {/* Description */}
          <motion.p
            variants={fadeUp}
            style={{
              fontSize: "17px",
              color: "var(--text-secondary)",
              lineHeight: 1.75,
              maxWidth: "640px",
              margin: "0 auto 28px",
            }}
          >
            I built Xenett Brain, an AI agent with 70+ tools that drafts accounting
            entries and posts only after a person approves. Live since October 2026.
          </motion.p>

          {/* Quick facts — the 8-second recruiter scan */}
          <motion.div
            variants={fadeUp}
            className="hero-facts"
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "36px",
            }}
          >
            {[
              { val: "4+", label: "Years Experience" },
              { val: "6 wks", label: "AI Agent to Prod" },
              { val: "AWS", label: "Cloud Practitioner" },
              { val: "Ahmedabad, IN", label: "Remote-friendly" },
            ].map((f) => (
              <div
                key={f.label}
                className="spot"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "10px 18px",
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  minWidth: "120px",
                }}
              >
                <span
                  className="grad-text"
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: "16px",
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                  }}
                >
                  <CountUp value={f.val} />
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    color: "var(--text-muted)",
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {f.label}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Buttons */}
          <motion.div
            variants={btnStagger}
            initial="hidden"
            animate="visible"
            style={{
              display: "flex",
              gap: "14px",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <motion.a
              variants={btnItem}
              href="#agent"
              whileHover={{ y: -2, boxShadow: "0 8px 24px color-mix(in srgb, var(--accent) 30%, transparent)" }}
              whileTap={{ scale: 0.97 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "13px 26px",
                background: "var(--gradient)",
                color: "var(--on-accent)",
                border: "none",
                borderRadius: "10px",
                boxShadow: "0 4px 18px color-mix(in srgb, var(--accent) 30%, transparent)",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "var(--font-body)",
                cursor: "pointer",
                textDecoration: "none",
              }}
            >
              <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M7 4.5v15a1 1 0 001.5.86l12.5-7.5a1 1 0 000-1.72L8.5 3.64A1 1 0 007 4.5z" />
              </svg>
              Watch the agent run
            </motion.a>

            <motion.a
              variants={btnItem}
              href="/Sachin-Sudani-Resume.pdf"
              download
              whileTap={{ scale: 0.97 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "13px 26px",
                background: "transparent",
                color: "var(--text)",
                border: "1.5px solid var(--border)",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "var(--font-body)",
                cursor: "pointer",
                textDecoration: "none",
                transition: "border-color 0.25s, color 0.25s",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--accent)";
                el.style.color = "var(--accent)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--border)";
                el.style.color = "var(--text)";
              }}
            >
              <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Resume
            </motion.a>

            <motion.a
              variants={btnItem}
              href="#experience"
              whileTap={{ scale: 0.97 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "13px 26px",
                background: "transparent",
                color: "var(--text)",
                border: "1.5px solid var(--border)",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "var(--font-body)",
                cursor: "pointer",
                textDecoration: "none",
                transition: "border-color 0.25s, color 0.25s",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--accent)";
                el.style.color = "var(--accent)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--border)";
                el.style.color = "var(--text)";
              }}
            >
              View experience
              <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </motion.a>

            <motion.a
              variants={btnItem}
              href="#contact"
              whileTap={{ scale: 0.97 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "13px 26px",
                background: "transparent",
                color: "var(--text)",
                border: "1.5px solid var(--border)",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: "var(--font-body)",
                cursor: "pointer",
                textDecoration: "none",
                transition: "border-color 0.25s, color 0.25s",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--accent)";
                el.style.color = "var(--accent)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "var(--border)";
                el.style.color = "var(--text)";
              }}
            >
              Let&apos;s talk
            </motion.a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
