import { getAllWords } from "../data/dictionary";
import { toDateKey } from "./dates";
import type { AppState, DailyPlan, PracticeLogEntry } from "../types";

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function recentWordIds(log: PracticeLogEntry[], limit = 36): string[] {
  return log.slice(-limit).map((entry) => entry.id);
}

function shuffled<T>(items: T[], seed: number): T[] {
  const random = mulberry32(seed);
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createDailyPlan(
  state: Pick<AppState, "notebook" | "log" | "settings" | "customWords">,
  batch = 0,
  dateKey = toDateKey(),
): DailyPlan {
  const allWords = getAllWords(state.customWords);
  const count = Math.max(1, Math.min(state.settings.dailyGoal, allWords.length));
  const notebookIds = new Set(state.notebook.map((item) => item.id));
  const recentIds = new Set(recentWordIds(state.log));

  let pool = allWords.filter(
    (word) => !notebookIds.has(word.id) && !recentIds.has(word.id),
  );
  if (pool.length < count) {
    pool = allWords.filter((word) => !notebookIds.has(word.id));
  }
  if (pool.length < count) {
    pool = [...allWords];
  }

  const seed = hashString(`${dateKey}:${batch}:glyphtrace`);
  const ids = shuffled(pool, seed)
    .slice(0, count)
    .map((word) => word.id);

  return {
    date: dateKey,
    seed: batch,
    ids,
    index: 0,
    results: [],
  };
}


