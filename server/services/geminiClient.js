// =============================================================================
// LLM Client – supports OpenRouter (primary) with smart mock fallback
// All agents call callGemini(); this file routes it to the right backend.
// =============================================================================

// Node 18+ has built-in global fetch — no import needed.
const fetch = globalThis.fetch;

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const GEMINI_API_KEY     = process.env.GEMINI_API_KEY     || '';

// Decide mode once at startup
let clientMode = 'mock';
if (OPENROUTER_API_KEY && OPENROUTER_API_KEY !== 'YOUR_OPENROUTER_API_KEY') {
  clientMode = 'openrouter';
  console.log('🔗 Using OpenRouter API for LLM calls.');
} else if (GEMINI_API_KEY && GEMINI_API_KEY !== 'your_gemini_api_key_here') {
  clientMode = 'gemini';
  console.log('🔗 Using Google Gemini API for LLM calls.');
} else {
  console.warn('⚠️  No valid API key found – running in MOCK mode.');
}

// =============================================================================
// MOCK FALLBACK  (only used when no API key is available or API call fails)
// =============================================================================
function getMockResponse(systemInstruction, prompt) {
  console.log(`[MOCK] Prompt: ${prompt.substring(0, 60)}...`);

  const urlRegex   = /(https?:\/\/[^\s]+)/g;
  const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi;
  const urls   = prompt.match(urlRegex)   || [];
  const emails = prompt.match(emailRegex) || [];
  const fakeUrl = urls[0] || 'http://unknown-domain.com';

  // ---- Safe-domain detection (broad list) ---------------------------------
  const knownSafeDomains = [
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

  let isSafeDomain = knownSafeDomains.some(d => fakeUrl.includes(d));

  // ---- Structural suspicion check -----------------------------------------
  let urlObj, domain = '';
  try {
    urlObj = new URL(fakeUrl.startsWith('http') ? fakeUrl : `http://${fakeUrl}`);
    domain = urlObj.hostname;
  } catch (_) { domain = fakeUrl; }

  const subdomainCount       = domain.split('.').length - 2;
  const hasSuspiciousTLD     = ['.top', '.xyz', '.tk', '.ml', '.ga', '.cf', '.gq'].some(tld => domain.endsWith(tld));
  const looksLikeTyposquat   = /[0-9]{2,}/.test(domain.replace(/^www\./, '')) || /-/.test(domain.split('.')[0]);
  const isStructurallySuspicious = subdomainCount > 2 || hasSuspiciousTLD || looksLikeTyposquat;

  // ---- Scam-language indicators -------------------------------------------
  const p = prompt.toLowerCase();
  const hasOtpRequest    = p.includes('otp') || p.includes('one time password');
  const hasPasswordReq   = p.includes('password') || p.includes(' pin ') || p.includes('send pin');
  const hasMoneyReq      = p.includes('pay now') || p.includes('send money') || p.includes('transfer immediately');
  const hasScamLanguage  = p.includes('you have won') || p.includes('claim your prize') || p.includes('lottery');
  const hasThreats       = (p.includes('arrest') || p.includes('legal action')) && hasMoneyReq;
  const scamCount = [hasOtpRequest, hasPasswordReq, hasMoneyReq, hasScamLanguage, hasThreats].filter(Boolean).length;

  // ==========================================================================
  // Collector Agent
  // ==========================================================================
  if (systemInstruction.includes('Collector Agent')) {
    return {
      phone:   prompt.match(/\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || [],
      upi:     prompt.match(/[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}/g) || [],
      url:     urls.length ? urls : [],
      email:   emails,
      bankRef: []
    };
  }

  // ==========================================================================
  // Analyzer Agent
  // ==========================================================================
  if (systemInstruction.includes('Analyzer Agent')) {
    if (isSafeDomain) {
      return {
        riskScore: 5,
        flaggedPatterns: [],
        reasoning: 'Known legitimate domain detected. Content appears to be from a verified source.'
      };
    }
    if (scamCount >= 2) {
      return {
        riskScore: 85,
        flaggedPatterns: [
          hasOtpRequest   ? 'Requests OTP/password'             : null,
          hasPasswordReq  ? 'Requests sensitive credentials'    : null,
          hasMoneyReq     ? 'Demands immediate payment'         : null,
          hasScamLanguage ? 'Lottery/reward scam pattern'       : null,
          hasThreats      ? 'Threats combined with payment'     : null
        ].filter(Boolean),
        reasoning: 'Multiple scam indicators detected. This message shows classic fraud patterns.'
      };
    }
    if (scamCount === 1 || isStructurallySuspicious) {
      return {
        riskScore: 45,
        flaggedPatterns: [
          hasOtpRequest          ? 'Requests OTP'               : null,
          hasPasswordReq         ? 'Requests credentials'       : null,
          hasMoneyReq            ? 'Requests payment'           : null,
          isStructurallySuspicious ? 'Suspicious URL structure' : null
        ].filter(Boolean),
        reasoning: 'Some suspicious patterns detected but not definitively a scam. Exercise caution.'
      };
    }
    return {
      riskScore: 15,
      flaggedPatterns: [],
      reasoning: 'No significant scam indicators found. Content appears legitimate.'
    };
  }

  // ==========================================================================
  // Verifier Agent
  // ==========================================================================
  if (systemInstruction.includes('Verifier Agent')) {
    if (isSafeDomain) {
      return {
        domain: fakeUrl,
        trustScore: 95,
        indicators: ['Green flag: Known legitimate domain', 'Green flag: Valid URL structure']
      };
    }
    if (isStructurallySuspicious) {
      return {
        domain: fakeUrl,
        trustScore: 20,
        indicators: [
          'Red flag: Suspicious domain structure',
          hasSuspiciousTLD      ? 'Red flag: Uses suspicious TLD'    : null,
          looksLikeTyposquat    ? 'Red flag: Possible typosquatting' : null,
          subdomainCount > 2    ? 'Red flag: Excessive subdomains'   : null
        ].filter(Boolean)
      };
    }
    return {
      domain: fakeUrl,
      trustScore: 75,
      indicators: ['Green flag: Standard URL structure', 'Green flag: No obvious structural red flags']
    };
  }

  // ==========================================================================
  // Reporter Agent
  // ==========================================================================
  if (systemInstruction.includes('Reporter Agent')) {
    const riskScore = parseInt(prompt.match(/Calculated Final Risk Score:\s*(\d+)/)?.[1] || '50', 10);
    if (riskScore <= 25) {
      return {
        verdict: 'SAFE',
        recommendation: 'This content appears legitimate. No threats detected.',
        complaintDraft: `The checked content (${fakeUrl}) appears safe. No scam indicators found.`
      };
    }
    if (riskScore <= 55) {
      return {
        verdict: 'SUSPICIOUS',
        recommendation: 'Exercise caution. Some suspicious patterns detected but not definitively a scam.',
        complaintDraft: `The checked content (${fakeUrl}) showed some suspicious patterns. Manual review recommended.`
      };
    }
    return {
      verdict: 'SCAM',
      recommendation: 'Do not click any links. Block the sender immediately.',
      complaintDraft: `I received a suspicious message directing me to a potentially malicious URL: ${fakeUrl}.`
    };
  }

  return {};
}

// =============================================================================
// OPENROUTER  –  primary LLM backend
// =============================================================================
async function callOpenRouter(systemInstruction, prompt) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type':  'application/json',
      'HTTP-Referer':  'https://scam-swarm.local',
      'X-Title':       'Scam Swarm AI'
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',   // fast, cheap, excellent JSON output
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

// =============================================================================
// GEMINI  –  secondary backend (if Gemini key provided instead)
// =============================================================================
async function callGeminiAPI(systemInstruction, prompt) {
  const { GoogleGenAI } = require('@google/genai');
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: prompt,
    config: { systemInstruction, temperature: 0.2 }
  });
  return response.text || '';
}

