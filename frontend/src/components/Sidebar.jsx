import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Upload,
  Settings,
  Activity,
  BarChart3,
  Cpu,
  Brain,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import { getSystemStatus } from "../services/api";

function Sidebar() {
  const [systemInfo, setSystemInfo] = useState(null);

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

  const navigation = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Upload RTL", path: "/upload", icon: Upload },
    { name: "Configuration", path: "/configuration", icon: Settings },
    { name: "Optimization", path: "/optimization", icon: Activity },
    { name: "AI Optimization", path: "/ai-optimization", icon: Brain },
    { name: "RTL Results", path: "/rtl-results", icon: BarChart3 },
    { name: "Physical Design", path: "/physical-design", icon: Cpu },
  ];

  const isReady = systemInfo != null;
  const toolCount = [
    systemInfo?.yosys_available,
    systemInfo?.opensta_available,
    systemInfo?.openroad_available,
  ].filter(Boolean).length;

  return (
    <aside className="sidebar">

      <div className="logo-area">
        <div className="logo-box">CP</div>
        <div className="logo-text">
          <h2>ChipPilot</h2>
          <span>ASIC PPA OPTIMIZATION</span>
        </div>
      </div>

      <div className="nav-section-title">WORKSPACE</div>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className={`sidebar-status-dot ${isReady ? "connected" : "disconnected"}`} />
        <div>
          <strong>{isReady ? "System Ready" : "Connecting..."}</strong>
          <span>
            {isReady
              ? `${toolCount}/3 tools · ${systemInfo.execution_mode}`
              : "Backend connection pending"}
          </span>
        </div>
      </div>

    </aside>
  );
}

export default Sidebar;
