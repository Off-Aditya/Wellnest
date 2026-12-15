const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export async function submitAssessment(payload) {
  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = result.detail || "Something went wrong while creating your report.";
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }

  return result;
}
