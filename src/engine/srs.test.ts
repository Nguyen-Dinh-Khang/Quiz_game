/**
 * TÊN FILE: srs.test.ts
 * CÔNG DỤNG: Kiểm thử thuật toán lặp lại ngắt quãng SM-2 (easeFactor >= 1.3, intervalDays, nextReviewAt)
 *            và hàm kiểm tra đến hạn ôn tập (isDueForReview).
 * PHẠM VI DÙNG: Tầng Engine (engine/srs.ts).
 */
import { describe, expect, it } from "vitest";
import { calculateSm2, isDueForReview, mapFlashcardToQuality, MIN_EASE_FACTOR } from "./srs";

const NOW = "2026-12-01T00:00:00.000Z";

describe("calculateSm2", () => {
  it("đúng lần 1 (quality 4): interval = 1 ngày, repetitions = 1", () => {
    const res = calculateSm2({ quality: 4, repetitions: 0, intervalDays: 0, easeFactor: 2.5, now: NOW });
    expect(res.repetitions).toBe(1);
    expect(res.intervalDays).toBe(1);
    expect(res.easeFactor).toBeCloseTo(2.5);
    expect(res.nextReviewAt).toBe("2026-12-02T00:00:00.000Z");
  });

  it("đúng lần 2 (quality 5): interval = 6 ngày, easeFactor tăng lên 2.6", () => {
    const res = calculateSm2({ quality: 5, repetitions: 1, intervalDays: 1, easeFactor: 2.5, now: NOW });
    expect(res.repetitions).toBe(2);
    expect(res.intervalDays).toBe(6);
    expect(res.easeFactor).toBeCloseTo(2.6);
    expect(res.nextReviewAt).toBe("2026-12-07T00:00:00.000Z");
  });

  it("đúng lần 3 trở đi: interval = round(intervalDays * easeFactor)", () => {
    const res = calculateSm2({ quality: 4, repetitions: 2, intervalDays: 6, easeFactor: 2.5, now: NOW });
    expect(res.repetitions).toBe(3);
    expect(res.intervalDays).toBe(15);
  });

  it("quên/sai (quality < 3): reset repetitions = 0, interval = 1 ngày, easeFactor không xuống dưới 1.3", () => {
    const res = calculateSm2({ quality: 0, repetitions: 4, intervalDays: 20, easeFactor: 1.35, now: NOW });
    expect(res.repetitions).toBe(0);
    expect(res.intervalDays).toBe(1);
    expect(res.easeFactor).toBeGreaterThanOrEqual(MIN_EASE_FACTOR);
  });
});

describe("mapFlashcardToQuality & isDueForReview", () => {
  it("ánh xạ 4 mức flashcard sang thang điểm 0..5", () => {
    expect(mapFlashcardToQuality("forgot")).toBe(1);
    expect(mapFlashcardToQuality("hard")).toBe(3);
    expect(mapFlashcardToQuality("good")).toBe(4);
    expect(mapFlashcardToQuality("easy")).toBe(5);
  });

  it("nhận diện chính xác câu đã đến hạn ôn", () => {
    expect(isDueForReview(null, NOW)).toBe(true);
    expect(isDueForReview("2026-11-30T23:59:59.000Z", NOW)).toBe(true);
    expect(isDueForReview(NOW, NOW)).toBe(true);
    expect(isDueForReview("2026-12-02T00:00:00.000Z", NOW)).toBe(false);
  });
});
