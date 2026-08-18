import { motion } from "framer-motion";
import {
  Code2,
  Brain,
  BarChart3,
  Clock,
  Cpu,
  GitBranch,
} from "lucide-react";

import TiltCard from "./TiltCard";
import { domainCards } from "../data/mockData";

const iconMap = {
  Code2,
  Brain,
  BarChart3,
  Clock,
  Cpu,
  GitBranch,
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  }),
};

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : "85, 124, 255";
}

export default function DomainCards() {
  return (
    <section className="landing-section" id="features">
      <div className="section-container">

        <motion.div
          className="section-header-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <span className="eyebrow-text">
            CAPABILITIES
          </span>

          <h2 className="section-title">
            Full-stack RTL optimization
          </h2>

          <p className="section-subtitle">
            From source upload to physical sign-off — every stage
            is handled by ChipPilot's integrated pipeline.
          </p>
        </motion.div>


        <div className="domain-grid">

          {domainCards.map((card, i) => {

            const Icon = iconMap[card.icon];

            return (
              <motion.div
                key={card.title}
                custom={i}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
              >
                <TiltCard className="domain-card">

                  <div
                    className="domain-icon"
                    style={{
                      background: `rgba(${hexToRgb(card.color)}, 0.1)`,
                      color: card.color,
                    }}
                  >
                    {Icon && <Icon size={22} />}
                  </div>

                  <h3>{card.title}</h3>

                  <p>{card.description}</p>

                  <span
                    className="domain-metadata"
                    style={{ color: card.color }}
                  >
                    {card.metadata}
                  </span>

                </TiltCard>
              </motion.div>
            );
          })}

        </div>

      </div>
    </section>
  );
}
