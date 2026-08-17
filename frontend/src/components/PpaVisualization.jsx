import { motion } from "framer-motion";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { TrendingDown, Zap, BarChart3, Target } from "lucide-react";

import {
  paretoData,
  optimizationHistory,
} from "../data/mockData";

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {

    const data = payload[0].payload;

    return (
      <div className="chart-tooltip">
        <p className="tooltip-candidate">{data.candidate}</p>
        <p>
          Area: <strong>{data.area.toLocaleString()}</strong> um2
        </p>
        <p>
          WNS:{" "}
          <strong
            style={{
              color: data.wns >= 0 ? "#35d69a" : "#ff6f83",
            }}
          >
            {data.wns.toFixed(2)} ns
          </strong>
        </p>
        <p>
          Status:{" "}
          <strong
            style={{
              color: data.feasible ? "#35d69a" : "#ff6f83",
            }}
          >
            {data.feasible ? "FEASIBLE" : "INFEASIBLE"}
          </strong>
        </p>
      </div>
    );
  }

  return null;
};

export default function PpaVisualization() {

  const feasibleCount = paretoData.filter(
    (d) => d.feasible
  ).length;

  const bestArea = Math.min(
    ...paretoData
      .filter((d) => d.feasible)
      .map((d) => d.area)
  );

  const bestWns = Math.max(
    ...paretoData
      .filter((d) => d.feasible)
      .map((d) => d.wns)
  );

  const avgArea = Math.round(
    paretoData.reduce((s, d) => s + d.area, 0) /
      paretoData.length
  );

  return (
    <section className="landing-section" id="ppa">
      <div className="section-container">

        <motion.div
          className="section-header-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <span className="eyebrow-text">
            PPA EXPLORATION
          </span>

          <h2 className="section-title">
            Visualize your design space
          </h2>

          <p className="section-subtitle">
            Interactive Pareto charts, optimization convergence,
            and per-candidate breakdowns — all in real time.
          </p>
        </motion.div>


        <div className="ppa-grid">

          {/* PARETO CHART */}
          <motion.div
            className="ppa-chart-card"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="ppa-card-header">
              <div>
                <h3>Area vs. Timing (Pareto)</h3>
                <p>Each dot is an RTL candidate</p>
              </div>

              <div className="ppa-legend">
                <span className="legend-dot feasible" />
                <span>Feasible</span>

                <span className="legend-dot infeasible" />
                <span>Infeasible</span>
              </div>
            </div>

            <div className="pareto-chart-container">
              <ResponsiveContainer width="100%" height={320}>
                <ScatterChart
                  margin={{
                    top: 10,
                    right: 20,
                    bottom: 10,
                    left: 10,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e2d45"
                  />

                  <XAxis
                    type="number"
                    dataKey="area"
                    name="Area"
                    tick={{ fill: "#6f7d94", fontSize: 11 }}
                    axisLine={{ stroke: "#24324a" }}
                    tickLine={false}
                  />

                  <YAxis
                    type="number"
                    dataKey="wns"
                    name="WNS"
                    tick={{ fill: "#6f7d94", fontSize: 11 }}
                    axisLine={{ stroke: "#24324a" }}
                    tickLine={false}
                  />

                  <Tooltip content={<CustomTooltip />} />

                  <Scatter data={paretoData}>
                    {paretoData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={
                          entry.feasible
                            ? "#35d69a"
                            : "#ff6f83"
                        }
                        fillOpacity={0.85}
                        r={6}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            {/* METRIC ROW */}
            <div className="pareto-metrics">
              <div className="pareto-metric">
                <span>CANDIDATES</span>
                <strong>{paretoData.length}</strong>
              </div>

              <div className="pareto-metric">
                <span>FEASIBLE</span>
                <strong className="success-text">
                  {feasibleCount}
                </strong>
              </div>

              <div className="pareto-metric">
                <span>BEST AREA</span>
                <strong>{bestArea.toLocaleString()}</strong>
              </div>

              <div className="pareto-metric">
                <span>BEST WNS</span>
                <strong className="success-text">
                  {bestWns.toFixed(2)} ns
                </strong>
              </div>

              <div className="pareto-metric">
                <span>AVG AREA</span>
                <strong>{avgArea.toLocaleString()}</strong>
              </div>
            </div>
          </motion.div>


          {/* RIGHT COLUMN */}
          <div className="ppa-right-col">

            {/* CONVERGENCE */}
            <motion.div
              className="ppa-convergence-card"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="ppa-card-header">
                <div>
                  <h3>Optimization Convergence</h3>
                  <p>Area across DSE iterations</p>
                </div>

                <TrendingDown
                  size={18}
                  style={{ color: "#35d69a" }}
                />
              </div>

              <div className="convergence-chart">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={optimizationHistory}>
                    <defs>
                      <linearGradient
                        id="areaGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#557cff"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor="#557cff"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e2d45"
                    />

                    <XAxis
                      dataKey="run"
                      tick={{ fill: "#6f7d94", fontSize: 10 }}
                      axisLine={{ stroke: "#24324a" }}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{ fill: "#6f7d94", fontSize: 10 }}
                      axisLine={{ stroke: "#24324a" }}
                      tickLine={false}
                      domain={["dataMin - 500", "dataMax + 500"]}
                    />

                    <Area
                      type="monotone"
                      dataKey="area"
                      stroke="#557cff"
                      fill="url(#areaGrad)"
                      strokeWidth={2}
                      dot={(props) => {
                        const { cx, cy, payload } = props;
                        return (
                          <circle
                            key={payload.run}
                            cx={cx}
                            cy={cy}
                            r={4}
                            fill={
                              payload.feasible
                                ? "#35d69a"
                                : "#ff6f83"
                            }
                            stroke="none"
                          />
                        );
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>


            {/* METRIC CARDS */}
            <div className="ppa-mini-metrics">
              {[
                {
                  label: "TOTAL",
                  value: paretoData.length,
                  icon: BarChart3,
                  color: "#557cff",
                },
                {
                  label: "FEASIBLE",
                  value: feasibleCount,
                  icon: Target,
                  color: "#35d69a",
                },
                {
                  label: "BEST",
                  value: bestArea.toLocaleString(),
                  icon: Zap,
                  color: "#9b7cff",
                },
              ].map((metric) => {

                const MetricIcon = metric.icon;

                return (
                  <motion.div
                    key={metric.label}
                    className="ppa-mini-card"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4 }}
                  >
                    <div
                      className="ppa-mini-icon"
                      style={{
                        background: `rgba(${hexToRgb(metric.color)}, 0.1)`,
                        color: metric.color,
                      }}
                    >
                      <MetricIcon size={18} />
                    </div>

                    <span className="ppa-mini-label">
                      {metric.label}
                    </span>

                    <strong className="ppa-mini-value">
                      {metric.value}
                    </strong>
                  </motion.div>
                );
              })}
            </div>

          </div>

        </div>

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
