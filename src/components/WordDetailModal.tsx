import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Progress,
  Text,
} from "@mantine/core";
import {
  IconAlertTriangle,
  IconBookmarkOff,
  IconClock,
  IconRepeat,
  IconTrash,
} from "@tabler/icons-react";
import { getWord } from "../data/dictionary";
import {
  formatDueIn,
  formatRelativePast,
} from "../lib/dates";
import {
  memoryStrength,
  stageInterval,
  stageProgress,
  REVIEW_STAGES,
} from "../lib/srs";
import type { NotebookItem, WordEntry } from "../types";
import { MaskedSentence } from "./MaskedSentence";

interface WordDetailModalProps {
  item: NotebookItem | null;
  customWords: WordEntry[];
  now: number;
  onClose: () => void;
  onRemove: (id: string) => void;
  onReview: () => void;
}

export function WordDetailModal({
  item,
  customWords,
  now,
  onClose,
  onRemove,
  onReview,
}: WordDetailModalProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const word = item ? getWord(item.id, customWords) : undefined;

  useEffect(() => {
    setConfirmRemove(false);
  }, [item?.id]);

  if (!item || !word) return null;

  const stageIndex = Math.min(item.stage, REVIEW_STAGES.length - 1);
  const progress = stageProgress(item.stage);

  return (
    <Modal
      opened
      onClose={onClose}
      size="lg"
      centered
      classNames={{ content: "paper-modal", header: "paper-modal-header" }}
      title={
        <div className="modal-title-block">
          <span className="eyebrow">WORD DETAIL</span>
          <h2>生词档案</h2>
        </div>
      }
    >
      <div className="detail-hero">
        <div>
          <div className="detail-word-line">
            <span className="detail-word">{word.word}</span>
            <span className="detail-pinyin">{word.pinyin}</span>
            {word.custom ? (
              <Badge variant="light" color="cinnabar" size="xs">
                自定义
              </Badge>
            ) : null}
          </div>
          <Text className="detail-meaning">{word.meaning}</Text>
        </div>
        <div className="detail-stage-seal">
          <span>{memoryStrength(item)}</span>
          <strong>{item.stage + 1}</strong>
          <small>/ {REVIEW_STAGES.length}</small>
        </div>
      </div>

      <div className="detail-example">
        <span className="detail-label">例句</span>
        <p>
          <MaskedSentence example={word.example} word={word.word} revealed />
        </p>
      </div>

      <div className="detail-grid">
        <div>
          <span>下次复习</span>
          <strong>{formatDueIn(item.nextReviewAt, now)}</strong>
        </div>
        <div>
          <span>当前间隔</span>
          <strong>{stageInterval(item.stage)}</strong>
        </div>
        <div>
          <span>已复习</span>
          <strong>{item.reviews} 次</strong>
        </div>
        <div>
          <span>遗忘重来</span>
          <strong>{item.lapses} 次</strong>
        </div>
        <div>
          <span>收录于</span>
          <strong>{formatRelativePast(item.addedAt, now)}</strong>
        </div>
        <div>
          <span>上次复习</span>
          <strong>
            {item.lastReviewedAt
              ? formatRelativePast(item.lastReviewedAt, now)
              : "还未复习"}
          </strong>
        </div>
      </div>

      <div className="detail-progress">
        <div className="detail-progress-head">
          <span>记忆阶段</span>
          <span>
            {REVIEW_STAGES[stageIndex].name} · {REVIEW_STAGES[stageIndex].interval}
          </span>
        </div>
        <Progress value={progress} color="ink" size="sm" radius="xl" />
      </div>

      {confirmRemove ? (
        <Alert
          className="remove-alert"
          icon={<IconAlertTriangle size={18} stroke={1.8} />}
          color="red"
          title="确定移出生词本？"
        >
          <Text size="sm">
            “{word.word}”的复习阶段与记录会一并删除，之后仍可从词库重新收录。
          </Text>
          <Group mt="sm" gap="xs">
            <Button
              size="compact-sm"
              color="red"
              variant="filled"
              leftSection={<IconTrash size={14} stroke={1.8} />}
              onClick={() => {
                onRemove(item.id);
                onClose();
              }}
            >
              移出
            </Button>
            <Button
              size="compact-sm"
              variant="subtle"
              color="gray"
              onClick={() => setConfirmRemove(false)}
            >
              取消
            </Button>
          </Group>
        </Alert>
      ) : null}

      <Group className="detail-actions" justify="space-between">
        <Button
          variant="subtle"
          color="red"
          size="compact-sm"
          leftSection={
            confirmRemove ? (
              <IconBookmarkOff size={15} stroke={1.8} />
            ) : (
              <IconTrash size={15} stroke={1.8} />
            )
          }
          onClick={() => setConfirmRemove(true)}
        >
          移出生词本
        </Button>
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconClock size={16} stroke={1.8} />}
            onClick={onClose}
          >
            稍后再说
          </Button>
          <Button
            color="ink"
            leftSection={<IconRepeat size={16} stroke={1.8} />}
            onClick={() => {
              onClose();
              onReview();
            }}
          >
            去复习
          </Button>
        </Group>
      </Group>
    </Modal>
  );
}
