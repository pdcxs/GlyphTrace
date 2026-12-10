import { useEffect, useMemo, useState } from "react";
import { MantineProvider } from "@mantine/core";
import { Notifications, notifications } from "@mantine/notifications";
import { IconBookmarkPlus, IconInfoCircle, IconTrash } from "@tabler/icons-react";
import { getWord } from "./data/dictionary";
import { addDays, startOfLocalDay, toDateKey } from "./lib/dates";
import { createDailyPlan } from "./lib/daily";
import { MAX_CUSTOM_WORDS } from "./lib/customWords";
import { applyReview, createNotebookItem, isDue } from "./lib/srs";
import { loadState, saveState } from "./lib/storage";
import type {
  AppState,
  LogKind,
  NotebookItem,
  PageKey,
  PracticeOutcome,
  ReviewRating,
  WordEntry,
} from "./types";
import { theme } from "./theme";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { ReviewModal } from "./components/ReviewModal";
import { PracticePage } from "./pages/PracticePage";
import { NotebookPage } from "./pages/NotebookPage";
import { MemoryPage } from "./pages/MemoryPage";
import "./styles.css";

const PAGE_LABELS: Record<PageKey, string> = {
  practice: "今日习字",
  notebook: "生词本",
  memory: "记忆曲线",
};

