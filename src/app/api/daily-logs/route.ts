import { NextResponse } from "next/server";
import { getTodayLog, updateTodayLog } from "@/lib/daily-logs/db";

export async function GET() {
  try {
    const log = await getTodayLog();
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
    const log = await updateTodayLog({
      exercise_today: body.exerciseToday,
      carbs_multiplier: body.carbsMultiplier,
      protein_multiplier: body.proteinMultiplier,
    });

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
