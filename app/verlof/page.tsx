"use client";
import { useEffect, useState } from "react";
import { format, parseISO, addDays, differenceInCalendarDays } from "date-fns";
import { nl } from "date-fns/locale";
import { Trash2, Plane } from "lucide-react";
import { WorkDayData } from "../types";

export default function Verlof() {
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [hoursPerDay, setHoursPerDay] = useState<string>("7.6");
  const [note, setNote] = useState<string>("");
  const [includeWeekends, setIncludeWeekends] = useState<boolean>(false);
  const [leaves, setLeaves] = useState<WorkDayData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    const res = await fetch("/api/leave");
    const data = await res.json();
    setLeaves(data);
    setLoading(false);
  };

  const previewDays = (): number => {
    if (!startDate || !endDate) return 0;
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;

    const total = differenceInCalendarDays(end, start) + 1;
    let count = 0;
    for (let i = 0; i < total; i++) {
      const d = addDays(start, i);
      const dow = d.getDay();
      if (includeWeekends || (dow !== 0 && dow !== 6)) count++;
    }
    return count;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    setSaving(true);

    const res = await fetch("/api/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate,
        endDate,
        hoursPerDay: parseFloat(hoursPerDay),
        note,
        includeWeekends,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const totalHours = (data.count * parseFloat(hoursPerDay)).toFixed(1);
      setMessage(`✅ ${data.count} vakantiedagen toegevoegd (${totalHours} uur)${data.skipped ? ` · ${data.skipped} overgeslagen` : ""}`);
      setStartDate("");
      setEndDate("");
      setNote("");
      fetchLeaves();
      setTimeout(() => setMessage(""), 4000);
    } else {
      setMessage("❌ Er ging iets mis. Controleer de datums.");
      setTimeout(() => setMessage(""), 4000);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Deze vakantiedag verwijderen?")) return;
    await fetch(`/api/leave?id=${id}`, { method: "DELETE" });
    setLeaves((prev) => prev.filter((l) => l._id !== id));
  };

  const futureLeaves = leaves.filter((l) => parseISO(l.dateString) >= new Date(new Date().toDateString()));
  const totalPlannedHours = futureLeaves.reduce((acc, l) => acc + l.netHours, 0);

  return (
    <div className="p-6 pb-32">
      <h1 className="text-3xl font-extrabold mb-6 text-slate-900 mt-4">
        Vakantie
        <br />
        <span className="text-blue-600">Plannen</span>
      </h1>

      {message && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-slate-900 text-white px-4 py-4 rounded-2xl shadow-2xl z-50 flex items-center justify-center gap-3 transition-all">
          <span className="font-bold text-sm">{message}</span>
        </div>
      )}

      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-500 mb-2">Van</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full box-border p-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-500 mb-2">Tot</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full box-border p-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-500 mb-2">Uren per dag</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(e.target.value)}
              required
              className="w-full box-border p-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-lg font-medium"
            />
          </div>

          <label className="flex items-center gap-3 text-sm font-semibold text-slate-600">
            <input type="checkbox" checked={includeWeekends} onChange={(e) => setIncludeWeekends(e.target.checked)} className="w-5 h-5 accent-blue-600" />
            Ook weekenden meetellen
          </label>

          <div>
            <label className="block text-sm font-semibold text-slate-500 mb-2">Notitie (optioneel)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Bijv. Zomervakantie"
              className="w-full box-border p-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {previewDays() > 0 && (
            <div className="text-sm font-bold text-blue-700 bg-blue-50 p-3 rounded-xl">
              {previewDays()} vakantiedag(en) · {(previewDays() * parseFloat(hoursPerDay || "0")).toFixed(1)} uur
            </div>
          )}

          <button
            type="submit"
            disabled={saving || previewDays() === 0}
            className="w-full box-border bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg shadow-[0_8px_16px_rgba(37,99,235,0.2)] active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? "Bezig met opslaan..." : "Vakantie opslaan"}
          </button>
        </form>
      </div>

      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">Geplande vakantie</h2>
          {futureLeaves.length > 0 && (
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
              {futureLeaves.length} dgn · {totalPlannedHours.toFixed(1)} u
            </span>
          )}
        </div>

        {loading ? (
          <p className="text-slate-400">Laden...</p>
        ) : leaves.length === 0 ? (
          <p className="text-slate-400 italic">Nog geen vakantiedagen gepland.</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {leaves.map((day) => {
              const isPast = parseISO(day.dateString) < new Date(new Date().toDateString());
              return (
                <div key={day._id} className={`flex items-center justify-between rounded-xl px-3 py-2 border ${isPast ? "bg-slate-50 border-slate-100 opacity-60" : "bg-amber-50 border-amber-100"}`}>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-700 text-sm capitalize">{format(parseISO(day.dateString), "EEE d MMM yyyy", { locale: nl })}</p>
                    {day.note && <p className="text-xs text-slate-400 italic truncate">{day.note}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className="font-black text-amber-700">{day.netHours} u</span>
                    <button onClick={() => handleDelete(day._id)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-400 mt-4">
        <Plane size={14} />
        <span>Vakantie telt mee als gewerkte uren (doel 30,4 u/week · 121,6 u/maand).</span>
      </div>
    </div>
  );
}
