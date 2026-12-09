import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Progress,
  Text,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconArrowRight,
  IconCheck,
  IconEye,
  IconRotateClockwise,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import { getWord } from "../data/dictionary";
import {
  reviewIntervalHint,
  stageInterval,
} from "../lib/srs";
import type {
  NotebookItem,
  ReviewRating,
  WordEntry,
} from "../types";
import { MaskedSentence } from "./MaskedSentence";
import { WritingPad } from "./WritingPad";

interface ReviewModalProps {
  opened: boolean;
  items: NotebookItem[];
  customWords: WordEntry[];
  now: number;
  onClose: () => void;
  onRate: (id: string, rating: ReviewRating) => void;
}

const RATING_COPY: Record<
  ReviewRating,
  { label: string; caption: string; className: string }
> = {
  forgot: {
    label: "忘记了",
    caption: "回到最初",
    className: "rating-forgot",
  },
  fuzzy: {
    label: "有点模糊",
    caption: "退后一格",
    className: "rating-fuzzy",
  },
  remembered: {
    label: "记住了",
    caption: "前进一格",
    className: "rating-remembered",
  },
};

export function ReviewModal({
  opened,
  items,
  customWords,
  now,
  onClose,
  onRate,
}: ReviewModalProps) {
  const fullScreen = useMediaQuery("(max-width: 760px)");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<ReviewRating[]>([]);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (opened) {
      setIndex(0);
      setRevealed(false);
      setResults([]);
      setDone(false);
      setRound((value) => value + 1);
    }
  }, [opened]);

  const current = items[index];
  const word = current ? getWord(current.id, customWords) : undefined;
  const progress = done
    ? 100
    : items.length === 0
      ? 0
      : Math.round((index / items.length) * 100);

  const tally = useMemo(
    () => ({
      remembered: results.filter((rating) => rating === "remembered").length,
      fuzzy: results.filter((rating) => rating === "fuzzy").length,
      forgot: results.filter((rating) => rating === "forgot").length,
    }),
    [results],
  );

  const handleRate = (rating: ReviewRating) => {
    if (!current) return;
    onRate(current.id, rating);
    const nextResults = [...results, rating];
    setResults(nextResults);

    if (index + 1 >= items.length) {
      setDone(true);
      return;
    }

    setIndex((value) => value + 1);
    setRevealed(false);
  };

  const summaryLine =
    tally.forgot > 0
      ? "忘记的字已经回到十分钟后。再来一次，就是新的开始。"
      : tally.fuzzy > 0
        ? "模糊的地方正在变清楚，下一轮再见分晓。"
        : "这一轮很稳。让间隔慢慢拉长，记忆会自己生根。";

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      size={1000}
      centered
      fullScreen={fullScreen}
      withCloseButton={false}
      padding={0}
      classNames={{ content: "review-modal-content", body: "review-modal-body" }}
    >
      <div className="review-shell">
        <header className="review-head">
          <div className="review-head-copy">
            <span className="eyebrow">SPACED REVIEW · 自己评判</span>
            <h2>生词复习</h2>
          </div>
          <div className="review-head-right">
            <span className="review-page">
              {done ? `完成 ${items.length} 个` : `第 ${index + 1} / ${items.length} 个`}
            </span>
            <ActionIcon
              variant="subtle"
              color="ink"
              aria-label="关闭复习"
              onClick={onClose}
            >
              <IconX size={20} stroke={1.8} />
            </ActionIcon>
          </div>
        </header>
        <Progress
          className="review-progress"
          value={progress}
          color="cinnabar"
          size={4}
          radius={0}
        />

        {done ? (
          <div className="review-done">
            <div className="review-done-seal">成</div>
            <span className="eyebrow">REVIEW COMPLETE</span>
            <h3>这一轮，看完了。</h3>
            <p>{summaryLine}</p>

            <div className="review-tally">
              <div className="tally-remembered">
                <strong>{tally.remembered}</strong>
                <span>记住了</span>
              </div>
              <div className="tally-fuzzy">
                <strong>{tally.fuzzy}</strong>
                <span>有点模糊</span>
              </div>
              <div className="tally-forgot">
                <strong>{tally.forgot}</strong>
                <span>忘记了</span>
              </div>
            </div>

            <div className="review-done-actions">
              <Button
                color="ink"
                leftSection={<IconCheck size={17} stroke={2} />}
                onClick={onClose}
              >
                完成
              </Button>
              <Button
                variant="default"
                leftSection={<IconRotateClockwise size={16} stroke={1.8} />}
                onClick={() => {
                  setIndex(0);
                  setRevealed(false);
                  setResults([]);
                  setDone(false);
                  setRound((value) => value + 1);
                }}
              >
                再复习一轮
              </Button>
            </div>
            <p className="review-done-note">
              评分已保存，每个字的下次复习时间已按记忆曲线重新安排。
            </p>
          </div>
        ) : current && word ? (
          <>
            <div className="review-grid">
              <div className="review-prompt">
                <Group gap={8} className="review-badges">
                  <Badge variant="light" color="ink">
                    {word.category}
                  </Badge>
                  <span className="review-stage">第 {current.stage + 1} 阶段</span>
                  <span className="review-interval">间隔 {stageInterval(current.stage)}</span>
                </Group>

                <div className="review-pinyin">{word.pinyin}</div>
                <p className="review-meaning">{word.meaning}</p>

                <div className="review-example">
                  <span className="detail-label">例句</span>
                  <p>
                    <MaskedSentence
                      example={word.example}
                      word={word.word}
                      revealed={revealed}
                    />
                  </p>
                </div>

                {revealed ? (
                  <div className="review-answer">
                    <span className="answer-stamp">答案</span>
                    <span className="review-answer-word">{word.word}</span>
                    <span className="review-answer-pinyin">{word.pinyin}</span>
                  </div>
                ) : (
                  <div className="review-recall-tip">
                    <IconSparkles size={16} stroke={1.8} />
                    <span>先在纸上写一遍，再揭开答案。写不出来也没关系。</span>
                  </div>
                )}
              </div>

              <div className="review-pad">
                <WritingPad
                  key={`${current.id}-${index}-${round}`}
                  word={word.word}
                  showAnswer={revealed}
                  resetKey={`${current.id}-${index}-${round}`}
                />
              </div>
            </div>

            <footer className="review-foot">
              {revealed ? (
                <>
                  <span className="review-foot-label">你刚才写得出来吗？</span>
                  <div className="rating-row">
                    {(["forgot", "fuzzy", "remembered"] as ReviewRating[]).map(
                      (rating) => {
                        const copy = RATING_COPY[rating];
                        return (
                          <button
                            type="button"
                            key={rating}
                            className={`rating-button ${copy.className}`}
                            onClick={() => handleRate(rating)}
                          >
                            <span>{copy.label}</span>
                            <small>
                              {copy.caption} · {reviewIntervalHint(current, rating, now)}
                            </small>
                          </button>
                        );
                      },
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="review-foot-hint">
                    <span className="review-foot-label">没有自动识别</span>
                    <p>写完后揭开答案，由你决定“会”还是“不会”。</p>
                  </div>
                  <Button
                    color="ink"
                    leftSection={<IconEye size={17} stroke={1.8} />}
                    onClick={() => setRevealed(true)}
                  >
                    看答案，自己评分
                  </Button>
                </>
              )}
            </footer>
          </>
        ) : (
          <div className="review-done">
            <div className="review-done-seal">空</div>
            <h3>还没有需要复习的字。</h3>
            <Text>先去练几个字，把不熟的字收入生词本。</Text>
            <Button color="ink" mt="lg" onClick={onClose}>
              返回
            </Button>
          </div>
        )}

        {!done && current ? (
          <div className="review-next-hint">
            <IconArrowRight size={13} stroke={1.8} />
            <span>
              本轮已评分 {results.length} 个 · 下次复习由记忆曲线自动安排
            </span>
            {current.nextReviewAt < now ? (
              <span className="overdue-chip">已到期</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
