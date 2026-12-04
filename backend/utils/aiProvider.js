const { GoogleGenAI } = require("@google/genai");
const { getEnv, getServiceStatus } = require("../config/env");
const { AppError } = require("./errors");
const { checkAndConsumeQuota } = require("./quotaGuard");

let geminiClient = null;
let cachedGeminiKey = null;

const getGeminiClient = () => {
  const { geminiApiKey } = getEnv();
  if (!geminiApiKey) return null;
  if (!geminiClient || cachedGeminiKey !== geminiApiKey) {
    geminiClient = new GoogleGenAI({ apiKey: geminiApiKey });
    cachedGeminiKey = geminiApiKey;
  }
  return geminiClient;
};

const extractJsonText = (rawText) => {
  if (typeof rawText !== "string") {
    throw new AppError(502, "AI returned an empty or non-text response.", "AI_BAD_RESPONSE");
  }
  const stripped = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // Extract first JSON object or array if surrounded by commentary
  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return stripped.slice(firstBrace, lastBrace + 1);
  }
  return stripped;
};

const callGroq = async ({ prompt, systemPrompt, filePart = null, jsonMode = false }) => {
  const { groqApiKey, groqModel, groqVisionModel } = getEnv();
  if (!groqApiKey) {
    throw new AppError(
      503,
      "GROQ_API_KEY is not configured. Add GEMINI_API_KEY or GROQ_API_KEY in backend/.env.",
      "AI_NOT_CONFIGURED"
    );
  }

  let selectedModel = groqModel;
  let userContent = prompt;

  if (filePart?.inlineData) {
    if (!filePart.inlineData.mimeType?.startsWith("image/")) {
      throw new AppError(
        400,
        "Groq document extraction supports JPEG/PNG/WebP images or pasted text. For PDF files, configure GEMINI_API_KEY or paste the document text.",
        "UNSUPPORTED_GROQ_PDF"
      );
    }
    selectedModel = groqVisionModel;
    userContent = [
      { type: "text", text: prompt },
      {
        type: "image_url",
        image_url: {
          url: `data:${filePart.inlineData.mimeType};base64,${filePart.inlineData.data}`,
        },
      },
    ];
  }

  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: userContent });

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${groqApiKey}`,
    },
    body: JSON.stringify({
      model: selectedModel,
      messages,
      temperature: 0.2,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (response.status === 429) {
    throw new AppError(
      429,
      "AI provider rate limit exceeded. Please retry shortly.",
      "AI_RATE_LIMITED"
    );
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError(502, `Groq API error: ${errText}`, "AI_PROVIDER_ERROR");
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
};

const callGemini = async ({ prompt, systemPrompt, filePart = null, jsonMode = false }) => {
  const { geminiModel } = getEnv();
  const client = getGeminiClient();
  if (!client) {
    throw new AppError(
      503,
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in backend/.env to enable Credora Intelligence.",
      "AI_NOT_CONFIGURED"
    );
  }

  try {
    const parts = [];
    if (systemPrompt) {
      parts.push({ text: `System instructions:\n${systemPrompt}\n\n` });
    }
    parts.push({ text: prompt });
    if (filePart) {
      parts.push(filePart);
    }

    const response = await client.models.generateContent({
      model: geminiModel,
      contents: [{ role: "user", parts }],
      ...(jsonMode
        ? { config: { responseMimeType: "application/json" } }
        : {}),
    });

    const textValue =
      typeof response.text === "function" ? response.text() : response.text;

    if (typeof textValue !== "string" || !textValue.trim()) {
      throw new AppError(502, "Gemini returned an empty response.", "AI_BAD_RESPONSE");
    }
    return textValue;
  } catch (err) {
    if (err instanceof AppError) throw err;
    const status = err?.status || err?.statusCode;
    if (status === 429) {
      throw new AppError(
        429,
        "Gemini API rate limit reached. Please wait a moment and try again.",
        "AI_RATE_LIMITED"
      );
    }
    throw new AppError(
      502,
      `AI request failed: ${err.message || "Unknown provider error"}`,
      "AI_PROVIDER_ERROR"
    );
  }
};

const generateAiText = async ({ prompt, systemPrompt = "", filePart = null, jsonMode = false }) => {
  const status = getServiceStatus();
  if (!status.ai.configured) {
    throw new AppError(
      503,
      "Credora Intelligence is not configured. Set GEMINI_API_KEY (or GROQ_API_KEY) in backend/.env.",
      "AI_NOT_CONFIGURED"
    );
  }

  await checkAndConsumeQuota("ai");

  // Use configured provider; fallback to Gemini for PDF uploads when Gemini is available
  if (filePart && status.ai.provider !== "groq") {
    return callGemini({ prompt, systemPrompt, filePart, jsonMode });
  }

  if (status.ai.provider === "groq") {
    if (filePart?.inlineData?.mimeType === "application/pdf" && status.ai.geminiConfigured) {
      return callGemini({ prompt, systemPrompt, filePart, jsonMode });
    }
    return callGroq({ prompt, systemPrompt, filePart, jsonMode });
  }
  return callGemini({ prompt, systemPrompt, jsonMode });
};

const generateAiJson = async ({ prompt, systemPrompt = "", filePart = null, schema }) => {
  const raw = await generateAiText({
    prompt,
    systemPrompt,
    filePart,
    jsonMode: true,
  });

  let parsed;
  try {
    parsed = JSON.parse(extractJsonText(raw));
  } catch {
    throw new AppError(
      502,
      "AI returned malformed JSON output that could not be parsed safely.",
      "AI_MALFORMED_OUTPUT"
    );
  }

  if (schema) {
    const result = schema.safeParse(parsed);
    if (!result.success) {
      throw new AppError(
        502,
        "AI response failed schema validation and was rejected for safety.",
        "AI_SCHEMA_VALIDATION_FAILED",
        result.error.issues
      );
    }
    return result.data;
  }

  return parsed;
};

module.exports = {
  generateAiText,
  generateAiJson,
  extractJsonText,
};
