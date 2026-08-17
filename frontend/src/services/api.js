const API_BASE_URL = "http://localhost:8000";

export async function runPhysicalDesign(candidate) {
  const response = await fetch(
    `${API_BASE_URL}/api/physical-design/run`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        candidate,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("OpenROAD physical design failed");
  }

  return await response.json();
}