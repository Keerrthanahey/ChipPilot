import {
  Upload,
  Activity,
  Cpu,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

function Dashboard() {

  return (
    <div className="app-container">

      <Sidebar />

      <Navbar />

      <main className="main-content">

        <div className="page-container">

          {/* HEADER */}

          <div className="page-header">

            <h1 className="page-title">
              ChipPilot Dashboard
            </h1>

            <p className="page-subtitle">
              AI-assisted RTL Design Space Exploration
              for ASIC PPA optimization.
            </p>

          </div>


          {/* HERO */}

          <div className="hero-card">

            <span className="eyebrow">
              RTL DESIGN SPACE EXPLORATION
            </span>

            <h1>
              Optimize your RTL.
            </h1>

            <p>
              Upload your Verilog RTL, explore functionally
              equivalent implementations, evaluate their
              area and timing, and physically validate the
              best feasible design using OpenROAD.
            </p>

            <Link
              to="/upload"
              className="primary-button"
            >

              Start New Optimization

              <ArrowRight size={17} />

            </Link>

          </div>


          {/* FEATURES */}

          <div className="feature-grid">


            <div className="card feature-card">

              <div className="feature-icon">
                <Upload size={21} />
              </div>

              <h3>
                Upload RTL
              </h3>

              <p>
                Upload your Verilog RTL and select
                the top module for optimization.
              </p>

            </div>


            <div className="card feature-card">

              <div className="feature-icon">
                <Activity size={21} />
              </div>

              <h3>
                RTL DSE
              </h3>

              <p>
                Generate and evaluate candidates
                using Yosys and OpenSTA.
              </p>

            </div>


            <div className="card feature-card">

              <div className="feature-icon">
                <Cpu size={21} />
              </div>

              <h3>
                Physical Validation
              </h3>

              <p>
                Run OpenROAD only on the selected
                best feasible RTL candidate.
              </p>

            </div>

          </div>


          {/* WORKFLOW */}

          <div className="card workflow-card">

            <div className="section-header">

              <div>

                <h2>
                  ChipPilot Workflow
                </h2>

                <p>
                  Coarse-to-fine optimization strategy
                </p>

              </div>

            </div>


            <div className="workflow">

              <div className="workflow-step">
                <span>01</span>
                <strong>Upload RTL</strong>
              </div>

              <div className="workflow-arrow">
                →
              </div>

              <div className="workflow-step">
                <span>02</span>
                <strong>Generate Candidates</strong>
              </div>

              <div className="workflow-arrow">
                →
              </div>

              <div className="workflow-step">
                <span>03</span>
                <strong>Yosys + OpenSTA</strong>
              </div>

              <div className="workflow-arrow">
                →
              </div>

              <div className="workflow-step">
                <span>04</span>
                <strong>DSE Selection</strong>
              </div>

              <div className="workflow-arrow">
                →
              </div>

              <div className="workflow-step final-step">
                <span>05</span>
                <strong>OpenROAD</strong>
              </div>

            </div>

          </div>


          {/* IMPORTANT POLICY */}

          <div className="info-note">

            <strong>
              Physical-design policy:
            </strong>{" "}

            OpenROAD is not executed for every generated
            candidate. ChipPilot first performs fast
            RTL-level DSE using Yosys + OpenSTA, selects
            the best feasible candidate according to the
            RTL objective, and only then performs
            physical-design validation using OpenROAD.

          </div>

        </div>

      </main>

    </div>
  );
}

export default Dashboard;