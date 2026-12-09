import { useMemo, useState } from "react";
import {
  Button,
  Group,
  Paper,
  Progress,
  SegmentedControl,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconArrowRight,
  IconBook2,
  IconBookmarkPlus,
  IconBooks,
  IconClock,
  IconPencil,
  IconRepeat,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import { getWord } from "../data/dictionary";
import { formatDueIn } from "../lib/dates";
import {
  isDue,
  isMastered,
  memoryStrength,
  stageProgress,
} from "../lib/srs";
import type {
  NotebookFilter,
  NotebookItem,
  PageKey,
  WordEntry,
} from "../types";
import { DictionaryModal } from "../components/DictionaryModal";
import { CustomWordsModal } from "../components/CustomWordsModal";
import { WordDetailModal } from "../components/WordDetailModal";

interface NotebookPageProps {
  notebook: NotebookItem[];
  customWords: WordEntry[];
  now: number;
  onAddWord: (id: string) => void;
  onRemoveWord: (id: string) => void;
  onAddCustomWord: (entry: WordEntry) => void;
  onImportCustomWords: (entries: WordEntry[]) => void;
  onRemoveCustomWord: (id: string) => void;
  onStartReview: () => void;
  onNavigate: (page: PageKey) => void;
}

export function NotebookPage({
  notebook,
  customWords,
  now,
  onAddWord,
  onRemoveWord,
  onAddCustomWord,
  onImportCustomWords,
  onRemoveCustomWord,
  onStartReview,
  onNavigate,
}: NotebookPageProps) {
  const [filter, setFilter] = useState<NotebookFilter>("all");
  const [query, setQuery] = useState("");
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [customWordsOpen, setCustomWordsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const dueCount = notebook.filter((item) => isDue(item, now)).length;
  const learnedCount = notebook.filter((item) => !isMastered(item)).length;
  const masteredCount = notebook.filter((item) => isMastered(item)).length;
  const selectedItem = selectedId
    ? notebook.find((item) => item.id === selectedId) ?? null
    : null;

  const visibleItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return [...notebook]
      .filter((item) => {
        const word = getWord(item.id, customWords);
        if (!word) return false;
        if (filter === "due" && !isDue(item, now)) return false;
        if (filter === "learning" && isMastered(item)) return false;
        if (filter === "mastered" && !isMastered(item)) return false;
        if (!keyword) return true;
        return (
          word.word.includes(keyword) ||
          word.pinyin.toLowerCase().includes(keyword) ||
          word.meaning.includes(keyword) ||
          word.category.includes(keyword)
        );
      })
      .sort((a, b) => {
        const aDue = isDue(a, now) ? 0 : 1;
        const bDue = isDue(b, now) ? 0 : 1;
        if (aDue !== bDue) return aDue - bDue;
        return a.nextReviewAt - b.nextReviewAt;
      });
  }, [notebook, customWords, filter, query, now]);

  const filterData = [
    { label: `全部 ${notebook.length}`, value: "all" },
    { label: `待复习 ${dueCount}`, value: "due" },
    { label: `学习中 ${learnedCount}`, value: "learning" },
    { label: `已掌握 ${masteredCount}`, value: "mastered" },
  ];

  return (
    <>
      <section className="page-heading with-actions">
        <div>
          <div className="eyebrow">VOCABULARY NOTEBOOK</div>
          <Title order={1} className="page-title">
            生词本
          </Title>
          <Text className="page-subtitle">
            把提笔时卡住的字收在这里。记忆曲线会替你记着，什么时候该再看一眼。
          </Text>
        </div>
        <Group className="heading-actions">
          <Button
            variant="default"
            leftSection={<IconBooks size={17} stroke={1.8} />}
            onClick={() => setDictionaryOpen(true)}
          >
            浏览词库
          </Button>
          <Button
            variant="default"
            leftSection={<IconPencil size={17} stroke={1.8} />}
            onClick={() => setCustomWordsOpen(true)}
          >
            管理词库
            {customWords.length > 0 ? (
              <span className="custom-count">{customWords.length}</span>
            ) : null}
          </Button>
          <Button
            color="cinnabar"
            leftSection={<IconRepeat size={17} stroke={1.8} />}
            onClick={onStartReview}
            disabled={notebook.length === 0}
          >
            {dueCount > 0 ? `开始复习 · ${dueCount}` : "提前复习"}
          </Button>
        </Group>
      </section>

      <div className="notebook-stats">
        <div className="notebook-stat">
          <span className="notebook-stat-icon">
            <IconBook2 size={18} stroke={1.7} />
          </span>
          <div>
            <strong>{notebook.length}</strong>
            <span>收录字词</span>
          </div>
        </div>
        <div className="notebook-stat is-cinnabar">
          <span className="notebook-stat-icon">
            <IconClock size={18} stroke={1.7} />
          </span>
          <div>
            <strong>{dueCount}</strong>
            <span>今日待复习</span>
          </div>
        </div>
        <div className="notebook-stat">
          <span className="notebook-stat-icon">
            <IconBookmarkPlus size={18} stroke={1.7} />
          </span>
          <div>
            <strong>{learnedCount}</strong>
            <span>正在学习</span>
          </div>
        </div>
        <div className="notebook-stat is-muted">
          <span className="notebook-stat-icon">
            <IconArrowRight size={18} stroke={1.7} />
          </span>
          <div>
            <strong>{masteredCount}</strong>
            <span>已掌握</span>
          </div>
        </div>
      </div>

      <Paper className="notebook-toolbar" radius="lg">
        <SegmentedControl
          className="notebook-filter"
          value={filter}
          onChange={(value) => setFilter(value as NotebookFilter)}
          data={filterData}
        />
        <TextInput
          className="notebook-search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="搜字词、拼音或释义"
          leftSection={<IconSearch size={16} stroke={1.8} />}
          rightSection={
            query ? (
              <button
                type="button"
                className="clear-search"
                aria-label="清空搜索"
                onClick={() => setQuery("")}
              >
                <IconX size={14} stroke={1.8} />
              </button>
            ) : null
          }
        />
      </Paper>

      {notebook.length === 0 ? (
        <Paper className="empty-state" radius="lg">
          <div className="empty-seal">空</div>
          <Title order={2}>还没有收下一个字。</Title>
          <Text>
            练习时遇到拿不准的字，点“收入生词本”。它会在这里等着你，按记忆曲线回来。
          </Text>
          <Group justify="center" gap="sm" mt="lg">
            <Button
              color="ink"
              leftSection={<IconBook2 size={17} stroke={1.8} />}
              onClick={() => onNavigate("practice")}
            >
              去练字
            </Button>
            <Button
              variant="default"
              leftSection={<IconBooks size={17} stroke={1.8} />}
              onClick={() => setDictionaryOpen(true)}
            >
              从词库挑一个
            </Button>
          </Group>
        </Paper>
      ) : visibleItems.length === 0 ? (
        <Paper className="empty-state compact" radius="lg">
          <IconSearch size={34} stroke={1.4} />
          <Title order={2}>没有找到符合条件的字词</Title>
          <Text>换一个筛选条件，或者清空搜索再看。</Text>
          <Button
            variant="subtle"
            color="ink"
            mt="sm"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            重置筛选
          </Button>
        </Paper>
      ) : (
        <div className="notebook-grid">
          {visibleItems.map((item) => {
            const word = getWord(item.id, customWords);
            if (!word) return null;
            const due = isDue(item, now);
            return (
              <button
                type="button"
                className={`note-card${due ? " is-due" : ""}`}
                key={item.id}
                onClick={() => setSelectedId(item.id)}
              >
                <div className="note-card-top">
                  <span className="note-category">
                    {word.custom ? `自定义 · ${word.category}` : word.category}
                  </span>
                  <span
                    className={`stage-pill${
                      isMastered(item) ? " is-mastered" : due ? " is-due" : ""
                    }`}
                  >
                    {memoryStrength(item)}
                  </span>
                </div>

                <div className="note-word-row">
                  <span className="note-word">{word.word}</span>
                  <span className="note-pinyin">{word.pinyin}</span>
                </div>

                <p className="note-meaning">{word.meaning}</p>

                <div className="note-footer">
                  <span className={`note-due${due ? " is-due" : ""}`}>
                    <IconClock size={14} stroke={1.8} />
                    {due ? "现在该复习" : formatDueIn(item.nextReviewAt, now)}
                  </span>
                  <span className="note-stage">
                    {item.stage + 1} / 10
                  </span>
                </div>
                <Progress
                  className="note-progress"
                  value={stageProgress(item.stage)}
                  size={3}
                  radius="xl"
                  color={isMastered(item) ? "teal" : "ink"}
                />
              </button>
            );
          })}
        </div>
      )}

      <DictionaryModal
        opened={dictionaryOpen}
        notebook={notebook}
        customWords={customWords}
        onClose={() => setDictionaryOpen(false)}
        onAddWord={onAddWord}
      />
      <CustomWordsModal
        opened={customWordsOpen}
        customWords={customWords}
        onClose={() => setCustomWordsOpen(false)}
        onAddWord={onAddCustomWord}
        onImportWords={onImportCustomWords}
        onRemoveWord={onRemoveCustomWord}
      />
      <WordDetailModal
        item={selectedItem}
        customWords={customWords}
        now={now}
        onClose={() => setSelectedId(null)}
        onRemove={onRemoveWord}
        onReview={onStartReview}
      />
    </>
  );
}
