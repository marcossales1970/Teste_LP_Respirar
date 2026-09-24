import { readFile, writeFile } from "node:fs/promises";
import { brandPaths } from "./brand-profile";

type CalendarItem = { id: string; day: number; slot: number; status_history?: Array<{ status: string; at: string }> };
type Calendar = { campaign: string; batch_size: number; distribution: Record<string, number>; items: CalendarItem[] };

export async function moveCalendarItem(itemId: string, day: number, slot: number): Promise<CalendarItem> {
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error("Dia invalido.");
  if (!Number.isInteger(slot) || slot < 1 || slot > 4) throw new Error("Horario invalido.");
  const calendarPath = brandPaths().calendar;
  const calendar = JSON.parse(await readFile(calendarPath, "utf8")) as Calendar;
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item editorial nao encontrado: ${itemId}`);
  const collision = calendar.items.find((entry) => entry.id !== itemId && entry.day === day && entry.slot === slot);
  if (collision) throw new Error(`O horario D${String(day).padStart(2, "0")} ${slot} ja esta ocupado por ${collision.id}.`);
  const previousDay = item.day;
  const previousSlot = item.slot;
  item.day = day;
  item.slot = slot;
  item.status_history = [...(item.status_history ?? []), { status: `moved:${day}:${slot}:from:${previousDay}:${previousSlot}`, at: new Date().toISOString() }];
  await writeFile(calendarPath, JSON.stringify(calendar, null, 2) + "\n", "utf8");
  return item;
}

export async function undoLastCalendarMove(itemId: string): Promise<CalendarItem> {
  const calendarPath = brandPaths().calendar;
  const calendar = JSON.parse(await readFile(calendarPath, "utf8")) as Calendar;
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item editorial nao encontrado: ${itemId}`);
  const history = item.status_history ?? [];
  const entry = [...history].reverse().find((value) => value.status.startsWith("moved:"));
  const match = entry ? /^moved:(\d+):(\d+):from:(\d+):(\d+)$/.exec(entry.status) : null;
  if (!match) throw new Error("Nao ha movimentacao recente para desfazer.");
  if (item.day !== Number(match[1]) || item.slot !== Number(match[2])) throw new Error("O item ja foi alterado; o desfazer foi cancelado.");
  const collision = calendar.items.find((other) => other.id !== itemId && other.day === Number(match[3]) && other.slot === Number(match[4]));
  if (collision) throw new Error(`O horario anterior ja esta ocupado por ${collision.id}.`);
  item.day = Number(match[3]);
  item.slot = Number(match[4]);
  item.status_history = [...history, { status: `undo:${item.day}:${item.slot}`, at: new Date().toISOString() }];
  await writeFile(calendarPath, JSON.stringify(calendar, null, 2) + "\n", "utf8");
  return item;
}