import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../services/api";

const SystemStatus = () => {
  const [status, setStatus] = useState({
    backend: "checking",
    yosys: "unknown",
    opensta: "unknown",
    openroad: "unknown",
    ml: "unknown",
  });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchSystemStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/system/status`, {
        timeout: 5000,
      });
      if (response.ok) {
        const data = await response.json();
        setStatus({
          backend: "connected",
          yosys: data.yosys_available ? "available" : "unavailable",
          opensta: data.opensta_available ? "available" : "unavailable",
          openroad: data.openroad_available ? "available" : "unavailable",
          ml: "not_configured",
        });
      } else {
        setStatus((prev) => ({
          ...prev,
          backend: "error",
        }));
      }
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        backend: "offline",
      }));
    } finally {
      setLoading(false);
      setLastUpdated(new Date().toLocaleTimeString());
    }
  };

  useEffect(() => {
    fetchSystemStatus();
    const interval = setInterval(fetchSystemStatus, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (tool) => {
    switch (tool) {
      case "available":
        return "#35d69a";
      case "unavailable":
      case "offline":
        return "#ff6f83";
      case "not_configured":
        return "#f3c94f";
      case "connected":
        return "#35d69a";
      case "error":
      case "checking":
        return "#7d91b4";
      default:
        return "#7d91b4";
    }
  };

  const getStatusLabel = (tool) => {
    switch (tool) {
      case "available":
        return "✓ Available";
      case "unavailable":
        return "✗ Not Installed";
      case "offline":
        return "✗ Offline";
      case "not_configured":
        return "⚙ Not Configured";
      case "connected":
        return "✓ Connected";
      case "error":
        return "⚠ Error";
      case "checking":
        return "⋯ Checking...";
      default:
        return "? Unknown";
    }
  };

  return (
    <div className="system-status-panel glass-primary">
      <div className="status-header">
        <h3>System Status</h3>
        <span className="status-time">{lastUpdated || "—"}</span>
      </div>

      <div className="status-grid">
        <div className="status-item">
          <span className="status-label">Backend</span>
          <div className="status-value" style={{ color: getStatusColor(status.backend) }}>
            <span className="status-dot" style={{ background: getStatusColor(status.backend) }} />
            {getStatusLabel(status.backend)}
          </div>
        </div>

        <div className="status-item">
          <span className="status-label">Yosys</span>
          <div className="status-value" style={{ color: getStatusColor(status.yosys) }}>
            <span className="status-dot" style={{ background: getStatusColor(status.yosys) }} />
            {getStatusLabel(status.yosys)}
          </div>
        </div>

        <div className="status-item">
          <span className="status-label">OpenSTA</span>
          <div className="status-value" style={{ color: getStatusColor(status.opensta) }}>
            <span className="status-dot" style={{ background: getStatusColor(status.opensta) }} />
            {getStatusLabel(status.opensta)}
          </div>
        </div>

        <div className="status-item">
          <span className="status-label">OpenROAD</span>
          <div className="status-value" style={{ color: getStatusColor(status.openroad) }}>
            <span className="status-dot" style={{ background: getStatusColor(status.openroad) }} />
            {getStatusLabel(status.openroad)}
          </div>
        </div>

        <div className="status-item">
          <span className="status-label">ML Backend</span>
          <div className="status-value" style={{ color: getStatusColor(status.ml) }}>
            <span className="status-dot" style={{ background: getStatusColor(status.ml) }} />
            {getStatusLabel(status.ml)}
          </div>
        </div>
      </div>

      <button className="btn btn-sm" onClick={fetchSystemStatus} style={{ marginTop: "1rem" }}>
        {loading ? "Checking..." : "Refresh"}
      </button>
    </div>
  );
};

export default SystemStatus;
