import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  FileButton,
  Group,
  Modal,
  ScrollArea,
  Select,
  SimpleGrid,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconBook2,
  IconCheck,
  IconCopy,
  IconPlus,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import { CATEGORIES, DICTIONARY, WORD_MAP } from "../data/dictionary";
import {
  CUSTOM_WORDS_TEMPLATE,
  MAX_CUSTOM_WORDS,
  normalizePinyin,
  parseCustomWords,
  validateCustomWord,
} from "../lib/customWords";
import type { WordEntry } from "../types";

interface CustomWordsModalProps {
  opened: boolean;
  customWords: WordEntry[];
  onClose: () => void;
  onAddWord: (entry: WordEntry) => void;
  onImportWords: (entries: WordEntry[]) => void;
  onRemoveWord: (id: string) => void;
}

interface ImportSummary {
  added: number;
  duplicates: number;
  total: number;
  capacitySkipped: number;
  errors: string[];
}

export function CustomWordsModal({
  opened,
  customWords,
  onClose,
  onAddWord,
  onImportWords,
  onRemoveWord,
}: CustomWordsModalProps) {
  const [word, setWord] = useState("");
  const [pinyin, setPinyin] = useState("");
  const [meaning, setMeaning] = useState("");
  const [example, setExample] = useState("");
  const [category, setCategory] = useState<string>("其他");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [listQuery, setListQuery] = useState("");

  useEffect(() => {
    if (!opened) return;
    setFormError(null);
    setFormSuccess(null);
    setImportError(null);
    setImportSummary(null);
    setCopied(false);
  }, [opened]);

  const existingIds = useMemo(
    () => new Set([...WORD_MAP.keys(), ...customWords.map((entry) => entry.id)]),
    [customWords],
  );

  const filteredCustomWords = useMemo(() => {
    const keyword = listQuery.trim().toLowerCase();
    const sorted = [...customWords].reverse();
    if (!keyword) return sorted;
    return sorted.filter(
      (entry) =>
        entry.word.includes(keyword) ||
        entry.pinyin.toLowerCase().includes(keyword) ||
        entry.meaning.includes(keyword),
    );
  }, [customWords, listQuery]);

  const submit = () => {
    setFormError(null);
    setFormSuccess(null);
    const result = validateCustomWord(
      { word, pinyin, meaning, example, category },
      existingIds,
    );
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    onAddWord(result.value);
    setFormSuccess(`“${result.value.word}”已加入词库。`);
    setWord("");
    setPinyin("");
    setMeaning("");
    setExample("");
  };

  const applyImport = (text: string, filename: string) => {
    const result = parseCustomWords(text, filename, existingIds);
    const capacity = Math.max(0, MAX_CUSTOM_WORDS - customWords.length);
    const accepted = result.entries.slice(0, capacity);
    onImportWords(accepted);
    setImportSummary({
      added: accepted.length,
      duplicates: result.duplicates,
      total: result.total,
      capacitySkipped: result.entries.length - accepted.length,
      errors: result.errors,
    });
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setImportError("文件超过 5 MB，请拆分后再导入。");
      return;
    }
    setImporting(true);
    setImportSummary(null);
    setImportError(null);
    try {
      const text = await file.text();
      applyImport(text, file.name);
    } catch {
      setImportError("读取文件失败，请确认文件没有损坏。");
    } finally {
      setImporting(false);
    }
  };

  const handleTextImport = () => {
    if (!importText.trim()) return;
    setImportError(null);
    setImportSummary(null);
    const filename = importText.trim().startsWith("{") || importText.trim().startsWith("[")
      ? "pasted.json"
      : "pasted.csv";
    applyImport(importText, filename);
    setImportText("");
  };

  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(CUSTOM_WORDS_TEMPLATE);
      setCopied(true);
    } catch {
      setImportError("剪贴板不可用，请手动选择模板文字复制。");
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      size="xl"
      centered
      classNames={{ content: "paper-modal", header: "paper-modal-header" }}
      title={
        <div className="modal-title-block">
          <span className="eyebrow">CUSTOM VOCABULARY</span>
          <h2>管理词库</h2>
        </div>
      }
    >
      <Text className="modal-lead">
        内置词库已有 {DICTIONARY.length} 个词。你还可以添加自己的词条，或从 JSON /
        CSV / TSV 文件批量导入。自定义词条会自动参与每日选词。
      </Text>

      <Tabs defaultValue="add" className="custom-tabs" keepMounted={false}>
        <Tabs.List grow>
          <Tabs.Tab value="add" leftSection={<IconPlus size={15} stroke={1.8} />}>
            添加词条
          </Tabs.Tab>
          <Tabs.Tab value="import" leftSection={<IconUpload size={15} stroke={1.8} />}>
            批量导入
          </Tabs.Tab>
          <Tabs.Tab value="manage" leftSection={<IconBook2 size={15} stroke={1.8} />}>
            已添加 {customWords.length}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="add" pt="md">
          <div className="custom-form">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <TextInput
                label="词语"
                required
                value={word}
                maxLength={4}
                onChange={(event) => setWord(event.currentTarget.value)}
                placeholder="例如：徜徉"
                description="1–4 个汉字"
              />
              <TextInput
                label="拼音"
                required
                value={pinyin}
                onChange={(event) => setPinyin(event.currentTarget.value)}
                onBlur={() => setPinyin((value) => normalizePinyin(value))}
                placeholder="例如：cháng yáng"
                description="支持数字声调，如 chang2 yang2"
              />
            </SimpleGrid>

            <Select
              label="类别"
              value={category}
              onChange={(value) => setCategory(value ?? "其他")}
              data={CATEGORIES}
              allowDeselect={false}
            />

            <Textarea
              label="释义"
              required
              value={meaning}
              onChange={(event) => setMeaning(event.currentTarget.value)}
              autosize
              minRows={2}
              placeholder="例如：安闲自在地步行。"
            />

            <Textarea
              label="例句"
              required
              value={example}
              onChange={(event) => setExample(event.currentTarget.value)}
              autosize
              minRows={2}
              placeholder="例如：我们在湖边徜徉了很久。"
              description="例句中需要包含这个词语，练习时会自动挖空。"
            />

            {formError ? (
              <Alert color="red" icon={<IconAlertCircle size={17} stroke={1.8} />}>
                {formError}
              </Alert>
            ) : null}
            {formSuccess ? (
              <Alert color="teal" icon={<IconCheck size={17} stroke={1.8} />}>
                {formSuccess}
              </Alert>
            ) : null}

            <Group justify="flex-end">
              <Button
                color="ink"
                leftSection={<IconPlus size={17} stroke={1.8} />}
                onClick={submit}
              >
                加入词库
              </Button>
            </Group>
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="import" pt="md">
          <div className="import-panel">
            <Text className="import-copy">
              支持 JSON、CSV 和 TSV。最少只需要「词语」与「拼音」两列；缺少释义时会使用占位释义，缺少例句时会生成一个包含该词的默认例句。
              拼音可写数字声调（如 <code>chi2 chu2</code>），导入时会自动转为
              <code>chí chú</code>。
            </Text>

            <Group gap="sm">
              <FileButton
                onChange={handleFile}
                accept=".json,.csv,.tsv,.txt,application/json,text/csv,text/plain"
              >
                {(props) => (
                  <Button
                    {...props}
                    variant="default"
                    loading={importing}
                    leftSection={<IconUpload size={17} stroke={1.8} />}
                  >
                    选择文件导入
                  </Button>
                )}
              </FileButton>
              <Button
                variant="subtle"
                color="ink"
                leftSection={
                  copied ? (
                    <IconCheck size={16} stroke={1.9} />
                  ) : (
                    <IconCopy size={16} stroke={1.8} />
                  )
                }
                onClick={copyTemplate}
              >
                {copied ? "已复制模板" : "复制 CSV 模板"}
              </Button>
            </Group>

            <div className="import-format">
              <div className="import-format-head">
                <span>CSV 示例</span>
                <Badge variant="light" color="ink">
                  表头可选
                </Badge>
              </div>
              <pre>{CUSTOM_WORDS_TEMPLATE}</pre>
            </div>

            <Textarea
              label="或直接粘贴 CSV / JSON"
              value={importText}
              onChange={(event) => setImportText(event.currentTarget.value)}
              autosize
              minRows={3}
              maxRows={8}
              placeholder={`word,pinyin,meaning,example,category\n徜徉,cháng yáng,安闲自在地步行。,我们在湖边徜徉了很久。,心境`}
              description="适合从网页或表格里复制一段词条。"
            />
            <Group justify="flex-end">
              <Button
                variant="light"
                color="ink"
                leftSection={<IconUpload size={16} stroke={1.8} />}
                disabled={!importText.trim()}
                onClick={handleTextImport}
              >
                导入粘贴内容
              </Button>
            </Group>

            {importError ? (
              <Alert color="red" icon={<IconAlertCircle size={17} stroke={1.8} />}>
                {importError}
              </Alert>
            ) : null}

            {importSummary ? (
              <Alert
                color={importSummary.errors.length > 0 ? "yellow" : "teal"}
                title={`读取 ${importSummary.total} 条，导入 ${importSummary.added} 条`}
                icon={
                  importSummary.errors.length > 0 ? (
                    <IconAlertCircle size={18} stroke={1.8} />
                  ) : (
                    <IconCheck size={18} stroke={1.8} />
                  )
                }
              >
                {importSummary.duplicates > 0
                  ? `跳过重复词条 ${importSummary.duplicates} 条。`
                  : "没有发现重复词条。"}
                {importSummary.capacitySkipped > 0
                  ? ` 另有 ${importSummary.capacitySkipped} 条超出容量上限，未导入。`
                  : ""}
                {importSummary.errors.length > 0 ? (
                  <ul className="import-errors">
                    {importSummary.errors.map((error, index) => (
                      <li key={`${index}-${error}`}>{error}</li>
                    ))}
                  </ul>
                ) : null}
              </Alert>
            ) : null}

            <Text className="import-footnote">
              提示：JSON 可以是词条数组，也可以是包含 <code>words</code> 数组的对象；字段名支持
              <code>word / pinyin / meaning / example / category</code>，也支持中文表头。
            </Text>
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="manage" pt="md">
          <div className="custom-manage-panel">
            <Group justify="space-between" align="center">
              <TextInput
                className="custom-list-search"
                value={listQuery}
                onChange={(event) => setListQuery(event.currentTarget.value)}
                placeholder="搜索自定义词条"
                leftSection={<IconBook2 size={16} stroke={1.8} />}
              />
              <Text className="custom-list-count">
                {customWords.length} / {MAX_CUSTOM_WORDS}
              </Text>
            </Group>

            {filteredCustomWords.length === 0 ? (
              <div className="custom-empty">
                <span>还没有自定义词条。</span>
                <small>去“添加词条”或“批量导入”开始吧。</small>
              </div>
            ) : (
              <>
                <ScrollArea h={390} offsetScrollbars>
                  <div className="custom-word-list">
                    {filteredCustomWords.slice(0, 500).map((entry) => (
                      <div className="custom-word-row" key={entry.id}>
                        <div className="custom-word-copy">
                          <div className="custom-word-line">
                            <span className="custom-word-name">{entry.word}</span>
                            <span className="custom-word-pinyin">{entry.pinyin}</span>
                            <Badge variant="light" color="ink" size="xs">
                              {entry.category}
                            </Badge>
                          </div>
                          <span className="custom-word-meaning">{entry.meaning}</span>
                        </div>
                        <Tooltip label="删除这个词条" withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="red"
                            aria-label={`删除${entry.word}`}
                            onClick={() => onRemoveWord(entry.id)}
                          >
                            <IconTrash size={16} stroke={1.8} />
                          </ActionIcon>
                        </Tooltip>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                {filteredCustomWords.length > 500 ? (
                  <Text className="custom-list-note">
                    结果较多，仅显示前 500 条，请使用搜索缩小范围。
                  </Text>
                ) : null}
              </>
            )}
          </div>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
