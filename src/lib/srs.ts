import { MINUTE_MS, formatDuration } from "./dates";
import type { NotebookItem, ReviewRating } from "../types";

interface StageDefinition {
  name: string;
  interval: string;
  minutes: number;
}

/**
 * A gentle Ebbinghaus-style ladder. The stage number is the number of
 * successful reviews already completed. New words start at stage 0 and are
 * due again after ten minutes.
 */
export const REVIEW_STAGES: StageDefinition[] = [
  { name: "初识", interval: "10 分钟", minutes: 10 },
  { name: "第 1 次", interval: "1 小时", minutes: 60 },
  { name: "第 2 次", interval: "12 小时", minutes: 12 * 60 },
  { name: "第 3 次", interval: "1 天", minutes: 24 * 60 },
  { name: "第 4 次", interval: "2 天", minutes: 2 * 24 * 60 },
  { name: "第 5 次", interval: "4 天", minutes: 4 * 24 * 60 },
  { name: "第 6 次", interval: "7 天", minutes: 7 * 24 * 60 },
  { name: "第 7 次", interval: "15 天", minutes: 15 * 24 * 60 },
  { name: "第 8 次", interval: "30 天", minutes: 30 * 24 * 60 },
  { name: "第 9 次", interval: "60 天", minutes: 60 * 24 * 60 },
];

export const MASTERED_STAGE = 8;

export const STAGE_GROUPS = [
  { label: "初识", caption: "刚收入生词本", min: 0, max: 1 },
  { label: "短期", caption: "正在形成记忆", min: 2, max: 3 },
  { label: "巩固", caption: "间隔逐渐拉长", min: 4, max: 5 },
  { label: "长期", caption: "进入长时记忆", min: 6, max: 7 },
  { label: "熟练", caption: "已能稳定回忆", min: 8, max: 9 },
] as const;

export interface NextReviewPreview {
  stage: number;
  nextAt: number;
  interval: string;
  stageName: string;
}

function computeNext(
  stage: number,
  rating: ReviewRating,
  now: number,
): NextReviewPreview {
  let nextStage: number;

  if (rating === "remembered") {
    nextStage = Math.min(stage + 1, REVIEW_STAGES.length - 1);
  } else if (rating === "fuzzy") {
    nextStage = Math.max(0, stage - 1);
  } else {
    nextStage = 0;
  }

  const definition = REVIEW_STAGES[nextStage];
  return {
    stage: nextStage,
    nextAt: now + definition.minutes * MINUTE_MS,
    interval: definition.interval,
    stageName: definition.name,
  };
}

export function createNotebookItem(id: string, now: number): NotebookItem {
  return {
    id,
    addedAt: now,
    stage: 0,
    nextReviewAt: now + REVIEW_STAGES[0].minutes * MINUTE_MS,
    lastReviewedAt: null,
    reviews: 0,
    lapses: 0,
  };
}

export function previewReview(
  item: NotebookItem,
  rating: ReviewRating,
  now = Date.now(),
): NextReviewPreview {
  return computeNext(item.stage, rating, now);
}

export function applyReview(
  item: NotebookItem,
  rating: ReviewRating,
  now = Date.now(),
): NotebookItem {
  const next = computeNext(item.stage, rating, now);
  return {
    ...item,
    stage: next.stage,
    nextReviewAt: next.nextAt,
    lastReviewedAt: now,
    reviews: item.reviews + 1,
    lapses: item.lapses + (rating === "forgot" ? 1 : 0),
  };
}

export function isDue(item: NotebookItem, now = Date.now()): boolean {
  return item.nextReviewAt <= now;
}

export function isMastered(item: NotebookItem): boolean {
  return item.stage >= MASTERED_STAGE;
}

export function stageName(stage: number): string {
  return REVIEW_STAGES[Math.min(Math.max(stage, 0), REVIEW_STAGES.length - 1)].name;
}

export function stageInterval(stage: number): string {
  return REVIEW_STAGES[Math.min(Math.max(stage, 0), REVIEW_STAGES.length - 1)].interval;
}

export function stageProgress(stage: number): number {
  return Math.round(((Math.min(stage, REVIEW_STAGES.length) + 1) / REVIEW_STAGES.length) * 100);
}

export function memoryStrength(item: NotebookItem): string {
  if (isMastered(item)) return "已掌握";
  if (item.stage >= 6) return "长期记忆";
  if (item.stage >= 4) return "巩固中";
  if (item.stage >= 2) return "短期记忆";
  return "初识";
}

export function reviewIntervalHint(item: NotebookItem, rating: ReviewRating, now = Date.now()): string {
  const next = previewReview(item, rating, now);
  return `${formatDuration(Math.round((next.nextAt - now) / MINUTE_MS))}后`;
}
