import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CalendarItem, ProductionMode } from "./context-pack";

export type EditorialStatus =
  | "planned"
  | "context_ready"
  | "script_ready"
  | "approved"
  | "render_preflight_passed"
  | "render_submitted"
  | "render_processing"
  | "render_completed"
  | "human_qa"
  | "packaged"
  | "scheduled"
  | "published"
  | "blocked";

type EditorialCalendar = {
  campaign: string;
  batch_size: number;
  distribution: Record<string, number>;
  items: CalendarItem[];
};

const calendarPath = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "conteudo-cassia", "13-calendario-lancamento-30-dias.json");

export async function updateEditorialStatus(itemId: string, status: EditorialStatus): Promise<CalendarItem> {
  const calendar = JSON.parse(await readFile(calendarPath, "utf8")) as EditorialCalendar;
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item editorial nao encontrado: ${itemId}`);
  if (item.status !== status) {
    item.status = status;
    item.status_history = [...(item.status_history ?? []), { status, at: new Date().toISOString() }];
  }
  await writeFile(calendarPath, JSON.stringify(calendar, null, 2) + "\n", "utf8");
  return item;
}

export async function updateEditorialProductionMode(itemId: string, mode: ProductionMode): Promise<CalendarItem> {
  const calendar = JSON.parse(await readFile(calendarPath, "utf8")) as EditorialCalendar;
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item editorial nao encontrado: ${itemId}`);
  item.production_mode = mode;
  item.production_mode_source = "manual";
  item.production_mode_locked = true;
  await writeFile(calendarPath, JSON.stringify(calendar, null, 2) + "\n", "utf8");
  return item;
}
export async function readEditorialCalendar(): Promise<EditorialCalendar> {
  return JSON.parse(await readFile(calendarPath, "utf8")) as EditorialCalendar;
}
