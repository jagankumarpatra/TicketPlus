import { describe, expect, it } from "vitest";
import { createSplitSlots, rowLabel } from "../src/index.js";

describe("createSplitSlots", () => {
  it("keeps every rupee and gives the remainder to the leader slot", () => {
    expect(createSplitSlots(1000, 3)).toEqual([
      { index: 0, amountInr: 334, isLeaderSlot: true },
      { index: 1, amountInr: 333, isLeaderSlot: false },
      { index: 2, amountInr: 333, isLeaderSlot: false },
    ]);
  });
});

describe("rowLabel", () => {
  it("continues after Z", () => expect([rowLabel(0), rowLabel(25), rowLabel(26), rowLabel(27)]).toEqual(["A", "Z", "AA", "AB"]));
});
