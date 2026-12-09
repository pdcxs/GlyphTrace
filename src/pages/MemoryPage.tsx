import {
  Button,
  Group,
  Paper,
  Progress,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowRight,
  IconBook2,
  IconChartLine,
  IconCheck,
  IconClock,
  IconFlame,
  IconRepeat,
  IconSparkles,
  IconTrendingUp,
} from "@tabler/icons-react";
import { getWord } from "../data/dictionary";
import {
  DAY_MS,
  addDays,
  dayHeading,
  formatCompactDate,
  formatDueIn,
  startOfLocalDay,
  toDateKey,
} from "../lib/dates";
import {
  REVIEW_STAGES,
  STAGE_GROUPS,
  isDue,
  isMastered,
  memoryStrength,
} from "../lib/srs";
import type {
  NotebookItem,
  PageKey,
  PracticeLogEntry,
  WordEntry,
} from "../types";

interface MemoryPageProps {
  notebook: NotebookItem[];
  customWords: WordEntry[];
  log: PracticeLogEntry[];
  now: number;
  streak: number;
  onStartReview: () => void;
  onNavigate: (page: PageKey) => void;
}

const HEAT_LEVELS = (count: number): number => {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
};

export function MemoryPage({
  notebook,
  customWords,
  log,
  now,
  streak,
  onStartReview,
  onNavigate,
}: MemoryPageProps) {
  const dueItems = notebook
    .filter((item) => isDue(item, now))
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
  const masteredCount = notebook.filter((item) => isMastered(item)).length;
  const reviewCount = notebook.reduce((total, item) => total + item.reviews, 0);
  const nextAt =
    notebook.length > 0
      ? Math.min(...notebook.map((item) => item.nextReviewAt))
      : null;

  const start = startOfLocalDay(now);
  const forecast = Array.from({ length: 7 }, (_, index) => {
    const dayStart = addDays(start, index);
    return {
      key: toDateKey(new Date(dayStart)),
      heading: dayHeading(dayStart, now),
      date: `${new Date(dayStart).getMonth() + 1}/${new Date(dayStart).getDate()}`,
      count: 0,
    };
  });

  for (const item of notebook) {
    const itemDay = startOfLocalDay(item.nextReviewAt);
    const dayIndex = Math.round((itemDay - start) / DAY_MS);
    const targetIndex = Math.min(6, Math.max(0, dayIndex));
    forecast[targetIndex].count += 1;
  }
  const forecastMax = Math.max(1, ...forecast.map((day) => day.count));

  const stageCounts = STAGE_GROUPS.map((group) => ({
    ...group,
    count: notebook.filter(
      (item) => item.stage >= group.min && item.stage <= group.max,
    ).length,
  }));
  const stageMax = Math.max(1, ...stageCounts.map((group) => group.count));

  const heatDays = Array.from({ length: 14 }, (_, index) => {
    const timestamp = addDays(start, index - 13);
    const key = toDateKey(new Date(timestamp));
    const count = log.filter((entry) => entry.date === key).length;
    return {
      key,
      timestamp,
      count,
      level: HEAT_LEVELS(count),
    };
  });
  const heatTotal = heatDays.reduce((total, day) => total + day.count, 0);

  return (
    <>
      <section className="page-heading with-actions">
        <div>
          <div className="eyebrow">MEMORY CURVE</div>
          <Title order={1} className="page-title">
            记忆曲线
          </Title>
          <Text className="page-subtitle">
            遗忘并不可怕。拾字会在你快要忘记的时候，把字轻轻放回眼前。
          </Text>
        </div>
        <Group className="heading-actions">
          <Button
            variant="default"
            leftSection={<IconBook2 size={17} stroke={1.8} />}
            onClick={() => onNavigate("notebook")}
          >
            生词本
          </Button>
          <Button
            color="cinnabar"
            leftSection={<IconRepeat size={17} stroke={1.8} />}
            onClick={onStartReview}
            disabled={notebook.length === 0}
          >
            {dueItems.length > 0 ? `复习 ${dueItems.length} 个` : "提前复习"}
          </Button>
        </Group>
      </section>

      <div className="memory-stats">
        <Paper className="memory-stat" radius="lg">
          <span className="memory-stat-kicker">收录总数</span>
          <div className="memory-stat-value">
            <strong>{notebook.length}</strong>
            <span>词</span>
          </div>
          <span className="memory-stat-note">不熟的字，都收在这里</span>
        </Paper>
        <Paper className={`memory-stat${dueItems.length > 0 ? " is-accent" : ""}`} radius="lg">
          <span className="memory-stat-kicker">今日待复习</span>
          <div className="memory-stat-value">
            <strong>{dueItems.length}</strong>
            <span>词</span>
          </div>
          <span className="memory-stat-note">
            {nextAt
              ? `下次复习 · ${formatDueIn(nextAt, now)}`
              : "还没有复习安排"}
          </span>
        </Paper>
        <Paper className="memory-stat" radius="lg">
          <span className="memory-stat-kicker">已经掌握</span>
          <div className="memory-stat-value">
            <strong>{masteredCount}</strong>
            <span>词</span>
          </div>
          <span className="memory-stat-note">完成 8 个阶段以上</span>
        </Paper>
        <Paper className="memory-stat" radius="lg">
          <span className="memory-stat-kicker">累计复习</span>
          <div className="memory-stat-value">
            <strong>{reviewCount}</strong>
            <span>次</span>
          </div>
          <span className="memory-stat-note">每一次回看都算数</span>
        </Paper>
      </div>

      <div className="memory-grid">
        <Paper className="memory-card forecast-card" radius="lg">
          <div className="memory-card-head">
            <div>
              <span className="rail-kicker">NEXT 7 DAYS</span>
              <h3>未来七天的复习</h3>
            </div>
            <span className="memory-head-icon">
              <IconChartLine size={20} stroke={1.7} />
            </span>
          </div>
          <div className="forecast-chart">
            {forecast.map((day, index) => (
              <div className="forecast-col" key={day.key}>
                <div className="forecast-bar-space">
                  {day.count > 0 ? (
                    <span className="forecast-count">{day.count}</span>
                  ) : null}
                  <div
                    className={`forecast-bar${index === 0 ? " is-today" : ""}${
                      day.count === 0 ? " is-empty" : ""
                    }`}
                    style={{
                      height: `${Math.max(5, (day.count / forecastMax) * 100)}%`,
                    }}
                  />
                </div>
                <span className="forecast-label">{day.heading}</span>
                <small>{day.date}</small>
              </div>
            ))}
          </div>
          <div className="forecast-foot">
            <IconClock size={14} stroke={1.7} />
            <span>
              逾期未复习的字词会合并到“今天”，不会消失。
            </span>
          </div>
        </Paper>

        <Paper className="memory-card stage-card" radius="lg">
          <div className="memory-card-head">
            <div>
              <span className="rail-kicker">MEMORY STAGES</span>
              <h3>记忆阶段</h3>
            </div>
            <span className="memory-head-icon">
              <IconTrendingUp size={20} stroke={1.7} />
            </span>
          </div>
          {notebook.length > 0 ? (
            <div className="stage-groups">
              {stageCounts.map((group) => (
                <div className="stage-group" key={group.label}>
                  <div className="stage-group-head">
                    <span>{group.label}</span>
                    <strong>{group.count}</strong>
                  </div>
                  <Progress
                    value={(group.count / stageMax) * 100}
                    color={group.label === "熟练" ? "teal" : "ink"}
                    size={6}
                    radius="xl"
                  />
                  <small>{group.caption}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="memory-empty">
              <IconSparkles size={28} stroke={1.5} />
              <p>还没有可以分析的记忆阶段。</p>
              <Button
                variant="subtle"
                color="ink"
                size="compact-sm"
                rightSection={<IconArrowRight size={14} stroke={1.8} />}
                onClick={() => onNavigate("practice")}
              >
                去练第一个词
              </Button>
            </div>
          )}
        </Paper>
      </div>

      <Paper className="memory-card rhythm-card" radius="lg">
        <div className="memory-card-head">
          <div>
            <span className="rail-kicker">SPACED REPETITION</span>
            <h3>复习节奏</h3>
          </div>
          <div className="rhythm-legend">
            <span className="legend-dot" />
            <span>每记住一次，间隔向后延长</span>
          </div>
        </div>
        <div className="rhythm-track">
          {REVIEW_STAGES.map((stage, index) => (
            <div className="rhythm-step" key={stage.name}>
              <span className="rhythm-index">{index + 1}</span>
              <span className="rhythm-name">{stage.name}</span>
              <strong>{stage.interval}</strong>
              {index < REVIEW_STAGES.length - 1 ? (
                <span className="rhythm-connector" aria-hidden="true" />
              ) : null}
            </div>
          ))}
        </div>
        <p className="rhythm-note">
          复习时选“记住了”会前进一个阶段，选“有点模糊”会后退一个阶段，选“忘记了”则回到十分钟后。
          间隔不是惩罚，只是让下一次见面刚刚好。
        </p>
      </Paper>

      <div className="memory-bottom-grid">
        <Paper className="memory-card due-list-card" radius="lg">
          <div className="memory-card-head">
            <div>
              <span className="rail-kicker">DUE NOW</span>
              <h3>现在该复习</h3>
            </div>
            {dueItems.length > 0 ? (
              <Button
                variant="subtle"
                color="cinnabar"
                size="compact-sm"
                onClick={onStartReview}
                rightSection={<IconArrowRight size={14} stroke={1.8} />}
              >
                全部复习
              </Button>
            ) : null}
          </div>

          {dueItems.length > 0 ? (
            <div className="due-list">
              {dueItems.slice(0, 5).map((item) => {
                const word = getWord(item.id, customWords);
                if (!word) return null;
                return (
                  <div className="due-row" key={item.id}>
                    <div className="due-word-block">
                      <span className="due-word">{word.word}</span>
                      <span className="due-pinyin">{word.pinyin}</span>
                    </div>
                    <span className="due-stage">{memoryStrength(item)}</span>
                    <span className="due-now">待复习</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="memory-empty due-empty">
              <span className="empty-check">
                <IconCheck size={25} stroke={1.8} />
              </span>
              <p>
                {notebook.length === 0
                  ? "生词本还是空的，先去写几个字。"
                  : "今天的复习都完成了，手可以歇一歇。"}
              </p>
              {notebook.length === 0 ? (
                <Button
                  variant="subtle"
                  color="ink"
                  size="compact-sm"
                  onClick={() => onNavigate("practice")}
                >
                  去练字
                </Button>
              ) : (
                <span className="next-review-inline">
                  下一次 · {formatDueIn(nextAt ?? now, now)}
                </span>
              )}
            </div>
          )}
        </Paper>

        <Paper className="memory-card heat-card" radius="lg">
          <div className="memory-card-head">
            <div>
              <span className="rail-kicker">LAST 14 DAYS</span>
              <h3>习字足迹</h3>
            </div>
            <span className="heat-total">{heatTotal} 次</span>
          </div>
          <div className="heat-grid">
            {heatDays.map((day) => (
              <Tooltip
                key={day.key}
                label={`${formatCompactDate(day.timestamp)} · ${
                  day.count === 0 ? "没有练习" : `${day.count} 次练习`
                }`}
                withArrow
              >
                <div className="heat-cell-wrap">
                  <span className={`heat-cell level-${day.level}`} />
                </div>
              </Tooltip>
            ))}
          </div>
          <div className="heat-range">
            {formatCompactDate(heatDays[0].timestamp)} —{" "}
            {formatCompactDate(heatDays[heatDays.length - 1].timestamp)}
          </div>
          <div className="heat-legend">
            <span>少</span>
            <span className="heat-cell level-0" />
            <span className="heat-cell level-1" />
            <span className="heat-cell level-2" />
            <span className="heat-cell level-3" />
            <span className="heat-cell level-4" />
            <span>多</span>
          </div>
          <div className="heat-streak">
            <span className="flame-chip">
              <IconFlame size={15} stroke={1.8} />
              连续 {streak} 天
            </span>
            <span>哪怕只写一个字，也算今天来过。</span>
          </div>
        </Paper>
      </div>
    </>
  );
}
