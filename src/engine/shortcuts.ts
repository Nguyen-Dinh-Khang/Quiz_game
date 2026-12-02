/**
 * TÊN FILE: shortcuts.ts
 * CÔNG DỤNG: Lõi định nghĩa, chuẩn hóa, đối khớp, kiểm tra xung đột và định dạng nhãn
 *            cho hệ thống phím tắt tùy chỉnh (Custom Keybindings) trong phiên làm bài.
 * PHẠM VI DÙNG: Engine thuần (UI-agnostic), dùng bởi hook `useShortcuts`, `useStudySession`
 *              và trang cài đặt `/settings`.
 */

export type ShortcutActionId =
  | "prevQuestion"
  | "nextQuestion"
  | "nextUnanswered"
  | "nextFlagged"
  | "optionUp"
  | "optionDown"
  | "clearAnswer"
  | "flipFlashcard"
  | "checkOrNext"
  | "toggleFlag"
  | "toggleHint"
  | "toggleNote"
  | "cycleConfidence"
  | "submitSession"
  | "toggleShortcuts";

export type ShortcutGroup = "navigation" | "answer" | "tools" | "system";

export interface ShortcutDefinition {
  id: ShortcutActionId;
  group: ShortcutGroup;
  label: string;
  description: string;
  defaultCombo: string;
  /** Nếu true, phím tắt vẫn hoạt động ngay cả khi đang gõ trong input/textarea (ví dụ Ctrl+Enter). */
  allowWhileTyping?: boolean;
}

export type ShortcutMap = Record<ShortcutActionId, string>;

export interface KeyEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

export type ShortcutConflict =
  | { type: "reserved"; reason: string }
  | { type: "duplicate"; conflictActionId: ShortcutActionId };

export const SHORTCUT_STORAGE_KEY = "quiz_mastery_shortcuts_v1";

export const SHORTCUT_GROUP_LABELS: Record<ShortcutGroup, string> = {
  navigation: "Điều hướng câu hỏi",
  answer: "Chọn & Kiểm tra đáp án",
  tools: "Công cụ hỗ trợ",
  system: "Hệ thống & Nộp bài",
};

export const SHORTCUT_DEFINITIONS: readonly ShortcutDefinition[] = [
  {
    id: "prevQuestion",
    group: "navigation",
    label: "Câu trước",
    description: "Chuyển nhanh sang câu hỏi liền trước",
    defaultCombo: "ArrowLeft",
  },
  {
    id: "nextQuestion",
    group: "navigation",
    label: "Câu tiếp theo",
    description: "Chuyển nhanh sang câu hỏi liền sau",
    defaultCombo: "ArrowRight",
  },
  {
    id: "nextUnanswered",
    group: "navigation",
    label: "Câu chưa làm tiếp theo",
    description: "Nhảy xoay vòng tới câu hỏi chưa có đáp án",
    defaultCombo: "u",
  },
  {
    id: "nextFlagged",
    group: "navigation",
    label: "Câu cắm cờ tiếp theo",
    description: "Nhảy xoay vòng tới câu hỏi đã gắn cờ cần xem lại",
    defaultCombo: "g",
  },
  {
    id: "optionUp",
    group: "answer",
    label: "Chọn đáp án lên",
    description: "Di chuyển chọn đáp án lên trên (Trắc nghiệm 1 đáp án, Đúng/Sai)",
    defaultCombo: "ArrowUp",
  },
  {
    id: "optionDown",
    group: "answer",
    label: "Chọn đáp án xuống",
    description: "Di chuyển chọn đáp án xuống dưới (Trắc nghiệm 1 đáp án, Đúng/Sai)",
    defaultCombo: "ArrowDown",
  },
  {
    id: "clearAnswer",
    group: "answer",
    label: "Xóa đáp án câu hiện tại",
    description: "Bỏ chọn / xóa đáp án đang điền khi chưa chấm điểm",
    defaultCombo: "Backspace",
  },
  {
    id: "flipFlashcard",
    group: "answer",
    label: "Lật thẻ Flashcard",
    description: "Lật giữa mặt trước (câu hỏi) và mặt sau (đáp án) ở câu Flashcard",
    defaultCombo: "Space",
  },
  {
    id: "checkOrNext",
    group: "answer",
    label: "Kiểm tra / Sang câu tiếp",
    description: "Kiểm tra đáp án (Practice) hoặc chuyển sang câu tiếp theo",
    defaultCombo: "Enter",
  },
  {
    id: "toggleFlag",
    group: "tools",
    label: "Cắm cờ câu hỏi",
    description: "Bật / tắt cắm cờ (Flag) câu hỏi cần xem lại",
    defaultCombo: "f",
  },
  {
    id: "toggleHint",
    group: "tools",
    label: "Hiện / ẩn Gợi ý",
    description: "Mở hoặc đóng Gợi ý (Hint) nếu câu hỏi có gợi ý",
    defaultCombo: "h",
  },
  {
    id: "toggleNote",
    group: "tools",
    label: "Mở / đóng Ghi chú",
    description: "Mở hoặc đóng hộp Ghi chú cá nhân (Markdown)",
    defaultCombo: "n",
  },
  {
    id: "cycleConfidence",
    group: "tools",
    label: "Xoay vòng độ tự tin",
    description: "Chuyển lần lượt: Trống → Chắc chắn → Phân vân → Đoán bừa",
    defaultCombo: "c",
  },
  {
    id: "submitSession",
    group: "system",
    label: "Mở hộp thoại Nộp bài",
    description: "Mở nhanh hộp thoại xác nhận nộp bài (hoạt động cả khi đang gõ)",
    defaultCombo: "Ctrl+Enter",
    allowWhileTyping: true,
  },
  {
    id: "toggleShortcuts",
    group: "system",
    label: "Bảng tra cứu phím tắt",
    description: "Mở / đóng bảng xem nhanh các phím tắt trong lúc làm bài",
    defaultCombo: "?",
  },
] as const;

