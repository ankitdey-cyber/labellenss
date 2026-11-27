import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Robust multi-path dotenv loading (handles .env, .env.local, and Windows .env.txt)
const envCandidates = [
  path.resolve(__dirname, ".env"),
  path.resolve(__dirname, ".env.local"),
  path.resolve(__dirname, ".env.txt"),
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), ".env.local"),
  path.resolve(process.cwd(), ".env.txt"),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}
dotenv.config();

import express from "express";
import type { Request, Response } from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  DiabetesInputError,
  DiabetesPlanValidationError,
  sanitizeDiabetesInput,
  validateDiabetesPlan,
} from "./src/utils/diabetesPlan.ts";
import type { DiabetesPlannerInput } from "./src/types.ts";

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.1-flash-lite",
  "gemini-4-hydrogen",
].filter((m): m is string => Boolean(m && m.trim()));

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  bn: "Bengali (বাংলা)",
  hi: "Hindi (हिन्दी)",
};

function redactApiKey(str: string): string {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (apiKey && apiKey.length > 5) {
    return str.split(apiKey).join("[REDACTED_API_KEY]");
  }
  return str;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please set your GEMINI_API_KEY in the .env file."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("429") ||
    raw.includes("RESOURCE_EXHAUSTED") ||
    raw.includes("quota") ||
    raw.includes("rate limit")
  );
}

function isModelUnavailableError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("404") ||
    raw.includes("NOT_FOUND") ||
    raw.includes("not found") ||
    raw.includes("Invalid model") ||
    raw.includes("is not supported") ||
    raw.includes("unsupported") ||
    raw.includes("no longer available")
  );
}

function isTransientServerError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("503") ||
    raw.includes("UNAVAILABLE") ||
    raw.includes("overloaded") ||
    raw.includes("high demand")
  );
}

async function callWithFallback<T>(
  fn: (model: string) => Promise<T>
): Promise<T> {
  let lastErr: unknown;
  const MAX_503_RETRIES = 3;

  for (let i = 0; i < CANDIDATE_MODELS.length; i++) {
    const model = CANDIDATE_MODELS[i];

    for (let attempt = 0; attempt <= MAX_503_RETRIES; attempt++) {
      try {
        return await fn(model);
      } catch (err) {
        lastErr = err;
        const rawMsg = err instanceof Error ? err.message : String(err);
        const safeMsg = redactApiKey(rawMsg);
        console.warn(`[Gemini] Model '${model}' attempt ${attempt + 1} failed:`, safeMsg.slice(0, 120));

        // 1. Quota error (429) -> Fast-fail immediately (do not cycle models)
        if (isQuotaError(err)) {
          console.warn("[Gemini] Quota limit encountered (429). Fast-failing immediately without cycling.");
          throw err;
        }

        // 2. Model unavailable / unsupported (404) -> Move immediately to next model
        if (isModelUnavailableError(err)) {
          break;
        }

        // 3. Transient high-demand (503) -> Exponential backoff up to 3 retries
        if (isTransientServerError(err)) {
          if (attempt < MAX_503_RETRIES) {
            const delayMs = 1000 * Math.pow(2, attempt); // 1s, 2s, 4s
            console.warn(`[Gemini] 503 high demand on '${model}'. Backing off ${delayMs}ms (retry ${attempt + 1}/${MAX_503_RETRIES})...`);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            continue;
          } else {
            console.warn(`[Gemini] Max 503 retries reached on '${model}'. Falling back to next candidate model...`);
            break;
          }
        }

        // Any other client or auth error (400, 403) -> Throw immediately
        throw err;
      }
    }
  }
  throw lastErr;
}

function parseGeminiJson<T = unknown>(rawText: string): T {
  const trimmed = rawText.trim();
  const cleaned = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned) as T;
}

