import { motion } from "framer-motion";
import { stats } from "../data/mockData";
import AnimatedNumber from "./AnimatedNumber";

export default function Stats() {
  return (
    <section
      id="stats"
      style={{
        position: "relative",
        padding: "80px 40px",
        background: "#080d18",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 24,
        }}
        className="stats-grid"
      >
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
            style={{
              textAlign: "center",
              padding: "32px 20px",
              borderRadius: 14,
              border: "1px solid rgba(85,124,255,0.1)",
              background: "rgba(17,26,44,0.5)",
            }}
          >
            <AnimatedNumber 
              value={stat.value} 
              suffix={stat.suffix} 
              suffixLabel={stat.suffixLabel} 
              style={{ fontSize: 40, fontWeight: 800, color: "#f5f7fb", letterSpacing: "-1px" }} 
            />
            <div style={{ marginTop: 8, fontSize: 14, fontWeight: 600, color: "#e5e7ee" }}>
              {stat.label}
            </div>
            <div style={{ marginTop: 4, fontSize: 12, color: "#6f7d94" }}>
              {stat.description}
            </div>
          </motion.div>
        ))}
      </div>
      <style>{`
        @media (max-width: 900px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 500px) {
          .stats-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
