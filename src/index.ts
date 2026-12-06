import { z } from "zod";

export const ErrorCode = {
  CONFLICT: "CONFLICT",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  LOCK_EXPIRED: "LOCK_EXPIRED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
export const inrSchema = z.number().int().nonnegative().safe();
export const seatLabelSchema = z.string().regex(/^[A-Z]+[1-9]\d*$/);
export const objectIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);

export type SplitSlot = {
  index: number;
  amountInr: number;
  isLeaderSlot: boolean;
};

/** Splits whole INR exactly. Slot 0 is reserved for the leader and receives the remainder. */
export function createSplitSlots(totalAmountInr: number, totalShares: number): SplitSlot[] {
  if (!Number.isSafeInteger(totalAmountInr) || totalAmountInr < 0) throw new Error("totalAmountInr must be a non-negative integer");
  if (!Number.isSafeInteger(totalShares) || totalShares < 1 || totalShares > 2000) throw new Error("totalShares must be between 1 and 2000");
  const base = Math.floor(totalAmountInr / totalShares);
  const remainder = totalAmountInr % totalShares;
  return Array.from({ length: totalShares }, (_, index) => ({
    index,
    amountInr: index === 0 ? base + remainder : base,
    isLeaderSlot: index === 0,
  }));
}

/** Converts zero-based row indexes to spreadsheet labels: A..Z, AA.. */
export function rowLabel(index: number): string {
  if (!Number.isSafeInteger(index) || index < 0 || index >= Number.MAX_SAFE_INTEGER) throw new Error("row index must be a non-negative safe integer");
  let value = index + 1;
  let label = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    value = Math.floor((value - 1) / 26);
  }
  return label;
}

export const lockSeatsRequestSchema = z.object({
  eventId: objectIdSchema,
  seatIds: z.array(objectIdSchema).min(1).max(2000)
    .refine((ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length, "Duplicate seat IDs"),
});

export const splitRoomSchema = z.object({
  roomCode: z.string().regex(/^SPLIT-[A-Z0-9]{4,}$/),
  totalAmountInr: inrSchema,
  totalShares: z.number().int().positive(),
  expiresAt: z.string().datetime(),
});

export const serverTimeResponseSchema = z.object({ serverNow: z.string().datetime() });

export const dateTimeSchema = z.string().datetime();
export const roleSchema = z.enum(["USER", "ORGANIZER"]);
export const seatStatusSchema = z.enum(["AVAILABLE", "LOCKED", "BOOKED"]);
export const splitStatusSchema = z.enum(["PENDING", "COMPLETED", "EXPIRED"]);
export const paymentStatusSchema = z.enum(["CAPTURED", "REFUND_PENDING", "REFUNDED"]);
export const errorResponseSchema = z.object({ code: z.nativeEnum(ErrorCode), message: z.string() });

export const registerRequestSchema = z.object({
  name: z.string().trim().min(1).max(100), email: z.string().email(),
  password: z.string().min(8).max(128), role: roleSchema.default("USER"),
});
export const loginRequestSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(128) });
export const createEventRequestSchema = z.object({
  title: z.string().trim().min(1).max(200), description: z.string().max(5000).default(""),
  venue: z.string().trim().min(1).max(200), city: z.string().trim().min(1).max(100),
  eventDate: dateTimeSchema, rowsCount: z.number().int().positive(), seatsPerRow: z.number().int().positive(),
  basePriceInr: inrSchema,
}).refine((event) => event.rowsCount * event.seatsPerRow <= 2000, { message: "Maximum 2000 seats" });
export const createSplitRequestSchema = lockSeatsRequestSchema;
export const splitSlotSchema = z.object({
  index: z.number().int().nonnegative(), amountInr: inrSchema,
  isLeaderSlot: z.boolean(), paidBy: objectIdSchema.nullable(),
});
export const socketEventSchemas = {
  "seats:updated": z.object({ eventId: objectIdSchema, seatIds: z.array(objectIdSchema), serverNow: dateTimeSchema }),
  "event:surge": z.object({ eventId: objectIdSchema, multiplier: z.number().positive(), serverNow: dateTimeSchema }),
  "split:updated": z.object({ roomCode: z.string(), serverNow: dateTimeSchema }),
  "split:completed": z.object({ roomCode: z.string(), serverNow: dateTimeSchema }),
  "split:expired": z.object({ roomCode: z.string(), serverNow: dateTimeSchema }),
} as const;

