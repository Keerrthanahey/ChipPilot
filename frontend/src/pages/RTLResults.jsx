import { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock3,
  Activity,
  Cpu,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Download,
} from "lucide-react";

import {
  getCandidates,
  getOptimizedRtlUrl,
  getResults,
} from "../services/api";

const mapCandidate = (c) => {
  const m = c.metrics || {};
  const wns = typeof m.wns === "number" ? m.wns : null;
  const area = typeof m.area === "number" ? m.area : null;
  const timingMet =
    typeof m.timing_met === "boolean"
      ? m.timing_met
      : wns !== null && wns >= 0;

  return {
    id: c.candidate_id,
    area,
    wns,
    timing: timingMet ? "PASS" : "FAIL",
    status:
      wns !== null && wns >= 0 ? "FEASIBLE" : "REJECTED",
    functionalRejected:
      c.functional_status === "REJECTED_FUNCTIONAL",
  };
};

function RTLResults() {
  const jobId = sessionStorage.getItem("chipPilotJobId") || "";

  const [candidates, setCandidates] = useState([]);
  const [best, setBest] = useState(null);
  const [summary, setSummary] = useState(null);
  const [physical, setPhysical] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!jobId) {
        setError(
          "No job was found. Upload an RTL design and run the optimization first."
        );
        setLoading(false);
        return;
      }

      try {
        const [res, cands] = await Promise.all([
          getResults(jobId),
          getCandidates(jobId),
        ]);

        if (cancelled) return;

        if (res.status === "IN_PROGRESS") {
          setError(
            "Optimization is still running. Return to the Optimization page and wait for it to complete."
          );
        } else {
          setCandidates(cands.map(mapCandidate));
          setBest(res.best_candidate || null);
          setSummary(res.optimization || {});
          setPhysical(res.physical_design || null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || "Failed to load results.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const feasible = candidates.filter(
    (candidate) => candidate.wns !== null && candidate.wns >= 0
  );

  const bestRow =
    candidates.find(
      (candidate) => best && candidate.id === best.id
    ) || null;

  if (loading) {
    return (
      <div className="rtl-page">
        <div className="rtl-header">
          <div>
            <div className="rtl-eyebrow">
              CHIP PILOT / RTL DESIGN SPACE EXPLORATION
            </div>

            <h1>RTL Results</h1>
          </div>
        </div>

        <div className="rtl-card">
          <div className="rtl-card-icon cyan">
            <Activity size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Loading Results</span>
            <strong>Fetching job data...</strong>
            <small>Job {jobId}</small>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rtl-page">
      {/* Header */}
      <div className="rtl-header">
        <div>
          <div className="rtl-eyebrow">
            CHIP PILOT / RTL DESIGN SPACE EXPLORATION
          </div>

          <h1>RTL Results</h1>

          <p>
            Fast RTL-level evaluation using functional validation, Yosys,
            OpenSTA and PPA analysis.
          </p>
        </div>

        <div className="rtl-stage-badge">
          {error ? (
            <>
              <XCircle size={17} />
              UNAVAILABLE
            </>
          ) : (
            <>
              <CheckCircle2 size={17} />
              RTL DSE COMPLETED
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="interpretation-card">
          <div className="interpretation-icon">
            <XCircle size={21} />
          </div>

          <div>
            <h3>Results unavailable</h3>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="rtl-summary-grid">
        <div className="rtl-card">
          <div className="rtl-card-icon blue">
            <BarChart3 size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Candidates Evaluated</span>
            <strong>
              {summary
                ? summary.candidates_evaluated ?? candidates.length
                : candidates.length}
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
            <strong>{feasible.length}</strong>
            <small>WNS ≥ 0 ns</small>
          </div>
        </div>

        <div className="rtl-card">
          <div className="rtl-card-icon purple">
            <Cpu size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Best Area</span>
            <strong>{best && best.area !== null ? best.area : "—"}</strong>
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
              {best && typeof best.wns === "number"
                ? `${best.wns.toFixed(2)} ns`
                : "—"}
            </strong>
            <small>Timing constraint satisfied</small>
          </div>
        </div>
      </div>

      {/* Best Candidate */}
      <div className="best-candidate-card">
        <div className="best-candidate-left">
          <div className="best-icon">
            <ShieldCheck size={26} />
          </div>

          <div>
            <div className="section-label">BEST FEASIBLE RTL CANDIDATE</div>

            <h2>{best ? best.id : "No feasible candidate"}</h2>

            <p>
              Selected using the RTL-level objective:
              <strong> Minimize Area subject to WNS ≥ 0 ns</strong>.
            </p>
          </div>
        </div>

        <div className="best-metrics">
          <div>
            <span>AREA</span>
            <strong>{best && best.area !== null ? best.area : "—"}</strong>
          </div>

          <div>
            <span>WNS</span>
            <strong>
              {best && typeof best.wns === "number"
                ? `${best.wns.toFixed(2)} ns`
                : "—"}
            </strong>
          </div>

          <div>
            <span>TIMING</span>
            <strong className="pass-text">
              {best && best.timing_met ? "PASS" : "—"}
            </strong>
          </div>
        </div>
      </div>

      {/* Candidate Table */}
      <div className="results-section">
        <div className="section-heading">
          <div>
            <div className="section-label">FAST RTL FLOW</div>
            <h2>Candidate Evaluation</h2>
            <p>Yosys + OpenSTA PPA evaluation</p>
          </div>

          {best && (
            <a
              className="fast-flow-badge download-link"
              href={getOptimizedRtlUrl(jobId)}
              title="Download the optimized RTL"
            >
              <Download size={16} />
              Download Optimized RTL
            </a>
          )}
        </div>

        <div className="candidate-table-wrapper">
          <table className="candidate-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Area</th>
                <th>WNS</th>
                <th>Timing</th>
                <th>Selection Status</th>
              </tr>
            </thead>

            <tbody>
              {candidates.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <div className="table-note" style={{ margin: 0 }}>
                      <Clock3 size={14} />
                      No candidates were evaluated for this job.
                    </div>
                  </td>
                </tr>
              )}

              {candidates.map((candidate) => (
                <tr
                  key={candidate.id}
                  className={candidate.id === bestRow?.id ? "best-row" : ""}
                >
                  <td>
                    <div className="candidate-name">
                      {candidate.id === bestRow?.id && (
                        <span className="best-dot"></span>
                      )}

                      {candidate.id}
                    </div>
                  </td>

                  <td className="metric-value">
                    {candidate.area ?? "—"}
                  </td>

                  <td
                    className={
                      candidate.wns !== null && candidate.wns >= 0
                        ? "wns-pass"
                        : "wns-fail"
                    }
                  >
                    {candidate.wns !== null
                      ? `${candidate.wns.toFixed(2)} ns`
                      : "—"}
                  </td>

                  <td>
                    {candidate.timing === "PASS" ? (
                      <span className="status pass">
                        <CheckCircle2 size={15} />
                        PASS
                      </span>
                    ) : (
                      <span className="status fail">
                        <XCircle size={15} />
                        FAIL
                      </span>
                    )}
                  </td>

                  <td>
                    {candidate.functionalRejected ? (
                      <span className="status rejected">
                        REJECTED (FUNCTIONAL)
                      </span>
                    ) : candidate.id === bestRow?.id ? (
                      <span className="status best">
                        BEST FEASIBLE
                      </span>
                    ) : candidate.status === "FEASIBLE" ? (
                      <span className="status feasible">
                        FEASIBLE
                      </span>
                    ) : (
                      <span className="status rejected">
                        REJECTED
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-note">
          <ShieldCheck size={16} />
          Candidates with WNS &lt; 0 ns are excluded from final RTL
          selection.
        </div>
      </div>

      {/* OpenROAD Next Stage */}
      <div className="openroad-next-card">
        <div className="openroad-heading">
          <div className="openroad-icon">
            <Cpu size={24} />
          </div>

          <div>
            <div className="section-label green-label">
              NEXT STAGE
            </div>

            <h2>OpenROAD Physical Validation</h2>

            <p>
              OpenROAD is executed only on the selected best feasible
              RTL candidate.
            </p>
          </div>

          <div className="openroad-status">
            <Clock3 size={16} />
            {physical ? physical.status || "READY" : "READY"}
          </div>
        </div>

        <div className="coarse-fine-flow">
          <div className="flow-box completed-flow">
            <CheckCircle2 size={18} />
            <div>
              <strong>RTL DSE</strong>
              <span>Completed</span>
            </div>
          </div>

          <ArrowRight size={20} />

          <div className="flow-box completed-flow">
            <CheckCircle2 size={18} />
            <div>
              <strong>{best ? best.id : "—"}</strong>
              <span>Selected</span>
            </div>
          </div>

          <ArrowRight size={20} />

          <div className="flow-box openroad-flow">
            <Cpu size={18} />
            <div>
              <strong>OpenROAD</strong>
              <span>
                {physical ? physical.status || "Final validation" : "Final validation"}
              </span>
            </div>
          </div>
        </div>

        <div className="physical-policy">
          <ShieldCheck size={18} />

          <div>
            <strong>Physical Design Policy</strong>

            <p>
              OpenROAD is not executed during candidate exploration.
              ChipPilot first performs fast RTL-level DSE using functional
              validation, Yosys and OpenSTA. Only the best feasible
              candidate is passed to OpenROAD.
            </p>
          </div>
        </div>
      </div>

      {/* Important Interpretation */}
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
  );
}

export default RTLResults;
