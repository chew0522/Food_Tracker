import { NextResponse } from "next/server";
import { GoogleGenerativeAI, type Part } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

const SYSTEM_PROMPT = `You are a food nutrition analyzer. Given a food description (and optionally a photo), estimate the nutritional content.
Respond ONLY with valid JSON in this exact format, no other text:
{
  "title": "brief meal name",
  "mealType": "Breakfast" | "Brunch" | "Lunch" | "Tea Time" | "Dinner" | "Supper" | "Snack" | "Drink" | "Dessert" | "Other",
  "carbsG": number,
  "proteinG": number,
  "fatG": number
}

Use realistic estimates based on standard portion sizes. If you cannot identify any food, respond with: {"error": "Could not identify food in the description or image"}`;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });
    }

    const { image, text } = await request.json();
    if (!image && !text) {
      return NextResponse.json({ error: "No image or description provided" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite" });

    const contents: Part[] = [{ text: SYSTEM_PROMPT }];

    if (text) {
      contents.push({ text: `Food description: ${text}` });
    }

    if (image) {
      const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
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

    return NextResponse.json({
      name: parsed.title,
      mealType: parsed.mealType,
      carbs: parsed.carbsG,
      protein: parsed.proteinG,
      fats: parsed.fatG,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
