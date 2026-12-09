export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function toDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfLocalDay(timestamp = Date.now()): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function addDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export function formatChineseDate(date = new Date()): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${
    WEEKDAYS[date.getDay()]
  }`;
}

export function formatCompactDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "夜深了";
  if (hour < 11) return "早上好";
  if (hour < 14) return "中午好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} 分钟`;
  if (minutes < 24 * 60) {
    const hours = minutes / 60;
    return Number.isInteger(hours) ? `${hours} 小时` : `${hours.toFixed(1)} 小时`;
  }
  const days = minutes / (24 * 60);
  return Number.isInteger(days) ? `${days} 天` : `${days.toFixed(1)} 天`;
}

export function formatDueIn(target: number, now = Date.now()): string {
  const delta = target - now;
  if (delta <= 0) return "现在";
  if (delta < HOUR_MS) return `${Math.max(1, Math.ceil(delta / MINUTE_MS))} 分钟后`;
  if (delta < DAY_MS) return `${Math.ceil(delta / HOUR_MS)} 小时后`;
  return `${Math.ceil(delta / DAY_MS)} 天后`;
}

export function formatRelativePast(timestamp: number, now = Date.now()): string {
  const delta = Math.max(0, now - timestamp);
  if (delta < MINUTE_MS) return "刚刚";
  if (delta < HOUR_MS) return `${Math.floor(delta / MINUTE_MS)} 分钟前`;
  if (delta < DAY_MS) return `${Math.floor(delta / HOUR_MS)} 小时前`;
  if (delta < 7 * DAY_MS) return `${Math.floor(delta / DAY_MS)} 天前`;
  return formatCompactDate(timestamp);
}

export function weekdayShort(timestamp: number): string {
  return WEEKDAYS[new Date(timestamp).getDay()].replace("周", "");
}

export function dayHeading(timestamp: number, now = Date.now()): string {
  const today = startOfLocalDay(now);
  const target = startOfLocalDay(timestamp);
  if (target === today) return "今天";
  if (target === addDays(today, 1)) return "明天";
  if (target === addDays(today, 2)) return "后天";
  return `${new Date(timestamp).getMonth() + 1}/${new Date(timestamp).getDate()}`;
}
