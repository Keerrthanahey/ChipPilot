import { useEffect, useState } from "react";
import {
  Bell,
  CircleUserRound,
} from "lucide-react";

import { getSystemStatus } from "../services/api";

function Navbar() {
  const [systemInfo, setSystemInfo] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    const mainContent = document.querySelector(".main-content");
    const handleContainerScroll = () => {
      if (mainContent) {
        setScrolled(mainContent.scrollTop > 20);
      }
    };
    if (mainContent) {
      mainContent.addEventListener("scroll", handleContainerScroll, { passive: true });
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (mainContent) {
        mainContent.removeEventListener("scroll", handleContainerScroll);
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const info = await getSystemStatus();
        if (mounted) setSystemInfo(info);
      } catch {
        if (mounted) setSystemInfo(null);
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const isConnected = systemInfo != null;

  return (
    <header className={`navbar ${scrolled ? "scrolled" : ""}`}>
      <div className="navbar-title">
        CHIP PILOT
        <span> / DESIGN SPACE EXPLORATION</span>
      </div>

      <div className="navbar-right">
        <div className="system-status">
          <span className={`status-dot ${isConnected ? "connected" : "disconnected"}`} />
          {isConnected ? (
            <>
              System Online
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginLeft: 4 }}>
                {systemInfo.execution_mode}
              </span>
            </>
          ) : (
            "Connecting..."
          )}
        </div>

        <Bell size={18} className="navbar-icon" />
        <CircleUserRound size={20} className="navbar-icon" />
      </div>
    </header>
  );
}

export default Navbar;
