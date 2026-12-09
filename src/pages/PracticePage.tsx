import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Group,
  Paper,
  RingProgress,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowRight,
  IconBookmark,
  IconBookmarkPlus,
  IconBooks,
  IconCheck,
  IconClock,
  IconEye,
  IconQuote,
  IconRepeat,
  IconSparkles,
} from "@tabler/icons-react";
import { getDictionarySize, getWord } from "../data/dictionary";
import { formatDueIn, formatRelativePast, getGreeting, toDateKey } from "../lib/dates";
import { isDue } from "../lib/srs";
import type {
  DailyPlan,
  NotebookItem,
  PageKey,
  PracticeOutcome,
  WordEntry,
} from "../types";
import { MaskedSentence } from "../components/MaskedSentence";
import { WritingPad } from "../components/WritingPad";

interface PracticePageProps {
  plan: DailyPlan;
  notebook: NotebookItem[];
  customWords: WordEntry[];
  now: number;
  streak: number;
  onResult: (id: string, outcome: PracticeOutcome) => void;
  onAddWord: (id: string) => void;
  onNewBatch: () => void;
  onStartReview: () => void;
  onNavigate: (page: PageKey) => void;
}

export function PracticePage({
  plan,
  notebook,
  customWords,
  now,
  streak,
  onResult,
  onAddWord,
  onNewBatch,
  onStartReview,
  onNavigate,
}: PracticePageProps) {
  const [revealed, setRevealed] = useState(false);

  const currentId = plan.ids[plan.index];
  const currentWord = currentId ? getWord(currentId, customWords) : undefined;
  const completed = !currentWord || plan.index >= plan.ids.length;
  const currentKey = `${plan.date}-${plan.seed}-${plan.index}`;

  useEffect(() => {
    setRevealed(false);
  }, [currentKey]);

  const dueItems = notebook.filter((item) => isDue(item, now));
  const inNotebook = currentWord
    ? notebook.some((item) => item.id === currentWord.id)
    : false;
  const todayKey = toDateKey(new Date(now));
  const addedToday = notebook.filter(
    (item) => toDateKey(new Date(item.addedAt)) === todayKey,
  ).length;
  const recentNotebook = [...notebook]
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 3);
  const done = Math.min(plan.index, plan.ids.length);
  const progress = plan.ids.length === 0 ? 0 : Math.round((done / plan.ids.length) * 100);
  const knownCount = plan.results.filter((result) => result.outcome === "known").length;
  const revealedCount = plan.results.length - knownCount;

  const handleResult = (outcome: PracticeOutcome) => {
    if (!currentWord) return;
    onResult(currentWord.id, outcome);
    setRevealed(false);
  };

  const handleForgot = () => {
    if (!currentWord) return;
    if (!inNotebook) onAddWord(currentWord.id);
    handleResult("revealed");
  };

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">DAILY PRACTICE · 自动选词</div>
          <Title order={1} className="page-title">
            {getGreeting(new Date(now))}，来写几个字。
          </Title>
          <Text className="page-subtitle">
            从 {getDictionarySize(customWords)} 个常用书面词中，为你挑出 {plan.ids.length} 个。
            看拼音与例句，凭记忆落笔。
          </Text>
        </div>
        <div className="heading-note">
          <IconSparkles size={16} stroke={1.8} />
          <span>看拼音 · 想字形 · 手写</span>
        </div>
      </section>

      <div className="practice-layout">
        <div className="practice-main">
          {completed ? (
            <Paper className="session-card" radius="lg">
              <div className="session-seal" aria-hidden="true">
                毕
              </div>
              <span className="eyebrow">SESSION COMPLETE</span>
              <Title order={2} className="session-title">
                这一组，写完了。
              </Title>
              <Text className="session-copy">
                不必急着追求全对。能诚实判断“会”与“不会”，本身就是记忆开始变牢的第一步。
              </Text>

              <div className="session-stats">
                <div>
                  <strong>{knownCount}</strong>
                  <span>有把握的字词</span>
                </div>
                <div>
                  <strong>{revealedCount}</strong>
                  <span>看了答案</span>
                </div>
                <div>
                  <strong>{notebook.length}</strong>
                  <span>生词本总数</span>
                </div>
              </div>

              <Group className="session-actions">
                <Button
                  color="ink"
                  leftSection={<IconSparkles size={17} stroke={1.8} />}
                  onClick={onNewBatch}
                >
                  再练一组
                </Button>
                <Button
                  variant="light"
                  color="ink"
                  leftSection={<IconBooks size={17} stroke={1.8} />}
                  onClick={() => onNavigate("notebook")}
                >
                  看看生词本
                </Button>
              </Group>

              <blockquote className="session-quote">
                “写字，是让手替心再记一次。”
                <span>拾字</span>
              </blockquote>
            </Paper>
          ) : currentWord ? (
            <Paper className="word-card" radius="lg">
              <div className="word-progress-row">
                <div className="progress-dots" aria-hidden="true">
                  {plan.ids.map((id, index) => (
                    <span
                      key={`${id}-${index}`}
                      className={`progress-dot${
                        index < plan.index
                          ? " is-done"
                          : index === plan.index
                            ? " is-current"
                            : ""
                      }`}
                    />
                  ))}
                </div>
                <span className="word-counter">
                  第 {plan.index + 1} / {plan.ids.length} 个
                </span>
              </div>

              <div className="word-card-top">
                <Group gap={8}>
                  <span className="auto-pill">
                    <IconSparkles size={13} stroke={1.9} />
                    自动选词
                  </span>
                  <Badge className="category-badge" variant="light" color="ink">
                    {currentWord.category}
                  </Badge>
                  <span className="word-char-count">{Array.from(currentWord.word).length} 字</span>
                </Group>
                <Tooltip
                  label={inNotebook ? "已经在生词本里" : "收入生词本，稍后复习"}
                  withArrow
                >
                  <Button
                    className={`bookmark-button${inNotebook ? " is-saved" : ""}`}
                    variant="subtle"
                    color="ink"
                    size="compact-sm"
                    leftSection={
                      inNotebook ? (
                        <IconBookmark size={16} stroke={1.8} />
                      ) : (
                        <IconBookmarkPlus size={16} stroke={1.8} />
                      )
                    }
                    onClick={() => {
                      if (!inNotebook) onAddWord(currentWord.id);
                    }}
                    disabled={inNotebook}
                  >
                    {inNotebook ? "已收入生词本" : "收入生词本"}
                  </Button>
                </Tooltip>
              </div>

              <div className="prompt-block">
                <div className="pinyin-row">
                  <span className="pinyin">{currentWord.pinyin}</span>
                  <span className="prompt-rule" />
                  <span className="prompt-label">请写出这个词语</span>
                </div>

                <p className="meaning-line">
                  <span>释义</span>
                  {currentWord.meaning}
                </p>

                <div className="example-block">
                  <IconQuote className="quote-icon" size={22} stroke={1.6} />
                  <p className="example-sentence">
                    <MaskedSentence
                      example={currentWord.example}
                      word={currentWord.word}
                      revealed={revealed}
                    />
                  </p>
                </div>
              </div>

              <div className="writing-label">
                <span>落笔</span>
                <span className="writing-rule" />
                <span>写完后再自己判断</span>
              </div>

              <WritingPad
                key={`${currentWord.id}-${currentKey}`}
                word={currentWord.word}
                showAnswer={revealed}
                resetKey={currentKey}
              />

              {revealed ? (
                <div className="answer-panel">
                  <div className="answer-head">
                    <span className="answer-stamp">答案</span>
                    <span className="answer-word">{currentWord.word}</span>
                    <span className="answer-pinyin">{currentWord.pinyin}</span>
                  </div>
                  <p className="answer-example">
                    <MaskedSentence
                      example={currentWord.example}
                      word={currentWord.word}
                      revealed
                    />
                  </p>
                </div>
              ) : null}

              <div className="word-actions">
                {revealed ? (
                  <>
                    <Button
                      className="reveal-button"
                      variant="light"
                      color="cinnabar"
                      leftSection={<IconBookmarkPlus size={17} stroke={1.8} />}
                      onClick={handleForgot}
                    >
                      {inNotebook ? "还没记住，下一词" : "还没记住，收入生词本"}
                    </Button>
                    <Button
                      className="primary-action"
                      color="ink"
                      leftSection={<IconCheck size={18} stroke={2} />}
                      onClick={() => handleResult("known")}
                    >
                      我会写，下一词
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      className="reveal-button"
                      variant="default"
                      leftSection={<IconEye size={17} stroke={1.8} />}
                      onClick={() => setRevealed(true)}
                    >
                      想不起来，看答案
                    </Button>
                    <Button
                      className="primary-action"
                      color="ink"
                      leftSection={<IconCheck size={18} stroke={2} />}
                      onClick={() => handleResult("known")}
                    >
                      我写出来了
                    </Button>
                  </>
                )}
              </div>

              <p className="self-check-note">
                拾字不做自动识别。写得好不好，由你对照答案，自己说了算。
              </p>
            </Paper>
          ) : (
            <Paper className="session-card" radius="lg">
              <Title order={2} className="session-title">
                这一组暂时没有可练的字。
              </Title>
              <Text className="session-copy">换一组新的词，继续今天的手写练习。</Text>
              <Button color="ink" onClick={onNewBatch}>
                换一组
              </Button>
            </Paper>
          )}
        </div>

        <aside className="practice-rail">
          <Paper className="rail-card progress-card" radius="lg">
            <div className="rail-card-heading">
              <span className="rail-kicker">TODAY</span>
              <span className="rail-caption">今日进度</span>
            </div>
            <div className="ring-wrap">
              <RingProgress
                size={150}
                thickness={7}
                roundCaps
                rootColor="#e8e0d3"
                sections={[{ value: progress, color: "#a84b35" }]}
                label={
                  <div className="ring-label">
                    <strong>{done}</strong>
                    <span>/ {plan.ids.length}</span>
                  </div>
                }
              />
            </div>
            <p className="ring-caption">
              {completed
                ? "今天的字写完了，歇一歇手。"
                : progress === 0
                  ? "第一笔，往往最难落下。"
                  : "慢一点写，让手记住它。"}
            </p>
            <div className="rail-stats">
              <div>
                <strong>{streak}</strong>
                <span>连续天数</span>
              </div>
              <span className="rail-divider" />
              <div>
                <strong>{addedToday}</strong>
                <span>今日新收</span>
              </div>
            </div>
            <Button
              className="rail-link"
              variant="subtle"
              color="ink"
              size="compact-sm"
              rightSection={<IconArrowRight size={15} stroke={1.8} />}
              onClick={() => onNavigate("notebook")}
            >
              打开生词本
            </Button>
          </Paper>

          <Paper className="rail-card review-rail-card" radius="lg">
            <div className="rail-card-heading">
              <div>
                <span className="rail-kicker">REVIEW</span>
                <h3>该复习了</h3>
              </div>
              <span className="rail-icon">
                <IconRepeat size={20} stroke={1.7} />
              </span>
            </div>
            {dueItems.length > 0 ? (
              <>
                <p className="review-number">
                  <strong>{dueItems.length}</strong>
                  <span>个词已到复习时间</span>
                </p>
                <p className="review-copy">
                  按记忆曲线回看一遍，比重新学一遍省力得多。
                </p>
                <Button
                  className="review-cta"
                  color="cinnabar"
                  fullWidth
                  leftSection={<IconClock size={17} stroke={1.8} />}
                  onClick={onStartReview}
                >
                  开始复习
                </Button>
              </>
            ) : (
              <>
                <p className="review-empty-title">
                  {notebook.length === 0 ? "生词本还是空的" : "今天暂时没有待复习"}
                </p>
                <p className="review-copy">
                  {notebook.length === 0
                    ? "练习时点一下“收入生词本”，不熟的字就会出现在这里。"
                    : "也可以提前回看，记忆不怕多一次。"}
                </p>
                <Button
                  className="review-cta"
                  variant="light"
                  color="ink"
                  fullWidth
                  leftSection={<IconBooks size={17} stroke={1.8} />}
                  onClick={() => onNavigate(notebook.length === 0 ? "practice" : "notebook")}
                >
                  {notebook.length === 0 ? "继续练字" : "翻翻生词本"}
                </Button>
              </>
            )}
          </Paper>

          <Paper className="rail-card recent-card" radius="lg">
            <div className="rail-card-heading">
              <span className="rail-kicker">RECENT</span>
              <span className="rail-caption">最近收录</span>
            </div>
            {recentNotebook.length > 0 ? (
              <div className="recent-list">
                {recentNotebook.map((item) => {
                  const word = getWord(item.id, customWords);
                  if (!word) return null;
                  return (
                    <button
                      type="button"
                      className="recent-item"
                      key={item.id}
                      onClick={() => onNavigate("notebook")}
                    >
                      <span className="recent-word">{word.word}</span>
                      <span className="recent-pinyin">{word.pinyin}</span>
                      <span className="recent-time">
                        {formatRelativePast(item.addedAt, now)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="recent-empty">还没有收藏的字词。</p>
            )}
            {recentNotebook.length > 0 ? (
              <div className="next-review-note">
                <IconClock size={14} stroke={1.7} />
                <span>
                  下次复习 ·{" "}
                  {formatDueIn(
                    Math.min(...notebook.map((item) => item.nextReviewAt)),
                    now,
                  )}
                </span>
              </div>
            ) : null}
          </Paper>

          <div className="rail-quote">
            <span>字是手的记忆。</span>
            <small>GLYPH TRACE · 拾字</small>
          </div>
        </aside>
      </div>
    </>
  );
}
