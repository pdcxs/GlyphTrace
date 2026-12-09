import { CATEGORIES, WORD_MAP } from "../data/dictionary";
import type { WordCategory, WordEntry } from "../types";

export const MAX_CUSTOM_WORDS = 2000;

export interface CustomWordInput {
  word: string;
  pinyin: string;
  meaning: string;
  example: string;
  category: string;
}

export interface ImportResult {
  entries: WordEntry[];
  errors: string[];
  duplicates: number;
  total: number;
}

type ValidationResult =
  | { ok: true; value: WordEntry }
  | { ok: false; error: string };

const HAN_WORD = /^[\p{Script=Han}]{1,4}$/u;
const TONE_VOWELS: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  o: ["ō", "ó", "ǒ", "ò"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

const FIELD_ALIASES = {
  word: ["word", "词语", "词", "词条", "headword", "simplified", "简体", "汉字"],
  pinyin: ["pinyin", "拼音", "pronunciation", "发音"],
  meaning: ["meaning", "definition", "释义", "解释", "意思", "translation", "翻译"],
  example: ["example", "sentence", "例句", "句子", "用例"],
  category: ["category", "类别", "分类", "标签", "tag"],
} as const;

function fieldValue(
  record: Record<string, unknown>,
  aliases: readonly string[],
): string {
  for (const alias of aliases) {
    const direct = record[alias];
    if (direct !== undefined && direct !== null) {
      if (Array.isArray(direct)) {
        return direct.map((item) => String(item)).join("；").trim();
      }
      return String(direct).trim();
    }
  }
  const lowerCaseKeys = new Map(
    Object.keys(record).map((key) => [key.toLowerCase(), key]),
  );
  for (const alias of aliases) {
    const originalKey = lowerCaseKeys.get(alias.toLowerCase());
    if (originalKey !== undefined) {
      const value = record[originalKey];
      if (Array.isArray(value)) {
        return value.map((item) => String(item)).join("；").trim();
      }
      if (value !== undefined && value !== null) return String(value).trim();
    }
  }
  return "";
}

function markTone(vowel: string, tone: number): string {
  if (tone < 1 || tone > 4) return vowel;
  return TONE_VOWELS[vowel]?.[tone - 1] ?? vowel;
}

/** Convert numbered pinyin such as `lin4 se4` to tone-marked pinyin. */
export function normalizePinyin(input: string): string {
  const cleaned = input
    .trim()
    .replace(/u:/gi, "ü")
    .replace(/v/gi, "ü")
    .replace(/\s+/g, " ");

  return cleaned
    .split(" ")
    .map((syllable) => {
      const match = syllable.match(/^([A-Za-züÜ]+)([0-5])$/);
      if (!match) return syllable;

      const letters = match[1];
      const tone = Number(match[2]);
      if (tone === 0 || tone === 5) return letters;

      const lower = letters.toLowerCase();
      let vowel = "";
      if (lower.includes("a")) vowel = "a";
      else if (lower.includes("o")) vowel = "o";
      else if (lower.includes("e")) vowel = "e";
      else if (lower.includes("iu")) vowel = "u";
      else if (lower.includes("ui")) vowel = "i";
      else if (lower.includes("ü")) vowel = "ü";
      else {
        const vowels = [...lower].filter((letter) => "aeiouü".includes(letter));
        vowel = vowels[vowels.length - 1] ?? "";
      }
      if (!vowel) return letters;

      const index = lower.lastIndexOf(vowel);
      const marked = markTone(vowel, tone);
      return (
        letters.slice(0, index) + marked + letters.slice(index + 1)
      );
    })
    .join(" ");
}

export function normalizeCategory(value: string): WordCategory {
  return CATEGORIES.includes(value as WordCategory)
    ? (value as WordCategory)
    : "其他";
}

export function validateCustomWord(
  input: CustomWordInput,
  existingIds: ReadonlySet<string>,
  options: { allowDefaults?: boolean } = {},
): ValidationResult {
  const word = input.word.trim();
  if (!HAN_WORD.test(word)) {
    return {
      ok: false,
      error: "词语需为 1–4 个汉字，例如“徜徉”。",
    };
  }
  if (WORD_MAP.has(word) || existingIds.has(word)) {
    return { ok: false, error: `“${word}”已经在词库中。` };
  }

  const pinyin = normalizePinyin(input.pinyin);
  if (!pinyin || !/[A-Za-züÜ]/.test(pinyin) || /[0-9]/.test(pinyin)) {
    return {
      ok: false,
      error: "拼音格式不正确，例如“cháng yáng”或“chang2 yang2”。",
    };
  }

  const meaning = input.meaning.trim();
  if (!meaning && !options.allowDefaults) {
    return { ok: false, error: "请填写释义。" };
  }

  let example = input.example.trim();
  if (!example && options.allowDefaults) {
    example = `他提笔在纸上写下“${word}”。`;
  }
  if (!example) {
    return { ok: false, error: "请填写例句。" };
  }
  if (!example.includes(word)) {
    if (!options.allowDefaults) {
      return { ok: false, error: `例句中需要包含“${word}”。` };
    }
    example = `他提笔在纸上写下“${word}”。`;
  }

  return {
    ok: true,
    value: {
      id: word,
      word,
      pinyin,
      meaning: meaning || "（自定义词条，暂无释义）",
      example,
      category: normalizeCategory(input.category),
      custom: true,
    },
  };
}

function parseDelimited(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? "";
  const delimiter =
    firstLine.includes("\t") && !firstLine.includes(",") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < cleaned.length; index += 1) {
    const character = cleaned[index];
    if (inQuotes) {
      if (character === '"') {
        if (cleaned[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === delimiter) {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

function findAliasIndex(header: string[], aliases: readonly string[]): number {
  return header.findIndex((cell) => {
    const normalized = cell.trim().toLowerCase();
    return aliases.some((alias) => alias.toLowerCase() === normalized);
  });
}

function parseRows(rows: string[][], existingIds: Set<string>): ImportResult {
  const result: ImportResult = {
    entries: [],
    errors: [],
    duplicates: 0,
    total: 0,
  };
  if (rows.length === 0) {
    result.errors.push("文件里没有可读取的内容。");
    return result;
  }

  const indices = {
    word: findAliasIndex(rows[0], FIELD_ALIASES.word),
    pinyin: findAliasIndex(rows[0], FIELD_ALIASES.pinyin),
    meaning: findAliasIndex(rows[0], FIELD_ALIASES.meaning),
    example: findAliasIndex(rows[0], FIELD_ALIASES.example),
    category: findAliasIndex(rows[0], FIELD_ALIASES.category),
  };
  const hasHeader = indices.word >= 0 || indices.pinyin >= 0;
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const resolved = hasHeader
    ? {
        word: Math.max(0, indices.word),
        pinyin: Math.max(1, indices.pinyin),
        meaning: Math.max(2, indices.meaning),
        example: Math.max(3, indices.example),
        category: Math.max(4, indices.category),
      }
    : { word: 0, pinyin: 1, meaning: 2, example: 3, category: 4 };

  dataRows.forEach((row, index) => {
    const word = row[resolved.word]?.trim() ?? "";
    if (!word) return;
    result.total += 1;
    const validation = validateCustomWord(
      {
        word,
        pinyin: row[resolved.pinyin] ?? "",
        meaning: row[resolved.meaning] ?? "",
        example: row[resolved.example] ?? "",
        category: row[resolved.category] ?? "",
      },
      existingIds,
      { allowDefaults: true },
    );
    if (!validation.ok) {
      if (validation.error.endsWith("已经在词库中。")) {
        result.duplicates += 1;
      } else {
        result.errors.push(`第 ${index + 1} 条：${validation.error}`);
      }
      return;
    }
    existingIds.add(validation.value.id);
    result.entries.push(validation.value);
  });

  return result;
}

function parseJson(text: string, existingIds: Set<string>): ImportResult {
  const result: ImportResult = {
    entries: [],
    errors: [],
    duplicates: 0,
    total: 0,
  };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    result.errors.push("JSON 格式无法解析，请检查逗号、引号和括号。");
    return result;
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { words?: unknown }).words)
      ? (parsed as { words: unknown[] }).words
      : null;

  if (!list) {
    result.errors.push("JSON 需要是词条数组，或包含 words 数组。");
    return result;
  }

  list.forEach((candidate, index) => {
    if (!candidate || typeof candidate !== "object") {
      result.errors.push(`第 ${index + 1} 条不是对象。`);
      return;
    }
    const record = candidate as Record<string, unknown>;
    const word = fieldValue(record, FIELD_ALIASES.word);
    if (!word) return;
    result.total += 1;
    const validation = validateCustomWord(
      {
        word,
        pinyin: fieldValue(record, FIELD_ALIASES.pinyin),
        meaning: fieldValue(record, FIELD_ALIASES.meaning),
        example: fieldValue(record, FIELD_ALIASES.example),
        category: fieldValue(record, FIELD_ALIASES.category),
      },
      existingIds,
      { allowDefaults: true },
    );
    if (!validation.ok) {
      if (validation.error.endsWith("已经在词库中。")) {
        result.duplicates += 1;
      } else {
        result.errors.push(`第 ${index + 1} 条：${validation.error}`);
      }
      return;
    }
    existingIds.add(validation.value.id);
    result.entries.push(validation.value);
  });

  return result;
}

export function parseCustomWords(
  text: string,
  filename: string,
  existingIds: ReadonlySet<string>,
): ImportResult {
  const known = new Set(existingIds);
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      entries: [],
      errors: ["文件是空的。"],
      duplicates: 0,
      total: 0,
    };
  }

  const isJson =
    filename.toLowerCase().endsWith(".json") ||
    trimmed.startsWith("[") ||
    trimmed.startsWith("{");
  const result = isJson
    ? parseJson(trimmed, known)
    : parseRows(parseDelimited(trimmed), known);
  result.errors = result.errors.slice(0, 12);
  return result;
}

export const CUSTOM_WORDS_TEMPLATE = `word,pinyin,meaning,example,category
徜徉,cháng yáng,安闲自在地步行。,我们在湖边徜徉了很久。,心境
缱绻,qiǎn quǎn,形容情投意合、难舍难分。,两人相视一笑，情意缱绻。,人情`;