function computeStreak(log: AppState["log"], now: number): number {
  const activeDates = new Set(log.map((entry) => entry.date));
  let cursor = startOfLocalDay(now);
  if (!activeDates.has(toDateKey(new Date(cursor)))) {
    cursor = addDays(cursor, -1);
  }
  let count = 0;
  while (activeDates.has(toDateKey(new Date(cursor)))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [page, setPage] = useState<PageKey>("practice");
  const [navOpen, setNavOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewItems, setReviewItems] = useState<NotebookItem[]>([]);
  const [reviewKey, setReviewKey] = useState(0);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      setState((previous) => {
        const today = toDateKey(new Date(timestamp));
        if (previous.plan.date === today) return previous;
        return {
          ...previous,
          plan: createDailyPlan(previous, 0, today),
        };
      });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const dueItems = useMemo(
    () =>
      state.notebook
        .filter((item) => isDue(item, now))
        .sort((a, b) => a.nextReviewAt - b.nextReviewAt),
    [state.notebook, now],
  );

  const activeDates = useMemo(
    () => Array.from(new Set(state.log.map((entry) => entry.date))),
    [state.log],
  );

  const streak = useMemo(() => computeStreak(state.log, now), [state.log, now]);

  const navigate = (nextPage: PageKey) => {
    setPage(nextPage);
    setNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addWord = (id: string) => {
    const word = getWord(id, state.customWords);
    if (!word) return;
    if (state.notebook.some((item) => item.id === id)) {
      notifications.show({
        color: "gray",
        title: "已经收过了",
        message: `“${word.word}”已经在生词本里，去记忆曲线里看看它吧。`,
        icon: <IconInfoCircle size={18} stroke={1.8} />,
      });
      return;
    }

    const timestamp = Date.now();
    setState((previous) => {
      if (previous.notebook.some((item) => item.id === id)) return previous;
      return {
        ...previous,
        notebook: [createNotebookItem(id, timestamp), ...previous.notebook],
      };
    });
    notifications.show({
      color: "teal",
      title: "收进生词本了",
      message: `“${word.word}”将在 10 分钟后第一次复习。`,
      icon: <IconBookmarkPlus size={18} stroke={1.8} />,
    });
  };

  const removeWord = (id: string) => {
    const word = getWord(id, state.customWords);
    setState((previous) => ({
      ...previous,
      notebook: previous.notebook.filter((item) => item.id !== id),
    }));
    notifications.show({
      color: "red",
      title: "已移出生词本",
      message: word ? `“${word.word}”的复习记录已删除。` : "复习记录已删除。",
      icon: <IconTrash size={18} stroke={1.8} />,
    });
  };

  const addCustomWord = (entry: WordEntry) => {
    const exists =
      getWord(entry.id, state.customWords) !== undefined ||
      state.customWords.some((item) => item.id === entry.id);
    if (exists) {
      notifications.show({
        color: "gray",
        title: "词条已存在",
        message: `“${entry.word}”已经在词库里了。`,
        icon: <IconInfoCircle size={18} stroke={1.8} />,
      });
      return;
    }
    if (state.customWords.length >= MAX_CUSTOM_WORDS) {
      notifications.show({
        color: "red",
        title: "自定义词条已满",
        message: `最多可保存 ${MAX_CUSTOM_WORDS} 个自定义词条。`,
        icon: <IconInfoCircle size={18} stroke={1.8} />,
      });
      return;
    }

    setState((previous) => ({
      ...previous,
      customWords: [...previous.customWords, { ...entry, custom: true }],
    }));
    notifications.show({
      color: "teal",
      title: "自定义词条已加入",
      message: `“${entry.word}”已加入词库，之后会参与自动选词。`,
      icon: <IconBookmarkPlus size={18} stroke={1.8} />,
    });
  };

  const importCustomWords = (entries: WordEntry[]) => {
    const existingIds = new Set(state.customWords.map((item) => item.id));
    const fresh = entries.filter(
      (entry) => !getWord(entry.id, state.customWords) && !existingIds.has(entry.id),
    );
    const available = Math.max(0, MAX_CUSTOM_WORDS - state.customWords.length);
    const accepted = fresh.slice(0, available);
    if (accepted.length === 0) {
      notifications.show({
        color: "gray",
        title: "没有新增词条",
        message:
          available === 0
            ? `最多可保存 ${MAX_CUSTOM_WORDS} 个自定义词条。`
            : "这些词条似乎都已经存在。",
        icon: <IconInfoCircle size={18} stroke={1.8} />,
      });
      return;
    }

    setState((previous) => ({
      ...previous,
      customWords: [
        ...previous.customWords,
        ...accepted.map((entry) => ({ ...entry, custom: true })),
      ],
    }));
    notifications.show({
      color: "teal",
      title: "词库导入完成",
      message: `新增 ${accepted.length} 个词条${
        fresh.length > accepted.length ? "，其余超出容量上限" : ""
      }。`,
      icon: <IconBookmarkPlus size={18} stroke={1.8} />,
    });
  };

  const removeCustomWord = (id: string) => {
    const word = getWord(id, state.customWords);
    const timestamp = Date.now();
    setState((previous) => {
      const ids = previous.plan.ids.filter((planId) => planId !== id);
      const removedBefore = previous.plan.ids
        .slice(0, previous.plan.index)
        .filter((planId) => planId === id).length;
      const nextIndex = Math.max(
        0,
        Math.min(previous.plan.index - removedBefore, ids.length),
      );
      return {
        ...previous,
        customWords: previous.customWords.filter((item) => item.id !== id),
        notebook: previous.notebook.filter((item) => item.id !== id),
        plan: {
          ...previous.plan,
          ids,
          index: nextIndex,
          results: previous.plan.results.filter((result) => result.id !== id),
        },
      };
    });
    setReviewItems((previous) => previous.filter((item) => item.id !== id));
    setNow(timestamp);
    notifications.show({
      color: "red",
      title: "已删除自定义词条",
      message: word
        ? `“${word.word}”及相关生词、复习计划已移除。`
        : "自定义词条已移除。",
      icon: <IconTrash size={18} stroke={1.8} />,
    });
  };

  const recordPractice = (id: string, outcome: PracticeOutcome) => {
    const timestamp = Date.now();
    setState((previous) => {
      if (previous.plan.ids[previous.plan.index] !== id) return previous;
      const nextIndex = Math.min(previous.plan.index + 1, previous.plan.ids.length);
      const kind: LogKind =
        outcome === "known" ? "practice-known" : "practice-revealed";
      return {
        ...previous,
        plan: {
          ...previous.plan,
          index: nextIndex,
          results: [...previous.plan.results, { id, outcome }],
        },
        log: [
          ...previous.log,
          {
            id,
            at: timestamp,
            date: toDateKey(new Date(timestamp)),
            kind,
          },
        ].slice(-3000),
      };
    });
    setNow(timestamp);
  };

  const startNewBatch = () => {
    const timestamp = Date.now();
    const today = toDateKey(new Date(timestamp));
    setState((previous) => {
      const batch = previous.plan.date === today ? previous.plan.seed + 1 : 0;
      return {
        ...previous,
        plan: createDailyPlan(previous, batch, today),
      };
    });
    setNow(timestamp);
    notifications.show({
      color: "ink",
      title: "换了一组新词",
      message: "还是八个字，慢慢写，不着急。",
    });
  };

  const startReview = () => {
    if (state.notebook.length === 0) {
      notifications.show({
        color: "gray",
        title: "生词本还是空的",
        message: "练习时点“收入生词本”，就能在这里复习了。",
        icon: <IconInfoCircle size={18} stroke={1.8} />,
      });
      return;
    }

    const timestamp = Date.now();
    const due = state.notebook.filter((item) => isDue(item, timestamp));
    const pool = (due.length > 0 ? due : state.notebook).slice().sort((a, b) => {
      return a.nextReviewAt - b.nextReviewAt;
    });
    setReviewItems(pool);
    setReviewKey((value) => value + 1);
    setReviewOpen(true);
  };

  const rateReview = (id: string, rating: ReviewRating) => {
    const timestamp = Date.now();
    const reviewKind: Record<ReviewRating, LogKind> = {
      forgot: "review-forgot",
      fuzzy: "review-fuzzy",
      remembered: "review-remembered",
    };
    setState((previous) => ({
      ...previous,
      notebook: previous.notebook.map((item) =>
        item.id === id ? applyReview(item, rating, timestamp) : item,
      ),
      log: [
        ...previous.log,
        {
          id,
          at: timestamp,
          date: toDateKey(new Date(timestamp)),
          kind: reviewKind[rating],
        },
      ].slice(-3000),
    }));
    setReviewItems((previous) =>
      previous.map((item) =>
        item.id === id ? applyReview(item, rating, timestamp) : item,
      ),
    );
    setNow(timestamp);
  };

  return (
    <MantineProvider theme={theme} defaultColorScheme="light" forceColorScheme="light">
      <Notifications position="bottom-right" limit={3} autoClose={2600} />
      <div className="app-shell">
        <Sidebar
          page={page}
          opened={navOpen}
          streak={streak}
          dueCount={dueItems.length}
          notebookCount={state.notebook.length}
          activeDates={activeDates}
          onNavigate={navigate}
          onReview={startReview}
          onClose={() => setNavOpen(false)}
        />
        {navOpen ? (
          <button
            type="button"
            className="nav-scrim"
            aria-label="关闭导航"
            onClick={() => setNavOpen(false)}
          />
        ) : null}
        <div className="main-shell">
          <Topbar
            pageLabel={PAGE_LABELS[page]}
            dueCount={dueItems.length}
            notebookCount={state.notebook.length}
            onOpenMenu={() => setNavOpen(true)}
            onReview={startReview}
          />
          <main className="page-container">
            {page === "practice" ? (
              <PracticePage
                plan={state.plan}
                notebook={state.notebook}
                customWords={state.customWords}
                now={now}
                streak={streak}
                onResult={recordPractice}
                onAddWord={addWord}
                onNewBatch={startNewBatch}
                onStartReview={startReview}
                onNavigate={navigate}
              />
            ) : null}
            {page === "notebook" ? (
              <NotebookPage
                notebook={state.notebook}
                customWords={state.customWords}
                now={now}
                onAddWord={addWord}
                onRemoveWord={removeWord}
                onAddCustomWord={addCustomWord}
                onImportCustomWords={importCustomWords}
                onRemoveCustomWord={removeCustomWord}
                onStartReview={startReview}
                onNavigate={navigate}
              />
            ) : null}
            {page === "memory" ? (
              <MemoryPage
                notebook={state.notebook}
                customWords={state.customWords}
                log={state.log}
                now={now}
                streak={streak}
                onStartReview={startReview}
                onNavigate={navigate}
              />
            ) : null}
          </main>
        </div>
      </div>
      <ReviewModal
        key={reviewKey}
        opened={reviewOpen}
        items={reviewItems}
        customWords={state.customWords}
        now={now}
        onClose={() => setReviewOpen(false)}
        onRate={rateReview}
      />
    </MantineProvider>
  );
}
