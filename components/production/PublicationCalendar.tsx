"use client";

import { useState } from "react";

type CalendarItem = { id: string; day: number; slot: number; pauta: string; status: string };
type Props = { items: CalendarItem[]; action: (formData: FormData) => void | Promise<void> };

export function PublicationCalendar({ items, action }: Props) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [target, setTarget] = useState<{ day: number; slot: number } | null>(null);
  const slotHours: Record<number, string> = { 1: "09:00", 2: "13:00", 3: "18:00", 4: "21:00" };
  const itemAt = (day: number, slot: number) => items.find((item) => item.day === day && item.slot === slot);
  const days = Array.from({ length: Math.max(7, Math.ceil(Math.max(...items.map((item) => item.day), 1) / 7) * 7) }, (_, index) => index + 1);

  return <section className="ops-card ops-calendar-card" aria-labelledby="publication-calendar-title">
    <div className="ops-section-head"><div><h2 id="publication-calendar-title">Calendário editorial</h2><p className="ops-card-intro">Arraste uma pauta para outro dia e escolha o slot. O sistema impede colisões.</p></div><span>Planejamento</span></div>
    <div className="ops-calendar-grid ops-calendar-dnd">
      {days.map((day) => <div className="ops-calendar-day" key={day}><strong>Dia {day}</strong>{[1,2,3,4].map((slot) => { const item=itemAt(day,slot); const active=target?.day===day&&target.slot===slot; return <div className={`ops-calendar-slot${active ? " is-drop-target" : ""}`} key={slot} onDragOver={(event)=>{event.preventDefault();setTarget({day,slot});}} onDragLeave={()=>setTarget(null)} onDrop={()=>{if(dragged){const form=document.getElementById("calendar-move-form") as HTMLFormElement|null; if(form){(form.elements.namedItem("itemId") as HTMLInputElement).value=dragged;(form.elements.namedItem("day") as HTMLInputElement).value=String(day);(form.elements.namedItem("slot") as HTMLInputElement).value=String(slot);form.requestSubmit();}}setDragged(null);setTarget(null);}}><small>Slot {slot} · {slotHours[slot]}</small>{item ? <button type="button" draggable onDragStart={()=>setDragged(item.id)} className="ops-calendar-item"><b>{item.id}</b><span>{item.pauta}</span></button> : <span className="ops-calendar-empty">Solte aqui</span>}</div>})}</div>)}
    </div>
    <form id="calendar-move-form" action={action} className="ops-calendar-hidden-form"><input name="itemId" /><input name="day" /><input name="slot" /></form>
  </section>;
}