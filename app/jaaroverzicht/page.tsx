"use client";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { Site, WorkDayData } from "../types";

const MAAND_TARGET = 121.6;
const JAAR_TARGET = 1459.2;

const MAANDEN = ["Jan", "Feb", "Mrt", "Apr", "Mei", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"];

export default function Jaaroverzicht() {
  const [data, setData] = useState<WorkDayData[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [siteFilter, setSiteFilter] = useState<string>("all");
  const [openMonth, setOpenMonth] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/workdays").then((res) => res.json()), fetch("/api/sites").then((res) => res.json())]).then(([workdays, sites]) => {
      setData(workdays);
      setSites(sites);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-6 text-center mt-20 text-slate-500 font-medium">Data aan het laden...</div>;

  const filtered = data.filter((d) => {
    const date = parseISO(d.dateString);
    if (date.getFullYear() !== year) return false;
    if (siteFilter !== "all" && d.site !== siteFilter) return false;
    return true;
  });

  const yearTotal = filtered.reduce((acc, curr) => acc + curr.netHours, 0);
  const yearSaldo = yearTotal - JAAR_TARGET;

  const monthDays = (m: number) =>
    filtered
      .filter((d) => parseISO(d.dateString).getMonth() === m)
      .sort((a, b) => new Date(a.dateString).getTime() - new Date(b.dateString).getTime());

  const monthTotal = (m: number) => monthDays(m).reduce((acc, curr) => acc + curr.netHours, 0);

  const openDays = openMonth !== null ? monthDays(openMonth) : [];
  const openTotal = openMonth !== null ? monthTotal(openMonth) : 0;

  return (
    <div className="p-6 pb-32">
      <h1 className="text-3xl font-extrabold mb-6 text-slate-900 mt-4">
        Jaar
        <br />
        <span className="text-blue-600">Overzicht</span>
      </h1>

      {/* Jaar + locatie filter */}
      <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-6 space-y-4">
        <div className="flex justify-between items-center">
          <button onClick={() => setYear(year - 1)} className="p-2 bg-slate-100 rounded-xl hover:bg-slate-200 transition text-slate-600">
            ←
          </button>
          <span className="font-black text-xl text-slate-800">{year}</span>
          <button onClick={() => setYear(year + 1)} className="p-2 bg-slate-100 rounded-xl hover:bg-slate-200 transition text-slate-600">
            →
          </button>
        </div>

        <div className="relative">
          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="w-full box-border p-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium appearance-none"
          >
            <option value="all">Alle locaties</option>
            {sites.map((s) => (
              <option key={s._id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="absolute right-[5%] top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
        </div>
      </div>

      {siteFilter !== "all" && (
        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl mb-6">
          <p className="text-sm font-bold text-blue-700">
            📍 {siteFilter}: {yearTotal.toFixed(1)} uur
          </p>
          <p className="text-xs text-blue-600 font-medium mt-1">
            {filtered.length} dagen gewerkt in {year}
          </p>
        </div>
      )}

      {/* Saldo kaart */}
      <div className={`p-6 rounded-3xl shadow-lg mb-8 text-white ${yearSaldo >= 0 ? "bg-green-600 shadow-green-200" : "bg-red-500 shadow-red-200"}`}>
        <p className="text-sm font-medium opacity-90 mb-1">Saldo dit jaar</p>
        <p className="text-5xl font-black">
          {yearSaldo >= 0 ? "+" : ""}
          {yearSaldo.toFixed(1)} <span className="text-xl font-medium">uur</span>
        </p>
        <div className="mt-4 flex items-center justify-between text-sm font-bold">
          <span className="opacity-90">Gewerkt: {yearTotal.toFixed(1)} u</span>
          <span className="opacity-90">Doel: {JAAR_TARGET.toFixed(1)} u</span>
        </div>
        <p className="mt-2 text-xs opacity-90 font-medium">
          {yearSaldo >= 0 ? "Je staat op de plus." : "Je staat op de min."} Doel: 30,4 u/week · 121,6 u/maand · 1459,2 u/jaar.
        </p>
      </div>

      {/* 12 maandblokken */}
      <h2 className="text-lg font-bold mb-3 text-slate-800">Per maand</h2>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {MAANDEN.map((naam, i) => {
          const totaal = monthTotal(i);
          const saldo = totaal - MAAND_TARGET;
          const isOpen = openMonth === i;
          return (
            <button
              key={naam}
              onClick={() => setOpenMonth(isOpen ? null : i)}
              className={`p-3 rounded-2xl text-left border transition-all ${
                isOpen ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200" : "bg-white border-slate-100 shadow-sm hover:border-blue-200"
              }`}
            >
              <p className={`text-xs font-bold ${isOpen ? "text-blue-100" : "text-slate-400"}`}>{naam}</p>
              <p className="text-xl font-black mt-1">{totaal.toFixed(1)}u</p>
              <p className={`text-xs font-bold mt-1 ${isOpen ? (saldo >= 0 ? "text-green-200" : "text-red-200") : saldo >= 0 ? "text-green-600" : "text-red-500"}`}>
                {saldo >= 0 ? "+" : ""}
                {saldo.toFixed(1)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Detail van gekozen maand */}
      {openMonth !== null && (
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-black text-lg text-slate-800 capitalize">
              {format(new Date(year, openMonth, 1), "MMMM yyyy", { locale: nl })}
            </h3>
            <span className={`font-black text-sm px-3 py-1 rounded-full ${openTotal - MAAND_TARGET >= 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
              {openTotal.toFixed(1)} u ({openTotal - MAAND_TARGET >= 0 ? "+" : ""}
              {(openTotal - MAAND_TARGET).toFixed(1)})
            </span>
          </div>

          {openDays.length === 0 ? (
            <p className="text-slate-400 text-center py-6">Geen dagen gevonden voor deze maand.</p>
          ) : (
            <div className="space-y-2">
              {openDays.map((day) => (
                <div key={day._id} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-700 text-sm capitalize">{format(parseISO(day.dateString), "EEE d MMM", { locale: nl })}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      {day.isLeave && <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">Verlof</span>}
                      {day.site && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">{day.site}</span>}
                    </div>
                  </div>
                  <span className="font-black text-blue-700 shrink-0 ml-3">{day.netHours} u</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
