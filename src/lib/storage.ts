import { WORD_MAP } from "../data/dictionary";
import { toDateKey } from "./dates";
import { MAX_CUSTOM_WORDS, validateCustomWord } from "./customWords";
import { createDailyPlan } from "./daily";
import type {
  AppState,
  DailyPlan,
  LogKind,
  NotebookItem,
  PracticeLogEntry,
  Settings,
  WordEntry,
} from "../types";

export const STORAGE_KEY = "glyphtrace.state.v1";
const MAX_LOG_ENTRIES = 3000;
const DEFAULT_GOAL = 8;
const ALLOWED_GOALS = new Set([4, 6, 8, 10]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeCustomWords(raw: unknown): WordEntry[] {
  if (!Array.isArray(raw)) return [];
  const existingIds = new Set(WORD_MAP.keys());
  const result: WordEntry[] = [];

  for (const candidate of raw) {
    if (result.length >= MAX_CUSTOM_WORDS) break;
    if (!isRecord(candidate)) continue;
    const rawWord =
      typeof candidate.word === "string"
        ? candidate.word
        : typeof candidate.id === "string"
          ? candidate.id
          : "";
    const validation = validateCustomWord(
      {
        word: rawWord,
        pinyin: typeof candidate.pinyin === "string" ? candidate.pinyin : "",
        meaning: typeof candidate.meaning === "string" ? candidate.meaning : "",
        example: typeof candidate.example === "string" ? candidate.example : "",
        category: typeof candidate.category === "string" ? candidate.category : "",
      },
      existingIds,
      { allowDefaults: true },
    );
    if (!validation.ok) continue;
    existingIds.add(validation.value.id);
    result.push(validation.value);
  }

  return result;
}

function normalizeNotebook(
  raw: unknown,
  validIds: ReadonlySet<string>,
): NotebookItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: NotebookItem[] = [];

  for (const candidate of raw) {
    if (!isRecord(candidate) || typeof candidate.id !== "string") continue;
    if (!validIds.has(candidate.id) || seen.has(candidate.id)) continue;
    const stage = Number(candidate.stage);
    const nextReviewAt = Number(candidate.nextReviewAt);
    const addedAt = Number(candidate.addedAt);
    if (!Number.isFinite(nextReviewAt) || !Number.isFinite(addedAt)) continue;
    seen.add(candidate.id);
    result.push({
      id: candidate.id,
      addedAt,
      stage: Number.isFinite(stage) ? Math.min(9, Math.max(0, Math.round(stage))) : 0,
      nextReviewAt,
      lastReviewedAt:
        typeof candidate.lastReviewedAt === "number" &&
        Number.isFinite(candidate.lastReviewedAt)
          ? candidate.lastReviewedAt
          : null,
      reviews:
        typeof candidate.reviews === "number" && Number.isFinite(candidate.reviews)
          ? Math.max(0, Math.round(candidate.reviews))
          : 0,
      lapses:
        typeof candidate.lapses === "number" && Number.isFinite(candidate.lapses)
          ? Math.max(0, Math.round(candidate.lapses))
          : 0,
    });
  }

  return result;
}

const LOG_KINDS = new Set<LogKind>([
  "practice-known",
  "practice-revealed",
  "review-remembered",
  "review-fuzzy",
  "review-forgot",
]);

function normalizeLog(raw: unknown): PracticeLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: PracticeLogEntry[] = [];

  for (const candidate of raw) {
    if (!isRecord(candidate)) continue;
    if (typeof candidate.id !== "string" || !candidate.id) continue;
    if (typeof candidate.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(candidate.date)) {
      continue;
    }
    if (typeof candidate.kind !== "string" || !LOG_KINDS.has(candidate.kind as LogKind)) {
      continue;
    }
    const at = Number(candidate.at);
    if (!Number.isFinite(at)) continue;
    result.push({
      id: candidate.id,
      date: candidate.date,
      at,
      kind: candidate.kind as LogKind,
    });
  }

  return result.slice(-MAX_LOG_ENTRIES);
}

function normalizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return { dailyGoal: DEFAULT_GOAL };
  const goal = Number(raw.dailyGoal);
  return {
    dailyGoal: ALLOWED_GOALS.has(goal) ? goal : DEFAULT_GOAL,
  };
}

function normalizePlan(
  raw: unknown,
  validIds: ReadonlySet<string>,
): DailyPlan | null {
  if (!isRecord(raw) || typeof raw.date !== "string") return null;
  if (!Array.isArray(raw.ids) || raw.ids.length === 0) return null;

  const ids = raw.ids.filter(
    (id): id is string => typeof id === "string" && validIds.has(id),
  );
  if (ids.length === 0) return null;

  const index = Number(raw.index);
  const results = Array.isArray(raw.results)
    ? raw.results
        .filter(
          (result): result is { id: string; outcome: "known" | "revealed" } =>
            isRecord(result) &&
            typeof result.id === "string" &&
            validIds.has(result.id) &&
            (result.outcome === "known" || result.outcome === "revealed"),
        )
        .slice(0, ids.length)
    : [];

  return {
    date: raw.date,
    seed: Number.isFinite(Number(raw.seed)) ? Number(raw.seed) : 0,
    ids,
    index: Number.isFinite(index)
      ? Math.min(ids.length, Math.max(0, Math.round(index)))
      : 0,
    results,
  };
}

function buildFreshState(): AppState {
  const base = {
    version: 2 as const,
    createdAt: Date.now(),
    notebook: [] as NotebookItem[],
    customWords: [] as WordEntry[],
    log: [] as PracticeLogEntry[],
    settings: { dailyGoal: DEFAULT_GOAL },
  };
  return {
    ...base,
    plan: createDailyPlan(base, 0),
  };
}

export function loadState(): AppState {
  if (typeof localStorage === "undefined") return buildFreshState();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildFreshState();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return buildFreshState();

    const customWords = normalizeCustomWords(parsed.customWords);
    const validIds = new Set([
      ...WORD_MAP.keys(),
      ...customWords.map((entry) => entry.id),
    ]);
    const notebook = normalizeNotebook(parsed.notebook, validIds);
    const log = normalizeLog(parsed.log);
    const settings = normalizeSettings(parsed.settings);
    const createdAt =
      typeof parsed.createdAt === "number" && Number.isFinite(parsed.createdAt)
        ? parsed.createdAt
        : Date.now();

    const partial = {
      version: 2 as const,
      createdAt,
      notebook,
      customWords,
      log,
      settings,
    };

    const today = toDateKey();
    const storedPlan = normalizePlan(parsed.plan, validIds);
    const plan =
      storedPlan && storedPlan.date === today
        ? storedPlan
        : createDailyPlan(partial, 0, today);

    return {
      ...partial,
      plan,
    };
  } catch {
    return buildFreshState();
  }
}

export function saveState(state: AppState): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in hardened webviews. The app remains usable
    // for the current session even if persistence fails.
  }
}
