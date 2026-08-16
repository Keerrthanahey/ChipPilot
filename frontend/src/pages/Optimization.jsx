import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Cpu,
  FileCode2,
  Play,
  RefreshCw,
  ShieldCheck,
  Timer,
  XCircle,
  Zap,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

import {
  getCandidates,
  getJobStatus,
  getResults,
  startOptimization,
} from "../services/api";

const STATUS_STAGE = {
  BASELINE_EVALUATION: { stage: "generation", progress: 10 },
  GENERATING_CANDIDATES: { stage: "generation", progress: 25 },
  FUNCTIONAL_VALIDATION: { stage: "validation", progress: 40 },
  EVALUATING_CANDIDATES: { stage: "synthesis", progress: 55 },
  SELECTING_BEST: { stage: "timing", progress: 75 },
  PHYSICAL_DESIGN: { stage: "dse", progress: 90 },
};

const mapCandidate = (c) => {
  const m = c.metrics || {};
  const wns = typeof m.wns === "number" ? m.wns : null;
  const area = typeof m.area === "number" ? m.area : null;
  const pending =
    c.evaluation_status === "PENDING" ||
    c.evaluation_status === "RUNNING";
  const timingMet =
    typeof m.timing_met === "boolean"
      ? m.timing_met
      : wns !== null && wns >= 0;

  return {
    id: c.candidate_id,
    area,
    wns,
    timing: pending
      ? "PENDING"
      : timingMet
      ? "PASS"
      : "FAIL",
    status: c.evaluation_status,
    functionalStatus: c.functional_status,
  };
};

