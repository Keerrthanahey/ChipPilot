import { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock3,
  Activity,
  Cpu,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Loader2,
  AlertTriangle,
  Download,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  getJobResults,
  getJobCandidates,
  downloadOptimizedRTL,
} from "../services/api";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import ParticleField from "../components/ParticleField";
import AnimatedNumber from "../components/AnimatedNumber";

function RTLResults() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [candidates, setCandidates] = useState([]);

  const jobId = sessionStorage.getItem("chipPilotJobId") || "";

  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [resultsData, candidatesData] = await Promise.all([
        getJobResults(jobId),
        getJobCandidates(jobId),
      ]);

      setResults(resultsData);
      setCandidates(Array.isArray(candidatesData) ? candidatesData : []);
    } catch (err) {
      setError(err.message || "Failed to fetch results. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (!jobId) {
      setError("No job found. Please upload an RTL design first.");
      setLoading(false);
      return;
    }
    fetchResults();
  }, [jobId, fetchResults]);

  const handleDownloadRTL = async () => {
    try {
      const blob = await downloadOptimizedRTL(jobId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${results?.best_candidate?.id || "best"}_optimized.v`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Failed to download RTL");
    }
  };

  const best = results?.best_candidate || null;
  const originalMetrics = results?.original?.metrics || {};
  const optimization = results?.optimization || {};
  const physicalDesign = results?.physical_design || null;
  const improvement = results?.improvement || {};

  const feasibleCandidates = candidates.filter(
    (c) => (c.metrics?.wns ?? c.wns ?? -1) >= 0
  );

  if (loading) {
    return (
      <div className="app-container">
        <ParticleField />
        <Sidebar />
        <Navbar />
        <main className="main-content">
          <div className="page-container rtl-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
            <div style={{ textAlign: "center" }}>
              <Loader2 size={40} className="spin-icon" style={{ marginBottom: 16 }} />
              <p>Loading results...</p>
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
          <div className="page-container rtl-page">
            <div className="rtl-header">
              <div>
                <div className="rtl-eyebrow">CHIP PILOT / RTL DESIGN SPACE EXPLORATION</div>
                <h1>RTL Results</h1>
              </div>
            </div>
            <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <AlertTriangle size={20} style={{ color: "#ef4444" }} />
                <strong style={{ color: "#ef4444" }}>Error Loading Results</strong>
              </div>
              <p style={{ color: "rgba(255,255,255,0.7)", marginBottom: 16 }}>{error}</p>
              <button className="primary-button" onClick={fetchResults}>
                Retry
              </button>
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
        <div className="page-container rtl-page">

          {/* Header */}
          <div className="page-header">
            <div className="breadcrumb">
              <Link to="/">Dashboard</Link>
              <span>/</span>
              <Link to="/optimization">Optimization</Link>
              <span>/</span>
              <strong>RTL Results</strong>
            </div>

            <div className="rtl-header" style={{ padding: 0 }}>
              <div>
                <h1 className="page-title">RTL Results</h1>
                <p className="page-subtitle">
                  Fast RTL-level evaluation using functional validation, Yosys,
                  OpenSTA and PPA analysis.
                </p>
              </div>

              <div className="rtl-stage-badge">
                <CheckCircle2 size={17} />
                RTL DSE COMPLETED
              </div>
            </div>
          </div>

          {/* Workflow */}
          <div className="rtl-workflow">
            <div className="workflow-step completed">
              <div className="workflow-number">01</div>
              <div>
                <strong>Functional Validation</strong>
                <span>Completed</span>
              </div>
            </div>

            <ArrowRight className="workflow-arrow" size={20} />

            <div className="workflow-step completed">
              <div className="workflow-number">02</div>
              <div>
                <strong>Yosys</strong>
                <span>Completed</span>
              </div>
            </div>

            <ArrowRight className="workflow-arrow" size={20} />

            <div className="workflow-step completed">
              <div className="workflow-number">03</div>
              <div>
                <strong>OpenSTA</strong>
                <span>Completed</span>
              </div>
            </div>

            <ArrowRight className="workflow-arrow" size={20} />

            <div className="workflow-step completed">
              <div className="workflow-number">04</div>
              <div>
                <strong>DSE Selection</strong>
                <span>{best ? "Best feasible RTL selected" : "No feasible candidate"}</span>
              </div>
            </div>

            <ArrowRight className="workflow-arrow" size={20} />

            <div className={`workflow-step ${physicalDesign?.status === "COMPLETED" ? "completed" : physicalDesign?.status === "SKIPPED" ? "" : "pending"}`}>
              <div className="workflow-number">05</div>
              <div>
                <strong>OpenROAD</strong>
                <span>
                  {physicalDesign?.status === "COMPLETED"
                    ? "Physical validation completed"
                    : physicalDesign?.status === "SKIPPED"
                    ? "Skipped (no feasible candidate)"
                    : "Final physical validation"}
                </span>
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="rtl-summary-grid">
            <div className="rtl-card">
              <div className="rtl-card-icon blue">
                <BarChart3 size={22} />
              </div>
              <div>
                <span className="rtl-card-label">Candidates Evaluated</span>
                <strong>
                  <AnimatedNumber value={optimization.candidates_generated || candidates.length} />
                </strong>
                <small>RTL implementations</small>
              </div>
            </div>

            <div className="rtl-card">
              <div className="rtl-card-icon green">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <span className="rtl-card-label">Timing Feasible</span>
                <strong>
                  <AnimatedNumber value={feasibleCandidates.length} />
                </strong>
                <small>WNS ≥ 0 ns</small>
              </div>
            </div>

            <div className="rtl-card">
              <div className="rtl-card-icon purple">
                <Cpu size={22} />
              </div>
              <div>
                <span className="rtl-card-label">Best Area</span>
                <strong>
                  {best?.area ? <AnimatedNumber value={best.area} /> : "N/A"}
                </strong>
                <small>RTL area estimate</small>
              </div>
            </div>

            <div className="rtl-card">
              <div className="rtl-card-icon cyan">
                <Clock3 size={22} />
              </div>
              <div>
                <span className="rtl-card-label">Best WNS</span>
                <strong>
                  {best?.wns != null ? (
                    <AnimatedNumber value={best.wns} decimals={2} suffix=" ns" />
                  ) : (
                    "N/A"
                  )}
                </strong>
                <small>Timing constraint {best?.wns >= 0 ? "satisfied" : "violated"}</small>
              </div>
            </div>
          </div>

          {/* Original vs Best Comparison */}
          {originalMetrics.area && best && (
            <div className="best-candidate-card">
              <div className="best-candidate-left">
                <div className="best-icon">
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <div className="section-label">IMPROVEMENT OVER ORIGINAL</div>
                  <h2>{originalMetrics.area} → {best.area}</h2>
                  <p>
                    {improvement.area_percent != null
                      ? `${Math.abs(improvement.area_percent)}% ${improvement.area_percent < 0 ? "reduction" : "increase"} in area`
                      : "Area comparison with original design"}
                  </p>
                </div>
              </div>

              <div className="best-metrics">
                <div>
                  <span>ORIGINAL AREA</span>
                  <strong>{originalMetrics.area}</strong>
                </div>
                <div>
                  <span>OPTIMIZED AREA</span>
                  <strong>{best.area}</strong>
                </div>
                <div>
                  <span>WNS CHANGE</span>
                  <strong className={best.wns >= 0 ? "pass-text" : "fail-text"}>
                    {improvement.wns_improvement != null
                      ? `${improvement.wns_improvement > 0 ? "+" : ""}${improvement.wns_improvement.toFixed(3)} ns`
                      : best.wns?.toFixed(2) + " ns"}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Best Candidate */}
          {best && (
            <div className="best-candidate-card">
              <div className="best-candidate-left">
                <div className="best-icon">
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <div className="section-label">BEST FEASIBLE RTL CANDIDATE</div>
                  <h2>{best.id}</h2>
                  <p>
                    Selected using the RTL-level objective:
                    <strong> Minimize Area subject to WNS ≥ 0 ns</strong>.
                  </p>
                </div>
              </div>

              <div className="best-metrics">
                <div>
                  <span>AREA</span>
                  <strong>{best.area}</strong>
                </div>
                <div>
                  <span>WNS</span>
                  <strong>{best.wns?.toFixed(2)} ns</strong>
                </div>
                <div>
                  <span>TIMING</span>
                  <strong className={best.wns >= 0 ? "pass-text" : "fail-text"}>
                    {best.wns >= 0 ? "PASS" : "FAIL"}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Candidate Table */}
          <div className="results-section">
            <div className="section-heading">
              <div>
                <div className="section-label">FAST RTL FLOW</div>
                <h2>Candidate Evaluation</h2>
                <p>Yosys + OpenSTA PPA evaluation</p>
              </div>

              <div className="fast-flow-badge">
                <Activity size={16} />
                FAST RTL FLOW
              </div>
            </div>

            <div className="candidate-table-wrapper">
              <table className="candidate-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Area</th>
                    <th>WNS</th>
                    <th>Timing</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {candidates.map((c) => {
                    const cArea = c.metrics?.area ?? c.area ?? null;
                    const cWns = c.metrics?.wns ?? c.wns ?? null;
                    const timingMet = cWns != null ? cWns >= 0 : false;
                    const isBest = best && c.candidate_id === best.id;

                    return (
                      <tr
                        key={c.candidate_id}
                        className={isBest ? "best-row" : ""}
                      >
                        <td>
                          <div className="candidate-name">
                            {isBest && <span className="best-dot"></span>}
                            {c.candidate_id}
                          </div>
                        </td>

                        <td className="metric-value">
                          {cArea != null ? cArea : "—"}
                        </td>

                        <td className={timingMet ? "wns-pass" : "wns-fail"}>
                          {cWns != null ? `${cWns.toFixed(2)} ns` : "—"}
                        </td>

                        <td>
                          {c.evaluation_status === "COMPLETED" ? (
                            timingMet ? (
                              <span className="status pass">
                                <CheckCircle2 size={15} />
                                PASS
                              </span>
                            ) : (
                              <span className="status fail">
                                <XCircle size={15} />
                                FAIL
                              </span>
                            )
                          ) : c.functional_status === "REJECTED_FUNCTIONAL" ? (
                            <span className="status fail">
                              <XCircle size={15} />
                              REJECTED
                            </span>
                          ) : (
                            <span className="status">
                              <Clock3 size={15} />
                              {c.evaluation_status}
                            </span>
                          )}
                        </td>

                        <td>
                          {isBest ? (
                            <span className="status best">BEST FEASIBLE</span>
                          ) : timingMet ? (
                            <span className="status feasible">FEASIBLE</span>
                          ) : (
                            <span className="status rejected">REJECTED</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="table-note">
              <ShieldCheck size={16} />
              Candidates with WNS &lt; 0 ns are excluded from final RTL selection.
            </div>
          </div>

          {/* Physical Design Results */}
          {physicalDesign && physicalDesign.status !== "SKIPPED" && (
            <div className="openroad-next-card">
              <div className="openroad-heading">
                <div className="openroad-icon">
                  <Cpu size={24} />
                </div>
                <div>
                  <div className="section-label green-label">PHYSICAL DESIGN</div>
                  <h2>OpenROAD Physical Validation</h2>
                  <p>
                    Physical implementation results for {best?.id || "the selected candidate"}.
                  </p>
                </div>
                <div className="openroad-status">
                  {physicalDesign.status === "COMPLETED" ? (
                    <>
                      <CheckCircle2 size={16} />
                      COMPLETED
                    </>
                  ) : physicalDesign.status === "FAILED" ? (
                    <>
                      <XCircle size={16} />
                      FAILED
                    </>
                  ) : (
                    <>
                      <Clock3 size={16} />
                      {physicalDesign.status}
                    </>
                  )}
                </div>
              </div>

              {physicalDesign.metrics && Object.keys(physicalDesign.metrics).length > 0 && (
                <div className="rtl-summary-grid" style={{ marginTop: 16 }}>
                  {physicalDesign.metrics.area != null && (
                    <div className="rtl-card">
                      <div className="rtl-card-icon green"><Cpu size={22} /></div>
                      <div>
                        <span className="rtl-card-label">Physical Area</span>
                        <strong>{physicalDesign.metrics.area}</strong>
                      </div>
                    </div>
                  )}
                  {physicalDesign.metrics.utilization != null && (
                    <div className="rtl-card">
                      <div className="rtl-card-icon blue"><BarChart3 size={22} /></div>
                      <div>
                        <span className="rtl-card-label">Utilization</span>
                        <strong>{physicalDesign.metrics.utilization}</strong>
                      </div>
                    </div>
                  )}
                  {physicalDesign.metrics.wirelength != null && (
                    <div className="rtl-card">
                      <div className="rtl-card-icon purple"><Activity size={22} /></div>
                      <div>
                        <span className="rtl-card-label">Wirelength</span>
                        <strong>{physicalDesign.metrics.wirelength}</strong>
                      </div>
                    </div>
                  )}
                  {physicalDesign.metrics.post_route_wns != null && (
                    <div className="rtl-card">
                      <div className="rtl-card-icon cyan"><Clock3 size={22} /></div>
                      <div>
                        <span className="rtl-card-label">Post-Route WNS</span>
                        <strong>{physicalDesign.metrics.post_route_wns} ns</strong>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {physicalDesign.error && (
                <div style={{ marginTop: 12, padding: 12, background: "rgba(239,68,68,0.1)", borderRadius: 8, fontSize: 13 }}>
                  <AlertTriangle size={15} style={{ color: "#ef4444", marginRight: 8 }} />
                  <span style={{ color: "#fca5a5" }}>{physicalDesign.error}</span>
                </div>
              )}
            </div>
          )}

          {physicalDesign && physicalDesign.status === "SKIPPED" && (
            <div className="openroad-next-card">
              <div className="openroad-heading">
                <div className="openroad-icon">
                  <Cpu size={24} />
                </div>
                <div>
                  <div className="section-label">NEXT STAGE</div>
                  <h2>OpenROAD Physical Validation</h2>
                  <p>{physicalDesign.error || "Physical design was skipped."}</p>
                </div>
                <div className="openroad-status">
                  <Clock3 size={16} />
                  SKIPPED
                </div>
              </div>
            </div>
          )}

          {/* Download */}
          {best && (
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button className="primary-button" onClick={handleDownloadRTL}>
                <Download size={16} />
                Download Optimized RTL
              </button>
              <Link to="/physical-design" className="secondary-button">
                <Cpu size={16} />
                View Physical Design
              </Link>
            </div>
          )}

          {/* Interpretation */}
          <div className="interpretation-card">
            <div className="interpretation-icon">
              <Activity size={21} />
            </div>
            <div>
              <h3>Result Interpretation</h3>
              <p>
                ChipPilot performs fast RTL-level design-space exploration,
                selects the best feasible candidate according to the RTL
                objective, and then physically validates that selected
                candidate using OpenROAD.
              </p>
              <p className="warning-text">
                The OpenROAD result should not be interpreted as proof of
                global physical optimality.
              </p>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default RTLResults;
