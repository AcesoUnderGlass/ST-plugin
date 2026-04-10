import { healthCheck, checkUrl } from "./api.js";
import type { PageStatus } from "./types.js";

const tabStates = new Map<number, PageStatus>();

const BADGE = {
  offline: { text: "!", color: "#888888", title: "API unreachable" },
  tracked: { text: "\u2713", color: "#4CAF50", title: "Already tracked" },
  ready: { text: "", color: "#2196F3", title: "Submit article" },
  submitting: { text: "...", color: "#2196F3", title: "Submitting..." },
} as const;

function setBadge(tabId: number, key: keyof typeof BADGE) {
  const b = BADGE[key];
  chrome.action.setBadgeText({ text: b.text, tabId });
  chrome.action.setBadgeBackgroundColor({ color: b.color, tabId });
  chrome.action.setTitle({ title: `Statement Tracker — ${b.title}`, tabId });
}

function isTrackableUrl(url: string): boolean {
  return url.startsWith("http://") || url.startsWith("https://");
}

async function checkTab(tabId: number, url: string) {
  if (!isTrackableUrl(url)) {
    tabStates.set(tabId, { state: "ready" });
    setBadge(tabId, "ready");
    return;
  }

  tabStates.set(tabId, { state: "loading" });

  const healthy = await healthCheck();
  if (!healthy) {
    tabStates.set(tabId, { state: "offline" });
    setBadge(tabId, "offline");
    return;
  }

  const exists = await checkUrl(url);
  if (exists) {
    tabStates.set(tabId, { state: "tracked" });
    setBadge(tabId, "tracked");
  } else {
    tabStates.set(tabId, { state: "ready" });
    setBadge(tabId, "ready");
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    checkTab(tabId, tab.url);
  }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  if (tab.url) {
    const cached = tabStates.get(activeInfo.tabId);
    if (cached && cached.state !== "loading") {
      setBadge(activeInfo.tabId, cached.state === "offline" ? "offline" : cached.state === "tracked" ? "tracked" : "ready");
    } else {
      checkTab(activeInfo.tabId, tab.url);
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabStates.delete(tabId);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "getStatus" && message.tabId !== undefined) {
    const status = tabStates.get(message.tabId);
    sendResponse({ status: status ?? { state: "loading" } });
  } else if (message.type === "recheck" && message.tabId !== undefined && message.url) {
    checkTab(message.tabId, message.url).then(() => {
      sendResponse({ status: tabStates.get(message.tabId) ?? { state: "loading" } });
    });
    return true; // async response
  } else if (message.type === "submitting" && message.tabId !== undefined) {
    tabStates.set(message.tabId, { state: "submitting" });
    setBadge(message.tabId, "submitting");
    sendResponse({ ok: true });
  } else if (message.type === "submitted" && message.tabId !== undefined) {
    if (message.result?.status === "pending") {
      tabStates.set(message.tabId, { state: "tracked" });
      setBadge(message.tabId, "tracked");
    } else {
      tabStates.set(message.tabId, { state: "ready" });
      setBadge(message.tabId, "ready");
    }
    sendResponse({ ok: true });
  }
  return false;
});
