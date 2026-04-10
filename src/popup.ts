import { submitArticle, healthCheck, checkUrl } from "./api.js";
import type { AutoIngestResult, PageStatus } from "./types.js";

const $ = (id: string) => document.getElementById(id)!;

function showView(viewId: string) {
  document.querySelectorAll(".view").forEach((el) => el.classList.add("hidden"));
  $(viewId).classList.remove("hidden");
}

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) + "..." : s;
}

function renderSuccess(result: AutoIngestResult) {
  showView("view-success");
  const detail = $("success-detail");
  detail.textContent = `${result.saved_count} quote${result.saved_count !== 1 ? "s" : ""} extracted and pending review.`;

  const meta = $("success-meta");
  if (result.article) {
    const a = result.article;
    meta.innerHTML = [
      a.title ? `<div><span class="label">Title</span><br/>${a.title}</div>` : "",
      a.publication ? `<div><span class="label">Publication</span><br/>${a.publication}</div>` : "",
      a.published_date ? `<div><span class="label">Date</span><br/>${a.published_date}</div>` : "",
    ]
      .filter(Boolean)
      .join("");
  } else {
    meta.classList.add("hidden");
  }
}

async function getActiveTab(): Promise<chrome.tabs.Tab> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function determineStatus(url: string): Promise<PageStatus> {
  const healthy = await healthCheck();
  if (!healthy) return { state: "offline" };

  const exists = await checkUrl(url);
  if (exists) return { state: "tracked" };

  return { state: "ready" };
}

async function init() {
  const tab = await getActiveTab();
  const url = tab.url ?? "";
  const title = tab.title ?? url;

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    showView("view-ready");
    $("ready-title").textContent = "Not a web page";
    $("ready-url").textContent = url || "No URL";
    ($("btn-submit") as HTMLButtonElement).disabled = true;
    return;
  }

  showView("view-loading");

  const status = await determineStatus(url);

  switch (status.state) {
    case "offline":
      showView("view-offline");
      break;
    case "tracked":
      showView("view-tracked");
      $("tracked-url").textContent = truncate(url, 60);
      break;
    case "ready":
      showView("view-ready");
      $("ready-title").textContent = truncate(title, 80);
      $("ready-url").textContent = truncate(url, 60);
      break;
  }

  $("btn-submit").addEventListener("click", () => handleSubmit(tab));
  $("btn-retry").addEventListener("click", () => handleSubmit(tab));
}

async function handleSubmit(tab: chrome.tabs.Tab) {
  const url = tab.url!;
  const btn = $("btn-submit") as HTMLButtonElement;
  btn.disabled = true;

  showView("view-submitting");

  chrome.runtime.sendMessage({ type: "submitting", tabId: tab.id });

  try {
    const result = await submitArticle(url);

    chrome.runtime.sendMessage({ type: "submitted", tabId: tab.id, result });

    switch (result.status) {
      case "pending":
        renderSuccess(result);
        chrome.tabs.create({ url: "https://statement-tracking.vercel.app/review" });
        break;
      case "skipped":
        showView("view-skipped");
        $("skipped-reason").textContent = result.error ?? "Article was skipped.";
        break;
      case "error":
        showView("view-error");
        $("error-message").textContent = result.error ?? "Unknown error occurred.";
        break;
    }
  } catch (err) {
    chrome.runtime.sendMessage({ type: "submitted", tabId: tab.id, result: null });
    showView("view-error");
    $("error-message").textContent =
      err instanceof Error ? err.message : "Request failed. Check your connection.";
  } finally {
    btn.disabled = false;
  }
}

function setupOptionsLinks() {
  const openOptions = (e: Event) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  };
  $("link-options").addEventListener("click", openOptions);
  $("link-options-offline").addEventListener("click", openOptions);
}

document.addEventListener("DOMContentLoaded", () => {
  setupOptionsLinks();
  init();
});
