"use client";

import { useState } from "react";

type CalendarItem = { id: string; day: number; slot: number; pauta: string; status: string; type: "alc" | "aut" | "pro"; publicationDate?: string };
type Props = { items: CalendarItem[]; action: (formData: FormData) => void | Promise<void>; undoAction: (formData: FormData) => void | Promise<void> };
const slotHours: Record<number, string> = { 1: "09:00", 2: "13:00", 3: "18:00", 4: "21:00" };

export function PublicationCalendar({ items, action, undoAction }: Props) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [target, setTarget] = useState<{ day: number; slot: number } | null>(null);
  const [message, setMessage] = useState("");
  const [lastMoved, setLastMoved] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const itemAt = (day: number, slot: number) => items.find((item) => item.day === day && item.slot === slot);
  const days = Array.from({ length: Math.max(7, Math.ceil(Math.max(...items.map((item) => item.day), 1) / 7) * 7) }, (_, index) => index + 1);
  const dropItem = (day: number, slot: number) => {
    if (!dragged) return;
    const item = items.find((entry) => entry.id === dragged);
    if (!item || !window.confirm(`Mover ${item.id} para o Dia ${day}, ${slotHours[slot]}?`)) { setDragged(null); setTarget(null); return; }
    const form = document.getElementById("calendar-move-form") as HTMLFormElement | null;
    if (!form) return;
    (form.elements.namedItem("itemId") as HTMLInputElement).value = dragged;
    (form.elements.namedItem("day") as HTMLInputElement).value = String(day);
    (form.elements.namedItem("slot") as HTMLInputElement).value = String(slot);
    setMessage(`Movendo ${item.id}...`);
    setLastMoved(item.id);
    form.requestSubmit();
    setDragged(null); setTarget(null);
  };
  return <section className="ops-card ops-calendar-card" aria-labelledby="publication-calendar-title">
    <div className="ops-section-head"><div><h2 id="publication-calendar-title">Calendário editorial</h2><p className="ops-card-intro">Arraste uma pauta para outro dia e confirme o novo horário. Slots ocupados são bloqueados.</p></div><div className="ops-section-actions"><span>Planejamento</span><button type="button" className="ops-card-toggle" aria-expanded={!isCollapsed} aria-controls="publication-calendar-content" aria-label={isCollapsed ? "Expandir calendário editorial" : "Recolher calendário editorial"} onClick={() => setIsCollapsed((collapsed) => !collapsed)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></button></div></div>
    <div id="publication-calendar-content" hidden={isCollapsed}>
    {message ? <div className="ops-action-bar ops-action-success" role="status">{message}</div> : null}
    <div className="ops-calendar-grid ops-calendar-dnd">
      {days.map((day) => <div className="ops-calendar-day" key={day}><strong>Dia {day}</strong>{[1,2,3,4].map((slot) => { const item=itemAt(day,slot); const active=target?.day===day&&target.slot===slot; return <div className={`ops-calendar-slot${active ? " is-drop-target" : ""}${item ? item.status === "published" ? " is-published" : " is-unpublished" : ""}`} key={slot} onDragOver={(event)=>{event.preventDefault();setTarget({day,slot});}} onDragLeave={()=>setTarget(null)} onDrop={()=>dropItem(day,slot)}><small>Slot {slot} Â· {slotHours[slot]}</small>{item?.publicationDate ? <time dateTime={item.publicationDate}>{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(item.publicationDate))}</time> : null}{item ? <button type="button" draggable onDragStart={()=>{setDragged(item.id);setMessage("");}} className={`ops-calendar-item ${item.status === "published" ? "is-published" : "is-unpublished"}`}><small className="ops-calendar-type">{item.type.toUpperCase()}</small><b>{item.id}</b><span>{item.pauta}</span></button> : <span className="ops-calendar-empty">Solte aqui</span>}</div>})}</div>)}
    </div>
    <form id="calendar-move-form" action={action} className="ops-calendar-hidden-form"><input name="itemId" /><input name="day" /><input name="slot" /></form><form action={undoAction} className="ops-action-bar"><input type="hidden" name="itemId" value={lastMoved} /><button className="ops-button ops-button-secondary" type="submit">Desfazer Ãºltima movimentaÃ§Ã£o</button></form>
    </div>
  </section>;
}




