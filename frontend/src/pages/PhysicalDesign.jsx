import { runPhysicalDesign } from "../services/api";
import { useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Play,
  Layers3,
  Map,
  Route,
  Activity,
  Cpu,
} from "lucide-react";

function PhysicalDesign() {
  const [status, setStatus] = useState("waiting");

  const selectedCandidate = {
    name: "candidate_003",
    area: 8450,
    wns: "0.05 ns",
    timing: "PASS",
  };

  const [results, setResults] = useState({
    physicalArea: null,
    utilization: null,
    wirelength: null,
    congestion: null,
    postRouteWns: null,
  });

  const stages = [
    {
      name: "Floorplanning",
      icon: Layers3,
      key: "floorplan",
    },
    {
      name: "Placement",
      icon: Map,
      key: "placement",
    },
    {
      name: "Clock Tree Synthesis",
      icon: Activity,
      key: "cts",
    },
    {
      name: "Routing",
      icon: Route,
      key: "routing",
    },
    {
      name: "Post-route STA",
      icon: Cpu,
      key: "sta",
    },
  ];

  const runOpenROAD = async () => {
  try {
    setStatus("running");

    const response = await runPhysicalDesign(selectedCandidate);

    setResults(response);

    setStatus("completed");
  } catch (error) {
    console.error("OpenROAD failed:", error);
    setStatus("error");
  }
};

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div>
          <div className="eyebrow">
            CHIP PILOT / PHYSICAL DESIGN VALIDATION
          </div>

          <h1>Physical Design</h1>

          <p>
            Final-stage OpenROAD validation of the best feasible RTL
            candidate selected by the RTL-level DSE.
          </p>
        </div>

        <div className={`status-badge ${status}`}>
          {status === "waiting" && <Clock3 size={17} />}
          {status === "running" && <Activity size={17} />}
          {status === "completed" && <CheckCircle2 size={17} />}

          {status === "waiting" && "WAITING FOR OPENROAD"}
          {status === "running" && "OPENROAD RUNNING"}
          {status === "completed" && "OPENROAD COMPLETED"}
        </div>
      </div>


      {/* Coarse-to-Fine Explanation */}
      <section className="info-banner">
        <div className="info-icon">
          <CheckCircle2 />
        </div>

        <div>
          <div className="section-label">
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
      </section>


      {/* Selected Candidate */}
      <section className="candidate-card">

        <div className="section-label">
          SELECTED BEST FEASIBLE RTL
        </div>

        <div className="candidate-header">
          <div>
            <h2>{selectedCandidate.name}</h2>

            <p>
              Selected by RTL-level DSE using the objective:
              <strong>
                {" "}Minimize Area subject to WNS ≥ 0 ns.
              </strong>
            </p>
          </div>

          <span className="success-badge">
            <CheckCircle2 size={16} />
            RTL DSE COMPLETE
          </span>
        </div>


        <div className="metrics-grid">

          <div className="metric-box">
            <span>RTL AREA</span>
            <strong>{selectedCandidate.area}</strong>
          </div>

          <div className="metric-box">
            <span>RTL WNS</span>
            <strong>{selectedCandidate.wns}</strong>
          </div>

          <div className="metric-box">
            <span>TIMING</span>
            <strong className="pass-text">
              {selectedCandidate.timing}
            </strong>
          </div>

          <div className="metric-box">
            <span>PHYSICAL RUNS</span>
            <strong>
              {status === "completed" ? "1" : "0"}
            </strong>
          </div>

        </div>
      </section>


      {/* OpenROAD Flow */}
      <section className="flow-card">

        <div className="section-label">
          OPENROAD IMPLEMENTATION FLOW
        </div>

        <h2>Physical Design Stages</h2>

        <p className="muted">
          The selected candidate proceeds through the physical
          implementation flow.
        </p>


        <div className="physical-flow">

          {stages.map((stage, index) => {

            const Icon = stage.icon;

            let stageStatus = "pending";

            if (status === "completed") {
              stageStatus = "completed";
            }

            if (
              status === "running" &&
              index === 0
            ) {
              stageStatus = "running";
            }

            return (
              <div
                className={`physical-stage ${stageStatus}`}
                key={stage.key}
              >

                <div className="stage-icon">
                  <Icon size={22} />
                </div>

                <div className="stage-content">
                  <h3>{stage.name}</h3>

                  {stageStatus === "completed" && (
                    <span className="stage-complete">
                      COMPLETED
                    </span>
                  )}

                  {stageStatus === "running" && (
                    <span className="stage-running">
                      RUNNING
                    </span>
                  )}

                  {stageStatus === "pending" && (
                    <span className="stage-pending">
                      PENDING
                    </span>
                  )}
                </div>

              </div>
            );
          })}

        </div>

      </section>


      {/* Run OpenROAD */}
      <section className="run-card">

        <div>
          <div className="section-label">
            FINAL PHYSICAL VALIDATION
          </div>

          <h2>
            Run OpenROAD on {selectedCandidate.name}
          </h2>

          <p>
            OpenROAD is executed only after RTL-level DSE has selected
            the best feasible candidate.
          </p>

          {status !== "completed" && (
            <div className="demo-warning">
              Frontend demonstration mode — real OpenROAD results will
              come from the backend.
            </div>
          )}
        </div>

        <button
          className="primary-button"
          onClick={runOpenROAD}
          disabled={status === "running"}
        >
          {status === "running" ? (
            <>
              <Activity size={18} />
              Running OpenROAD...
            </>
          ) : (
            <>
              <Play size={18} />
              Run OpenROAD
            </>
          )}
        </button>

      </section>


      {/* Results */}
      {status === "completed" && (

        <section className="results-card">

          <div className="section-label">
            FINAL PHYSICAL-DESIGN RESULTS
          </div>

          <h2>OpenROAD Results</h2>

          <div className="physical-results-grid">

            <div className="result-box">
              <span>PHYSICAL AREA</span>
              <strong>{results.physicalArea}</strong>
            </div>

            <div className="result-box">
              <span>UTILIZATION</span>
              <strong>{results.utilization}</strong>
            </div>

            <div className="result-box">
              <span>WIRELENGTH</span>
              <strong>{results.wirelength}</strong>
            </div>

            <div className="result-box">
              <span>CONGESTION</span>
              <strong>{results.congestion}</strong>
            </div>

            <div className="result-box">
              <span>POST-ROUTE WNS</span>
              <strong>{results.postRouteWns}</strong>
            </div>

          </div>

          <div className="validation-note">
            <CheckCircle2 size={20} />

            <div>
              <strong>Physical validation completed</strong>

              <p>
                These results represent physical validation of the
                selected RTL candidate. They do not establish global
                physical-design optimality.
              </p>
            </div>
          </div>

        </section>

      )}

    </div>
  );
}

export default PhysicalDesign;