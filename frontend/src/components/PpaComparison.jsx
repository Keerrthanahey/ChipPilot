import { motion } from "framer-motion";
import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";

import { beforeAfter } from "../data/mockData";

export default function PpaComparison() {
  const { before, after } = beforeAfter;

  const metrics = [
    {
      key: "area",
      label: "Area",
      icon: "A",
      color: "#557cff",
    },
    {
      key: "wns",
      label: "WNS",
      icon: "W",
      color: "#35d69a",
    },
    {
      key: "timing",
      label: "Timing",
      icon: "T",
      color: "#9b7cff",
    },
    {
      key: "cellCount",
      label: "Cell Count",
      icon: "C",
      color: "#e8b45a",
    },
    {
      key: "power",
      label: "Power",
      icon: "P",
      color: "#ff6f83",
    },
  ];

  return (
    <section className="landing-section">
      <div className="section-container">

        <motion.div
          className="section-header-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <span className="eyebrow-text">
            BEFORE / AFTER
          </span>

          <h2 className="section-title">
            Measurable PPA improvements
          </h2>

          <p className="section-subtitle">
            Compare the original RTL against ChipPilot's optimized
            implementation side-by-side.
          </p>
        </motion.div>


        <motion.div
          className="comparison-card"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >

          {/* HEADER */}
          <div className="comparison-header">
            <div className="comparison-col-header">
              <span className="comparison-label before">
                {before.label}
              </span>
            </div>

            <div className="comparison-arrow-center">
              <div className="comparison-arrow-circle">
                <ArrowRight size={20} />
              </div>
            </div>

            <div className="comparison-col-header">
              <span className="comparison-label after">
                {after.label}
              </span>
            </div>
          </div>


          {/* METRIC ROWS */}
          <div className="comparison-rows">

            {metrics.map((metric, i) => {

              const beforeVal = before[metric.key];
              const afterVal = after[metric.key];
              const isImproved = metric.key === "wns"
                ? parseFloat(afterVal) > parseFloat(beforeVal)
                : metric.key === "area" || metric.key === "cellCount" || metric.key === "power"
                ? parseFloat(afterVal) < parseFloat(beforeVal)
                : afterVal === "PASS";

              return (
                <motion.div
                  key={metric.key}
                  className="comparison-row"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: i * 0.06,
                    duration: 0.4,
                  }}
                >
                  <div className="comparison-metric-before">
                    <span
                      className="comparison-metric-icon"
                      style={{
                        background: `rgba(${hexToRgb(metric.color)}, 0.1)`,
                        color: metric.color,
                      }}
                    >
                      {metric.icon}
                    </span>

                    <div>
                      <span className="comparison-metric-label">
                        {metric.label}
                      </span>

                      <strong>{beforeVal}</strong>
                    </div>
                  </div>

                  <div className="comparison-change">
                    {isImproved ? (
                      <TrendingDown
                        size={16}
                        className="change-positive"
                      />
                    ) : (
                      <TrendingUp
                        size={16}
                        className="change-neutral"
                      />
                    )}

                    <span className="comparison-delta">
                      {metric.key === "timing"
                        ? beforeVal === "FAIL"
                          ? "PASS"
                          : afterVal
                        : afterVal}
                    </span>
                  </div>

                  <div className="comparison-metric-after">
                    <span
                      className="comparison-metric-icon"
                      style={{
                        background: `rgba(${hexToRgb(metric.color)}, 0.1)`,
                        color: metric.color,
                      }}
                    >
                      {metric.icon}
                    </span>

                    <div>
                      <span className="comparison-metric-label">
                        {metric.label}
                      </span>

                      <strong
                        className={
                          isImproved ? "success-text" : ""
                        }
                      >
                        {afterVal}
                      </strong>
                    </div>
                  </div>
                </motion.div>
              );
            })}

          </div>

        </motion.div>

      </div>
    </section>
  );
}


function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : "85, 124, 255";
}
