import { motion } from "framer-motion";
import { workflowSteps } from "../data/mockData";

export default function Workflow() {
  return (
    <section
      id="workflow"
      style={{
        position: "relative",
        padding: "100px 40px",
        background: "linear-gradient(180deg, #080d18 0%, #0c1220 50%, #080d18 100%)",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ textAlign: "center", marginBottom: 60 }}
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
              marginBottom: 20,
            }}
          >
            PIPELINE
          </div>
          <h2
            style={{
              fontSize: "clamp(28px, 3.5vw, 42px)",
              fontWeight: 800,
              color: "#f5f7fb",
              letterSpacing: "-1.5px",
              lineHeight: 1.15,
            }}
          >
            End-to-End RTL DSE Pipeline
          </h2>
          <p style={{ color: "#a1aec3", fontSize: 15, marginTop: 12, maxWidth: 560, marginInline: "auto" }}>
            From source upload through physical design validation — every stage automated and tracked.
          </p>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 18,
          }}
          className="workflow-grid"
        >
          {workflowSteps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.5 }}
              style={{
                padding: "28px 24px",
                borderRadius: 14,
                border: "1px solid rgba(85,124,255,0.1)",
                background: "rgba(17,26,44,0.5)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 2,
                  background: `linear-gradient(90deg, ${step.color}, transparent)`,
                  opacity: 0.6,
                }}
              />
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: step.color,
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: `${step.color}15`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {step.number}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#e5e7ee" }}>{step.title}</span>
              </div>
              <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "#808ea6", margin: 0 }}>
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .workflow-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 560px) {
          .workflow-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
