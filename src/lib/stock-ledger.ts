import { createAdminClient } from "@/lib/supabase/admin";

export type StockMovementType = "received" | "allocated" | "released" | "removed" | "adjustment";

export interface StockMovementRow {
  id: string;
  brand_id: string;
  location_id: string;
  demo_paddle_id: string | null;
  event_id: string | null;
  movement_type: StockMovementType;
  quantity: number;
  note: string | null;
  created_by_email: string | null;
  created_at: string;
}

export interface BrandStockSummary {
  locationId: string;
  demoPaddleId: string | null;
  received: number;
  allocated: number;
  available: number;
}

export async function recordStockMovement(input: {
  brandId: string;
  locationId: string;
  demoPaddleId: string | null;
  eventId?: string | null;
  movementType: StockMovementType;
  quantity: number;
  note?: string | null;
  createdByEmail?: string | null;
}): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("stock_movements").insert({
    brand_id: input.brandId,
    location_id: input.locationId,
    demo_paddle_id: input.demoPaddleId,
    event_id: input.eventId ?? null,
    movement_type: input.movementType,
    quantity: input.quantity,
    note: input.note ?? null,
    created_by_email: input.createdByEmail ?? null,
  });
  if (error) {
    console.error("Failed to record stock movement:", error.message);
    return { error: error.message };
  }
  return {};
}

export async function getBrandStockSummary(brandId: string): Promise<BrandStockSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("stock_movements")
    .select("location_id, demo_paddle_id, movement_type, quantity")
    .eq("brand_id", brandId);
  if (error) {
    console.error("Failed to load stock movements:", error.message);
    return [];
  }
  const map = new Map<string, BrandStockSummary>();
  for (const row of (data ?? []) as {
    location_id: string;
    demo_paddle_id: string | null;
    movement_type: StockMovementType;
    quantity: number;
  }[]) {
    const key = `${row.location_id}:${row.demo_paddle_id ?? "generic"}`;
    const entry =
      map.get(key) ??
      { locationId: row.location_id, demoPaddleId: row.demo_paddle_id, received: 0, allocated: 0, available: 0 };
    if (row.movement_type === "received") entry.received += row.quantity;
    if (row.movement_type === "allocated") entry.allocated += Math.abs(row.quantity);
    if (row.movement_type === "released") entry.allocated = Math.max(0, entry.allocated - Math.abs(row.quantity));
    entry.available += row.quantity;
    map.set(key, entry);
  }
  return Array.from(map.values());
}

export async function getBrandAvailableStockAtLocation(
  brandId: string,
  locationId: string,
): Promise<number> {
  const summary = await getBrandStockSummary(brandId);
  return summary
    .filter((item) => item.locationId === locationId)
    .reduce((sum, item) => sum + Math.max(0, item.available), 0);
}

export async function allocateStockForEvent(input: {
  brandId: string;
  eventId: string;
  locationId: string;
  createdByEmail?: string | null;
}): Promise<{ allocated: number; models: string[] }> {
  const admin = createAdminClient();
  const { data: movements } = await admin
    .from("stock_movements")
    .select("brand_id, location_id, demo_paddle_id, event_id, movement_type, quantity")
    .eq("brand_id", input.brandId)
    .eq("location_id", input.locationId);
  const { data: paddles } = await admin
    .from("demo_paddles")
    .select("id, model_name, revoked_at")
    .eq("brand_id", input.brandId);
  const availableByModel = new Map<string, number>();
  const activeAllocatedByModel = new Set<string>();
  for (const row of (movements ?? []) as Pick<StockMovementRow, "brand_id" | "location_id" | "demo_paddle_id" | "event_id" | "movement_type" | "quantity">[]) {
    if (!row.demo_paddle_id) continue;
    if (row.event_id === input.eventId && (row.movement_type === "allocated" || row.movement_type === "released")) {
      const current = availableByModel.get(`evt:${row.demo_paddle_id}`) ?? 0;
      availableByModel.set(`evt:${row.demo_paddle_id}`, current + row.quantity);
    }
    availableByModel.set(
      row.demo_paddle_id,
      (availableByModel.get(row.demo_paddle_id) ?? 0) + row.quantity,
    );
  }
  for (const [key, value] of availableByModel.entries()) {
    if (key.startsWith("evt:") && value < 0) {
      activeAllocatedByModel.add(key.slice(4));
    }
  }
  const models: string[] = [];
  for (const paddle of ((paddles ?? []) as { id: string; model_name: string; revoked_at: string | null }[])) {
    if (paddle.revoked_at) continue;
    if (activeAllocatedByModel.has(paddle.id)) continue;
    const available = availableByModel.get(paddle.id) ?? 0;
    if (available < 1) continue;
    const recorded = await recordStockMovement({
      brandId: input.brandId,
      locationId: input.locationId,
      demoPaddleId: paddle.id,
      eventId: input.eventId,
      movementType: "allocated",
      quantity: -1,
      note: "Reserved for event participation",
      createdByEmail: input.createdByEmail ?? null,
    });
    if (!recorded.error) models.push(paddle.model_name);
  }
  return { allocated: models.length, models };
}

export async function releaseStockForEvent(eventId: string, note = "Event cancelled"): Promise<number> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("stock_movements")
    .select("brand_id, location_id, demo_paddle_id, event_id, movement_type, quantity")
    .eq("event_id", eventId)
    .in("movement_type", ["allocated", "released"]);
  const rows = (data ?? []) as Pick<StockMovementRow, "brand_id" | "location_id" | "demo_paddle_id" | "event_id" | "movement_type" | "quantity">[];
  const map = new Map<string, { brandId: string; locationId: string; demoPaddleId: string | null; quantity: number }>();
  for (const row of rows) {
    const key = `${row.brand_id}:${row.location_id}:${row.demo_paddle_id ?? "generic"}`;
    const entry =
      map.get(key) ??
      { brandId: row.brand_id, locationId: row.location_id, demoPaddleId: row.demo_paddle_id, quantity: 0 };
    entry.quantity += row.quantity;
    map.set(key, entry);
  }
  let released = 0;
  for (const entry of map.values()) {
    if (entry.quantity >= 0) continue;
    const result = await recordStockMovement({
      brandId: entry.brandId,
      locationId: entry.locationId,
      demoPaddleId: entry.demoPaddleId,
      eventId,
      movementType: "released",
      quantity: Math.abs(entry.quantity),
      note,
    });
    if (!result.error) released += Math.abs(entry.quantity);
  }
  return released;
}

export async function getEventAllocatedStock(eventIds: string[]): Promise<
  Map<string, Map<string, number>>
> {
  const map = new Map<string, Map<string, number>>();
  if (eventIds.length === 0) return map;
  const admin = createAdminClient();
  const { data } = await admin
    .from("stock_movements")
    .select("event_id, demo_paddle_id, movement_type, quantity")
    .in("event_id", eventIds)
    .in("movement_type", ["allocated", "released"]);
  for (const row of (data ?? []) as { event_id: string; demo_paddle_id: string | null; quantity: number }[]) {
    if (!row.event_id || !row.demo_paddle_id) continue;
    const inner = map.get(row.event_id) ?? new Map<string, number>();
    inner.set(row.demo_paddle_id, (inner.get(row.demo_paddle_id) ?? 0) + row.quantity);
    map.set(row.event_id, inner);
  }
  return map;
}
