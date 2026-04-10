import {
  AutoIngestResult,
  CheckUrlsResponse,
  PluginSettings,
  DEFAULT_SETTINGS,
} from "./types.js";

export async function getSettings(): Promise<PluginSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve(items as PluginSettings);
    });
  });
}

async function getHeaders(settings: PluginSettings): Promise<HeadersInit> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (settings.apiKey) {
    headers["Authorization"] = `Bearer ${settings.apiKey}`;
  }
  return headers;
}

export async function healthCheck(): Promise<boolean> {
  const settings = await getSettings();
  try {
    const res = await fetch(`${settings.apiBaseUrl}/api/health`, {
      headers: await getHeaders(settings),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === "ok";
  } catch {
    return false;
  }
}

export async function checkUrl(url: string): Promise<boolean> {
  const settings = await getSettings();
  try {
    const res = await fetch(`${settings.apiBaseUrl}/api/articles/check-urls`, {
      method: "POST",
      headers: await getHeaders(settings),
      body: JSON.stringify({ urls: [url] }),
    });
    if (!res.ok) return false;
    const data: CheckUrlsResponse = await res.json();
    return data.existing_urls.length > 0;
  } catch {
    return false;
  }
}

export async function submitArticle(url: string): Promise<AutoIngestResult> {
  const settings = await getSettings();
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort("Request timed out — the server took too long to respond."),
    120_000,
  );

  try {
    const res = await fetch(
      `${settings.apiBaseUrl}/api/articles/auto-ingest`,
      {
        method: "POST",
        headers: await getHeaders(settings),
        signal: controller.signal,
        body: JSON.stringify({
          url,
          ingestion_source: "chrome_plugin",
          ingestion_source_detail: `v${chrome.runtime.getManifest().version}`,
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    return await res.json();
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Request timed out — the server took too long to respond.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
