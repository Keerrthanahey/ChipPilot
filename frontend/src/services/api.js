// ChipPilot backend API client.
// In development the Vite dev server proxies `/api` to the FastAPI backend
// (see ../vite.config.js `server.proxy`).

const API_BASE = "/api";

async function request(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, options);

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;

    try {
      const body = await response.json();
      if (body && typeof body.detail === "string") {
        detail = body.detail;
      } else if (body && body.message) {
        detail = body.message;
      }
    } catch {
      // non-JSON error body; keep the generic message
    }

    throw new Error(detail);
  }

  return response.json();
}

export async function uploadRTL(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    let detail = "Upload failed.";
    try {
      const body = await response.json();
      if (body && typeof body.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return response.json();
}

export function startOptimization({ jobId, topModule, maxCandidates }) {
  return request("/optimize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_id: jobId,
      top_module: topModule,
      max_candidates: maxCandidates,
    }),
  });
}

export function getJobStatus(jobId) {
  return request(`/job/${encodeURIComponent(jobId)}/status`);
}

export function getCandidates(jobId) {
  return request(`/job/${encodeURIComponent(jobId)}/candidates`);
}

export function getResults(jobId) {
  return request(`/job/${encodeURIComponent(jobId)}/results`);
}

export function getPareto(jobId) {
  return request(`/job/${encodeURIComponent(jobId)}/pareto`);
}

export function getOptimizedRtlUrl(jobId) {
  return `${API_BASE}/job/${encodeURIComponent(jobId)}/optimized-rtl`;
}

export function getReportsUrl(jobId) {
  return `${API_BASE}/job/${encodeURIComponent(jobId)}/reports`;
}
