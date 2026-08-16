import {
  Bell,
  CircleUserRound,
} from "lucide-react";

function Navbar() {
  return (
    <header className="navbar">

      <div className="navbar-title">
        CHIP PILOT
        <span> / DESIGN SPACE EXPLORATION</span>
      </div>

      <div className="navbar-right">

        <div className="system-status">
          <span className="status-dot"></span>
          System Ready
        </div>

        <Bell
          size={18}
          className="navbar-icon"
        />

        <CircleUserRound
          size={20}
          className="navbar-icon"
        />

      </div>

    </header>
  );
}

export default Navbar;