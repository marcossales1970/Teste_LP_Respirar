import { readFile, writeFile } from "node:fs/promises";
import { brandPaths } from "./brand-profile";

type CalendarItem = { id: string; day: number; slot: number; status_history?: Array<{ status: string; at: string }> };
type Calendar = { campaign: string; batch_size: number; distribution: Record<string, number>; items: CalendarItem[] };

export async function moveCalendarItem(itemId: string, day: number, slot: number): Promise<CalendarItem> {
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error("Dia inválido.");
  if (!Number.isInteger(slot) || slot < 1 || slot > 4) throw new Error("Slot inválido.");
  const calendarPath = brandPaths().calendar;
  const calendar = JSON.parse(await readFile(calendarPath, "utf8")) as Calendar;
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item editorial não encontrado: ${itemId}`);
  const collision = calendar.items.find((entry) => entry.id !== itemId && entry.day === day && entry.slot === slot);
  if (collision) throw new Error(`O slot D${String(day).padStart(2, "0")}-V${slot} já está ocupado por ${collision.id}.`);
  item.day = day;
  item.slot = slot;
  item.status_history = [...(item.status_history ?? []), { status: item.status, at: new Date().toISOString() }];
  await writeFile(calendarPath, JSON.stringify(calendar, null, 2) + "\n", "utf8");
  return item;
}