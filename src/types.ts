export type WordCategory = "人情" | "心境" | "言行" | "世态" | "风物" | "其他";

export interface WordEntry {
  id: string;
  word: string;
  pinyin: string;
  meaning: string;
  example: string;
  category: WordCategory;
  custom?: boolean;
}

export type ReviewRating = "forgot" | "fuzzy" | "remembered";

export type PracticeOutcome = "known" | "revealed";

export interface DailyPlan {
  date: string;
  seed: number;
  ids: string[];
  index: number;
  results: Array<{ id: string; outcome: PracticeOutcome }>;
}

export interface NotebookItem {
  id: string;
  addedAt: number;
  stage: number;
  nextReviewAt: number;
  lastReviewedAt: number | null;
  reviews: number;
  lapses: number;
}

export type LogKind =
  | "practice-known"
  | "practice-revealed"
  | "review-remembered"
  | "review-fuzzy"
  | "review-forgot";

export interface PracticeLogEntry {
  date: string;
  at: number;
  id: string;
  kind: LogKind;
}

export interface Settings {
  dailyGoal: number;
}

export interface AppState {
  version: 2;
  createdAt: number;
  notebook: NotebookItem[];
  customWords: WordEntry[];
  plan: DailyPlan;
  log: PracticeLogEntry[];
  settings: Settings;
}

export type PageKey = "practice" | "notebook" | "memory";

export type NotebookFilter = "all" | "due" | "learning" | "mastered";
