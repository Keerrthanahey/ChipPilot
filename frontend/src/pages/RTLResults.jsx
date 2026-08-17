import React from "react";
import {
  CheckCircle2,
  XCircle,
  Clock3,
  Activity,
  Cpu,
  ArrowRight,
  ShieldCheck,
  BarChart3,
} from "lucide-react";

function RTLResults() {
  const candidates = [
    {
      id: "candidate_001",
      area: 9120,
      wns: -0.12,
      timing: "FAIL",
      status: "REJECTED",
    },
    {
      id: "candidate_002",
      area: 8870,
      wns: 0.03,
      timing: "PASS",
      status: "FEASIBLE",
    },
    {
      id: "candidate_003",
      area: 8450,
      wns: 0.05,
      timing: "PASS",
      status: "BEST",
    },
    {
      id: "candidate_004",
      area: 9010,
      wns: -0.04,
      timing: "FAIL",
      status: "REJECTED",
    },
    {
      id: "candidate_005",
      area: 8680,
      wns: 0.01,
      timing: "PASS",
      status: "FEASIBLE",
    },
  ];

  const bestCandidate = candidates.find(
    (candidate) => candidate.status === "BEST"
  );

  const feasibleCandidates = candidates.filter(
    (candidate) => candidate.wns >= 0
  );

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
          <CheckCircle2 size={17} />
          RTL DSE COMPLETED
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
            <span>Best feasible RTL selected</span>
          </div>
        </div>

        <ArrowRight className="workflow-arrow" size={20} />

        <div className="workflow-step pending">
          <div className="workflow-number">05</div>
          <div>
            <strong>OpenROAD</strong>
            <span>Final physical validation</span>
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
            <strong>{candidates.length}</strong>
            <small>RTL implementations</small>
          </div>
        </div>

        <div className="rtl-card">
          <div className="rtl-card-icon green">
            <CheckCircle2 size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Timing Feasible</span>
            <strong>{feasibleCandidates.length}</strong>
            <small>WNS ≥ 0 ns</small>
          </div>
        </div>

        <div className="rtl-card">
          <div className="rtl-card-icon purple">
            <Cpu size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Best Area</span>
            <strong>{bestCandidate.area}</strong>
            <small>RTL area estimate</small>
          </div>
        </div>

        <div className="rtl-card">
          <div className="rtl-card-icon cyan">
            <Clock3 size={22} />
          </div>

          <div>
            <span className="rtl-card-label">Best WNS</span>
            <strong>{bestCandidate.wns.toFixed(2)} ns</strong>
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

            <h2>{bestCandidate.id}</h2>

            <p>
              Selected using the RTL-level objective:
              <strong> Minimize Area subject to WNS ≥ 0 ns</strong>.
            </p>
          </div>
        </div>

        <div className="best-metrics">
          <div>
            <span>AREA</span>
            <strong>{bestCandidate.area}</strong>
          </div>

          <div>
            <span>WNS</span>
            <strong>{bestCandidate.wns.toFixed(2)} ns</strong>
          </div>

          <div>
            <span>TIMING</span>
            <strong className="pass-text">PASS</strong>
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
                <th>Selection Status</th>
              </tr>
            </thead>

            <tbody>
              {candidates.map((candidate) => (
                <tr
                  key={candidate.id}
                  className={
                    candidate.status === "BEST" ? "best-row" : ""
                  }
                >
                  <td>
                    <div className="candidate-name">
                      {candidate.status === "BEST" && (
                        <span className="best-dot"></span>
                      )}

                      {candidate.id}
                    </div>
                  </td>

                  <td className="metric-value">
                    {candidate.area}
                  </td>

                  <td
                    className={
                      candidate.wns >= 0
                        ? "wns-pass"
                        : "wns-fail"
                    }
                  >
                    {candidate.wns.toFixed(2)} ns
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
                    {candidate.status === "BEST" ? (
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
            READY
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
              <strong>{bestCandidate.id}</strong>
              <span>Selected</span>
            </div>
          </div>

          <ArrowRight size={20} />

          <div className="flow-box openroad-flow">
            <Cpu size={18} />
            <div>
              <strong>OpenROAD</strong>
              <span>Final validation</span>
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