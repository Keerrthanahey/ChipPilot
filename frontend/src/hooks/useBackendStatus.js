import { useState, useEffect, useCallback } from "react";
import { getSystemStatus } from "../services/api";

export default function useBackendStatus(pollInterval = 30000) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);

  const check = useCallback(async () => {
    try {
      const info = await getSystemStatus();
      setStatus(info);
      setError(null);
      setLastChecked(Date.now());
    } catch (err) {
      setStatus(null);
      setError(err.message || "Connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    check();
    const interval = setInterval(check, pollInterval);
    return () => clearInterval(interval);
  }, [check, pollInterval]);

  const isConnected = status != null;
  const yosys = status?.yosys_available ?? false;
  const opensta = status?.opensta_available ?? false;
  const openroad = status?.openroad_available ?? false;
  const libFound = status?.lib_found ?? false;
  const executionMode = status?.execution_mode || "unknown";

  const toolCount = [yosys, opensta, openroad].filter(Boolean).length;

  return {
    status,
    loading,
    error,
    isConnected,
    lastChecked,
    check,
    yosys,
    opensta,
    openroad,
    libFound,
    executionMode,
    toolCount,
  };
}
