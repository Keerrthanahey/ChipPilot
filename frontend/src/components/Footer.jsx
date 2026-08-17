import { Cpu } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="landing-footer">
      <div className="footer-container">

        <div className="footer-top">

          <div className="footer-brand">
            <div className="footer-logo">
              <div className="footer-logo-icon">
                <Cpu size={18} />
              </div>

              <span>ChipPilot</span>
            </div>

            <p>
              AI-assisted RTL design-space exploration
              for ASIC PPA optimization.
            </p>
          </div>


          <div className="footer-links-group">

            <div className="footer-col">
              <h4>Product</h4>

              <Link to="/upload">Upload RTL</Link>
              <Link to="/configuration">Configuration</Link>
              <Link to="/optimization">Optimization</Link>
            </div>

            <div className="footer-col">
              <h4>Results</h4>

              <Link to="/rtl-results">RTL Results</Link>
              <Link to="/physical-design">Physical Design</Link>
            </div>

            <div className="footer-col">
              <h4>Resources</h4>

              <a href="#features">Features</a>
              <a href="#ppa">PPA Analysis</a>
              <a href="#workflow">Workflow</a>
            </div>

          </div>

        </div>


        <div className="footer-bottom">
          <span>
            ChipPilot &copy; 2026. Built with Yosys, OpenSTA, and OpenROAD.
          </span>
        </div>

      </div>
    </footer>
  );
}