export const paymentTargetSchema = z.discriminatedUnion("purpose", [
  z.object({ purpose: z.literal("SOLO_BOOKING"), targetId: objectIdSchema }),
  z.object({ purpose: z.literal("SPLIT_SHARE"), targetId: objectIdSchema,
    slotIndexes: z.array(z.number().int().min(0).max(1999)).min(1).max(2000)
      .refine((slots) => new Set(slots).size === slots.length, "Duplicate slot indexes") }),
]);
export const paymentVerifyRequestSchema = z.object({
  razorpayOrderId: z.string().min(1), razorpayPaymentId: z.string().min(1), razorpaySignature: z.string().min(1),
});
export const paymentModeSchema = z.enum(["test", "live"]);
export const paymentOrderResponseSchema = z.object({
  orderId: z.string().min(1), amountInr: inrSchema, currency: z.literal("INR"),
  mode: paymentModeSchema, keyId: z.string().min(1),
});
export const socketJoinSchemas = {
  "join:event": z.object({ eventId: objectIdSchema }),
  "join:split": z.object({ roomCode: z.string().regex(/^SPLIT-[A-Z0-9]{4,}$/) }),
} as const;

// HTTP payloads shared by the gateway, booking service, and serverless operations.
export const authResponseSchema = z.object({
  token: z.string().min(1), user: z.object({ id: objectIdSchema, name: z.string(), role: roleSchema, isGuest: z.boolean() }),
});
export const seatSchema = z.object({
  id: objectIdSchema, eventId: objectIdSchema, row: z.string().regex(/^[A-Z]+$/),
  number: z.number().int().positive(), basePriceInr: inrSchema, lockedPriceInr: inrSchema.nullable(),
  status: seatStatusSchema, lockedBy: objectIdSchema.nullable(), lockExpiresAt: dateTimeSchema.nullable(),
});
export const lockResponseSchema = z.object({
  holdId: objectIdSchema, eventId: objectIdSchema, seats: z.array(seatSchema).min(1), expiresAt: dateTimeSchema, serverNow: dateTimeSchema,
});
export const splitParticipantSchema = z.object({
  userId: objectIdSchema, userName: z.string(), slotIndexes: z.array(z.number().int().nonnegative()),
  amountPaidInr: inrSchema, status: z.enum(["PAID", "REFUND_PENDING", "REFUNDED"]),
});
export const splitRoomResponseSchema = z.object({
  id: objectIdSchema, roomCode: z.string().regex(/^SPLIT-[A-Z0-9]{4,}$/), eventId: objectIdSchema, leaderId: objectIdSchema,
  seatLabels: z.array(seatLabelSchema).min(1), totalAmountInr: inrSchema,
  totalShares: z.number().int().min(1).max(2000), slots: z.array(splitSlotSchema),
  participants: z.array(splitParticipantSchema), status: splitStatusSchema,
  expiresAt: dateTimeSchema, serverNow: dateTimeSchema,
});
export const settlePaymentRequestSchema = z.object({
  razorpayOrderId: z.string().min(1), razorpayPaymentId: z.string().min(1),
  userId: objectIdSchema, amountInr: inrSchema, mode: paymentModeSchema, target: paymentTargetSchema,
});
export const checkInRequestSchema = z.object({ qrToken: z.string().min(1) });
export const checkInResponseSchema = z.object({ bookingId: objectIdSchema, checkedInAt: dateTimeSchema });
export const stressTestResponseSchema = z.object({
  successes: z.number().int().nonnegative(), conflicts: z.number().int().nonnegative(), durationMs: z.number().nonnegative(),
});
export const conciergeRequestSchema = z.object({ message: z.string().trim().min(1).max(4000) });
export const conciergeResponseSchema = z.object({ message: z.string(), toolsUsed: z.array(z.string()) });