// =============================================================================
// PARSE JSON from LLM output  (strips markdown fences if present)
// =============================================================================
function parseJSON(text, fallback) {
  try {
    const cleaned = text
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/,         '')
      .trim();
    return JSON.parse(cleaned);
  } catch (_) {
    console.warn('[LLM] JSON parse failed, using mock fallback. Raw:', text.substring(0, 200));
    return null;
  }
}

// =============================================================================
// UNIFIED ENTRY POINT
// All agents call:  callGemini(systemInstruction, prompt, schema)
// =============================================================================
async function callGemini(systemInstruction, prompt, schema = null) {
  // --- MOCK ---
  if (clientMode === 'mock') {
    await new Promise(r => setTimeout(r, 500));
    return getMockResponse(systemInstruction, prompt);
  }

  // --- OPENROUTER ---
  if (clientMode === 'openrouter') {
    try {
      // Tell the model to respond with JSON when a schema is expected
      const jsonHint = schema
        ? '\n\nIMPORTANT: Respond with ONLY valid JSON, no markdown fences, no extra text.'
        : '';
      const txt = await callOpenRouter(systemInstruction, prompt + jsonHint);

      if (schema) {
        const parsed = parseJSON(txt, null);
        if (parsed) return parsed;
        // Fallback to mock if JSON parsing fails
        return getMockResponse(systemInstruction, prompt);
      }
      return txt;

    } catch (err) {
      console.error('OpenRouter error, falling back to mock:', err.message);
      await new Promise(r => setTimeout(r, 300));
      return getMockResponse(systemInstruction, prompt);
    }
  }

  // --- GEMINI ---
  try {
    const txt = await callGeminiAPI(systemInstruction, prompt);

    if (schema) {
      const parsed = parseJSON(txt, null);
      if (parsed) return parsed;
      return getMockResponse(systemInstruction, prompt);
    }
    return txt;

  } catch (err) {
    console.error('Gemini API error, falling back to mock:', err.message);
    await new Promise(r => setTimeout(r, 300));
    return getMockResponse(systemInstruction, prompt);
  }
}

// Single clean export – all agents use callGemini
module.exports = { callGemini };
