export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getTodayLog, updateTodayLog } from "@/lib/daily-logs/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? undefined;
    const tzOffset = parseInt(searchParams.get("tzOffset") ?? "0");
    const log = await getTodayLog(date, tzOffset);
    if (!log) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    return NextResponse.json(log);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch daily log" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const date = body.date ?? undefined;
    const tzOffset = body.tzOffset ?? 0;
    const log = await updateTodayLog({
      exercise_today: body.exerciseToday,
      carbs_multiplier: body.carbsMultiplier,
      protein_multiplier: body.proteinMultiplier,
    }, date, tzOffset);

    if (!log) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    return NextResponse.json(log);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update daily log" },
      { status: 500 },
    );
  }
}
