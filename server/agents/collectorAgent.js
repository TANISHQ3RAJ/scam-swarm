const { callGemini } = require('../services/geminiClient');

const SYSTEM_INSTRUCTION = `
You are the Scam Swarm Collector Agent. Your job is to extract structured entities from text.
The user will provide text that may be from a scam message, email, or website.
You must return a JSON object ONLY, containing the following keys:
- "phone": Array of strings (phone numbers found)
- "upi": Array of strings (UPI handles found)
- "url": Array of strings (URLs or domains found)
- "email": Array of strings (Email addresses found)
- "bankRef": Array of strings (Bank account numbers, references, or payment details)

If you find none for a category, return an empty array for that key. Do not make up entities.
Extract what is explicitly written or heavily implied.
`;

const SCHEMA = {
  type: "object",
  properties: {
    phone: { type: "array", items: { type: "string" } },
    upi: { type: "array", items: { type: "string" } },
    url: { type: "array", items: { type: "string" } },
    email: { type: "array", items: { type: "string" } },
    bankRef: { type: "array", items: { type: "string" } }
  },
  required: ["phone", "upi", "url", "email", "bankRef"]
};

/**
 * Parses raw text, applies regex to find entities, and uses Gemini to catch anything missed.
 * @param {string} rawText 
 */
async function runCollector(rawText) {
  // We will pass the text to Gemini to let it handle complex extraction.
  // We could do regex first, but Gemini is excellent at structured extraction.
  // For the sake of the requirements, we'll do a quick regex pass and merge it.

  const phoneRegex = /\+?\d[\d\s\-\(\)]{8,15}\d/g;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const upiRegex = /[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}/g; // Basic UPI regex (also catches emails, so we must deduplicate)
  const urlRegex = /https?:\/\/[^\s]+|www\.[^\s]+/g;

  const phones = rawText.match(phoneRegex) || [];
  const emails = rawText.match(emailRegex) || [];
  const urls = rawText.match(urlRegex) || [];
  const upisRaw = rawText.match(upiRegex) || [];
  
  // Filter out emails from UPIs roughly
  const upis = upisRaw.filter(u => !emails.includes(u));

  // Now call Gemini to do a smarter pass
  let geminiOutput = { phone: [], upi: [], url: [], email: [], bankRef: [] };
  try {
    geminiOutput = await callGemini(SYSTEM_INSTRUCTION, rawText, SCHEMA);
  } catch (err) {
    console.error("Collector Agent Gemini call failed, falling back to regex only.", err);
  }

  // Merge and deduplicate
  const result = {
    phone: [...new Set([...phones, ...(geminiOutput.phone || [])])],
    upi: [...new Set([...upis, ...(geminiOutput.upi || [])])],
    url: [...new Set([...urls, ...(geminiOutput.url || [])])],
    email: [...new Set([...emails, ...(geminiOutput.email || [])])],
    bankRef: geminiOutput.bankRef || [],
    rawText: rawText // Pass the raw text along for the next agent
  };

  return result;
}

module.exports = {
  runCollector
};
