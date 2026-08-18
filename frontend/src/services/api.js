const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const SYSTEM_BASE = API_BASE === "/api" ? "/system" : API_BASE.replace("/api", "/system");

export const API_BASE_URL = API_BASE;
export const SYSTEM_BASE_URL = SYSTEM_BASE;

export async function uploadRTL(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Upload failed");
  }

  return await response.json();
}

export async function startOptimize(jobId, topModule, maxCandidates) {
  const response = await fetch(`${API_BASE}/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_id: jobId,
      top_module: topModule || undefined,
      max_candidates: maxCandidates || undefined,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Optimization failed to start");
  }

  return await response.json();
}

export async function getJobStatus(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/status`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to fetch job status");
  }
  return await response.json();
}

export async function getJobResults(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/results`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to fetch results");
  }
  return await response.json();
}

export async function getJobCandidates(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/candidates`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to fetch candidates");
  }
  return await response.json();
}

export async function getJobPareto(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/pareto`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to fetch Pareto data");
  }
  return await response.json();
}

export async function getJobReports(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/reports`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to fetch reports");
  }
  return await response.json();
}

export async function getJobRawFile(jobId, filePath) {
  const response = await fetch(
    `${API_BASE}/job/${jobId}/raw?path=${encodeURIComponent(filePath)}`
  );
  if (!response.ok) throw new Error("Failed to fetch raw file");
  return await response.text();
}

export async function downloadOptimizedRTL(jobId) {
  const response = await fetch(`${API_BASE}/job/${jobId}/optimized-rtl`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to download RTL");
  }
  return await response.blob();
}

export async function getSystemStatus() {
  const response = await fetch(`${SYSTEM_BASE}/status`);
  if (!response.ok) throw new Error("Failed to fetch system status");
  return await response.json();
}