function getFriendlyError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const safe = redactApiKey(raw);

  // Extract nested error message if raw is JSON-encoded
  let nestedMsg = "";
  try {
    const parsed = JSON.parse(safe);
    if (typeof parsed?.error?.message === "string") {
      nestedMsg = parsed.error.message.trim();
    }
  } catch {
    // Not JSON
  }

  if (safe.includes("GEMINI_API_KEY")) {
    return { status: 500, message: safe };
  }

  // 403: Forbidden / Invalid API key
  if (
    safe.includes("API_KEY_INVALID") ||
    safe.includes("PERMISSION_DENIED") ||
    safe.includes("403")
  ) {
    return {
      status: 403,
      message: "Gemini API key was rejected or unauthorized. Please verify your API key in the .env file.",
    };
  }

  // 429: Rate Limit / Quota Exceeded
  if (isQuotaError(err) || safe.includes("RESOURCE_EXHAUSTED") || safe.includes("429")) {
    return {
      status: 429,
      message: "Gemini API quota or rate limit exceeded. Please wait a moment before trying again.",
    };
  }

  // 503: High demand / Unavailable
  if (isTransientServerError(err) || safe.includes("503") || safe.includes("UNAVAILABLE") || safe.includes("high demand")) {
    return {
      status: 503,
      message: "Gemini is temporarily experiencing high demand. Please wait a few moments and try again.",
    };
  }

  // 400: Bad Request / Invalid Argument
  if (safe.includes("400") || safe.includes("INVALID_ARGUMENT")) {
    return {
      status: 400,
      message: nestedMsg || "Invalid request parameters sent to Gemini. Please try again.",
    };
  }

  // 404: Model Not Found
  if (isModelUnavailableError(err)) {
    return {
      status: 404,
      message: nestedMsg || "The requested Gemini model is currently not available for this API key.",
    };
  }

  return {
    status: 500,
    message: nestedMsg || safe || "An internal error occurred while communicating with Gemini.",
  };
}

const analyzeSchema = {
  type: Type.OBJECT,
  properties: {
    productName: {
      type: Type.STRING,
      description: "Product name as shown on the label, or 'Unknown product' if not visible.",
    },
    brand: {
      type: Type.STRING,
      description: "Brand name if visible on the label, otherwise 'Not visible on label'.",
    },
    category: {
      type: Type.STRING,
      enum: ["food", "cosmetic", "other"],
      description: "Product category: food, cosmetic, or other.",
    },
    summary: {
      type: Type.STRING,
      description:
        "Plain-language 2-3 sentence overview in the user's chosen language. If the image is not a product label, state that clearly here.",
    },
    extracted: {
      type: Type.OBJECT,
      properties: {
        ingredients: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "Exact ingredient names as printed on the label in order (keep INS/E numbers). Empty array if none visible.",
        },
        nutrition: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              amount: { type: Type.STRING },
            },
            required: ["name", "amount"],
          },
          description:
            "Nutrition facts rows exactly as printed on the label (name and amount with unit). Empty array if not visible.",
        },
        allergens: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "Allergen declarations printed on the label (e.g. Contains Milk, Wheat). Empty array if none printed.",
        },
        warnings: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "Usage, storage, or safety warnings printed on the label. Empty array if none printed.",
        },
        manufacturer: {
          type: Type.STRING,
          description: "Manufacturer or marketer name as printed, or 'Not visible on label'.",
        },
        servingSize: {
          type: Type.STRING,
          description: "Serving size or reference basis (e.g. 'Per 100g', '30g'), or 'Not visible on label'.",
        },
      },
      required: [
        "ingredients",
        "nutrition",
        "allergens",
        "warnings",
        "manufacturer",
        "servingSize",
      ],
    },
    ingredientInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          purpose: {
            type: Type.STRING,
            description:
              "Short functional role (e.g. Sweetener, Emulsifier, Humectant, Preservative, Surfactant).",
          },
          explanation: {
            type: Type.STRING,
            description:
              "Simple explanation suitable for a school student, in the user's chosen language.",
          },
          concern: {
            type: Type.STRING,
            enum: ["none", "low", "medium", "high"],
          },
        },
        required: ["name", "purpose", "explanation", "concern"],
      },
      description: "4 to 10 key ingredients explained simply in the user's chosen language.",
    },
    nutritionNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Short, plain-language observations about the nutrition profile in the user's chosen language.",
    },
    personalAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ingredient: { type: Type.STRING },
          reason: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ["low", "medium", "high"],
          },
        },
        required: ["ingredient", "reason", "severity"],
      },
      description:
        "Personalized alerts matching the user's avoid list or notes, including synonyms and derived sources. Empty array if none.",
    },
    labelReadability: {
      type: Type.STRING,
      description:
        "Short note in the user's chosen language on how clear or legible the label photo was and whether any parts were cut off or blurry.",
    },
  },
  required: [
    "productName",
    "brand",
    "category",
    "summary",
    "extracted",
    "ingredientInsights",
    "nutritionNotes",
    "personalAlerts",
    "labelReadability",
  ],
};

const compareSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "Short plain-language comparison summary (2-3 sentences) in the user's chosen language.",
    },
    differences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
        },
        required: ["title", "detail"],
      },
      description: "3 to 6 clear key differences between the two products in the user's chosen language.",
    },
  },
  required: ["summary", "differences"],
};

const mealSchema = {
  type: Type.OBJECT,
  properties: {
    dishName: {
      type: Type.STRING,
      description: "Identified name of the dish or meal in the requested language.",
    },
    cookingStyle: {
      type: Type.STRING,
      description: "Culinary style or preparation method (e.g., Pan-fried, Steamed, Deep-fried, Slow-cooked, Stewed, Curried, Salad/Raw).",
    },
    servingSizeDescription: {
      type: Type.STRING,
      description: "Visual estimated portion basis (e.g., 1 medium plate ~300g, 1 bowl with 2 rotis).",
    },
    nutrition: {
      type: Type.OBJECT,
      properties: {
        calories: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.INTEGER },
            max: { type: Type.INTEGER },
            average: { type: Type.INTEGER },
          },
          required: ["min", "max", "average"],
        },
        proteinGrams: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.NUMBER },
            max: { type: Type.NUMBER },
            average: { type: Type.NUMBER },
          },
          required: ["min", "max", "average"],
        },
        carbsGrams: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.NUMBER },
            max: { type: Type.NUMBER },
            average: { type: Type.NUMBER },
          },
          required: ["min", "max", "average"],
        },
        fatGrams: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.NUMBER },
            max: { type: Type.NUMBER },
            average: { type: Type.NUMBER },
          },
          required: ["min", "max", "average"],
        },
        fiberGrams: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.NUMBER },
            max: { type: Type.NUMBER },
            average: { type: Type.NUMBER },
          },
          required: ["min", "max", "average"],
        },
      },
      required: ["calories", "proteinGrams", "carbsGrams", "fatGrams"],
    },
    visibleIngredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of ingredients visually identified in the photo.",
    },
    hiddenIngredientsAssumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Key culinary assumptions regarding hidden oils/ghee, butter, sugars, sodium, or sauces.",
    },
    dietarySuitability: {
      type: Type.OBJECT,
      properties: {
        isVegetarian: { type: Type.BOOLEAN },
        isVegan: { type: Type.BOOLEAN },
        isGlutenFree: { type: Type.BOOLEAN },
        isDairyFree: { type: Type.BOOLEAN },
      },
      required: ["isVegetarian", "isVegan", "isGlutenFree", "isDairyFree"],
    },
    healthScore: {
      type: Type.INTEGER,
      description: "Wholesome balance rating from 1 to 10.",
    },
    healthHighlights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 4 positive nutritional characteristics of this meal.",
    },
    watchOuts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Nutritional cautions (e.g. high sodium, heavy cooking oil, refined carbs).",
    },
    uncertaintyDisclaimer: {
      type: Type.STRING,
      description: "Clear, transparent statement stating these values are visual estimates, not clinical measurements.",
    },
  },
  required: [
    "dishName",
    "cookingStyle",
    "servingSizeDescription",
    "nutrition",
    "visibleIngredients",
    "hiddenIngredientsAssumptions",
    "dietarySuitability",
    "healthScore",
    "healthHighlights",
    "uncertaintyDisclaimer",
  ],
};

