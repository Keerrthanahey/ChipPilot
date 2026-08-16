import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Layers3,
  Map,
  Route,
  Activity,
  Cpu,
  XCircle,
  Download,
} from "lucide-react";

import {
  getOptimizedRtlUrl,
  getResults,
} from "../services/api";

function PhysicalDesign() {
  const jobId = sessionStorage.getItem("chipPilotJobId") || "";

  const [status, setStatus] = useState("loading");
  const [best, setBest] = useState(null);
  const [physical, setPhysical] = useState(null);
  const [error, setError] = useState("");

  const stages = [
    { name: "Floorplanning", icon: Layers3, key: "floorplan" },
    { name: "Placement", icon: Map, key: "placement" },
    { name: "Clock Tree Synthesis", icon: Activity, key: "cts" },
    { name: "Routing", icon: Route, key: "routing" },
    { name: "Post-route STA", icon: Cpu, key: "sta" },
  ];

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!jobId) {
        setError(
          "No job was found. Upload an RTL design and run the optimization first."
        );
        setStatus("error");
        return;
      }

      try {
        const res = await getResults(jobId);

        if (cancelled) return;

        if (res.status === "IN_PROGRESS") {
          setStatus("waiting");
          setError(
            "Optimization is still running. OpenROAD runs automatically once the best feasible candidate is selected."
          );
          return;
        }

        setBest(res.best_candidate || null);
        setPhysical(res.physical_design || null);

        if (res.no_feasible_candidate) {
          setStatus("waiting");
          setError(
            "No timing-feasible candidate was found, so OpenROAD was not run."
          );
        } else if (!res.physical_design) {
          setStatus("waiting");
          setError("Physical design has not run yet.");
        } else {
          const p = res.physical_design;
          setStatus(
            p.status === "COMPLETED"
              ? "completed"
              : p.status === "SKIPPED"
              ? "waiting"
              : "error"
          );
          if (p.status === "SKIPPED" && p.error) {
            setError(p.error);
          } else if (p.status !== "COMPLETED" && p.error) {
            setError(p.error);
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || "Failed to load physical-design results.");
          setStatus("error");
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const metricEntries = physical
    ? Object.entries(physical.metrics || {})
    : [];

  const artifactNames = physical
    ? Object.keys(physical.artifacts || {})
    : [];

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
          {status === "error" && <XCircle size={17} />}
          {status === "loading" && <Activity size={17} />}

          {status === "loading" && "LOADING RESULTS"}
          {status === "waiting" && "OPENROAD PENDING"}
          {status === "running" && "OPENROAD RUNNING"}
          {status === "completed" && "OPENROAD COMPLETED"}
          {status === "error" && "OPENROAD UNAVAILABLE"}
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
            <h2>{best ? best.id : "No candidate"}</h2>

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
            <strong>{best && best.area !== null ? best.area : "—"}</strong>
          </div>

          <div className="metric-box">
            <span>RTL WNS</span>
            <strong>
              {best && typeof best.wns === "number"
                ? `${best.wns.toFixed(2)} ns`
                : "—"}
            </strong>
          </div>

          <div className="metric-box">
            <span>TIMING</span>
            <strong className="pass-text">
              {best && best.timing_met ? "PASS" : "—"}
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


      {/* Status / Error */}
      {error && (
        <section className="interpretation-card">
          <div className="interpretation-icon">
            {status === "error" ? (
              <XCircle size={21} />
            ) : (
              <Clock3 size={21} />
            )}
          </div>

          <div>
            <h3>
              {status === "error"
                ? "Physical design unavailable"
                : "Physical design pending"}
            </h3>

            <p>{error}</p>
          </div>
        </section>
      )}


      {/* Run OpenROAD (informational) */}
      <section className="run-card">

        <div>
          <div className="section-label">
            FINAL PHYSICAL VALIDATION
          </div>

          <h2>
            OpenROAD on {best ? best.id : "the selected candidate"}
          </h2>

          <p>
            OpenROAD runs automatically in the backend after RTL-level
            DSE has selected the best feasible candidate. No manual
            trigger is required.
          </p>
        </div>

        {best && (
          <a
            className="primary-button download-link"
            href={getOptimizedRtlUrl(jobId)}
          >
            <Download size={18} />
            Download Optimized RTL
          </a>
        )}

      </section>


      {/* Results */}
      {status === "completed" && physical && (

        <section className="results-card">

          <div className="section-label">
            FINAL PHYSICAL-DESIGN RESULTS
          </div>

          <h2>OpenROAD Results</h2>

          {metricEntries.length > 0 ? (
            <div className="physical-results-grid">

              {metricEntries.map(([name, value]) => (
                <div className="result-box" key={name}>
                  <span>{name.toUpperCase()}</span>
                  <strong>{String(value)}</strong>
                </div>
              ))}

            </div>
          ) : (
            <p className="muted">
              No structured metrics were reported by the OpenROAD flow.
            </p>
          )}

          {artifactNames.length > 0 && (
            <div className="table-note">
              <CheckCircle2 size={16} />
              Artifacts produced: {artifactNames.join(", ")}
            </div>
          )}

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