export const eventSchema = z.object({
  id: objectIdSchema, organizerId: objectIdSchema, title: z.string(), description: z.string(),
  venue: z.string(), city: z.string(), eventDate: dateTimeSchema,
  rowsCount: z.number().int().positive(), seatsPerRow: z.number().int().positive(),
  basePriceInr: inrSchema, currentMultiplier: z.number().positive(),
  totalSeats: z.number().int().min(1).max(2000), availableSeats: z.number().int().nonnegative(),
  status: z.enum(["UPCOMING", "LIVE", "COMPLETED"]),
});
export const eventListResponseSchema = z.object({ events: z.array(eventSchema), serverNow: dateTimeSchema });
export const createEventResponseSchema = z.object({ event: eventSchema, serverNow: dateTimeSchema });
export const createSplitResponseSchema = z.object({ roomCode: z.string().regex(/^SPLIT-[A-Z0-9]{4,}$/), expiresAt: dateTimeSchema, serverNow: dateTimeSchema });
export const seatMapResponseSchema = z.object({
  eventId: objectIdSchema, seats: z.array(seatSchema).max(2000), multiplier: z.number().positive(), serverNow: dateTimeSchema,
});
export const bookingSchema = z.object({
  id: objectIdSchema, eventId: objectIdSchema, seatLabels: z.array(seatLabelSchema).min(1),
  totalAmountInr: inrSchema, qrToken: z.string().min(1), checkedIn: z.boolean(), createdAt: dateTimeSchema,
});
export const bookingListResponseSchema = z.object({
  bookings: z.array(bookingSchema), refunds: z.array(z.object({
    paymentId: z.string().min(1), amountInr: inrSchema, status: z.enum(["REFUND_PENDING", "REFUNDED"]),
  })), serverNow: dateTimeSchema,
});
export const validatePaymentTargetRequestSchema = z.object({ userId: objectIdSchema, target: paymentTargetSchema });
export const validatePaymentTargetResponseSchema = z.object({ amountInr: inrSchema, expiresAt: dateTimeSchema, serverNow: dateTimeSchema, isGuest: z.boolean() });
export const settlementResponseSchema = z.object({
  paymentId: z.string().min(1), status: paymentStatusSchema, duplicate: z.boolean(),
});
export const pendingRefundSchema = z.object({
  paymentId: z.string().min(1), amountInr: inrSchema, mode: paymentModeSchema, refundAttempts: z.number().int().nonnegative(),
});
export const refundResultRequestSchema = z.discriminatedUnion("success", [
  z.object({ success: z.literal(true), refundId: z.string().min(1) }),
  z.object({ success: z.literal(false), error: z.string().min(1) }),
]);
export const searchAdjacentSeatsRequestSchema = z.object({
  eventId: objectIdSchema, count: z.number().int().min(1).max(2000), maxTotalInr: inrSchema,
});
export const searchAdjacentSeatsResponseSchema = z.object({ seats: z.array(seatSchema), totalAmountInr: inrSchema });
export const demandStatusResponseSchema = z.object({ eventId: objectIdSchema, multiplier: z.number().positive(), serverNow: dateTimeSchema });
export const sweepResponseSchema = z.object({
  releasedSeats: z.number().int().nonnegative(), expiredRooms: z.number().int().nonnegative(),
  refundsPending: z.number().int().nonnegative(), serverNow: dateTimeSchema,
});
export const pendingRefundsResponseSchema = z.object({ refunds: z.array(pendingRefundSchema) });
export const aiCreateSplitHoldRequestSchema = z.object({ userId: objectIdSchema, eventId: objectIdSchema, seatIds: lockSeatsRequestSchema.shape.seatIds });
export const aiSearchRequestSchema = searchAdjacentSeatsRequestSchema;
export const internalPaymentResultSchema = settlementResponseSchema;
