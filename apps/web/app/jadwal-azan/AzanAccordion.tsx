"use client";

import { useState } from "react";

export type UpcomingDay = { date: string; prayers: Record<string, string> };

/** Accordion of date cards for the public 30-day schedule (PRD-02 §8). */
export default function AzanAccordion({ days }: { days: UpcomingDay[] }) {
  const [open, setOpen] = useState<string | null>(days[0]?.date ?? null);

  const fmtDate = (d: string) =>
    new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T00:00:00"));

  return (
    <div className="space-y-2">
      {days.map((d) => {
        const isOpen = open === d.date;
        return (
          <div key={d.date} className="overflow-hidden rounded-lg border">
            <button
              onClick={() => setOpen(isOpen ? null : d.date)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium hover:bg-neutral-50"
            >
              <span>{fmtDate(d.date)}</span>
              <span className="opacity-50">{isOpen ? "▲" : "▼"}</span>
            </button>
            {isOpen && (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t px-4 py-3 text-sm sm:grid-cols-3">
                {Object.entries(d.prayers).map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-dashed py-1 last:border-0">
                    <dt className="capitalize opacity-70">{label(k)}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      })}
      {days.length === 0 && <p className="py-6 text-center opacity-50">Belum ada jadwal ke depan.</p>}
    </div>
  );
}

function label(k: string) {
  return ({ fajr: "Subuh", sunrise: "Terbit", dhuhr: "Dzuhur", asr: "Ashar", maghrib: "Maghrib", isha: "Isya" } as Record<string, string>)[k] ?? k;
}
