import {
  GoogleGenerativeAI,
  GoogleGenerativeAIAbortError,
  GoogleGenerativeAIFetchError,
  type Part,
} from "@google/generative-ai";

/** Tried in order: if one is busy or unavailable, the next one is used. */
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"];

const TIMEOUT_MS = 20_000;

/** Errors about this particular model. A bad key or bad request would fail on every model. */
const RETRYABLE_STATUS = new Set([404, 429, 500, 502, 503, 504]);

export class ModelsBusyError extends Error {}

function isRetryable(err: unknown) {
  if (err instanceof GoogleGenerativeAIAbortError) return true;
  return err instanceof GoogleGenerativeAIFetchError && RETRYABLE_STATUS.has(err.status ?? 0);
}

export async function generateWithFallback(apiKey: string, contents: Part[]) {
  const genAI = new GoogleGenerativeAI(apiKey);

  for (const name of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: name }, { timeout: TIMEOUT_MS });
      const result = await model.generateContent(contents);
      return result.response.text().trim();
    } catch (err) {
      if (!isRetryable(err)) throw err;
      console.warn(`Gemini model ${name} failed:`, err instanceof Error ? err.message : err);
    }
  }

  throw new ModelsBusyError("The AI is busy right now. Try again in a minute.");
}
