import {
  LayoutDashboard,
  Upload,
  Settings,
  Activity,
  BarChart3,
  Cpu,
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar() {

  const navigation = [
    {
      name: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      name: "Upload RTL",
      path: "/upload",
      icon: Upload,
    },
    {
      name: "Configuration",
      path: "/configuration",
      icon: Settings,
    },
    {
      name: "Optimization",
      path: "/optimization",
      icon: Activity,
    },
    {
      name: "RTL Results",
      path: "/rtl-results",
      icon: BarChart3,
    },
    {
      name: "Physical Design",
      path: "/physical-design",
      icon: Cpu,
    },
  ];

  return (
    <aside className="sidebar">

      <div className="logo-area">

        <div className="logo-box">
          CP
        </div>

        <div className="logo-text">

          <h2>
            ChipPilot
          </h2>

          <span>
            ASIC PPA OPTIMIZATION
          </span>

        </div>

      </div>


      <div className="nav-section-title">
        WORKSPACE
      </div>


      <nav>

        {navigation.map((item) => {

          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive
                  ? "nav-link active"
                  : "nav-link"
              }
            >

              <Icon size={18} />

              <span>
                {item.name}
              </span>

            </NavLink>
          );

        })}

      </nav>


      <div className="sidebar-bottom">

        <div className="sidebar-status-dot"></div>

        <div>

          <strong>
            System Ready
          </strong>

          <span>
            Backend connection pending
          </span>

        </div>

      </div>

    </aside>
  );
}

export default Sidebar;