const dietPlanSchema = {
  type: Type.OBJECT,
  properties: {
    planTitle: { type: Type.STRING, description: "Personalized title for this 7-day meal plan." },
    overview: { type: Type.STRING, description: "2 to 3 sentences explaining the dietary strategy in simple language." },
    dailyTargetSummary: {
      type: Type.OBJECT,
      properties: {
        targetCalories: { type: Type.INTEGER },
        proteinGrams: { type: Type.INTEGER },
        carbsGrams: { type: Type.INTEGER },
        fatGrams: { type: Type.INTEGER },
      },
      required: ["targetCalories", "proteinGrams", "carbsGrams", "fatGrams"],
    },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          dayName: { type: Type.STRING },
          dailyTip: { type: Type.STRING },
          meals: {
            type: Type.OBJECT,
            properties: {
              breakfast: {
                type: Type.OBJECT,
                properties: {
                  dish: { type: Type.STRING },
                  portion: { type: Type.STRING },
                  estimatedCalories: { type: Type.INTEGER },
                  proteinGrams: { type: Type.NUMBER },
                  alternative: { type: Type.STRING },
                },
                required: ["dish", "portion", "estimatedCalories", "alternative"],
              },
              lunch: {
                type: Type.OBJECT,
                properties: {
                  dish: { type: Type.STRING },
                  portion: { type: Type.STRING },
                  estimatedCalories: { type: Type.INTEGER },
                  proteinGrams: { type: Type.NUMBER },
                  alternative: { type: Type.STRING },
                },
                required: ["dish", "portion", "estimatedCalories", "alternative"],
              },
              snacks: {
                type: Type.OBJECT,
                properties: {
                  dish: { type: Type.STRING },
                  portion: { type: Type.STRING },
                  estimatedCalories: { type: Type.INTEGER },
                  proteinGrams: { type: Type.NUMBER },
                  alternative: { type: Type.STRING },
                },
                required: ["dish", "portion", "estimatedCalories", "alternative"],
              },
              dinner: {
                type: Type.OBJECT,
                properties: {
                  dish: { type: Type.STRING },
                  portion: { type: Type.STRING },
                  estimatedCalories: { type: Type.INTEGER },
                  proteinGrams: { type: Type.NUMBER },
                  alternative: { type: Type.STRING },
                },
                required: ["dish", "portion", "estimatedCalories", "alternative"],
              },
            },
            required: ["breakfast", "lunch", "snacks", "dinner"],
          },
        },
        required: ["dayNumber", "dayName", "meals"],
      },
    },
    groceryList: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["category", "items"],
      },
    },
    generalGuidelines: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    medicalDisclaimer: {
      type: Type.STRING,
      description: "Explicit disclaimer stating this is general lifestyle guidance, not clinical or medical advice.",
    },
  },
  required: [
    "planTitle",
    "overview",
    "dailyTargetSummary",
    "days",
    "groceryList",
    "generalGuidelines",
    "medicalDisclaimer",
  ],
};

// ---------------------------------------------------------------------------
// Diabetes-Friendly Meal Planner
// ---------------------------------------------------------------------------

// Kept deliberately small: Gemini rejects schemas with too many constraint states.
// Field guidance lives in the prompt instead of schema descriptions.
const diabetesMealSchema = {
  type: Type.OBJECT,
  properties: {
    dish: { type: Type.STRING },
    servingSize: { type: Type.STRING },
    carbsGrams: { type: Type.NUMBER },
    calories: { type: Type.NUMBER },
    proteinGrams: { type: Type.NUMBER },
    fatGrams: { type: Type.NUMBER },
    fibreGrams: { type: Type.NUMBER },
    addedSugarGrams: { type: Type.NUMBER },
    addedSugarNote: { type: Type.STRING },
    healthierAlternative: { type: Type.STRING },
    portionTip: { type: Type.STRING },
  },
  required: [
    "dish",
    "servingSize",
    "carbsGrams",
    "calories",
    "proteinGrams",
    "fatGrams",
    "fibreGrams",
    "addedSugarGrams",
    "addedSugarNote",
    "healthierAlternative",
    "portionTip",
  ],
};

const diabetesPlanSchema = {
  type: Type.OBJECT,
  properties: {
    planTitle: { type: Type.STRING },
    overview: { type: Type.STRING },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          dayName: { type: Type.STRING },
          dailyTip: { type: Type.STRING },
          meals: {
            type: Type.OBJECT,
            properties: {
              breakfast: diabetesMealSchema,
              lunch: diabetesMealSchema,
              eveningSnack: diabetesMealSchema,
              dinner: diabetesMealSchema,
            },
            required: ["breakfast", "lunch", "eveningSnack", "dinner"],
          },
        },
        required: ["dayNumber", "dayName", "dailyTip", "meals"],
      },
    },
    generalGuidelines: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["planTitle", "overview", "days", "generalGuidelines"],
};

const DIABETES_TYPE_LABELS: Record<DiabetesPlannerInput["diabetesType"], string> = {
  type1: "Type 1 diabetes",
  type2: "Type 2 diabetes",
  gestational: "Gestational diabetes (currently pregnant)",
  unspecified: "Diabetes (type not specified)",
};

const DIABETES_REGION_HINTS: Record<DiabetesPlannerInput["regionalPreference"], string> = {
  bengali:
    "Bengali: e.g. measured portions of rice or roti, masoor/moong dal, shukto, lau/lauki, potol, shaak, chhanar dalna, and (if non-vegetarian) rui/katla/pabda macher jhol and eggs.",
  north_indian:
    "North Indian: e.g. multigrain or whole-wheat roti, dal, rajma/chana in measured portions, sabzi, raita, paneer, besan chilla, and (if non-vegetarian) eggs and chicken curry.",
  south_indian:
    "South Indian: e.g. idli/dosa in measured portions, millet or ragi dishes, sambar, rasam, poriyal, avial, kootu, and (if non-vegetarian) fish curry and eggs.",
  pan_indian: "Pan-Indian: a mix of familiar dishes from several Indian regions.",
};

