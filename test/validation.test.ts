import { describe, expect, it } from "vitest";
import { createEventRequestSchema, inrSchema, lockSeatsRequestSchema, paymentTargetSchema } from "../src/index.js";

const event = {
  title: "Concert", venue: "Hall", city: "Pune", eventDate: "2030-01-01T00:00:00.000Z",
  rowsCount: 40, seatsPerRow: 50, basePriceInr: 500,
};
const id = "0123456789abcdef01234567";

describe("shared boundary validation", () => {
  it("enforces the 2000-seat event limit", () => {
    expect(createEventRequestSchema.safeParse(event).success).toBe(true);
    expect(createEventRequestSchema.safeParse({ ...event, rowsCount: 41 }).success).toBe(false);
  });
  it("accepts only nonnegative safe integer INR", () => {
    for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) expect(inrSchema.safeParse(value).success).toBe(false);
    expect(inrSchema.safeParse(1000).success).toBe(true);
  });
  it("rejects duplicate seat ids even when their case differs", () => {
    expect(lockSeatsRequestSchema.safeParse({ eventId: id, seatIds: [id, id.toUpperCase()] }).success).toBe(false);
  });
  it("rejects invalid and duplicate payment slots", () => {
    for (const slots of [[-1], [2000], [1, 1]]) {
      expect(paymentTargetSchema.safeParse({ purpose: "SPLIT_SHARE", targetId: id, slotIndexes: slots }).success).toBe(false);
    }
  });
});
