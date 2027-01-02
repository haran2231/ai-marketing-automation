import Anthropic from "@anthropic-ai/sdk";

const ALLOWED_TYPES = ["welcome", "cart_reminder", "thank_you"];

const getClient = () => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is missing in server/.env");
  }
  return new Anthropic({ apiKey });
};

const TYPE_INSTRUCTIONS = {
  welcome:
    "Welcome a new customer to LittleKite Kids Store and invite them to explore.",
  cart_reminder:
    "Gently remind the customer about the items waiting in their cart.",
  thank_you:
    "Thank the customer for their recent order and express appreciation.",
};

// Strips ```json ... ``` fences if the model ever wraps the JSON
const parseStrictJson = (rawText) => {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = JSON.parse(cleaned);

  for (const field of ["subject", "headline", "body", "ctaText"]) {
    if (typeof parsed[field] !== "string" || !parsed[field].trim()) {
      throw new Error(`Claude response missing valid "${field}" field`);
    }
  }

  return {
    subject: parsed.subject.trim(),
    headline: parsed.headline.trim(),
    body: parsed.body.trim(),
    ctaText: parsed.ctaText.trim(),
  };
};

export const generateEmailCopy = async ({
  emailType,
  userName = "there",
  products = [],
}) => {
  if (!ALLOWED_TYPES.includes(emailType)) {
    throw new Error(
      `Unsupported emailType "${emailType}". Use: ${ALLOWED_TYPES.join(", ")}`,
    );
  }

  const productContext = products.length
    ? products
        .map(
          (p) =>
            `- ${p.name} (₹${Number(p.price || 0).toLocaleString("en-IN")})`,
        )
        .join("\n")
    : "No specific products attached.";

  const systemPrompt = `
You are an email copywriter for LittleKite Kids Store (an e-commerce kids' clothing store in India).
Strict rules:
1. Return ONLY a valid JSON object with exact keys: "subject", "headline", "body", "ctaText".
2. Do NOT wrap the JSON in markdown fences or add extra commentary.
3. NEVER invent prices, coupon codes, percentages, or discount offers.
4. Only mention product names and prices that appear in the provided product list.
5. Keep the tone warm, concise, and family-friendly.
`.trim();

  const userPrompt = `
Email type: ${emailType}
Goal: ${TYPE_INSTRUCTIONS[emailType]}
Customer name: ${userName}
Products from DB:
${productContext}

Generate the email copy JSON now.
`.trim();

  const client = getClient();
  const response = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
    max_tokens: 700,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlock = response.content?.find((block) => block.type === "text");
  if (!textBlock?.text) {
    throw new Error("Claude returned an empty response");
  }

  return parseStrictJson(textBlock.text);
};
