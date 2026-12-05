import { describe, expect, it } from "vitest";
import { createSplitSlots, paymentTargetSchema, rowLabel } from "../src/index.js";

describe("createSplitSlots", () => {
  it("keeps every rupee and gives the remainder to the leader slot", () => {
    expect(createSplitSlots(1000, 3)).toEqual([
      { index: 0, amountInr: 334, isLeaderSlot: true },
      { index: 1, amountInr: 333, isLeaderSlot: false },
      { index: 2, amountInr: 333, isLeaderSlot: false },
    ]);
  });
  it("preserves the total across seat counts and rejects invalid inputs", () => {
    for (const total of [0, 1, 1000, 9999]) {
      for (const count of [1, 2, 3, 25, 2000]) {
        expect(createSplitSlots(total, count).reduce((sum, slot) => sum + slot.amountInr, 0)).toBe(total);
      }
    }
    expect(() => createSplitSlots(100, 0)).toThrow();
    expect(() => createSplitSlots(100, 2001)).toThrow();
    expect(() => createSplitSlots(1.5, 2)).toThrow();
  });
});

describe("rowLabel", () => {
  it("continues after Z", () => expect([rowLabel(0), rowLabel(25), rowLabel(26), rowLabel(27)]).toEqual(["A", "Z", "AA", "AB"]));
  it("rejects unsafe indexes", () => expect(() => rowLabel(Number.MAX_SAFE_INTEGER)).toThrow());
});

it("rejects duplicate split payment slots", () => {
  const target = { purpose: "SPLIT_SHARE", targetId: "0123456789abcdef01234567", slotIndexes: [0, 0] };
  expect(paymentTargetSchema.safeParse(target).success).toBe(false);
});
