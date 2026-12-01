/**
 * TÊN FILE: useNote.ts
 * CÔNG DỤNG: Custom Hook tải, lưu và xóa ghi chú cá nhân gắn cố định vào cặp (deckId, questionId)
 *            trong bảng `notes` của IndexedDB.
 * PHẠM VI DÙNG: PersonalNoteBox (dùng trong /session/[id] và /mistakes).
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { generateId, storageRepository } from "@/storage";
import type { Note } from "@/types/note";

/**
 * Hook quản lý ghi chú cá nhân của 1 câu hỏi.
 * @param deckId Mã bộ đề.
 * @param questionId Mã câu hỏi.
 * @returns Trạng thái note, saving và hàm saveContent.
 */
export function useNote(deckId: string, questionId: string) {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!deckId || !questionId) {
        if (!cancelled) {
          setNote(null);
          setLoading(false);
        }
        return;
      }
      try {
        const existing = await storageRepository.getNote(deckId, questionId);
        if (!cancelled) setNote(existing);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [deckId, questionId]);

  /** Lưu nội dung ghi chú mới (hoặc xóa mềm nếu người dùng xóa trắng nội dung). */
  const saveContent = useCallback(
    async (content: string) => {
      if (!deckId || !questionId) return;
      setSaving(true);
      try {
        const trimmed = content.trim();
        if (trimmed.length === 0) {
          if (note) {
            await storageRepository.deleteNote(note.id);
            setNote(null);
          }
          return;
        }
        const now = new Date().toISOString();
        const next: Note = {
          id: note?.id ?? generateId(),
          deckId,
          questionId,
          content: trimmed,
          createdAt: note?.createdAt ?? now,
          updatedAt: now,
          deletedAt: null,
        };
        const saved = await storageRepository.saveNote(next);
        setNote(saved);
      } finally {
        setSaving(false);
      }
    },
    [deckId, questionId, note],
  );

  return { note, loading, saving, saveContent };
}
