import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Group,
  Modal,
  ScrollArea,
  Text,
  TextInput,
} from "@mantine/core";
import {
  IconBookmarkPlus,
  IconCheck,
  IconSearch,
  IconVocabulary,
  IconX,
} from "@tabler/icons-react";
import { getAllWords } from "../data/dictionary";
import type { NotebookItem, WordEntry } from "../types";

interface DictionaryModalProps {
  opened: boolean;
  notebook: NotebookItem[];
  customWords: WordEntry[];
  onClose: () => void;
  onAddWord: (id: string) => void;
}

export function DictionaryModal({
  opened,
  notebook,
  customWords,
  onClose,
  onAddWord,
}: DictionaryModalProps) {
  const [query, setQuery] = useState("");
  const savedIds = useMemo(
    () => new Set(notebook.map((item) => item.id)),
    [notebook],
  );
  const allWords = useMemo(() => getAllWords(customWords), [customWords]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return allWords;
    return allWords.filter(
      (word) =>
        word.word.includes(keyword) ||
        word.pinyin.toLowerCase().includes(keyword) ||
        word.meaning.includes(keyword) ||
        word.category.includes(keyword),
    );
  }, [query, allWords]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      size="lg"
      centered
      classNames={{ content: "paper-modal", header: "paper-modal-header" }}
      title={
        <div className="modal-title-block">
          <span className="eyebrow">DICTIONARY</span>
          <h2>浏览词库</h2>
        </div>
      }
    >
      <Text className="modal-lead">
        共 {allWords.length} 个词条。挑一个收入生词本，它会按记忆曲线出现。
        {customWords.length > 0 ? ` 其中 ${customWords.length} 个来自你的自定义词库。` : ""}
      </Text>

      <TextInput
        className="search-input"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        placeholder="搜字词、拼音、释义或类别"
        leftSection={<IconSearch size={17} stroke={1.8} />}
        rightSection={
          query ? (
            <button
              type="button"
              className="clear-search"
              aria-label="清空搜索"
              onClick={() => setQuery("")}
            >
              <IconX size={15} stroke={1.8} />
            </button>
          ) : null
        }
      />

      <ScrollArea h="min(470px, 48vh)" offsetScrollbars className="dictionary-scroll">
        <div className="dictionary-list">
          {filtered.slice(0, 300).map((word) => {
            const saved = savedIds.has(word.id);
            return (
              <div className="dictionary-row" key={word.id}>
                <div className="dictionary-word-block">
                  <div className="dictionary-word-line">
                    <span className="dictionary-word">{word.word}</span>
                    <span className="dictionary-pinyin">{word.pinyin}</span>
                  </div>
                  <Text className="dictionary-meaning">{word.meaning}</Text>
                </div>
                <Group gap={8} wrap="nowrap">
                  {word.custom ? (
                    <Badge variant="light" color="cinnabar" className="dictionary-badge">
                      自定义
                    </Badge>
                  ) : (
                    <Badge variant="light" color="ink" className="dictionary-badge">
                      {word.category}
                    </Badge>
                  )}
                  <Button
                    size="compact-sm"
                    variant={saved ? "subtle" : "light"}
                    color={saved ? "gray" : "ink"}
                    disabled={saved}
                    leftSection={
                      saved ? (
                        <IconCheck size={14} stroke={2} />
                      ) : (
                        <IconBookmarkPlus size={14} stroke={1.9} />
                      )
                    }
                    onClick={() => onAddWord(word.id)}
                  >
                    {saved ? "已收录" : "收录"}
                  </Button>
                </Group>
              </div>
            );
          })}
          {filtered.length === 0 ? (
            <div className="no-results">
              <IconVocabulary size={30} stroke={1.5} />
              <p>词库里没有找到“{query}”</p>
              <span>试试拼音，或者更短的关键词。</span>
            </div>
          ) : null}
          {filtered.length > 300 ? (
            <p className="dictionary-limit">
              结果较多，仅显示前 300 条，请输入关键词继续缩小范围。
            </p>
          ) : null}
        </div>
      </ScrollArea>

      <div className="modal-footnote">
        <IconVocabulary size={15} stroke={1.7} />
        <span>
          {filtered.length} 个词 · 内置与自定义词库均离线可用
        </span>
      </div>
    </Modal>
  );
}
