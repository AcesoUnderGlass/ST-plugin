import { DEFAULT_SETTINGS } from "./types.js";

const $ = (id: string) => document.getElementById(id)!;

function showStatus(message: string, type: "success" | "error") {
  const el = $("status-msg");
  el.textContent = message;
  el.className = `status-msg ${type}`;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3000);
}

async function loadSettings() {
  const items = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  ($("api-url") as HTMLInputElement).value = items.apiBaseUrl;
  ($("api-key") as HTMLInputElement).value = items.apiKey;
}

async function saveSettings(e: Event) {
  e.preventDefault();
  const apiBaseUrl = ($("api-url") as HTMLInputElement).value.replace(/\/+$/, "") || DEFAULT_SETTINGS.apiBaseUrl;
  const apiKey = ($("api-key") as HTMLInputElement).value.trim();

  await chrome.storage.sync.set({ apiBaseUrl, apiKey });
  showStatus("Settings saved.", "success");
}

async function testConnection() {
  const apiBaseUrl = ($("api-url") as HTMLInputElement).value.replace(/\/+$/, "") || DEFAULT_SETTINGS.apiBaseUrl;
  const apiKey = ($("api-key") as HTMLInputElement).value.trim();

  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  try {
    const res = await fetch(`${apiBaseUrl}/api/health`, { headers });
    if (!res.ok) {
      showStatus(`Server responded with HTTP ${res.status}`, "error");
      return;
    }
    const data = await res.json();
    if (data.status === "ok") {
      showStatus("Connection successful!", "success");
    } else {
      showStatus("Unexpected response from server.", "error");
    }
  } catch {
    showStatus("Could not reach the server.", "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadSettings();
  $("options-form").addEventListener("submit", saveSettings);
  $("btn-test").addEventListener("click", testConnection);
});
