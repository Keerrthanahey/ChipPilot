import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import ParticleField from "./ParticleField";
import ChipScene from "./ChipScene";

export default function Hero() {
  return (
    <section
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        background: "radial-gradient(ellipse at 30% 50%, rgba(85,124,255,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 20%, rgba(155,124,255,0.06) 0%, transparent 50%), #080d18",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(85,124,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(85,124,255,0.03) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          zIndex: 0,
        }}
      />

      <ParticleField />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 60,
          maxWidth: 1300,
          margin: "0 auto",
          padding: "120px 40px 80px",
          width: "100%",
          alignItems: "center",
        }}
        className="hero-grid"
      >
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 20,
              border: "1px solid rgba(85,124,255,0.2)",
              background: "rgba(85,124,255,0.06)",
              color: "#7895ff",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1.5,
              marginBottom: 28,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#35d69a",
                boxShadow: "0 0 8px #35d69a",
              }}
            />
            AI-ASSISTED RTL DSE
          </div>

          <h1
            style={{
              fontSize: "clamp(36px, 5vw, 60px)",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-2px",
              color: "#f5f7fb",
              marginBottom: 20,
            }}
          >
            Optimize RTL.
            <br />
            <span
              style={{
                background: "linear-gradient(135deg, #557cff, #9b7cff)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Find Better Silicon.
            </span>
          </h1>

          <p
            style={{
              fontSize: 16,
              lineHeight: 1.7,
              color: "#a1aec3",
              maxWidth: 520,
              marginBottom: 36,
            }}
          >
            ChipPilot uses AI-assisted design space exploration to evaluate
            RTL implementations, analyze PPA trade-offs, and identify
            timing-feasible optimizations.
          </p>

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <Link
              to="/upload"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 26px",
                borderRadius: 10,
                background: "linear-gradient(135deg, #557cff, #3f63e5)",
                color: "white",
                fontSize: 14,
                fontWeight: 700,
                textDecoration: "none",
                boxShadow: "0 4px 20px rgba(85,124,255,0.3)",
                transition: "transform 0.2s, box-shadow 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 6px 30px rgba(85,124,255,0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 4px 20px rgba(85,124,255,0.3)";
              }}
            >
              Start Optimization
              <ArrowRight size={16} />
            </Link>

            <a
              href="#workflow"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 26px",
                borderRadius: 10,
                border: "1px solid rgba(85,124,255,0.25)",
                background: "rgba(85,124,255,0.05)",
                color: "#a1aec3",
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
                transition: "border-color 0.2s, color 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(85,124,255,0.5)";
                e.currentTarget.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "rgba(85,124,255,0.25)";
                e.currentTarget.style.color = "#a1aec3";
              }}
            >
              Explore Workflow
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          style={{
            position: "relative",
            height: 420,
          }}
          className="hero-chip-container"
        >
          <ChipScene />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 20,
              background: "radial-gradient(circle at center, transparent 30%, #080d18 70%)",
              pointerEvents: "none",
            }}
          />
        </motion.div>
      </div>

      <a
        href="#stats"
        style={{
          position: "absolute",
          bottom: 30,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 2,
          color: "#53627a",
          animation: "heroBounce 2s infinite",
        }}
      >
        <ChevronDown size={28} />
      </a>

      <style>{`
        @keyframes heroBounce {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(8px); }
        }
        @media (max-width: 900px) {
          .hero-grid { grid-template-columns: 1fr !important; }
          .hero-chip-container { height: 280px !important; }
        }
        @media (max-width: 600px) {
          .hero-chip-container { height: 220px !important; }
        }
      `}</style>
    </section>
  );
}
