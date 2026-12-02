/**
 * TÊN FILE: shortcuts.test.ts
 * CÔNG DỤNG: Kiểm thử đơn vị (TDD) cho lõi xử lý phím tắt tùy chỉnh (shortcuts.ts):
 *            chuẩn hóa tổ hợp phím, khớp sự kiện KeyboardEvent, phát hiện trùng/phím cố định,
 *            định dạng nhãn hiển thị và khôi phục an toàn từ chuỗi JSON localStorage.
 * PHẠM VI DÙNG: Bộ test tự động Vitest (`npm test`).
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_DEFINITIONS,
  formatShortcutLabel,
  matchesShortcut,
  normalizeKeyCombo,
  parseStoredShortcuts,
  validateShortcutCombo,
} from "./shortcuts";

describe("shortcuts engine", () => {
  describe("normalizeKeyCombo", () => {
    it("chuẩn hóa phím chữ đơn thành chữ thường", () => {
      expect(normalizeKeyCombo({ key: "F" })).toBe("f");
      expect(normalizeKeyCombo({ key: "u" })).toBe("u");
    });

    it("chuẩn hóa phím đặc biệt (Space, mũi tên, Enter, Backspace)", () => {
      expect(normalizeKeyCombo({ key: " " })).toBe("Space");
      expect(normalizeKeyCombo({ key: "ArrowLeft" })).toBe("ArrowLeft");
      expect(normalizeKeyCombo({ key: "Enter" })).toBe("Enter");
      expect(normalizeKeyCombo({ key: "Backspace" })).toBe("Backspace");
    });

    it("gộp Ctrl và Meta thành Ctrl, sắp xếp modifier chuẩn Ctrl+Alt+Shift", () => {
      expect(normalizeKeyCombo({ key: "Enter", ctrlKey: true })).toBe("Ctrl+Enter");
      expect(normalizeKeyCombo({ key: "Enter", metaKey: true })).toBe("Ctrl+Enter");
      expect(normalizeKeyCombo({ key: "f", shiftKey: true, altKey: true, ctrlKey: true })).toBe("Ctrl+Alt+Shift+f");
      expect(normalizeKeyCombo({ key: "ArrowRight", shiftKey: true })).toBe("Shift+ArrowRight");
    });

    it("không gắn Shift+ thừa cho ký tự dấu câu như ?", () => {
      expect(normalizeKeyCombo({ key: "?", shiftKey: true })).toBe("?");
      expect(normalizeKeyCombo({ key: "?" })).toBe("?");
    });

    it("trả về null khi chỉ bấm phím modifier đơn lẻ", () => {
      expect(normalizeKeyCombo({ key: "Control", ctrlKey: true })).toBeNull();
      expect(normalizeKeyCombo({ key: "Shift", shiftKey: true })).toBeNull();
      expect(normalizeKeyCombo({ key: "Alt", altKey: true })).toBeNull();
      expect(normalizeKeyCombo({ key: "Meta", metaKey: true })).toBeNull();
    });
  });

  describe("matchesShortcut", () => {
    it("khớp đúng tổ hợp phím bao gồm cả modifier", () => {
      expect(matchesShortcut({ key: "f" }, "f")).toBe(true);
      expect(matchesShortcut({ key: "f", ctrlKey: true }, "f")).toBe(false);
      expect(matchesShortcut({ key: "Enter", ctrlKey: true }, "Ctrl+Enter")).toBe(true);
      expect(matchesShortcut({ key: "Enter", metaKey: true }, "Ctrl+Enter")).toBe(true);
      expect(matchesShortcut({ key: " ", shiftKey: false }, "Space")).toBe(true);
      expect(matchesShortcut({ key: "?", shiftKey: true }, "?")).toBe(true);
    });
  });

  describe("validateShortcutCombo", () => {
    it("chặn phím cố định Escape và 1–9 không có modifier", () => {
      const escResult = validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", "Escape");
      expect(escResult?.type).toBe("reserved");

      const numResult = validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", "1");
      expect(numResult?.type).toBe("reserved");

      // Số kèm modifier (ví dụ Alt+1) vẫn hợp lệ
      expect(validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", "Alt+1")).toBeNull();
    });

    it("phát hiện trùng phím với hành động khác", () => {
      const dup = validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", DEFAULT_SHORTCUTS.toggleNote);
      expect(dup).toEqual({ type: "duplicate", conflictActionId: "toggleNote" });
    });

    it("cho phép gán lại đúng phím hiện tại của chính hành động đó hoặc phím mới chưa dùng", () => {
      expect(validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", DEFAULT_SHORTCUTS.toggleFlag)).toBeNull();
      expect(validateShortcutCombo(DEFAULT_SHORTCUTS, "toggleFlag", "k")).toBeNull();
    });
  });

  describe("formatShortcutLabel", () => {
    it("định dạng đẹp cho phím mũi tên, phím chữ và tổ hợp", () => {
      expect(formatShortcutLabel("ArrowLeft")).toBe("←");
      expect(formatShortcutLabel("ArrowRight")).toBe("→");
      expect(formatShortcutLabel("ArrowUp")).toBe("↑");
      expect(formatShortcutLabel("ArrowDown")).toBe("↓");
      expect(formatShortcutLabel("f")).toBe("F");
      expect(formatShortcutLabel("Ctrl+Enter")).toBe("Ctrl + Enter");
      expect(formatShortcutLabel("Shift+ArrowRight")).toBe("Shift + →");
      expect(formatShortcutLabel("Space")).toBe("Space");
    });
  });

  describe("parseStoredShortcuts & DEFAULT_SHORTCUTS", () => {
    it("không có hai hành động mặc định nào trùng phím nhau", () => {
      const combos = Object.values(DEFAULT_SHORTCUTS);
      expect(new Set(combos).size).toBe(combos.length);
      expect(SHORTCUT_DEFINITIONS.length).toBe(combos.length);
    });

    it("trả về mặc định nếu JSON null hoặc bị hỏng", () => {
      expect(parseStoredShortcuts(null)).toEqual(DEFAULT_SHORTCUTS);
      expect(parseStoredShortcuts("{invalid-json")).toEqual(DEFAULT_SHORTCUTS);
    });

    it("merge cấu hình hợp lệ từ localStorage và giữ mặc định cho hành động thiếu", () => {
      const parsed = parseStoredShortcuts(JSON.stringify({ toggleFlag: "k", unknownKey: "z", toggleNote: "" }));
      expect(parsed.toggleFlag).toBe("k");
      expect(parsed.toggleNote).toBe(DEFAULT_SHORTCUTS.toggleNote);
      expect(parsed.nextUnanswered).toBe(DEFAULT_SHORTCUTS.nextUnanswered);
    });
  });
});
