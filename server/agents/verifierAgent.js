const { callGemini } = require('../services/geminiClient');

const SYSTEM_INSTRUCTION = `
You are the Scam Swarm Verifier Agent. Your task is to check a given URL or domain structure for suspicious patterns.
Since you don't have real-time WHOIS access, you must use heuristic reasoning based on domain structure and known scam patterns.

IMPORTANT: Most URLs on the internet are legitimate. Do NOT flag a URL as suspicious just because it's unfamiliar or doesn't belong to a tech giant. Only flag URLs that show CLEAR structural red flags.

Look for these actual red flags:
1. Typosquatting (e.g., faceb00k.com, paypa1.com, g00gle.com)
2. Excessive subdomains (e.g., secure.update.banking-alert.com)
3. Suspicious or cheap TLDs combined with brand keywords (e.g., google-verify.top, microsoft-support.xyz)
4. Brand impersonation keywords in the path or subdomain (e.g., mybank.com-verify.info)
5. Very long random subdomain strings (e.g., a8s7d9f.update.secure-login.badsite.tk)
6. Use of IP addresses instead of domain names for login pages

DO NOT flag these as suspicious:
- Normal URLs from any domain (github.com, wikipedia.org, reddit.com, etc.)
- URLs with normal subdomains (blog.example.com, mail.example.com)
- URLs with common legitimate TLDs (.com, .org, .net, .edu, .gov, .io, .co, .in, etc.)
- URLs from any legitimate service or business

If a URL appears legitimate, give it a HIGH trust score (70-100).
Only give LOW trust scores (0-30) if there are CLEAR structural red flags.

Return a JSON object ONLY with the following keys:
- "domain": The domain you analyzed.
- "trustScore": integer from 0 to 100 representing how trustworthy the domain is (100 = completely trustworthy, 0 = definitely malicious/scam). Most legitimate domains should score 70+.
- "indicators": Array of strings explaining the structural red flags OR green flags found. Clearly label each as "Red flag" or "Green flag".

Note: These are heuristic estimates, not verified WHOIS lookups.
`;

const SCHEMA = {
  type: "object",
  properties: {
    domain: { type: "string" },
    trustScore: { type: "integer" },
    indicators: { type: "array", items: { type: "string" } }
  },
  required: ["domain", "trustScore", "indicators"]
};

/**
 * Checks URLs extracted by the collector.
 * @param {object} collectorOutput 
 */
async function runVerifier(collectorOutput) {
  const urls = collectorOutput.url;
  
  if (!urls || urls.length === 0) {
    return {
      domain: "None",
      trustScore: 100, // Safe if no URL is present
      indicators: ["No URLs found in the provided content."]
    };
  }

  // To keep the pipeline simple, we analyze the first URL, or combine them.
  // We'll analyze all of them together in one prompt.
  const prompt = `Please analyze these URLs heuristically for scam patterns: \n${urls.join('\n')}`;

  try {
    const result = await callGemini(SYSTEM_INSTRUCTION, prompt, SCHEMA);
    return result;
  } catch (err) {
    console.error("Verifier Agent Error:", err);
    // Default to moderate trust - don't assume scam on error
    return {
      domain: urls[0],
      trustScore: 60,
      indicators: ["Verification could not be completed - manual review recommended.", "Heuristic estimate, not a verified WHOIS lookup."]
    };
  }
}

module.exports = {
  runVerifier
};
