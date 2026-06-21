const { callGemini } = require('../services/geminiClient');

const SYSTEM_INSTRUCTION = `
You are the Scam Swarm Analyzer Agent. Your task is to analyze the extracted text from a potential scam message or website.
You must carefully distinguish between legitimate communications and actual scams.

IMPORTANT: Do NOT flag content as suspicious just because it mentions banks, urgency, or security topics. Legitimate banks, services, and organizations routinely send messages about account updates, security alerts, and notifications. Only flag content that shows CLEAR scam indicators.

Look for the following COMBINED scam indicators:
1. Urgency language paired with requests for sensitive information (e.g., "Act now or your account will be blocked" combined with "send your OTP/password")
2. Threat language combined with demands for money or personal data (e.g., "Arrest warrant issued" combined with "pay immediately")
3. Fake reward/lottery patterns (e.g., "You have won $10,000" - but note: legitimate promotions exist too)
4. Suspicious requests like asking for OTPs, PINs, passwords, or full card numbers via message
5. Impersonation with suspicious links (e.g., pretending to be a bank but sending a non-official domain)
6. Poor grammar/formatting in official-looking messages
7. Requests to download unknown apps or click shortened/suspicious URLs

If the content looks like a NORMAL business communication, bank notification, or legitimate service message, score it LOW (0-20).
Only score HIGH (70-100) if there are MULTIPLE clear scam indicators combined together.

Return a JSON object ONLY with the following keys:
- "riskScore": integer from 0 to 100 representing how likely this is a scam (100 = definitely a scam). Low scores (0-30) for legitimate content, medium (31-60) for slightly suspicious, high (61-100) for likely scams.
- "flaggedPatterns": Array of strings describing the specific scam patterns found. Keep these concise (e.g. "Urgency language detected"). If no scam patterns found, return an empty array.
- "reasoning": A brief string (2-3 sentences) explaining why you gave this score based on the patterns.
`;

const SCHEMA = {
  type: "object",
  properties: {
    riskScore: { type: "integer" },
    flaggedPatterns: { type: "array", items: { type: "string" } },
    reasoning: { type: "string" }
  },
  required: ["riskScore", "flaggedPatterns", "reasoning"]
};

/**
 * Analyzes the collector output and returns a risk score and reasoning.
 * @param {object} collectorOutput 
 */
async function runAnalyzer(collectorOutput) {
  const prompt = `Please analyze the following data extracted from a message/image:\n\n` + 
                 `Raw Text: ${collectorOutput.rawText}\n` +
                 `Extracted URLs: ${collectorOutput.url.join(', ')}\n` +
                 `Extracted Phones: ${collectorOutput.phone.join(', ')}\n` +
                 `Extracted Emails: ${collectorOutput.email.join(', ')}\n` +
                 `Extracted Bank/Payment Refs: ${collectorOutput.bankRef.join(', ')}\n\n` +
                 `Provide the JSON analysis.`;

  try {
    const result = await callGemini(SYSTEM_INSTRUCTION, prompt, SCHEMA);
    return result;
  } catch (err) {
    console.error("Analyzer Agent Error:", err);
    // Return a neutral fallback - don't assume scam on error
    return {
      riskScore: 30,
      flaggedPatterns: ["Analysis could not be completed - please review manually."],
      reasoning: "The AI analyzer encountered an error processing the text. Manual review recommended."
    };
  }
}

module.exports = {
  runAnalyzer
};
