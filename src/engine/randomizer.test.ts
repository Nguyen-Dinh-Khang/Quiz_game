/**
 * TÊN FILE: randomizer.test.ts
 * CÔNG DỤNG: Kiểm thử thuật toán Fisher-Yates shuffle: đủ phần tử, không mất/trùng, không mutate mảng gốc,
 *            và bộ sinh số ngẫu nhiên có seed (để giữ thứ tự đáp án ổn định khi F5).
 * PHẠM VI DÙNG: Tầng Engine (engine/randomizer.ts).
 */
import { describe, expect, it } from "vitest";
import { createSeededRng, seededShuffle, shuffle } from "./randomizer";

describe("shuffle (Fisher-Yates)", () => {
  const source = Array.from({ length: 50 }, (_, i) => i);

  it("giữ nguyên số lượng và tập phần tử (không mất, không trùng)", () => {
    const result = shuffle(source);
    expect(result).toHaveLength(source.length);
    expect(new Set(result).size).toBe(source.length);
    expect([...result].sort((a, b) => a - b)).toEqual(source);
  });

  it("không mutate mảng gốc và trả về mảng mới", () => {
    const original = [1, 2, 3, 4, 5];
    const snapshot = [...original];
    const result = shuffle(original);
    expect(original).toEqual(snapshot);
    expect(result).not.toBe(original);
  });

  it("xử lý mảng rỗng và mảng 1 phần tử", () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(["x"])).toEqual(["x"]);
  });

  it("dùng rng truyền vào để cho kết quả xác định", () => {
    // rng luôn trả 0 => mỗi bước hoán đổi phần tử i với phần tử 0
    const result = shuffle([1, 2, 3, 4], () => 0);
    expect(result).toEqual([2, 3, 4, 1]);
  });

  it("thực sự xáo trộn (không phải lúc nào cũng giữ nguyên thứ tự)", () => {
    const outcomes = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      outcomes.add(shuffle([1, 2, 3, 4, 5, 6]).join(","));
    }
    expect(outcomes.size).toBeGreaterThan(1);
  });

  it("phân phối tương đối đều cho vị trí đầu tiên", () => {
    const counts = [0, 0, 0];
    const runs = 3000;
    for (let i = 0; i < runs; i += 1) {
      counts[shuffle([0, 1, 2])[0]] += 1;
    }
    counts.forEach((c) => {
      expect(c / runs).toBeGreaterThan(0.25);
      expect(c / runs).toBeLessThan(0.42);
    });
  });
});

describe("createSeededRng & seededShuffle", () => {
  it("cùng seed cho cùng chuỗi số trong [0, 1)", () => {
    const a = createSeededRng("session-1:q1");
    const b = createSeededRng("session-1:q1");
    for (let i = 0; i < 10; i += 1) {
      const va = a();
      expect(va).toBe(b());
      expect(va).toBeGreaterThanOrEqual(0);
      expect(va).toBeLessThan(1);
    }
  });

  it("seededShuffle ổn định theo seed và vẫn đủ phần tử", () => {
    const items = ["a", "b", "c", "d", "e", "f"];
    const first = seededShuffle(items, "seed-x");
    const second = seededShuffle(items, "seed-x");
    expect(first).toEqual(second);
    expect([...first].sort()).toEqual(items);
  });

  it("seed khác nhau thường cho thứ tự khác nhau", () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    const orders = new Set<string>();
    ["s1", "s2", "s3", "s4", "s5"].forEach((seed) => orders.add(seededShuffle(items, seed).join(",")));
    expect(orders.size).toBeGreaterThan(1);
  });
});
