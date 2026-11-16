import { NextResponse } from "next/server";
import { GoogleGenerativeAI, type Part } from "@google/generative-ai";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isMealType, isValidImage, parseNumber } from "@/lib/validation";

const MAX_TEXT_CHARS = 1000;

const SYSTEM_PROMPT = `You are a food nutrition analyzer. Given a food description (and optionally a photo of a meal), identify each separate food or drink item and estimate its nutritional content for the portion shown or described.
Respond ONLY with valid JSON in this exact format, no other text:
{
  "title": "brief meal name",
  "mealType": "Breakfast" | "Brunch" | "Lunch" | "Tea Time" | "Dinner" | "Supper" | "Snack" | "Drink" | "Dessert" | "Other",
  "items": [
    {
      "name": "single food item, e.g. White rice",
      "portion": "portion description, e.g. 1 bowl (200g)",
      "carbsG": number,
      "proteinG": number,
      "fatG": number
    }
  ]
}

Split the meal into its individual components (for example rice, chicken breast and vegetables are three items). The macros of each item are for the whole portion you describe in "portion". Use realistic estimates based on standard portion sizes. If you cannot identify any food, respond with: {"error": "Could not identify food in the description or image"}`;

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });
    }

    const body = await request.json();
    const image: unknown = body.image;
    const text: unknown = body.text;

    if (!image && !text) {
      return NextResponse.json({ error: "No image or description provided" }, { status: 400 });
    }
    if (image && !isValidImage(image)) {
      return NextResponse.json({ error: "Image is too large" }, { status: 413 });
    }
    if (text && (typeof text !== "string" || text.length > MAX_TEXT_CHARS)) {
      return NextResponse.json({ error: "Description is too long" }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite" });

    const contents: Part[] = [{ text: SYSTEM_PROMPT }];

    if (text) {
      contents.push({ text: `Food description: ${text}` });
    }

    if (image) {
      const base64Data = (image as string).replace(/^data:image\/\w+;base64,/, "");
      contents.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data,
        },
      });
    }

    const result = await model.generateContent(contents);

    const raw = result.response.text().trim();

    // Try to extract JSON from the response (it may be wrapped in markdown)
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Failed to parse AI response" }, { status: 500 });
    }

    const parsed = JSON.parse(jsonMatch[0]);

    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 422 });
    }

    const rawItems: unknown[] = Array.isArray(parsed.items) ? parsed.items.slice(0, 20) : [];
    const items = rawItems
      .map((entry) => {
        const e = (entry ?? {}) as Record<string, unknown>;
        if (typeof e.name !== "string" || !e.name.trim()) return null;
        return {
          name: e.name.trim().slice(0, 200),
          servingLabel:
            typeof e.portion === "string" && e.portion.trim()
              ? e.portion.trim().slice(0, 60)
              : "1 serving",
          quantity: 1,
          carbs: parseNumber(e.carbsG, 0, 5000) ?? 0,
          protein: parseNumber(e.proteinG, 0, 5000) ?? 0,
          fats: parseNumber(e.fatG, 0, 5000) ?? 0,
        };
      })
      .filter((item) => item !== null);

    if (items.length === 0) {
      return NextResponse.json({ error: "Could not identify food in the description or image" }, { status: 422 });
    }

    return NextResponse.json({
      name: typeof parsed.title === "string" ? parsed.title.slice(0, 200) : "",
      mealType: isMealType(parsed.mealType) ? parsed.mealType : "Other",
      items,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