function Optimization() {
  const navigate = useNavigate();

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const [stage, setStage] = useState("ready");

  const [candidates, setCandidates] = useState([]);
  const [bestCandidate, setBestCandidate] = useState(null);
  const [runError, setRunError] = useState("");

  const pollTimer = useRef(null);

  const jobId =
    sessionStorage.getItem("chipPilotJobId") || "";

  const fileName =
    sessionStorage.getItem("chipPilotFileName") ||
    "alu_top.v";

  const topModule =
    sessionStorage.getItem("chipPilotTopModule") ||
    "alu_top";

  const candidateCount =
    Number(sessionStorage.getItem("chipPilotCandidateCount")) || 20;

  const stages = [
    {
      id: "generation",
      number: "01",
      title: "Candidate Generation",
      description: "Generate functionally equivalent RTL implementations",
    },
    {
      id: "validation",
      number: "02",
      title: "Functional Validation",
      description: "Verify generated candidates before PPA evaluation",
    },
    {
      id: "synthesis",
      number: "03",
      title: "Yosys Synthesis",
      description: "Synthesize RTL and estimate implementation area",
    },
    {
      id: "timing",
      number: "04",
      title: "OpenSTA Timing",
      description: "Perform static timing analysis and calculate WNS",
    },
    {
      id: "dse",
      number: "05",
      title: "DSE Selection",
      description: "Select the minimum-area candidate with WNS ≥ 0",
    },
  ];

  const stopPolling = () => {
    if (pollTimer.current) {
      clearTimeout(pollTimer.current);
      pollTimer.current = null;
    }
  };

  useEffect(() => stopPolling, []);

  const poll = async () => {
    try {
      const status = await getJobStatus(jobId);

      if (status.status === "FAILED") {
        setRunError(status.message || "Optimization failed.");
        setStage("error");
        setIsRunning(false);
        return;
      }

      const mapped = STATUS_STAGE[status.status];
      if (mapped) {
        setStage(mapped.stage);
        setProgress(mapped.progress);
      }

      try {
        const cands = await getCandidates(jobId);
        setCandidates(cands.map(mapCandidate));
      } catch {
        // candidate history is not critical during polling
      }

      if (status.status === "COMPLETED") {
        setStage("complete");
        setProgress(100);
        setIsRunning(false);
        try {
          const res = await getResults(jobId);
          setBestCandidate(res.best_candidate || null);
        } catch {
          // results fetched again on the results page
        }
        return;
      }

      pollTimer.current = setTimeout(poll, 1500);
    } catch {
      pollTimer.current = setTimeout(poll, 1500);
    }
  };

  const handleRunOptimization = async () => {
    if (!jobId) {
      setRunError(
        "No job was found. Please upload your RTL design first."
      );
      setStage("error");
      return;
    }

    stopPolling();
    setIsRunning(true);
    setProgress(10);
    setStage("generation");
    setRunError("");
    setCandidates([]);
    setBestCandidate(null);

    try {
      await startOptimization({
        jobId,
        topModule,
        maxCandidates: candidateCount,
      });
      pollTimer.current = setTimeout(poll, 1000);
    } catch (error) {
      setRunError(error.message || "Failed to start optimization.");
      setStage("error");
      setIsRunning(false);
    }
  };

  const getStageStatus = (stageId) => {
    if (stage === "complete") {
      return "completed";
    }

    const order = [
      "generation",
      "validation",
      "synthesis",
      "timing",
      "dse",
    ];

    const currentIndex = order.indexOf(stageId);
    const activeIndex = order.indexOf(stage);

    if (activeIndex === -1) {
      return "waiting";
    }

    if (currentIndex < activeIndex) {
      return "completed";
    }

    if (currentIndex === activeIndex) {
      return "running";
    }

    return "waiting";
  };

  return (
    <div className="app-container">
      <Sidebar />

      <Navbar />

      <main className="main-content">
        <div className="page-container optimization-page">

          {/* HEADER */}
          <div className="page-header">

            <div className="breadcrumb">
              <Link to="/">Dashboard</Link>
              <span>/</span>

              <Link to="/configuration">
                Configuration
              </Link>

              <span>/</span>

              <strong>Optimization</strong>
            </div>

            <div className="optimization-title-row">

              <div>
                <h1 className="page-title">
                  RTL Design Space Exploration
                </h1>

                <p className="page-subtitle">
                  Generate, validate, synthesize, and evaluate
                  RTL candidates using the fast Yosys + OpenSTA flow.
                </p>
              </div>

              <div className="optimization-status">
                <span
                  className={
                    isRunning
                      ? "status-dot running"
                      : "status-dot"
                  }
                />

                {isRunning
                  ? "Optimization Running"
                  : stage === "complete"
                  ? "Optimization Complete"
                  : stage === "error"
                  ? "Optimization Failed"
                  : "Ready to Run"}
              </div>

            </div>
          </div>


          {/* DESIGN SUMMARY */}
          <div className="card optimization-design-card">

            <div className="optimization-design-item">

              <div className="optimization-icon">
                <FileCode2 size={18} />
              </div>

              <div>
                <span>RTL DESIGN</span>
                <strong>{fileName}</strong>
              </div>

            </div>


            <div className="optimization-divider" />


            <div className="optimization-design-item">

              <div className="optimization-icon">
                <Cpu size={18} />
              </div>

              <div>
                <span>TOP MODULE</span>
                <strong>{topModule}</strong>
              </div>

            </div>


            <div className="optimization-divider" />


            <div className="optimization-design-item">

              <div className="optimization-icon">
                <Zap size={18} />
              </div>

              <div>
                <span>OBJECTIVE</span>
                <strong>Minimize Area</strong>
              </div>

            </div>


            <div className="optimization-divider" />


            <div className="optimization-design-item">

              <div className="optimization-icon">
                <ShieldCheck size={18} />
              </div>

              <div>
                <span>CONSTRAINT</span>
                <strong>WNS ≥ 0 ns</strong>
              </div>

            </div>

          </div>


          {/* MAIN GRID */}
          <div className="optimization-grid">

            {/* LEFT */}
            <div>

              {/* PROGRESS */}
              <div className="card optimization-progress-card">

                <div className="optimization-card-header">

                  <div>
                    <h2>Optimization Pipeline</h2>

                    <p>
                      Fast RTL-level evaluation
                    </p>
                  </div>

                  <div className="candidate-count">
                    {candidateCount} Candidates
                  </div>

                </div>


                <div className="progress-container">

                  <div className="progress-label-row">

                    <span>
                      Overall Progress
                    </span>

                    <strong>
                      {progress}%
                    </strong>

                  </div>


                  <div className="progress-track">

                    <div
                      className="progress-bar"
                      style={{
                        width: `${progress}%`,
                      }}
                    />

                  </div>

                </div>


                {/* STAGES */}
                <div className="optimization-stages">

                  {stages.map((item) => {

                    const status =
                      getStageStatus(item.id);

                    return (
                      <div
                        className={`optimization-stage ${status}`}
                        key={item.id}
                      >

                        <div className="stage-number">

                          {status === "completed" ? (
                            <CheckCircle2 size={17} />
                          ) : status === "running" ? (
                            <RefreshCw
                              size={16}
                              className="spin-icon"
                            />
                          ) : (
                            item.number
                          )}

                        </div>


                        <div className="stage-content">

                          <div className="stage-title-row">

                            <strong>
                              {item.title}
                            </strong>

                            <span className="stage-status-label">
                              {status === "completed"
                                ? "COMPLETED"
                                : status === "running"
                                ? "RUNNING"
                                : "WAITING"}
                            </span>

                          </div>

                          <p>
                            {item.description}
                          </p>

                        </div>

                      </div>
                    );

                  })}

                </div>

              </div>


              {/* CANDIDATE RESULTS */}
              <div className="card candidate-results-card">

                <div className="optimization-card-header">

                  <div>
                    <h2>Candidate Evaluation</h2>

                    <p>
                      Yosys + OpenSTA PPA evaluation
                    </p>
                  </div>

                  <div className="fast-evaluation-badge">
                    <Zap size={13} />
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

                      {candidates.length === 0 && (

                        <tr>

                          <td colSpan={5}>

                            <div className="table-note" style={{ margin: 0 }}>

                              <Clock3 size={14} />

                              {stage === "complete" || stage === "error"
                                ? "No candidates were generated for this job."
                                : "Waiting for the pipeline to generate and evaluate candidates..."}

                            </div>

                          </td>

                        </tr>

                      )}

                      {candidates.map((candidate) => {

                        const isBest =
                          bestCandidate &&
                          candidate.id === bestCandidate.id;

                        const isFeasible =
                          candidate.wns !== null &&
                          candidate.wns >= 0;

                        return (
                          <tr
                            key={candidate.id}
                            className={
                              isBest
                                ? "best-candidate-row"
                                : ""
                            }
                          >

                            <td>
                              <div className="candidate-name">

                                {isBest && (
                                  <span className="best-dot" />
                                )}

                                {candidate.id}

                              </div>
                            </td>


                            <td>
                              <strong>
                                {candidate.area ?? "—"}
                              </strong>
                            </td>


                            <td>

                              {candidate.wns !== null ? (
                                <span
                                  className={
                                    candidate.wns >= 0
                                      ? "wns-pass"
                                      : "wns-fail"
                                  }
                                >
                                  {candidate.wns.toFixed(2)} ns
                                </span>
                              ) : (
                                <span className="wns-fail">
                                  —
                                </span>
                              )}

                            </td>


                            <td>

                              {candidate.timing === "PASS" ? (
                                <span className="timing-pass">
                                  <CheckCircle2 size={13} />
                                  PASS
                                </span>
                              ) : candidate.timing === "FAIL" ? (
                                <span className="timing-fail">
                                  <XCircle size={13} />
                                  FAIL
                                </span>
                              ) : (
                                <span className="timing-pass">
                                  <RefreshCw
                                    size={13}
                                    className="spin-icon"
                                  />
                                  PENDING
                                </span>
                              )}

                            </td>


                            <td>

                              {candidate.wns !== null ? (
                                <span
                                  className={
                                    isFeasible
                                      ? "candidate-feasible"
                                      : "candidate-infeasible"
                                  }
                                >
                                  {isFeasible
                                    ? "FEASIBLE"
                                    : "REJECTED"}
                                </span>
                              ) : (
                                <span className="candidate-infeasible">
                                  EVALUATING
                                </span>
                              )}

                            </td>

                          </tr>
                        );
                      })}

                    </tbody>

                  </table>

                </div>


                <div className="table-note">

                  <ShieldCheck size={14} />

                  Candidates with WNS &lt; 0 ns are excluded
                  from final selection.

                </div>

              </div>

            </div>


            {/* RIGHT */}
            <div>

              {/* OBJECTIVE CARD */}
              <div className="card live-objective-card">

                <div className="small-card-label">
                  DSE OBJECTIVE
                </div>

                <div className="objective-large">
                  Minimize Area
                </div>

                <div className="objective-constraint">

                  <Clock3 size={15} />

                  Subject to WNS ≥ 0 ns

                </div>


                <div className="selection-rule">

                  <ShieldCheck size={15} />

                  <span>
                    Select the smallest-area candidate
                    that satisfies the timing constraint.
                  </span>

                </div>

              </div>


              {/* BEST CANDIDATE */}
              <div className="card best-candidate-card">

                <div className="best-header">

                  <div>
                    <span className="small-card-label">
                      DSE SELECTION
                    </span>

                    <h2>
                      Best Feasible Candidate
                    </h2>
                  </div>

                  <div className="best-check">
                    <CheckCircle2 size={20} />
                  </div>

                </div>


                {bestCandidate ? (
                  <>
                    <div className="selected-candidate">

                      <span>
                        SELECTED RTL
                      </span>

                      <strong>
                        {bestCandidate.id}
                      </strong>

                    </div>


                    <div className="best-metrics">

                      <div>

                        <span>AREA</span>

                        <strong>
                          {bestCandidate.area ?? "—"}
                        </strong>

                      </div>


                      <div>

                        <span>WNS</span>

                        <strong className="success-text">
                          {typeof bestCandidate.wns === "number"
                            ? `${bestCandidate.wns.toFixed(2)} ns`
                            : "—"}
                        </strong>

                      </div>

                    </div>


                    <div className="timing-result">

                      <CheckCircle2 size={17} />

                      <div>

                        <strong>
                          Timing PASS
                        </strong>

                        <span>
                          Candidate satisfies WNS ≥ 0 ns
                        </span>

                      </div>

                    </div>
                  </>
                ) : (
                  <div className="openroad-locked">

                    <Timer size={16} />

                    <div>

                      <strong>
                        No selection yet
                      </strong>

                      <span>
                        The best feasible candidate is chosen
                        once all candidates have been evaluated.
                      </span>

                    </div>

                  </div>
                )}


                <div className="selection-explanation">

                  {bestCandidate
                    ? `${bestCandidate.id} has the minimum area among the timing-feasible candidates evaluated.`
                    : "Run the DSE evaluation to identify the minimum-area timing-feasible candidate."}

                </div>

              </div>


              {/* OPENROAD LOCKED */}
              <div className="card openroad-next-card">

                <div className="openroad-next-header">

                  <div className="openroad-icon">
                    <Cpu size={18} />
                  </div>

                  <div>

                    <span className="small-card-label">
                      NEXT STAGE
                    </span>

                    <h2>
                      OpenROAD
                    </h2>

                  </div>

                </div>


                <div className="openroad-locked">

                  <Timer size={16} />

                  <div>

                    <strong>
                      Waiting for DSE completion
                    </strong>

                    <span>
                      Physical design will run only on
                      the selected best feasible candidate.
                    </span>

                  </div>

                </div>


                <div className="openroad-flow-mini">

                  <div className="mini-step done">
                    <CheckCircle2 size={13} />
                    RTL DSE
                  </div>

                  <span>→</span>

                  <div className="mini-step done">
                    <CheckCircle2 size={13} />
                    Best RTL
                  </div>

                  <span>→</span>

                  <div className="mini-step waiting">
                    <Cpu size={13} />
                    OpenROAD
                  </div>

                </div>

              </div>

            </div>

          </div>


          {/* ERROR */}
          {runError && (
            <div className="configuration-error">

              <XCircle size={17} />

              {runError}

            </div>
          )}


          {/* ACTIONS */}
          <div className="optimization-actions">

            <Link
              to="/configuration"
              className="secondary-button"
            >
              <ArrowLeft size={16} />
              Back to Configuration
            </Link>


            <div className="optimization-action-right">

              {stage === "complete" && (
                <button
                  className="secondary-button"
                  onClick={() => navigate("/rtl-results")}
                >
                  View RTL Results
                </button>
              )}


              <button
                className="primary-button"
                onClick={handleRunOptimization}
                disabled={isRunning}
              >

                {isRunning ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="spin-icon"
                    />
                    Running DSE...
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    {stage === "complete"
                      ? "Run Again"
                      : stage === "error"
                      ? "Retry DSE Evaluation"
                      : "Start DSE Evaluation"}
                  </>
                )}

              </button>

            </div>

          </div>


          {/* IMPORTANT ARCHITECTURE NOTE */}
          <div className="architecture-note">

            <Cpu size={17} />

            <div>

              <strong>
                Physical Design Policy
              </strong>

              <p>
                OpenROAD is not executed during candidate
                exploration. ChipPilot first performs fast
                RTL-level DSE using functional validation,
                Yosys, and OpenSTA. Only the best feasible
                candidate according to the RTL objective is
                passed to OpenROAD for physical validation.
              </p>

            </div>

          </div>

        </div>
      </main>
    </div>
  );
}

export default Optimization;