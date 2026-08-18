import { Brain, Cpu, BarChart3, Sparkles, GitBranch, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import ParticleField from "../components/ParticleField";

const futureFeatures = [
  {
    title: "Candidate Ranking",
    description: "ML-based ranking of RTL candidates using trained PPA prediction models.",
    icon: BarChart3,
    status: "planned",
  },
  {
    title: "PPA Prediction",
    description: "Predict area, timing, and power before running synthesis and STA.",
    icon: Sparkles,
    status: "planned",
  },
  {
    title: "Optimization Recommendations",
    description: "AI suggests pipeline insertion, retiming, and area optimization strategies.",
    icon: Brain,
    status: "planned",
  },
  {
    title: "Design Space Guidance",
    description: "Intelligent exploration of the design space using Bayesian optimization.",
    icon: GitBranch,
    status: "planned",
  },
  {
    title: "Anomaly Detection",
    description: "Detect unusual PPA results and timing violations automatically.",
    icon: Clock3,
    status: "planned",
  },
];

function AIOptimization() {
  return (
    <div className="app-container">
      <ParticleField />
      <Sidebar />
      <Navbar />

      <main className="main-content">
        <div className="page-container ai-page">

          {/* Header */}
          <div className="page-header">
            <div className="breadcrumb">
              <Link to="/">Dashboard</Link>
              <span>/</span>
              <strong>AI Optimization</strong>
            </div>

            <div>
              <h1 className="page-title">AI Optimization Engine</h1>
              <p className="page-subtitle">
                Machine learning-powered design optimization and recommendation system.
              </p>
            </div>
          </div>

          {/* Integration Ready Banner */}
          <div className="openroad-next-card">
            <div className="openroad-heading">
              <div className="openroad-icon" style={{ background: "rgba(155,124,255,0.1)", border: "1px solid rgba(155,124,255,0.2)" }}>
                <Brain size={24} style={{ color: "#9b7cff" }} />
              </div>
              <div>
                <div className="section-label" style={{ color: "#9b7cff" }}>
                  ML INTEGRATION ARCHITECTURE
                </div>
                <h2>Machine Learning Integration Pending</h2>
                <p>
                  The AI optimization engine is architecturally prepared for ML model integration.
                  Once a trained PPA prediction model is available, it will plug into the existing
                  candidate evaluation pipeline.
                </p>
              </div>
              <div className="openroad-status" style={{ display: "flex", alignItems: "center", gap: 6, color: "#e8b45a" }}>
                <Clock3 size={14} />
                INTEGRATION READY
              </div>
            </div>
          </div>

          {/* Future API Architecture */}
          <div className="card config-card">
            <div className="config-section-title">
              <div className="config-title-icon">
                <Cpu size={19} />
              </div>
              <div>
                <h2>Planned API Endpoints</h2>
                <p>ML backend integration points</p>
              </div>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {[
                { method: "GET", path: "/api/ml/status", description: "Check ML engine availability and model status" },
                { method: "POST", path: "/api/ml/predict", description: "Predict PPA metrics for an RTL candidate" },
                { method: "POST", path: "/api/ml/recommend", description: "Get optimization recommendations for a design" },
                { method: "POST", path: "/api/ml/rank", description: "Rank candidates using trained PPA model" },
              ].map((endpoint) => (
                <div
                  key={endpoint.path}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 4,
                      background: "rgba(53,214,154,0.1)",
                      color: "#35d69a",
                      fontSize: 11,
                      fontWeight: 700,
                      fontFamily: "monospace",
                    }}
                  >
                    {endpoint.method}
                  </span>
                  <code style={{ color: "#7895ff", fontSize: 13, fontFamily: "monospace" }}>
                    {endpoint.path}
                  </code>
                  <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
                    {endpoint.description}
                  </span>
                  <span
                    style={{
                      marginLeft: "auto",
                      padding: "2px 8px",
                      borderRadius: 4,
                      background: "rgba(232,180,90,0.1)",
                      color: "#e8b45a",
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: 0.5,
                    }}
                  >
                    NOT YET IMPLEMENTED
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Future Features */}
          <div className="card config-card">
            <div className="config-section-title">
              <div className="config-title-icon" style={{ background: "rgba(155,124,255,0.1)" }}>
                <Sparkles size={19} style={{ color: "#9b7cff" }} />
              </div>
              <div>
                <h2>Planned Capabilities</h2>
                <p>Features to be enabled with ML model integration</p>
              </div>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {futureFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "14px 16px",
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.05)",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "rgba(155,124,255,0.08)",
                        border: "1px solid rgba(155,124,255,0.15)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} style={{ color: "#9b7cff" }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: "#e5e9f0", fontSize: 14 }}>{feature.title}</strong>
                      <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 13, margin: "2px 0 0" }}>
                        {feature.description}
                      </p>
                    </div>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 4,
                        background: "rgba(232,180,90,0.1)",
                        color: "#e8b45a",
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: 0.5,
                        flexShrink: 0,
                      }}
                    >
                      PLANNED
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Current Pipeline */}
          <div className="openroad-next-card">
            <div className="section-label">CURRENT PIPELINE</div>
            <h2 style={{ marginBottom: 8 }}>What ChipPilot Does Today</h2>
            <p style={{ marginBottom: 20, color: "rgba(255,255,255,0.6)", fontSize: 13 }}>
              The current system uses algorithmic DSE with Yosys + OpenSTA for PPA evaluation.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              {[
                { label: "Candidate Generation", value: "Template-based", color: "#35d69a" },
                { label: "Functional Validation", value: "Structural check", color: "#35d69a" },
                { label: "PPA Evaluation", value: "Yosys + OpenSTA", color: "#35d69a" },
                { label: "Selection", value: "Min area, WNS >= 0", color: "#35d69a" },
                { label: "ML Ranking", value: "Integration Ready", color: "#e8b45a" },
                { label: "AI Recommendations", value: "Integration Ready", color: "#e8b45a" },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>
                    {item.label.toUpperCase()}
                  </span>
                  <strong style={{ display: "block", color: item.color, fontSize: 13, marginTop: 4 }}>
                    {item.value}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link to="/optimization" className="secondary-button">
              View Optimization Pipeline
            </Link>
            <Link to="/" className="primary-button">
              Return to Dashboard
            </Link>
          </div>

        </div>
      </main>
    </div>
  );
}

export default AIOptimization;