function buildDiabetesPrompt(input: DiabetesPlannerInput): string {
  const lang = LANGUAGE_LABELS[input.language] ?? "English";
  const exclusions = Array.from(new Set([...input.allergies, ...input.avoidList]));
  const targets = input.carbTargets;
  const perMealLines = targets?.perMeal
    ? Object.entries(targets.perMeal).map(([slot, g]) => `  - ${slot}: about ${g} g carbohydrate`)
    : [];

  return [
    "You are the LabelLens diabetes-friendly meal planner. You write general, educational meal ideas for adults and families in India.",
    "You are NOT a doctor and this is NOT medical treatment.",
    `Write every text field (dish names, serving sizes, notes, tips, guidelines, titles) in ${lang}. Keep JSON keys in English.`,
    "",
    "PERSON:",
    `- Condition (self-reported): ${DIABETES_TYPE_LABELS[input.diabetesType]}`,
    `- Age: ${input.age}`,
    `- Activity level: ${input.activityLevel}`,
    `- Diet: ${input.dietType === "vegetarian" ? "Vegetarian (no meat, fish or eggs)" : "Non-vegetarian (fish, eggs and meat allowed)"}`,
    `- Regional preference: ${DIABETES_REGION_HINTS[input.regionalPreference]}`,
    `- Daily food budget: about ₹${input.dailyBudgetInr} per person per day. Choose ingredients that fit this budget.`,
    exclusions.length > 0
      ? `- MUST EXCLUDE (allergies or avoided ingredients), including dishes containing them: ${exclusions.join(", ")}`
      : "- Allergies / avoided ingredients: none given",
    "",
    "CARBOHYDRATE TARGETS:",
    targets
      ? [
          "The person entered targets prescribed by their own doctor or dietitian. Respect them exactly as given; do not change them.",
          targets.dailyGrams !== undefined
            ? `- Daily: about ${targets.dailyGrams} g carbohydrate. Keep each day's total estimated carbohydrate within ±10% of this.`
            : "- No daily total was given.",
          ...perMealLines,
          perMealLines.length > 0 ? "Keep each listed meal's estimated carbohydrate close to its target." : "",
        ]
          .filter(Boolean)
          .join("\n")
      : "None were provided. Do NOT invent or state a carbohydrate target or a recommended carbohydrate intake for this person. People with diabetes do not all need the same carbohydrate intake. Just plan balanced, moderate, consistent portions and report your estimates.",
    "",
    "PLAN REQUIREMENTS:",
    "1. Exactly 7 days. Each day has breakfast, lunch, eveningSnack and dinner.",
    "2. Prioritise balanced plates: plenty of non-starchy vegetables, fibre-rich foods, whole grains and millets, pulses and dal, and suitable protein (dal, paneer, curd, eggs, fish, chicken as allowed by the diet).",
    "3. Use familiar Indian foods such as dal, roti, measured portions of rice, vegetables, fish and eggs, appropriate to the region. Vary meals across the week.",
    "4. servingSize: realistic household measures with approximate grams or ml, e.g. '2 medium rotis (~60 g) + 1 katori dal (150 ml)'.",
    "5. For every meal estimate carbsGrams, calories, proteinGrams, fatGrams and fibreGrams for the stated serving, using standard Indian food composition values. Be realistic; do not understate carbohydrates.",
    "6. addedSugarGrams: estimated added (not naturally occurring) sugar in grams; 0 if none is added; -1 only if it truly cannot be estimated. addedSugarNote: a short note such as 'No added sugar'.",
    "7. healthierAlternative: a healthier swap or variation. portionTip: a practical portion suggestion. overview: 2-3 sentences on the plan's approach, with no health claims.",
    "8. Avoid sugary drinks, sweets and refined-flour snacks; if a traditional item is included, keep the portion small and say so.",
    input.diabetesType === "gestational"
      ? "9. The person is pregnant: use pregnancy-safe foods only (no raw or undercooked fish, meat or eggs, no unpasteurised dairy, no alcohol, limit high-mercury fish) and do not suggest calorie restriction or weight loss."
      : "9. Do not suggest fasting, skipping meals or extreme restriction.",
    "",
    "STRICT SAFETY RULES (any violation makes the response unusable):",
    "- Never mention insulin, medicines, tablets, doses or any change to treatment.",
    "- Never claim or imply that a food or meal controls, lowers, reduces, stabilises, regulates, prevents spikes in, reverses or cures blood sugar, blood glucose, HbA1c or diabetes. Describe foods only by their nutritional content (e.g. 'high in fibre', 'whole grain').",
    "- Never describe the plan as medical treatment or a substitute for medical advice.",
    "- All numbers are estimates; do not present them as exact.",
    "- generalGuidelines: 4-6 practical, general eating habits (meal timing consistency, hydration, reading labels, cooking methods). No medical instructions.",
  ].join("\n");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.post("/api/analyze-label", async (req: Request, res: Response) => {
    try {
      const {
        imageBase64,
        mimeType = "image/jpeg",
        language = "en",
        avoidList = [],
        notes = "",
      } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== "string") {
        res.status(400).json({ error: "Missing label image data." });
        return;
      }

      const ai = getGenAIClient();
      const targetLang = LANGUAGE_LABELS[language] ?? "English";
      const avoidItems = Array.isArray(avoidList)
        ? avoidList.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const userNotes = typeof notes === "string" ? notes.trim() : "";

      const prompt = [
        "You are LabelLens, a careful, neutral product label reader and ingredient explainer.",
        `Target language for all interpretations, summaries, purposes, explanations, nutritionNotes, personalAlerts reasons, and labelReadability: ${targetLang}.`,
        "",
        "STRICT RULES:",
        '1. "extracted" MUST contain ONLY text actually printed on the label image. Keep ingredient names exactly as printed (including INS / E numbers like INS 500(ii) or E322). NEVER invent or guess missing label facts. If a field is not visible, use an empty array [] or the exact string "Not visible on label".',
        `2. Everything outside "extracted" (summary, ingredientInsights, nutritionNotes, personalAlerts, labelReadability) MUST be written in ${targetLang}, in clear, everyday language simple enough for a school student.`,
        "3. Cover 4 to 10 of the most important or notable ingredients in ingredientInsights (or fewer if the product has fewer ingredients). Do not exaggerate risks; follow mainstream regulatory consensus (FDA, EFSA, FSSAI, CIR).",
        "4. For cosmetics and skincare products, clearly explain each ingredient's cosmetic function in 'purpose' (e.g., humectant, preservative, emollient, surfactant, antioxidant, pH adjuster) and explain what it does simply.",
        "5. Check the extracted ingredients and allergens against the user's avoid list and personal notes for personalAlerts — INCLUDE synonyms, chemical names, and derived sources (for example: casein, whey, lactose, milk solids -> milk/dairy; arachis oil -> peanut; sodium lauryl sulfate -> sulphate; parfum/linalool -> fragrance; wheat/barley/maida -> gluten). If nothing conflicts, return an empty array [].",
        "6. Never give medical diagnoses or medical advice.",
        "7. If the photo does NOT show a food, cosmetic, or consumer product label (or is completely unreadable), clearly explain that in 'summary', set category to 'other', keep extracted lists empty and strings as 'Not visible on label', and describe the issue in 'labelReadability'.",
        "",
        `User avoid list: ${avoidItems.length > 0 ? avoidItems.join(", ") : "None"}`,
        `User notes: ${userNotes || "None"}`,
      ].join("\n");

      const response = await callWithFallback((model) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: typeof mimeType === "string" ? mimeType : "image/jpeg",
                  data: imageBase64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: analyzeSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
        return;
      }

      const parsed = parseGeminiJson(rawText);
      res.json(parsed);
    } catch (err) {
      console.error("[/api/analyze-label] Error:", redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err)));
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/compare-products", async (req: Request, res: Response) => {
    try {
      const {
        productA,
        productB,
        language = "en",
        avoidList = [],
        notes = "",
      } = req.body ?? {};

      if (!productA || !productB) {
        res.status(400).json({ error: "Two products are required for comparison." });
        return;
      }

      const ai = getGenAIClient();
      const targetLang = LANGUAGE_LABELS[language] ?? "English";
      const avoidItems = Array.isArray(avoidList)
        ? avoidList.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const userNotes = typeof notes === "string" ? notes.trim() : "";

      const prompt = [
        "You are LabelLens comparing two scanned consumer products side-by-side.",
        `Write the entire JSON response ('summary' and each item in 'differences') in ${targetLang}, using simple, friendly, school-student-level language.`,
        "Give an objective 2-3 sentence summary and 3 to 6 concrete key differences covering nutrition, key ingredients, additives, allergens, or formulation differences.",
        "Do not exaggerate risks; follow mainstream regulatory consensus; never give medical diagnoses.",
        avoidItems.length > 0 || userNotes
          ? `Keep the user's preferences in mind when relevant — Avoid list: ${avoidItems.join(", ") || "None"}; Notes: ${userNotes || "None"}.`
          : "",
        "",
        `Product A: ${JSON.stringify(productA)}`,
        `Product B: ${JSON.stringify(productB)}`,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await callWithFallback((model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: compareSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty comparison. Please try again." });
        return;
      }

      const parsed = parseGeminiJson(rawText);
      res.json(parsed);
    } catch (err) {
      console.error("[/api/compare-products] Error:", redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err)));
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/analyze-meal", async (req: Request, res: Response) => {
    try {
      const {
        imageBase64,
        mimeType = "image/jpeg",
        language = "en",
        avoidList = [],
        notes = "",
      } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== "string") {
        res.status(400).json({ error: "Missing meal photo data." });
        return;
      }

      const ai = getGenAIClient();
      const targetLang = LANGUAGE_LABELS[language] ?? "English";
      const avoidItems = Array.isArray(avoidList)
        ? avoidList.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const userNotes = typeof notes === "string" ? notes.trim() : "";

      const prompt = [
        "You are LabelLens AI Meal Checker, an empathetic, evidence-based nutrition expert and culinary analyst.",
        `Write all interpretations, dishName, cookingStyle, servingSizeDescription, healthHighlights, watchOuts, and uncertaintyDisclaimer in ${targetLang}.`,
        "",
        "STRICT GUIDELINES FOR MEAL ANALYSIS:",
        "1. Identify the likely dish name and culinary preparation/cooking style.",
        "2. Visibly inspect the meal image and list all identifiable ingredients (vegetables, proteins, grains, garnishes).",
        "3. Provide realistic estimated ranges for calories and macronutrients (calories, protein, carbohydrates, fats, and dietary fiber). Always provide min, max, and a realistic average.",
        "4. EXPLICITLY explain cooking assumptions in 'hiddenIngredientsAssumptions' — specifically estimating hidden cooking oils/ghee, butter, refined flour/thickener, salt/sodium, and cream/sugars.",
        "5. Evaluate dietary suitability: isVegetarian, isVegan, isGlutenFree, isDairyFree.",
        "6. Provide a wholesome Health Score from 1 to 10 (1 = heavily processed/deep-fried, 10 = exceptionally balanced whole foods).",
        "7. Include 2-4 health highlights and realistic watch-outs (e.g. saturated fat, sodium, blood sugar impact).",
        "8. In 'uncertaintyDisclaimer', explicitly state that nutritional values are AI visual estimates based on typical preparation methods and portion sizes, and are not clinical or laboratory measurements.",
        "9. Never diagnose medical conditions or prescribe clinical treatments.",
        "",
        avoidItems.length > 0 ? `User avoids / allergens to cross-check: ${avoidItems.join(", ")}` : "",
        userNotes ? `User context/notes about this meal: ${userNotes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await callWithFallback((model) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: typeof mimeType === "string" ? mimeType : "image/jpeg",
                  data: imageBase64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: mealSchema,
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty meal analysis. Please try again." });
        return;
      }

      const parsed = parseGeminiJson(rawText);
      res.json(parsed);
    } catch (err) {
      console.error("[/api/analyze-meal] Error:", redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err)));
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/generate-diet-plan", async (req: Request, res: Response) => {
    try {
      const {
        goal = "balanced_eating",
        age = 28,
        activityLevel = "moderate",
        dietType = "vegetarian",
        allergies = [],
        avoidList = [],
        budget = "moderate",
        regionalPreference = "pan_indian",
        targetCalories,
        notes = "",
        language = "en",
      } = req.body ?? {};

      const ai = getGenAIClient();
      const targetLang = LANGUAGE_LABELS[language] ?? "English";
      const allergenItems = Array.isArray(allergies)
        ? allergies.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const avoidItems = Array.isArray(avoidList)
        ? avoidList.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const userNotes = typeof notes === "string" ? notes.trim() : "";

      const prompt = [
        "You are LabelLens AI Diet Planner, an evidence-based nutritionist crafting a personalized, general-purpose 7-day meal plan.",
        `Write the entire plan response in ${targetLang}.`,
        "",
        "USER PROFILE & CONSTRAINTS:",
        `- Primary Goal: ${goal}`,
        `- Age: ${age}`,
        `- Activity Level: ${activityLevel}`,
        `- Diet Preference: ${dietType}`,
        `- Regional/Culinary Focus: ${regionalPreference} (e.g. if Bengali: incorporate authentic staples like dal, bhaat, shukto, macher jhol, poshto, charchari, etc. tailored to diet preference; if North/South Indian: incorporate relevant regional favorites).`,
        `- Budget Tier: ${budget}`,
        targetCalories ? `- Target Daily Calories: ~${targetCalories} kcal` : "- Target Daily Calories: Compute a healthy, realistic calorie target for their goal and activity level.",
        allergenItems.length > 0 ? `- STRICT ALLERGIES (MUST EXCLUDE): ${allergenItems.join(", ")}` : "- Allergies: None",
        avoidItems.length > 0 ? `- User Avoid List (MUST EXCLUDE): ${avoidItems.join(", ")}` : "- Avoid List: None",
        userNotes ? `- Additional Notes / Preferences: ${userNotes}` : "",
        "",
        "REQUIREMENTS:",
        "1. Create a complete, realistic 7-day schedule (Day 1 through Day 7).",
        "2. For each day, include distinct breakfast, lunch, afternoon snacks, and dinner.",
        "3. For every single meal, provide:",
        "   - Dish name",
        "   - Practical portion suggestion (e.g., '2 rotis + 1 katori dal + 1 cup sabzi')",
        "   - Approximate calories and protein",
        "   - A healthy, accessible 'alternative' meal suggestion so the user has flexibility",
        "4. Provide daily tip for lifestyle, hydration, or mindful eating.",
        "5. Compile an organized, practical weekly grocery list categorized by produce, grains, proteins, dairy/pantry.",
        "6. Provide general healthy eating guidelines.",
        "7. MEDICAL DISCLAIMER: Include a clear medical disclaimer in 'medicalDisclaimer' stating this plan is for general educational and lifestyle purposes only and is not medical nutrition therapy or clinical advice.",
      ].join("\n");

      const response = await callWithFallback((model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: dietPlanSchema,
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty diet plan. Please try again." });
        return;
      }

      const parsed = parseGeminiJson(rawText);
      res.json(parsed);
    } catch (err) {
      console.error("[/api/generate-diet-plan] Error:", redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err)));
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/generate-diabetes-plan", async (req: Request, res: Response) => {
    let input: DiabetesPlannerInput;
    try {
      input = sanitizeDiabetesInput(req.body);
    } catch (err) {
      const message = err instanceof DiabetesInputError ? err.message : "Invalid request.";
      res.status(400).json({ error: message, code: "invalid_input" });
      return;
    }

    try {
      const ai = getGenAIClient();
      const prompt = buildDiabetesPrompt(input);

      // One retry if Gemini returns JSON that fails validation or the safety filter.
      const MAX_ATTEMPTS = 2;
      let lastValidationError: unknown = null;
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        const response = await callWithFallback((model) =>
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: diabetesPlanSchema,
              temperature: 0.4,
            },
          })
        );

        const rawText = (response.text ?? "").trim();
        if (!rawText) {
          lastValidationError = new DiabetesPlanValidationError("Gemini returned an empty plan.");
          continue;
        }
        try {
          const plan = validateDiabetesPlan(parseGeminiJson(rawText), input);
          res.json(plan);
          return;
        } catch (err) {
          lastValidationError = err;
          console.warn(
            `[/api/generate-diabetes-plan] Attempt ${attempt} failed validation:`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }

      res.status(502).json({
        error: "The AI returned an incomplete or unsafe plan. Please try again.",
        code: "invalid_ai_response",
        detail: lastValidationError instanceof Error ? lastValidationError.message : undefined,
      });
    } catch (err) {
      console.error(
        "[/api/generate-diabetes-plan] Error:",
        redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err))
      );
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message, code: "ai_error" });
    }
  });

  const isProd = process.env.NODE_ENV === "production" || process.argv.includes("--prod");
  const distDir = path.resolve(__dirname, "dist");

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`LabelLens server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", redactApiKey(err instanceof Error ? err.stack ?? err.message : String(err)));
  process.exit(1);
});
