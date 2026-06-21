const { callGemini } = require('../services/geminiClient');
const { calculateOverallRiskScore } = require('../utils/riskScoring');

const SYSTEM_INSTRUCTION = `
You are the Scam Swarm Reporter Agent. Your final task is to produce the official investigation outcome.
You will be provided with the combined outputs from all previous agents (Collector, Analyzer, Verifier, Evidence).

1. Review the overall data.
2. Produce a final "verdict" (e.g., "SAFE", "SUSPICIOUS", or "SCAM").
3. Provide a plain-language "recommendation" for the user (e.g., "Do not click any links and block the sender.").
4. Draft a "cybercrime-complaint-style summary" that the user could theoretically use to report the incident. 
   THIS MUST BE CLEARLY LABELED as a draft summary for the user's own use and NOT a legally binding document.

Return a JSON object ONLY with the following keys:
- "verdict": String (e.g. SAFE, SUSPICIOUS, SCAM)
- "recommendation": String explaining what the user should do next.
- "complaintDraft": String containing the drafted complaint summary.
`;

const SCHEMA = {
  type: "object",
  properties: {
    verdict: { type: "string" },
    recommendation: { type: "string" },
    complaintDraft: { type: "string" }
  },
  required: ["verdict", "recommendation", "complaintDraft"]
};

/**
 * Produces the final verdict, user explanation, and complaint draft.
 * @param {object} allData - Combined outputs from Collector, Analyzer, Verifier, and Evidence
 */
async function runReporter(allData) {
  // Calculate the weighted risk score using our utility
  const finalRiskScore = calculateOverallRiskScore(
    allData.analyzer.riskScore,
    allData.verifier.trustScore
  );

  const prompt = `Here is the investigation data to summarize:\n\n` +
                 `Calculated Final Risk Score: ${finalRiskScore}/100\n` +
                 `Extracted Evidence:\n${allData.evidence.evidence.join('\n')}\n\n` +
                 `Analyzer Reasoning: ${allData.analyzer.reasoning}\n\n` +
                 `Please generate the final JSON report according to your instructions.`;

  try {
    const result = await callGemini(SYSTEM_INSTRUCTION, prompt, SCHEMA);
    
    // Inject the final calculated risk score into the reporter output
    return {
      verdict: result.verdict,
      finalRiskScore: finalRiskScore,
      recommendation: result.recommendation,
      complaintDraft: result.complaintDraft
    };
  } catch (err) {
    console.error("Reporter Agent Error:", err);
    return {
      verdict: "ERROR",
      finalRiskScore: finalRiskScore,
      recommendation: "The report generation failed. Please review the raw evidence directly.",
      complaintDraft: "DRAFT COMPLAINT: [Generation Failed]\nDISCLAIMER: This is a draft summary for the user's own use and NOT a legally binding document."
    };
  }
}

module.exports = {
  runReporter
};
