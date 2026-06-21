// =============================================================================
// Netlify Serverless Function: /api/investigate
// Self-contained — all agent logic, LLM client, and risk scoring inline.
// =============================================================================

// ─── LLM Client ──────────────────────────────────────────────────────────────

const KNOWN_SAFE_DOMAINS = [
  'google.com', 'microsoft.com', 'apple.com', 'github.com',
  'stackoverflow.com', 'wikipedia.org', 'reddit.com', 'youtube.com',
  'facebook.com', 'twitter.com', 'linkedin.com', 'instagram.com',
  'amazon.com', 'netflix.com', 'spotify.com', 'paypal.com', 'ebay.com',
  'walmart.com', 'target.com', 'bestbuy.com', 'bankofamerica.com',
  'chase.com', 'wellsfargo.com', 'citibank.com', 'hsbc.com', 'barclays.com',
  'sbi.co.in', 'hdfcbank.com', 'icicibank.com', 'axisbank.com', 'kotak.com',
  'paytm.com', 'phonepe.com', 'razorpay.com', 'uber.com', 'airbnb.com',
  'booking.com', 'tripadvisor.com', 'amazonaws.com', 'cloudflare.com',
  'adobe.com', 'zoom.us', 'slack.com', 'notion.so', 'figma.com',
  'medium.com', 'substack.com', 'wordpress.com', 'shopify.com',
  'stripe.com', 'square.com', 'venmo.com', 'zelle.com',
  'visualstudio.com', 'code.visualstudio.com',
  'npmjs.com', 'nodejs.org', 'python.org', 'rust-lang.org',
  '.gov', '.edu', '.org', '.mil'
];

function getMockResponse(systemInstruction, prompt) {
  const urlRegex   = /(https?:\/\/[^\s]+)/g;
  const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi;
  const urls   = prompt.match(urlRegex)   || [];
  const emails = prompt.match(emailRegex) || [];
  const fakeUrl = urls[0] || 'http://unknown-domain.com';

  const isSafeDomain = KNOWN_SAFE_DOMAINS.some(d => fakeUrl.includes(d));

  let domain = '';
  try {
    const urlObj = new URL(fakeUrl.startsWith('http') ? fakeUrl : `http://${fakeUrl}`);
    domain = urlObj.hostname;
  } catch (_) { domain = fakeUrl; }

  const subdomainCount = domain.split('.').length - 2;
  const hasSuspiciousTLD = ['.top', '.xyz', '.tk', '.ml', '.ga', '.cf', '.gq'].some(tld => domain.endsWith(tld));
  const looksLikeTyposquat = /[0-9]{2,}/.test(domain.replace(/^www\./, '')) || /-/.test(domain.split('.')[0]);
  const isStructurallySuspicious = subdomainCount > 2 || hasSuspiciousTLD || looksLikeTyposquat;

  const p = prompt.toLowerCase();
  const hasOtpRequest   = p.includes('otp') || p.includes('one time password');
  const hasPasswordReq  = p.includes('password') || p.includes(' pin ') || p.includes('send pin');
  const hasMoneyReq     = p.includes('pay now') || p.includes('send money') || p.includes('transfer immediately');
  const hasScamLanguage = p.includes('you have won') || p.includes('claim your prize') || p.includes('lottery');
  const hasThreats      = (p.includes('arrest') || p.includes('legal action')) && hasMoneyReq;
  const scamCount = [hasOtpRequest, hasPasswordReq, hasMoneyReq, hasScamLanguage, hasThreats].filter(Boolean).length;

  if (systemInstruction.includes('Collector Agent')) {
    return {
      phone:   prompt.match(/\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || [],
      upi:     prompt.match(/[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}/g) || [],
      url:     urls,
      email:   emails,
      bankRef: []
    };
  }

  if (systemInstruction.includes('Analyzer Agent')) {
    if (isSafeDomain) return { riskScore: 5, flaggedPatterns: [], reasoning: 'Known legitimate domain.' };
    if (scamCount >= 2) return {
      riskScore: 85,
      flaggedPatterns: [hasOtpRequest?'Requests OTP':null, hasPasswordReq?'Requests credentials':null, hasMoneyReq?'Demands payment':null, hasScamLanguage?'Lottery scam':null, hasThreats?'Threats+payment':null].filter(Boolean),
      reasoning: 'Multiple scam indicators detected.'
    };
    if (scamCount === 1 || isStructurallySuspicious) return {
      riskScore: 45,
      flaggedPatterns: [hasOtpRequest?'OTP request':null, hasPasswordReq?'Credential request':null, hasMoneyReq?'Payment request':null, isStructurallySuspicious?'Suspicious URL':null].filter(Boolean),
      reasoning: 'Some suspicious patterns found.'
    };
    return { riskScore: 15, flaggedPatterns: [], reasoning: 'No significant scam indicators.' };
  }

  if (systemInstruction.includes('Verifier Agent')) {
    if (isSafeDomain) return { domain: fakeUrl, trustScore: 95, indicators: ['Green flag: Known legitimate domain'] };
    if (isStructurallySuspicious) return {
      domain: fakeUrl, trustScore: 20,
      indicators: ['Red flag: Suspicious domain structure', hasSuspiciousTLD?'Red flag: Suspicious TLD':null, looksLikeTyposquat?'Red flag: Typosquatting':null].filter(Boolean)
    };
    return { domain: fakeUrl, trustScore: 75, indicators: ['Green flag: Standard URL structure'] };
  }

  if (systemInstruction.includes('Reporter Agent')) {
    const riskScore = parseInt(prompt.match(/(?:Calculated )?Final Risk Score:\s*(\d+)/)?.[1] || '50', 10);
    if (riskScore <= 25) return { verdict: 'SAFE', recommendation: 'This content appears legitimate.', complaintDraft: `Content (${fakeUrl}) appears safe.` };
    if (riskScore <= 55) return { verdict: 'SUSPICIOUS', recommendation: 'Exercise caution.', complaintDraft: `Content (${fakeUrl}) showed some suspicious patterns.` };
    return { verdict: 'SCAM', recommendation: 'Do not click any links. Block the sender.', complaintDraft: `Suspicious message directing to: ${fakeUrl}.` };
  }

  return {};
}

function parseJSON(text) {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim());
  } catch (_) { return null; }
}

