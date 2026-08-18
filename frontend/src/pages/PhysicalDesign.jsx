import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Activity,
  Layers3,
  Map,
  Route,
  Cpu,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import { getJobResults } from "../services/api";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import ParticleField from "../components/ParticleField";
import AnimatedNumber from "../components/AnimatedNumber";

function PhysicalDesign() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);

  const jobId = sessionStorage.getItem("chipPilotJobId") || "";

  useEffect(() => {
    if (!jobId) {
      setError("No job found. Please upload an RTL design first.");
      setLoading(false);
      return;
    }
    fetchResults();
  }, [jobId]);

  const fetchResults = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getJobResults(jobId);
      setResults(data);
    } catch (err) {
      setError(err.message || "Failed to fetch results. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const best = results?.best_candidate || null;
  const physicalDesign = results?.physical_design || null;
  const pdMetrics = physicalDesign?.metrics || {};

  const stages = [
    { name: "Floorplanning", icon: Layers3, key: "floorplan" },
    { name: "Placement", icon: Map, key: "placement" },
    { name: "Clock Tree Synthesis", icon: Activity, key: "cts" },
    { name: "Routing", icon: Route, key: "routing" },
    { name: "Post-route STA", icon: Cpu, key: "sta" },
  ];

  const pdStatus = physicalDesign?.status || "SKIPPED";

  const getStageStatus = (index) => {
    if (pdStatus === "COMPLETED") return "completed";
    if (pdStatus === "FAILED") return index === 0 ? "error" : "pending";
    return "pending";
  };

  if (loading) {
    return (
      <div className="app-container">
        <ParticleField />
        <Sidebar />
        <Navbar />
        <main className="main-content">
          <div className="page-container" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
            <div style={{ textAlign: "center" }}>
              <Loader2 size={40} className="spin-icon" style={{ marginBottom: 16 }} />
              <p>Loading physical design results...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error && !results) {
    return (
      <div className="app-container">
        <ParticleField />
        <Sidebar />
        <Navbar />
        <main className="main-content">
          <div className="page-container">
            <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <AlertTriangle size={20} style={{ color: "#ef4444" }} />
                <strong style={{ color: "#ef4444" }}>Error Loading Physical Design</strong>
              </div>
              <p style={{ color: "rgba(255,255,255,0.7)", marginBottom: 16 }}>{error}</p>
              <button className="primary-button" onClick={fetchResults}>Retry</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <ParticleField />
      <Sidebar />
      <Navbar />

      <main className="main-content">
        <div className="page-container">

          {/* Header */}
          <div className="page-header">
            <div className="breadcrumb">
              <Link to="/">Dashboard</Link>
              <span>/</span>
              <Link to="/rtl-results">RTL Results</Link>
              <span>/</span>
              <strong>Physical Design</strong>
            </div>

            <div>
              <h1 className="page-title">Physical Design</h1>
              <p className="page-subtitle">
                Final-stage OpenROAD validation of the best feasible RTL
                candidate selected by the RTL-level DSE.
              </p>
            </div>
          </div>


          {/* Coarse-to-Fine Explanation */}
          <section className="openroad-next-card">
            <div className="openroad-heading">
              <div className="openroad-icon">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <div className="section-label green-label">
                  COARSE-TO-FINE OPTIMIZATION
                </div>
                <h2>OpenROAD runs only on the selected RTL candidate</h2>
                <p>
                  ChipPilot first evaluates multiple RTL candidates using
                  functional validation, Yosys and OpenSTA. After DSE selects
                  the best feasible candidate, that single candidate is passed
                  to OpenROAD for physical-design validation.
                </p>
              </div>
            </div>
          </section>


          {/* Selected Candidate */}
          {best && (
            <section className="best-candidate-card">
              <div className="section-label">
                SELECTED BEST FEASIBLE RTL
              </div>

              <div className="best-candidate-left">
                <div className="best-icon">
                  <CheckCircle2 size={26} />
                </div>
                <div>
                  <h2>{best.id}</h2>
                  <p>
                    Selected by RTL-level DSE using the objective:
                    <strong>
                      {" "}Minimize Area subject to WNS ≥ 0 ns.
                    </strong>
                  </p>
                </div>
              </div>

              <div className="best-metrics">
                <div>
                  <span>RTL AREA</span>
                  <strong>{best.area ?? "N/A"}</strong>
                </div>
                <div>
                  <span>RTL WNS</span>
                  <strong>{best.wns != null ? `${best.wns.toFixed(2)} ns` : "N/A"}</strong>
                </div>
                <div>
                  <span>TIMING</span>
                  <strong className={best.wns >= 0 ? "pass-text" : "fail-text"}>
                    {best.wns >= 0 ? "PASS" : "FAIL"}
                  </strong>
                </div>
                <div>
                  <span>PHYSICAL STATUS</span>
                  <strong>
                    {pdStatus === "COMPLETED" ? "DONE" : pdStatus}
                  </strong>
                </div>
              </div>
            </section>
          )}

          {!best && (
            <section className="best-candidate-card">
              <div className="openroad-heading">
                <div className="openroad-icon">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <div className="section-label">NO FEASIBLE CANDIDATE</div>
                  <h2>Physical Design Skipped</h2>
                  <p>
                    No timing-feasible candidate was found during RTL DSE.
                    OpenROAD physical design was not performed.
                  </p>
                </div>
              </div>
            </section>
          )}


          {/* OpenROAD Flow */}
          <section className="openroad-next-card">
            <div className="section-label">OPENROAD IMPLEMENTATION FLOW</div>
            <h2 style={{ marginBottom: 8 }}>Physical Design Stages</h2>
            <p style={{ marginBottom: 20, color: "rgba(255,255,255,0.6)", fontSize: 13 }}>
              The selected candidate proceeds through the physical implementation flow.
            </p>

            <div className="rtl-workflow">
              {stages.map((stage, index) => {
                const Icon = stage.icon;
                const stageStatus = getStageStatus(index);

                return (
                  <div key={stage.key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div className={`workflow-step ${stageStatus}`}>
                      <div className="workflow-number">
                        {stageStatus === "completed" ? (
                          <CheckCircle2 size={14} />
                        ) : stageStatus === "error" ? (
                          <XCircle size={14} />
                        ) : (
                          String(index + 1).padStart(2, "0")
                        )}
                      </div>
                      <div>
                        <strong>{stage.name}</strong>
                        <span>
                          {stageStatus === "completed" ? "Completed" : stageStatus === "error" ? "Failed" : "Pending"}
                        </span>
                      </div>
                    </div>
                    {index < stages.length - 1 && (
                      <ArrowRight className="workflow-arrow" size={16} />
                    )}
                  </div>
                );
              })}
            </div>
          </section>


          {/* Results */}
          {pdStatus === "COMPLETED" && (
            <section className="openroad-next-card">
              <div className="section-label green-label">
                FINAL PHYSICAL-DESIGN RESULTS
              </div>
              <h2 style={{ marginBottom: 16 }}>OpenROAD Results</h2>

              <div className="rtl-summary-grid">
                {pdMetrics.area != null && (
                  <div className="rtl-card">
                    <div className="rtl-card-icon green"><Cpu size={22} /></div>
                    <div>
                      <span className="rtl-card-label">Physical Area</span>
                      <strong>
                        <AnimatedNumber value={pdMetrics.area} />
                      </strong>
                    </div>
                  </div>
                )}
                {pdMetrics.utilization != null && (
                  <div className="rtl-card">
                    <div className="rtl-card-icon blue"><Layers3 size={22} /></div>
                    <div>
                      <span className="rtl-card-label">Utilization</span>
                      <strong>
                        <AnimatedNumber value={pdMetrics.utilization} />
                      </strong>
                    </div>
                  </div>
                )}
                {pdMetrics.wirelength != null && (
                  <div className="rtl-card">
                    <div className="rtl-card-icon purple"><Route size={22} /></div>
                    <div>
                      <span className="rtl-card-label">Wirelength</span>
                      <strong>
                        <AnimatedNumber value={pdMetrics.wirelength} />
                      </strong>
                    </div>
                  </div>
                )}
                {pdMetrics.congestion != null && (
                  <div className="rtl-card">
                    <div className="rtl-card-icon cyan"><Map size={22} /></div>
                    <div>
                      <span className="rtl-card-label">Congestion</span>
                      <strong>
                        <AnimatedNumber value={pdMetrics.congestion} />
                      </strong>
                    </div>
                  </div>
                )}
                {pdMetrics.post_route_wns != null && (
                  <div className="rtl-card">
                    <div className="rtl-card-icon green"><Clock3 size={22} /></div>
                    <div>
                      <span className="rtl-card-label">Post-Route WNS</span>
                      <strong>
                        <AnimatedNumber value={pdMetrics.post_route_wns} decimals={2} suffix=" ns" />
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div style={{
                marginTop: 16,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "14px 18px",
                background: "rgba(16,185,129,0.08)",
                border: "1px solid rgba(16,185,129,0.2)",
                borderRadius: 10,
                fontSize: 13,
              }}>
                <CheckCircle2 size={18} style={{ color: "#10b981", flexShrink: 0 }} />
                <div>
                  <strong style={{ color: "#10b981" }}>Physical validation completed</strong>
                  <p style={{ color: "rgba(255,255,255,0.5)", margin: "2px 0 0" }}>
                    These results represent physical validation of the selected RTL candidate.
                    They do not establish global physical-design optimality.
                  </p>
                </div>
              </div>
            </section>
          )}

          {pdStatus === "FAILED" && (
            <section className="openroad-next-card">
              <div className="openroad-heading">
                <div className="openroad-icon">
                  <XCircle size={24} />
                </div>
                <div>
                  <div className="section-label" style={{ color: "#ef4444" }}>PHYSICAL DESIGN FAILED</div>
                  <h2>OpenROAD Execution Failed</h2>
                  <p>{physicalDesign?.error || "OpenROAD encountered an error during physical design."}</p>
                </div>
              </div>

              {physicalDesign?.stderr && (
                <pre style={{
                  marginTop: 12,
                  padding: 12,
                  background: "rgba(0,0,0,0.3)",
                  borderRadius: 8,
                  fontSize: 12,
                  overflowX: "auto",
                  color: "rgba(255,255,255,0.7)",
                  maxHeight: 200,
                  overflow: "auto",
                }}>
                  {physicalDesign.stderr.slice(0, 2000)}
                </pre>
              )}
            </section>
          )}

          {pdStatus === "SKIPPED" && (
            <section className="openroad-next-card">
              <div className="openroad-heading">
                <div className="openroad-icon">
                  <Clock3 size={24} />
                </div>
                <div>
                  <div className="section-label">PHYSICAL DESIGN SKIPPED</div>
                  <h2>OpenROAD Was Not Executed</h2>
                  <p>
                    {physicalDesign?.error || "No timing-feasible candidate was found; physical design was skipped."}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Actions */}
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link to="/rtl-results" className="secondary-button">
              Back to RTL Results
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

export default PhysicalDesign;
