import {
  IconBook2,
  IconChartLine,
  IconFlame,
  IconRepeat,
  IconWriting,
  IconX,
} from "@tabler/icons-react";
import { addDays, toDateKey, weekdayShort } from "../lib/dates";
import type { PageKey } from "../types";

interface SidebarProps {
  page: PageKey;
  opened: boolean;
  streak: number;
  dueCount: number;
  notebookCount: number;
  activeDates: string[];
  onNavigate: (page: PageKey) => void;
  onReview: () => void;
  onClose: () => void;
}

const NAV_ITEMS: Array<{
  key: PageKey;
  label: string;
  caption: string;
  icon: typeof IconWriting;
}> = [
  { key: "practice", label: "今日习字", caption: "每日自动选词", icon: IconWriting },
  { key: "notebook", label: "生词本", caption: "不熟的字收在这里", icon: IconBook2 },
  { key: "memory", label: "记忆曲线", caption: "按节奏安排复习", icon: IconChartLine },
];

export function Sidebar({
  page,
  opened,
  streak,
  dueCount,
  notebookCount,
  activeDates,
  onNavigate,
  onReview,
  onClose,
}: SidebarProps) {
  const today = new Date();
  const activity = new Set(activeDates);
  const week = Array.from({ length: 7 }, (_, index) => {
    const timestamp = addDays(today.getTime(), index - 6);
    return {
      key: toDateKey(new Date(timestamp)),
      label: weekdayShort(timestamp),
      active: activity.has(toDateKey(new Date(timestamp))),
      isToday: index === 6,
    };
  });

  return (
    <aside className={`sidebar${opened ? " is-open" : ""}`}>
      <div className="brand">
        <div className="brand-seal" aria-hidden="true">
          拾
        </div>
        <div className="brand-copy">
          <span className="brand-cn">拾字</span>
          <span className="brand-en">GLYPH TRACE</span>
        </div>
        <button
          type="button"
          className="sidebar-close"
          aria-label="关闭导航"
          onClick={onClose}
        >
          <IconX size={18} stroke={1.9} />
        </button>
      </div>

      <p className="brand-motto">把会认的字，重新写会。</p>

      <nav className="side-nav" aria-label="主导航">
        <span className="side-label">习字</span>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              key={item.key}
              className={`nav-item${page === item.key ? " is-active" : ""}`}
              onClick={() => onNavigate(item.key)}
            >
              <span className="nav-icon">
                <Icon size={19} stroke={1.7} />
              </span>
              <span className="nav-copy">
                <span className="nav-label">{item.label}</span>
                <span className="nav-caption">{item.caption}</span>
              </span>
              {item.key === "notebook" && notebookCount > 0 ? (
                <span className="nav-count">{notebookCount}</span>
              ) : null}
              <span className="nav-active-mark" />
            </button>
          );
        })}
      </nav>

      <div className="side-spacer" />

      <div className="streak-card">
        <div className="streak-head">
          <span className="streak-icon">
            <IconFlame size={18} stroke={1.8} />
          </span>
          <div>
            <span className="streak-kicker">连续习字</span>
            <p className="streak-value">
              {streak}
              <span>天</span>
            </p>
          </div>
        </div>
        <div className="week-row">
          {week.map((day) => (
            <div
              className={`week-day${day.active ? " is-active" : ""}${
                day.isToday ? " is-today" : ""
              }`}
              key={day.key}
            >
              <span className="week-dot" />
              <small>{day.label}</small>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="side-review"
        onClick={onReview}
        disabled={notebookCount === 0}
      >
        <IconRepeat size={18} stroke={1.8} />
        <span>
          {notebookCount === 0
            ? "生词本为空"
            : dueCount > 0
              ? "开始今日复习"
              : "提前复习"}
        </span>
        <span className={`side-review-badge${dueCount > 0 ? " has-due" : ""}`}>
          {dueCount > 0 ? dueCount : notebookCount}
        </span>
      </button>

      <div className="side-footer">
        <span>GlyphTrace v1.1</span>
        <span>字迹与进度只存本机</span>
      </div>
    </aside>
  );
}
