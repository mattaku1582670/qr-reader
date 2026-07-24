export type ResultKind = "image" | "url" | "text";

export interface ScanResult {
  id: string;
  text: string;
  kind: ResultKind;
}

export interface ScanBatch {
  id: string;
  sourceName: string;
  scannedAt: number;
  previewUrl: string;
  results: ScanResult[];
}

export type NoticeStatus = "accent" | "success" | "warning" | "danger";

export interface Notice {
  status: NoticeStatus;
  title: string;
  description?: string;
}
