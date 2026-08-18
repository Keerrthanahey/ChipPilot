import { useEffect, useState } from "react";
import {
  FileCode2,
  CheckCircle2,
  Settings2,
  Clock3,
  ShieldCheck,
  Cpu,
  ArrowLeft,
  Play,
  Info,
  Zap,
  Loader2,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import { startOptimize } from "../services/api";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import ParticleField from "../components/ParticleField";

function Configuration() {

  const navigate = useNavigate();

  const [fileName, setFileName] = useState("");
  const [topModule, setTopModule] = useState("");
  const [jobId, setJobId] = useState("");

  const [candidateCount, setCandidateCount] = useState(20);

  const [functionalValidation, setFunctionalValidation] =
    useState(true);

  const [openroadEnabled, setOpenroadEnabled] =
    useState(true);

  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  /*
   * Recover information entered on the Upload page.
   */
  useEffect(() => {

    const storedJobId =
      sessionStorage.getItem("chipPilotJobId");

    const storedFileName =
      sessionStorage.getItem("chipPilotFileName");

    const storedTopModule =
      sessionStorage.getItem("chipPilotTopModule");

    if (storedJobId) {
      setJobId(storedJobId);
    }

    if (storedFileName) {
      setFileName(storedFileName);
    }

    if (storedTopModule) {
      setTopModule(storedTopModule);
    }

  }, []);


  /*
   * Start the RTL-level DSE.
   *
   * OpenROAD is intentionally NOT used during
   * candidate evaluation.
   */
  const handleStartOptimization = async () => {

    if (!jobId) {

      setError(
        "No job found. Please upload an RTL design first."
      );

      return;
    }

    if (!topModule.trim()) {

      setError(
        "Top module information is missing."
      );

      return;
    }

    if (
      candidateCount < 1 ||
      candidateCount > 100
    ) {

      setError(
        "Candidate count must be between 1 and 100."
      );

      return;
    }


    setStarting(true);
    setError("");

    try {

      await startOptimize(
        jobId,
        topModule.trim(),
        candidateCount
      );

      navigate("/optimization");

    } catch (err) {

      setError(err.message || "Failed to start optimization. Is the backend running?");

    } finally {

      setStarting(false);

    }

  };


  return (

    <div className="app-container">
      <ParticleField />

      <Sidebar />

      <Navbar />


      <main className="main-content">

        <div className="page-container configuration-page">


          {/* =========================================
              PAGE HEADER
          ========================================= */}

          <div className="page-header">

            <div className="breadcrumb">

              <Link to="/">
                Dashboard
              </Link>

              <span>/</span>

              <Link to="/upload">
                Upload RTL
              </Link>

              <span>/</span>

              <strong>
                Configuration
              </strong>

            </div>


            <h1 className="page-title">
              Optimization Configuration
            </h1>

            <p className="page-subtitle">

              Configure the RTL design-space exploration
              before starting candidate generation and PPA
              evaluation.

            </p>

          </div>


          {/* =========================================
              DESIGN INFORMATION
          ========================================= */}

          <div className="card design-summary-card">

            <div className="config-section-title">

              <div className="config-title-icon">

                <FileCode2 size={19} />

              </div>

              <div>

                <h2>
                  Uploaded Design
                </h2>

                <p>
                  RTL design selected for optimization
                </p>

              </div>

            </div>


            <div className="design-info-grid">


              <div className="design-info-item">

                <span>
                  RTL FILE
                </span>

                <strong>
                  {fileName || "No file selected"}
                </strong>

              </div>


              <div className="design-info-item">

                <span>
                  TOP MODULE
                </span>

                <strong>
                  {topModule || "Not specified"}
                </strong>

              </div>


              <div className="design-info-item">

                <span>
                  FILE TYPE
                </span>

                <strong>
                  Verilog / SystemVerilog
                </strong>

              </div>


              <div className="design-info-item">

                <span>
                  STATUS
                </span>

                <strong className="success-text">

                  <CheckCircle2 size={15} />

                  Ready

                </strong>

              </div>

            </div>

          </div>


          {/* =========================================
              TWO COLUMN CONFIGURATION
          ========================================= */}

          <div className="configuration-grid">


            {/* =====================================
                LEFT COLUMN
            ===================================== */}

            <div>


              {/* OBJECTIVE */}

              <div className="card config-card">

                <div className="config-section-title">

                  <div className="config-title-icon">

                    <Zap size={19} />

                  </div>

                  <div>

                    <h2>
                      Optimization Objective
                    </h2>

                    <p>
                      Define what the DSE engine should optimize
                    </p>

                  </div>

                </div>


                <div className="objective-box">

                  <div className="objective-radio">

                    <div className="radio-selected">
                      ✓
                    </div>

                  </div>


                  <div className="objective-content">

                    <strong>
                      Minimize Area
                    </strong>

                    <span>
                      Find the smallest feasible RTL implementation.
                    </span>

                  </div>


                  <div className="objective-badge">
                    PRIMARY
                  </div>

                </div>


                <div className="constraint-box">

                  <div className="constraint-header">

                    <span>
                      TIMING CONSTRAINT
                    </span>

                    <ShieldCheck size={16} />

                  </div>


                  <div className="constraint-value">

                    WNS ≥ 0 ns

                  </div>


                  <p>

                    Only timing-feasible candidates are eligible
                    for selection as the best RTL candidate.

                  </p>

                </div>


                <div className="objective-note">

                  <Info size={15} />

                  <span>

                    The DSE engine first filters candidates based
                    on timing feasibility and then minimizes area
                    among the feasible candidates.

                  </span>

                </div>

              </div>


              {/* DSE SETTINGS */}

              <div className="card config-card">

                <div className="config-section-title">

                  <div className="config-title-icon">

                    <Settings2 size={19} />

                  </div>

                  <div>

                    <h2>
                      RTL DSE Settings
                    </h2>

                    <p>
                      Configure the fast RTL evaluation stage
                    </p>

                  </div>

                </div>


                <div className="setting-row">

                  <div className="setting-label">

                    <strong>
                      Number of Candidates
                    </strong>

                    <span>
                      Maximum RTL implementations to evaluate
                    </span>

                  </div>


                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={candidateCount}
                    onChange={(event) =>
                      setCandidateCount(
                        Number(event.target.value)
                      )
                    }
                    className="number-input"
                  />

                </div>


                <div className="setting-row">

                  <div className="setting-label">

                    <strong>
                      Functional Validation
                    </strong>

                    <span>
                      Verify generated candidates before PPA evaluation
                    </span>

                  </div>


                  <button
                    type="button"
                    className={
                      functionalValidation
                        ? "toggle active"
                        : "toggle"
                    }
                    onClick={() =>
                      setFunctionalValidation(
                        !functionalValidation
                      )
                    }
                  >

                    <span></span>

                  </button>

                </div>


                <div className="tool-flow">

                  <span className="tool-flow-label">
                    RTL EVALUATION FLOW
                  </span>


                  <div className="tool-flow-items">

                    <div className="tool-chip">

                      <span className="tool-number">
                        01
                      </span>

                      Functional Validation

                    </div>


                    <div className="tool-arrow">
                      →
                    </div>


                    <div className="tool-chip">

                      <span className="tool-number">
                        02
                      </span>

                      Yosys

                    </div>


                    <div className="tool-arrow">
                      →
                    </div>


                    <div className="tool-chip">

                      <span className="tool-number">
                        03
                      </span>

                      OpenSTA

                    </div>


                    <div className="tool-arrow">
                      →
                    </div>


                    <div className="tool-chip">

                      <span className="tool-number">
                        04
                      </span>

                      PPA

                    </div>

                  </div>

                </div>

              </div>

            </div>


            {/* =====================================
                RIGHT COLUMN
            ===================================== */}

            <div>


              {/* PHYSICAL DESIGN */}

              <div className="card config-card">

                <div className="config-section-title">

                  <div className="config-title-icon physical-icon">

                    <Cpu size={19} />

                  </div>

                  <div>

                    <h2>
                      Physical Design
                    </h2>

                    <p>
                      Final-stage OpenROAD validation
                    </p>

                  </div>

                </div>


                <div className="openroad-status">

                  <div className="openroad-status-icon">

                    <Cpu size={21} />

                  </div>


                  <div>

                    <strong>
                      OpenROAD Physical Validation
                    </strong>

                    <span>
                      Enabled for the final selected candidate
                    </span>

                  </div>

                </div>


                <div className="policy-box">

                  <div className="policy-title">

                    <Clock3 size={16} />

                    Coarse-to-Fine Strategy

                  </div>


                  <p>

                    OpenROAD is deliberately excluded from the
                    initial RTL candidate search because physical
                    implementation is significantly more expensive
                    than the Yosys + OpenSTA evaluation.

                  </p>

                </div>


                <div className="physical-flow">

                  <div className="physical-flow-step">

                    <span>
                      01
                    </span>

                    <strong>
                      Many RTL Candidates
                    </strong>

                    <small>
                      Fast exploration
                    </small>

                  </div>


                  <div className="physical-flow-arrow">
                    ↓
                  </div>


                  <div className="physical-flow-step">

                    <span>
                      02
                    </span>

                    <strong>
                      Best Feasible RTL
                    </strong>

                    <small>
                      Area minimized with WNS ≥ 0
                    </small>

                  </div>


                  <div className="physical-flow-arrow">
                    ↓
                  </div>


                  <div className="physical-flow-step final-physical">

                    <span>
                      03
                    </span>

                    <strong>
                      OpenROAD
                    </strong>

                    <small>
                      Final physical validation
                    </small>

                  </div>

                </div>


                <div className="openroad-rule">

                  <CheckCircle2 size={16} />

                  <span>

                    OpenROAD will run only after the best
                    feasible RTL candidate has been selected.

                  </span>

                </div>

              </div>


              {/* TOOLS */}

              <div className="card config-card">

                <div className="config-section-title">

                  <div className="config-title-icon">

                    <Settings2 size={19} />

                  </div>

                  <div>

                    <h2>
                      Evaluation Tools
                    </h2>

                    <p>
                      Tools used by the backend pipeline
                    </p>

                  </div>

                </div>


                <div className="tool-list">


                  <div className="tool-list-item">

                    <div className="tool-logo">
                      Y
                    </div>

                    <div>

                      <strong>
                        Yosys
                      </strong>

                      <span>
                        RTL synthesis and area estimation
                      </span>

                    </div>

                    <span className="tool-status">
                      READY
                    </span>

                  </div>


                  <div className="tool-list-item">

                    <div className="tool-logo">
                      STA
                    </div>

                    <div>

                      <strong>
                        OpenSTA
                      </strong>

                      <span>
                        Static timing analysis
                      </span>

                    </div>

                    <span className="tool-status">
                      READY
                    </span>

                  </div>


                  <div className="tool-list-item">

                    <div className="tool-logo openroad-logo">
                      OR
                    </div>

                    <div>

                      <strong>
                        OpenROAD
                      </strong>

                      <span>
                        Physical design and post-route validation
                      </span>

                    </div>

                    <span className="tool-status">
                      FINAL
                    </span>

                  </div>

                </div>

              </div>

            </div>

          </div>


          {/* =========================================
              ERROR
          ========================================= */}

          {error && (

            <div className="configuration-error">

              <Info size={17} />

              {error}

            </div>

          )}


          {/* =========================================
              BOTTOM ACTIONS
          ========================================= */}

          <div className="configuration-actions">

            <Link
              to="/upload"
              className="secondary-button"
            >

              <ArrowLeft size={16} />

              Back to Upload

            </Link>


            <button
              type="button"
              className="primary-button start-button"
              onClick={handleStartOptimization}
              disabled={starting}
            >

              {starting ? (
                <>
                  <Loader2 size={16} className="spin-icon" />
                  Starting...
                </>
              ) : (
                <>
                  <Play size={16} />
                  Start RTL Optimization
                </>
              )}

            </button>

          </div>


          {/* =========================================
              FOOTER INFORMATION
          ========================================= */}

          <div className="configuration-footer">

            <div>

              <ShieldCheck size={16} />

              <span>
                Objective: Minimize Area
              </span>

            </div>


            <div>

              <Clock3 size={16} />

              <span>
                Constraint: WNS ≥ 0 ns
              </span>

            </div>


            <div>

              <Cpu size={16} />

              <span>
                OpenROAD: Final Candidate Only
              </span>

            </div>

          </div>

        </div>

      </main>

    </div>
  );
}

export default Configuration;