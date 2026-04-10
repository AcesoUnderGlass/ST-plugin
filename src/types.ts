export interface ArticleMetadata {
  url: string;
  title: string | null;
  publication: string | null;
  published_date: string | null;
  ingestion_source: string | null;
  ingestion_source_detail: string | null;
}

export interface AutoIngestResult {
  status: "pending" | "skipped" | "error";
  saved_count: number;
  extracted_count: number;
  error: string | null;
  article: ArticleMetadata | null;
}

export interface CheckUrlsResponse {
  existing_urls: string[];
}

export interface PluginSettings {
  apiBaseUrl: string;
  apiKey: string;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  apiBaseUrl: "https://statement-tracking.vercel.app",
  apiKey: "",
};

export type PageStatus =
  | { state: "loading" }
  | { state: "offline" }
  | { state: "tracked" }
  | { state: "ready" }
  | { state: "submitting" }
  | { state: "success"; result: AutoIngestResult }
  | { state: "skipped"; reason: string }
  | { state: "error"; message: string };

export interface BackgroundMessage {
  type: "getStatus" | "submit" | "recheck";
  url?: string;
}

export interface BackgroundResponse {
  status: PageStatus;
}
