const API_BASE_URL = "/api";

export async function uploadRTL(file, topModule) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("top_module", topModule);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Upload failed");
  }

  return await response.json();
}

export async function getDesignSummary() {
  const response = await fetch(`${API_BASE_URL}/design-summary`);
  if (!response.ok) throw new Error("Failed to fetch design summary");
  return await response.json();
}

export async function runDSE(config) {
  const response = await fetch(`${API_BASE_URL}/dse/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "DSE failed");
  }

  return await response.json();
}

export async function getDSEResults() {
  const response = await fetch(`${API_BASE_URL}/dse/results`);
  if (!response.ok) throw new Error("Failed to fetch DSE results");
  return await response.json();
}

export async function runPhysicalDesign(candidate) {
  const response = await fetch(`${API_BASE_URL}/physical-design/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidate }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "OpenROAD physical design failed");
  }

  return await response.json();
}

export async function getPhysicalResults() {
  const response = await fetch(`${API_BASE_URL}/physical-design/results`);
  if (!response.ok) throw new Error("Failed to fetch physical results");
  return await response.json();
}
