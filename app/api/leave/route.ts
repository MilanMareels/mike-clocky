import { connectToDB } from "@/app/lib/mongodb";
import WorkDay from "@/app/models/workDay";
import { NextRequest, NextResponse } from "next/server";
import { parseISO, format, addDays, differenceInCalendarDays } from "date-fns";

export async function GET() {
  await connectToDB();
  const leaves = await WorkDay.find({ isLeave: true }).sort({ dateString: 1 });
  return NextResponse.json(leaves);
}

export async function POST(req: NextRequest) {
  await connectToDB();
  const body = (await req.json()) as {
    startDate: string;
    endDate: string;
    hoursPerDay?: number;
    note?: string;
    includeWeekends?: boolean;
  };
  const { startDate, endDate, hoursPerDay = 7.6, note, includeWeekends = false } = body;

  const start = parseISO(startDate);
  const end = parseISO(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return NextResponse.json({ error: "Ongeldige datums" }, { status: 400 });
  }

  const totalDays = differenceInCalendarDays(end, start) + 1;
  const created = [];
  let skipped = 0;

  for (let i = 0; i < totalDays; i++) {
    const d = addDays(start, i);
    const dow = d.getDay(); // 0 = zondag, 6 = zaterdag
    if (!includeWeekends && (dow === 0 || dow === 6)) continue;

    const dateString = format(d, "yyyy-MM-dd");

    // Overschrijf geen echte gewerkte dag
    const existing = await WorkDay.findOne({ dateString });
    if (existing && !existing.isLeave) {
      skipped++;
      continue;
    }

    const doc = await WorkDay.findOneAndUpdate(
      { dateString },
      { dateString, startTime: "", endTime: "", netHours: hoursPerDay, site: "", note: note || "", isLeave: true },
      { new: true, upsert: true },
    );
    created.push(doc);
  }

  return NextResponse.json({ count: created.length, skipped, days: created });
}

export async function DELETE(req: Request) {
  await connectToDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }

  await WorkDay.findByIdAndDelete(id);
  return NextResponse.json({ message: "Deleted" });
}
