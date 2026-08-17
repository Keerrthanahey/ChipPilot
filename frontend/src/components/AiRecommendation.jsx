import { motion } from "framer-motion";
import { Brain, ArrowUp, Minus } from "lucide-react";

import { aiRecommendation } from "../data/mockData";

const directionIcon = {
  up: <ArrowUp size={14} />,
  down: <ArrowUp size={14} style={{ transform: "rotate(180deg)" }} />,
  neutral: <Minus size={14} />,
};

export default function AiRecommendation() {
  const data = aiRecommendation;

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
            AI-ASSISTED
          </span>

          <h2 className="section-title">
            Intelligent design guidance
          </h2>

          <p className="section-subtitle">
            ChipPilot analyzes RTL patterns and recommends
            targeted transformations to improve PPA.
          </p>
        </motion.div>


        <motion.div
          className="ai-card"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="ai-card-left">

            <div className="ai-brain-icon">
              <Brain size={28} />
            </div>

            <div className="ai-rec-info">
              <span className="ai-label">
                RECOMMENDED TRANSFORMATION
              </span>

              <h3>{data.recommendation}</h3>

              <p className="ai-target">
                Target: <strong>{data.target}</strong>
              </p>
            </div>

          </div>


          <div className="ai-card-center">

            <span className="ai-label">
              DETECTED ISSUE
            </span>

            <p className="ai-problem">
              {data.problem}
            </p>

            <p className="ai-reason">
              {data.reason}
            </p>

          </div>


          <div className="ai-card-right">

            <div className="ai-confidence-ring">

              <svg viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#1e2d45"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#557cff"
                  strokeWidth="6"
                  strokeDasharray={`${data.confidence * 2.64} 264`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
              </svg>

              <div className="ai-confidence-text">
                <strong>{data.confidence}%</strong>
                <span>Confidence</span>
              </div>

            </div>

            <div className="ai-effects">
              {data.expectedEffect.map((effect) => (
                <div
                  key={effect.metric}
                  className="ai-effect-row"
                >
                  <span className="ai-effect-metric">
                    {effect.metric}
                  </span>

                  <span className="ai-effect-direction">
                    {directionIcon[effect.direction]}
                  </span>

                  <span className="ai-effect-text">
                    {effect.effect}
                  </span>
                </div>
              ))}
            </div>

          </div>

        </motion.div>

      </div>
    </section>
  );
}