async function callOpenRouter(apiKey, systemInstruction, prompt) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type':  'application/json',
      'HTTP-Referer':  'https://scam-swarm.netlify.app',
      'X-Title':       'Scam Swarm AI'
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user',   content: prompt }
      ],
      temperature: 0.2
    })
  });
  if (!response.ok) {
    const txt = await response.text();
    throw new Error(`OpenRouter ${response.status}: ${txt.substring(0, 300)}`);
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function callGemini(apiKey, systemInstruction, prompt, schema = null) {
  if (!apiKey) {
    return getMockResponse(systemInstruction, prompt);
  }
  try {
    const jsonHint = schema ? '\n\nIMPORTANT: Respond with ONLY valid JSON, no markdown fences, no extra text.' : '';
    const txt = await callOpenRouter(apiKey, systemInstruction, prompt + jsonHint);
    if (schema) {
      const parsed = parseJSON(txt);
      if (parsed) return parsed;
      return getMockResponse(systemInstruction, prompt);
    }
    return txt;
  } catch (err) {
    console.error('OpenRouter error, using mock:', err.message);
    return getMockResponse(systemInstruction, prompt);
  }
}

// ─── Agent System Instructions ───────────────────────────────────────────────

const COLLECTOR_SYSTEM = `
You are the Scam Swarm Collector Agent. Extract structured entities from text.
Return a JSON object ONLY with these keys:
- "phone": Array of strings (phone numbers)
- "upi": Array of strings (UPI handles)
- "url": Array of strings (URLs/domains)
- "email": Array of strings (emails)
- "bankRef": Array of strings (bank refs/payment details)
If none found, return empty arrays.`;

const ANALYZER_SYSTEM = `
You are the Scam Swarm Analyzer Agent. Analyze text for scam indicators.
IMPORTANT: Do NOT flag content as suspicious just because it mentions banks or urgency.
Only flag clear scam indicators: OTP requests + urgency, threats + payment demands, fake lottery, credential phishing.
If content looks like normal business/bank communication, score LOW (0-20).
Only score HIGH (70-100) with MULTIPLE clear scam indicators.
Return JSON ONLY:
- "riskScore": integer 0-100
- "flaggedPatterns": Array of strings
- "reasoning": Brief explanation string`;

const VERIFIER_SYSTEM = `
You are the Scam Swarm Verifier Agent. Check URL structure for suspicious patterns.
IMPORTANT: Most URLs are legitimate. Only flag CLEAR structural red flags:
typosquatting, excessive subdomains, suspicious TLDs with brand keywords, IP-based login pages.
Normal URLs from any domain get HIGH trust (70-100). Only LOW (0-30) for clear red flags.
Return JSON ONLY:
- "domain": string
- "trustScore": integer 0-100
- "indicators": Array of strings (prefix each with "Red flag:" or "Green flag:")`;

const REPORTER_SYSTEM = `
You are the Scam Swarm Reporter Agent. Produce the final investigation outcome.
Review the combined data and produce:
Return JSON ONLY:
- "verdict": "SAFE" or "SUSPICIOUS" or "SCAM"
- "recommendation": string
- "complaintDraft": string (draft cybercrime complaint summary, clearly labeled as draft)`;

// ─── Agent Runners ───────────────────────────────────────────────────────────

async function runCollector(apiKey, rawText) {
  const phoneRegex = /\+?\d[\d\s\-\(\)]{8,15}\d/g;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const urlRegex   = /https?:\/\/[^\s]+|www\.[^\s]+/g;

  const phones = rawText.match(phoneRegex) || [];
  const emails = rawText.match(emailRegex) || [];
  const urls   = rawText.match(urlRegex)   || [];

  let geminiOutput = { phone: [], upi: [], url: [], email: [], bankRef: [] };
  try {
    geminiOutput = await callGemini(apiKey, COLLECTOR_SYSTEM, rawText, true);
  } catch (_) {}

  return {
    phone:   [...new Set([...phones, ...(geminiOutput.phone || [])])],
    upi:     geminiOutput.upi || [],
    url:     [...new Set([...urls, ...(geminiOutput.url || [])])],
    email:   [...new Set([...emails, ...(geminiOutput.email || [])])],
    bankRef: geminiOutput.bankRef || [],
    rawText
  };
}

async function runAnalyzer(apiKey, collectorOutput) {
  const prompt = `Analyze this data:\nRaw Text: ${collectorOutput.rawText}\nURLs: ${collectorOutput.url.join(', ')}\nPhones: ${collectorOutput.phone.join(', ')}\nEmails: ${collectorOutput.email.join(', ')}\nBank Refs: ${collectorOutput.bankRef.join(', ')}\n\nProvide JSON analysis.`;
  try {
    return await callGemini(apiKey, ANALYZER_SYSTEM, prompt, true);
  } catch (_) {
    return { riskScore: 30, flaggedPatterns: ['Analysis error'], reasoning: 'Manual review recommended.' };
  }
}

async function runVerifier(apiKey, collectorOutput) {
  if (!collectorOutput.url || collectorOutput.url.length === 0) {
    return { domain: 'None', trustScore: 100, indicators: ['No URLs found.'] };
  }
  const prompt = `Analyze these URLs heuristically:\n${collectorOutput.url.join('\n')}`;
  try {
    return await callGemini(apiKey, VERIFIER_SYSTEM, prompt, true);
  } catch (_) {
    return { domain: collectorOutput.url[0], trustScore: 60, indicators: ['Verification error.'] };
  }
}

function runEvidence(collectorOutput, analyzerOutput, verifierOutput, timeline) {
  const evidenceList = [];
  if (collectorOutput.phone?.length)   evidenceList.push(`Phone Numbers: ${collectorOutput.phone.join(', ')}`);
  if (collectorOutput.url?.length)     evidenceList.push(`Extracted URLs: ${collectorOutput.url.join(', ')}`);
  if (collectorOutput.email?.length)   evidenceList.push(`Extracted Emails: ${collectorOutput.email.join(', ')}`);
  if (collectorOutput.bankRef?.length) evidenceList.push(`Bank/Payment Info: ${collectorOutput.bankRef.join(', ')}`);
  if (analyzerOutput.flaggedPatterns?.length) evidenceList.push(`Flagged Patterns: ${analyzerOutput.flaggedPatterns.join(' | ')}`);
  if (verifierOutput.indicators?.length && verifierOutput.domain !== 'None') {
    evidenceList.push(`Verifier (${verifierOutput.domain}): ${verifierOutput.indicators.join(' | ')}`);
  }
  timeline.push({ time: new Date().toISOString(), agent: 'Evidence Agent', finding: 'Evidence compiled.' });
  return { evidence: evidenceList, timeline };
}

function calculateOverallRiskScore(analyzerRiskScore, verifierTrustScore) {
  if (verifierTrustScore == null) return analyzerRiskScore;
  const verifierRisk = 100 - verifierTrustScore;
  let score = (analyzerRiskScore * 0.6) + (verifierRisk * 0.4);
  if (verifierRisk >= 90) score = Math.max(score, 85);
  return Math.round(score);
}

async function runReporter(apiKey, allData) {
  const finalRiskScore = calculateOverallRiskScore(allData.analyzer.riskScore, allData.verifier.trustScore);
  const prompt = `Investigation data:\nFinal Risk Score: ${finalRiskScore}/100\nEvidence:\n${allData.evidence.evidence.join('\n')}\nAnalyzer Reasoning: ${allData.analyzer.reasoning}\n\nGenerate final JSON report.`;
  try {
    const result = await callGemini(apiKey, REPORTER_SYSTEM, prompt, true);
    return { verdict: result.verdict, finalRiskScore, recommendation: result.recommendation, complaintDraft: result.complaintDraft };
  } catch (_) {
    return { verdict: 'ERROR', finalRiskScore, recommendation: 'Report generation failed.', complaintDraft: 'Generation failed.' };
  }
}

// ─── Netlify Function Handler ────────────────────────────────────────────────

exports.handler = async function(event) {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const rawText = body.text || body.url || '';

    if (!rawText) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'No input provided.' }) };
    }

    const apiKey = process.env.OPENROUTER_API_KEY || '';
    const caseId = `SCAM-${Math.floor(1000 + Math.random() * 9000)}`;
    const timeline = [];

    // 1. Collector
    const collectorOutput = await runCollector(apiKey, rawText);
    timeline.push({ time: new Date().toISOString(), agent: 'Collector Agent', finding: `Extracted ${collectorOutput.phone.length} phones, ${collectorOutput.url.length} URLs.` });

    // 2. Analyzer
    const analyzerOutput = await runAnalyzer(apiKey, collectorOutput);
    timeline.push({ time: new Date().toISOString(), agent: 'Analyzer Agent', finding: `Risk Score: ${analyzerOutput.riskScore}. ${analyzerOutput.flaggedPatterns.length} patterns flagged.` });

    // 3. Verifier
    const verifierOutput = await runVerifier(apiKey, collectorOutput);
    timeline.push({ time: new Date().toISOString(), agent: 'Verifier Agent', finding: `Trust Score: ${verifierOutput.trustScore}.` });

    // 4. Evidence
    const evidenceOutput = runEvidence(collectorOutput, analyzerOutput, verifierOutput, timeline);

    // 5. Reporter
    const allData = { collector: collectorOutput, analyzer: analyzerOutput, verifier: verifierOutput, evidence: evidenceOutput };
    const reporterOutput = await runReporter(apiKey, allData);
    allData.reporter = reporterOutput;
    timeline.push({ time: new Date().toISOString(), agent: 'Reporter Agent', finding: `Verdict: ${reporterOutput.verdict}` });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ caseId, finalReport: allData })
    };

  } catch (error) {
    console.error('Investigation error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || 'Internal server error' })
    };
  }
};
