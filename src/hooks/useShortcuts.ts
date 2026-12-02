/**
 * TÊN FILE: useShortcuts.ts
 * CÔNG DỤNG: Custom Hook quản lý cấu hình phím tắt tùy chỉnh lưu trong localStorage,
 *            đồng bộ tức thì giữa trang Cài đặt (/settings), bảng tra cứu (?) và phiên làm bài.
 * PHẠM VI DÙNG: `useStudySession`, `/session/[id]` và `/settings`.
 */
"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_STORAGE_KEY,
  getShortcutDefinition,
  parseStoredShortcuts,
  validateShortcutCombo,
  type ShortcutActionId,
  type ShortcutConflict,
  type ShortcutMap,
} from "@/engine/shortcuts";

const SHORTCUTS_CHANGE_EVENT = "quiz-shortcuts-change";

let cachedRaw: string | null | undefined = undefined;
let cachedMap: ShortcutMap = DEFAULT_SHORTCUTS;

function subscribeShortcuts(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(SHORTCUTS_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SHORTCUTS_CHANGE_EVENT, callback);
  };
}

function getClientShortcuts(): ShortcutMap {
  const raw = window.localStorage.getItem(SHORTCUT_STORAGE_KEY);
  if (raw === cachedRaw) return cachedMap;
  cachedRaw = raw;
  cachedMap = parseStoredShortcuts(raw);
  return cachedMap;
}

function getServerShortcuts(): ShortcutMap {
  return DEFAULT_SHORTCUTS;
}

function persistShortcuts(next: ShortcutMap): void {
  const raw = JSON.stringify(next);
  window.localStorage.setItem(SHORTCUT_STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedMap = next;
  window.dispatchEvent(new Event(SHORTCUTS_CHANGE_EVENT));
}

export interface UpdateShortcutResult {
  ok: boolean;
  conflict: ShortcutConflict | null;
  errorMessage: string | null;
}

/**
 * Hook đọc và cập nhật bảng phím tắt tùy chỉnh của người dùng.
 * @returns Bảng `shortcuts` hiện tại cùng các hàm `updateShortcut`, `resetShortcut`, `resetAllShortcuts` và cờ `hasCustomShortcuts`.
 */
export function useShortcuts() {
  const shortcuts = useSyncExternalStore(subscribeShortcuts, getClientShortcuts, getServerShortcuts);

  const updateShortcut = useCallback(
    (actionId: ShortcutActionId, newCombo: string): UpdateShortcutResult => {
      const current = getClientShortcuts();
      const conflict = validateShortcutCombo(current, actionId, newCombo);
      if (conflict) {
        const errorMessage =
          conflict.type === "reserved"
            ? conflict.reason
            : `Phím này đang được gán cho "${getShortcutDefinition(conflict.conflictActionId).label}".`;
        return { ok: false, conflict, errorMessage };
      }

      const next: ShortcutMap = { ...current, [actionId]: newCombo };
      persistShortcuts(next);
      return { ok: true, conflict: null, errorMessage: null };
    },
    [],
  );

  const resetShortcut = useCallback((actionId: ShortcutActionId): UpdateShortcutResult => {
    const current = getClientShortcuts();
    const defaultCombo = DEFAULT_SHORTCUTS[actionId];
    const conflict = validateShortcutCombo(current, actionId, defaultCombo);
    if (conflict && conflict.type === "duplicate") {
      // Nếu phím mặc định đang bị hành động khác chiếm giữ, hoán đổi để tránh lỗi trùng phím.
      const next: ShortcutMap = {
        ...current,
        [conflict.conflictActionId]: current[actionId],
        [actionId]: defaultCombo,
      };
      persistShortcuts(next);
      return { ok: true, conflict: null, errorMessage: null };
    }

    const next: ShortcutMap = { ...current, [actionId]: defaultCombo };
    persistShortcuts(next);
    return { ok: true, conflict: null, errorMessage: null };
  }, []);

  const resetAllShortcuts = useCallback(() => {
    window.localStorage.removeItem(SHORTCUT_STORAGE_KEY);
    cachedRaw = null;
    cachedMap = DEFAULT_SHORTCUTS;
    window.dispatchEvent(new Event(SHORTCUTS_CHANGE_EVENT));
  }, []);

  const hasCustomShortcuts = (Object.keys(DEFAULT_SHORTCUTS) as ShortcutActionId[]).some(
    (id) => shortcuts[id] !== DEFAULT_SHORTCUTS[id],
  );

  return {
    shortcuts,
    hasCustomShortcuts,
    updateShortcut,
    resetShortcut,
    resetAllShortcuts,
  };
}
