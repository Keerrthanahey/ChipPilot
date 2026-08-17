import { motion } from "framer-motion";
import { CheckCircle2, TrendingDown } from "lucide-react";

import { resultsPreview } from "../data/mockData";

export default function ResultsPreview() {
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
            RESULTS
          </span>

          <h2 className="section-title">
            Physical sign-off metrics
          </h2>

          <p className="section-subtitle">
            Post-route timing, area, and power metrics from
            OpenROAD's physical validation of the best candidate.
          </p>
        </motion.div>


        <div className="results-grid-landing">

          {resultsPreview.metrics.map((metric, i) => {

            const isPositive =
              metric.change.includes("-") ||
              metric.change === "PASS" ||
              metric.change === "CLEAN";

            return (
              <motion.div
                key={metric.label}
                className="result-card-landing"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: i * 0.06,
                  duration: 0.4,
                }}
              >
                <div className="rcl-top">
                  <span className="rcl-label">
                    {metric.label}
                  </span>

                  {metric.change && (
                    <span
                      className={`rcl-change ${isPositive ? "positive" : "neutral"}`}
                    >
                      {isPositive && (
                        <TrendingDown size={12} />
                      )}

                      {metric.change}
                    </span>
                  )}
                </div>

                <strong className="rcl-value">
                  {metric.value}
                </strong>

                {metric.unit && (
                  <span className="rcl-unit">
                    {metric.unit}
                  </span>
                )}

                {metric.label === "Timing Status" && (
                  <div className="rcl-pass-badge">
                    <CheckCircle2 size={14} />
                    Timing Validated
                  </div>
                )}

                {metric.label === "Area" && (
                  <div className="rcl-bar-wrap">
                    <div
                      className="rcl-bar"
                      style={{ width: "72%" }}
                    />
                  </div>
                )}

              </motion.div>
            );
          })}

        </div>

      </div>
    </section>
  );
}