export const DEFAULT_SHORTCUTS: ShortcutMap = SHORTCUT_DEFINITIONS.reduce((acc, def) => {
  acc[def.id] = def.defaultCombo;
  return acc;
}, {} as ShortcutMap);

/** Các phím cố định không cho phép gán đè để bảo vệ thao tác nền tảng. */
export const FIXED_SYSTEM_SHORTCUTS: readonly { key: string; description: string }[] = [
  { key: "1 – 9", description: "Chọn nhanh đáp án theo thứ tự (Trắc nghiệm, Đúng/Sai)" },
  { key: "Esc", description: "Thoát focus khỏi ô nhập liệu / đóng hộp thoại & Radial HUD" },
  { key: "Chuột phải", description: "Mở vòng xoay hành động nhanh Radial HUD (Desktop)" },
];

const IGNORED_MODIFIER_KEYS = new Set([
  "Control",
  "Shift",
  "Alt",
  "Meta",
  "OS",
  "Dead",
  "Unidentified",
  "CapsLock",
  "NumLock",
  "ScrollLock",
]);

const DISPLAY_KEY_MAP: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Space: "Space",
  Backspace: "Backspace",
  Enter: "Enter",
  Escape: "Esc",
  Delete: "Del",
  Tab: "Tab",
};

/**
 * Chuẩn hóa một sự kiện bàn phím thành chuỗi tổ hợp phím thống nhất (ví dụ "Ctrl+Enter", "Shift+ArrowRight", "f", "Space").
 * @param event Đối tượng KeyboardEvent hoặc bản rút gọn chứa key và các cờ modifier.
 * @returns Chuỗi tổ hợp phím đã chuẩn hóa, hoặc `null` nếu người dùng chỉ nhấn phím modifier đơn lẻ.
 */
export function normalizeKeyCombo(event: KeyEventLike): string | null {
  if (!event.key || IGNORED_MODIFIER_KEYS.has(event.key)) {
    return null;
  }

  let baseKey = event.key;
  if (baseKey === " ") {
    baseKey = "Space";
  } else if (baseKey === "Esc") {
    baseKey = "Escape";
  } else if (/^[a-zA-Z]$/.test(baseKey)) {
    baseKey = baseKey.toLowerCase();
  }

  const parts: string[] = [];
  if (event.ctrlKey || event.metaKey) {
    parts.push("Ctrl");
  }
  if (event.altKey) {
    parts.push("Alt");
  }

  // Không cộng tiền tố Shift cho ký tự dấu câu đơn (như ?, !, @) vì Shift chỉ dùng để gõ ra chính ký tự đó.
  const isLetterOrDigit = /^[a-z0-9]$/.test(baseKey);
  const isNamedKey = baseKey.length > 1;
  if (event.shiftKey && (isLetterOrDigit || isNamedKey)) {
    parts.push("Shift");
  }

  parts.push(baseKey);
  return parts.join("+");
}

