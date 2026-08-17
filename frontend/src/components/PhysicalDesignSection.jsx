import { motion } from "framer-motion";
import {
  Layers3,
  Map,
  Activity,
  Route,
  Cpu,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

import { physicalDesignStages } from "../data/mockData";

const stageIcons = [Layers3, Map, Activity, Route, Cpu];

export default function PhysicalDesignSection() {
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
            PHYSICAL DESIGN
          </span>

          <h2 className="section-title">
            From RTL to layout
          </h2>

          <p className="section-subtitle">
            The selected best feasible candidate is passed through
            OpenROAD's full physical implementation flow.
          </p>
        </motion.div>


        <motion.div
          className="physical-flow-landing"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >

          {physicalDesignStages.map((stage, i) => {

            const Icon = stageIcons[i];
            const isLast = i === physicalDesignStages.length - 1;

            return (
              <div key={stage.name} className="physical-flow-item-wrapper">

                <motion.div
                  className={`physical-flow-item ${isLast ? "final" : ""}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.4 }}
                >
                  <div className="pfi-icon-wrap">
                    <Icon size={22} />
                  </div>

                  <div className="pfi-content">
                    <h4>{stage.name}</h4>
                    <p>{stage.description}</p>
                  </div>

                  <div className="pfi-status">
                    <CheckCircle2 size={14} />
                    READY
                  </div>
                </motion.div>

                {!isLast && (
                  <div className="pfi-connector">
                    <ArrowRight size={16} />
                  </div>
                )}

              </div>
            );
          })}

        </motion.div>


        {/* POLICY NOTE */}
        <motion.div
          className="policy-note"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Cpu size={18} />

          <div>
            <strong>Coarse-to-Fine Strategy</strong>

            <p>
              OpenROAD is not executed during candidate exploration.
              ChipPilot first performs fast RTL-level DSE using Yosys
              + OpenSTA, selects the best feasible candidate, and only
              then runs full physical design on that single candidate.
            </p>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