/**
 * Kiểm tra xem sự kiện bàn phím có khớp với chuỗi tổ hợp phím mục tiêu hay không.
 * @param event Đối tượng sự kiện bàn phím cần kiểm tra.
 * @param combo Chuỗi tổ hợp phím đã lưu (ví dụ "Ctrl+Enter", "f", "Space").
 * @returns `true` nếu khớp chính xác.
 */
export function matchesShortcut(event: KeyEventLike, combo: string): boolean {
  const normalized = normalizeKeyCombo(event);
  if (!normalized) return false;
  return normalized === combo;
}

/**
 * Kiểm tra tính hợp lệ khi người dùng gán phím mới cho một hành động:
 * chặn phím hệ thống cố định (`Escape`, `1–9` đơn lẻ) và phát hiện trùng lặp với hành động khác.
 * @param map Bảng phím tắt hiện tại.
 * @param actionId Mã hành động đang muốn đổi phím.
 * @param newCombo Chuỗi tổ hợp phím mới đã chuẩn hóa.
 * @returns Thông tin xung đột nếu không hợp lệ, hoặc `null` nếu hợp lệ.
 */
export function validateShortcutCombo(
  map: ShortcutMap,
  actionId: ShortcutActionId,
  newCombo: string,
): ShortcutConflict | null {
  if (newCombo === "Escape") {
    return {
      type: "reserved",
      reason: "Phím Esc được giữ cố định để thoát ô nhập liệu và đóng hộp thoại.",
    };
  }
  if (/^[1-9]$/.test(newCombo)) {
    return {
      type: "reserved",
      reason: "Các phím số 1–9 được giữ cố định để chọn nhanh đáp án.",
    };
  }

  const keys = Object.keys(map) as ShortcutActionId[];
  for (const existingId of keys) {
    if (existingId !== actionId && map[existingId] === newCombo) {
      return { type: "duplicate", conflictActionId: existingId };
    }
  }

  return null;
}

/**
 * Chuyển chuỗi tổ hợp phím kỹ thuật (ví dụ "Shift+ArrowRight", "f") thành nhãn đẹp để hiển thị trên thẻ `<kbd>`.
 * @param combo Chuỗi tổ hợp phím đã chuẩn hóa.
 * @returns Chuỗi nhãn dễ đọc cho người dùng.
 */
export function formatShortcutLabel(combo: string): string {
  return combo
    .split("+")
    .map((part) => {
      if (DISPLAY_KEY_MAP[part]) return DISPLAY_KEY_MAP[part];
      if (/^[a-z]$/.test(part)) return part.toUpperCase();
      return part;
    })
    .join(" + ");
}

/**
 * Phân tích an toàn dữ liệu phím tắt lưu trong `localStorage` và gộp với bảng mặc định.
 * @param raw Chuỗi JSON đọc từ `localStorage` (có thể null hoặc hỏng).
 * @returns Bảng `ShortcutMap` hoàn chỉnh, không bao giờ ném lỗi.
 */
export function parseStoredShortcuts(raw: string | null): ShortcutMap {
  if (!raw) return { ...DEFAULT_SHORTCUTS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_SHORTCUTS };
    }
    const record = parsed as Record<string, unknown>;
    const merged: ShortcutMap = { ...DEFAULT_SHORTCUTS };
    const validIds = Object.keys(DEFAULT_SHORTCUTS) as ShortcutActionId[];
    for (const id of validIds) {
      const value = record[id];
      if (typeof value === "string" && value.trim().length > 0) {
        merged[id] = value.trim();
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_SHORTCUTS };
  }
}

/**
 * Lấy metadata mô tả của một hành động phím tắt theo mã `actionId`.
 * @param actionId Mã hành động cần tra cứu.
 * @returns Đối tượng `ShortcutDefinition` tương ứng.
 */
export function getShortcutDefinition(actionId: ShortcutActionId): ShortcutDefinition {
  const found = SHORTCUT_DEFINITIONS.find((d) => d.id === actionId);
  return found ?? SHORTCUT_DEFINITIONS[0];
}
