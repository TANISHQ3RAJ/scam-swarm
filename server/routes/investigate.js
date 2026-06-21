const express = require('express');
const multer = require('multer');
const { extractTextFromImage } = require('../services/ocrService');
const { runCollector } = require('../agents/collectorAgent');
const { runAnalyzer } = require('../agents/analyzerAgent');
const { runVerifier } = require('../agents/verifierAgent');
const { runEvidence } = require('../agents/evidenceAgent');
const { runReporter } = require('../agents/reporterAgent');

const router = express.Router();

// Setup multer for local temporary uploads
const upload = multer({ dest: 'uploads/' });

// In-memory case storage (as per hackathon requirements)
const caseDatabase = new Map();

/**
 * POST /api/investigate
 * Accepts multipart/form-data with 'image', or JSON with 'text' or 'url'.
 * Streams progress via SSE.
 */
router.post('/', upload.single('image'), async (req, res) => {
  // Set headers for SSE
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  const sendEvent = (type, data) => {
    res.write(`event: ${type}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    // 1. Generate Case ID
    const caseId = `SCAM-${Math.floor(1000 + Math.random() * 9000)}`;
    const timeline = [];

    const addTimelineEvent = (agent, finding) => {
      const event = { time: new Date().toISOString(), agent, finding };
      timeline.push(event);
      sendEvent('progress', { agent, status: 'complete', finding });
    };

    sendEvent('start', { caseId, message: "Investigation started." });

    // 2. Determine Input Data
    let rawText = req.body.text || req.body.url || "";
    
    if (req.file) {
      sendEvent('progress', { agent: 'System', status: 'in-progress', finding: 'Extracting text from image...' });
      rawText = await extractTextFromImage(req.file.path);
      addTimelineEvent('System', 'Extracted text from image using OCR.');
    } else if (!rawText) {
      throw new Error("No input provided. Please provide an image, text, or url.");
    }

    // 3. Collector Agent
    sendEvent('progress', { agent: 'Collector Agent', status: 'in-progress', finding: 'Extracting entities...' });
    const collectorOutput = await runCollector(rawText);
    addTimelineEvent('Collector Agent', `Extracted ${collectorOutput.phone.length} phones, ${collectorOutput.url.length} URLs.`);

    // 4. Analyzer Agent
    sendEvent('progress', { agent: 'Analyzer Agent', status: 'in-progress', finding: 'Analyzing scam patterns...' });
    const analyzerOutput = await runAnalyzer(collectorOutput);
    addTimelineEvent('Analyzer Agent', `Identified ${analyzerOutput.flaggedPatterns.length} suspicious patterns. Risk Score: ${analyzerOutput.riskScore}`);

    // 5. Verifier Agent
    sendEvent('progress', { agent: 'Verifier Agent', status: 'in-progress', finding: 'Verifying URLs...' });
    const verifierOutput = await runVerifier(collectorOutput);
    addTimelineEvent('Verifier Agent', `Analyzed URL structure. Trust Score: ${verifierOutput.trustScore}`);

    // 6. Evidence Agent
    sendEvent('progress', { agent: 'Evidence Agent', status: 'in-progress', finding: 'Compiling evidence...' });
    const evidenceOutput = await runEvidence(collectorOutput, analyzerOutput, verifierOutput, timeline);
    sendEvent('progress', { agent: 'Evidence Agent', status: 'complete', finding: 'Evidence compiled.' });

    // 7. Reporter Agent
    sendEvent('progress', { agent: 'Reporter Agent', status: 'in-progress', finding: 'Drafting final report...' });
    const allData = {
      collector: collectorOutput,
      analyzer: analyzerOutput,
      verifier: verifierOutput,
      evidence: evidenceOutput
    };
    
    const reporterOutput = await runReporter(allData);
    addTimelineEvent('Reporter Agent', `Final verdict reached: ${reporterOutput.verdict}`);

    // Update final allData with reporter output
    allData.reporter = reporterOutput;

    // 8. Cache result in memory
    caseDatabase.set(caseId, allData);

    // 9. Send Final Result
    sendEvent('complete', {
      caseId,
      finalReport: allData
    });

  } catch (error) {
    console.error("Investigation Pipeline Error:", error);
    sendEvent('error', { message: error.message || "An error occurred during investigation." });
  } finally {
    res.end();
  }
});

// Helper route to get case data (for testing / debugging)
router.get('/:caseId', (req, res) => {
  const data = caseDatabase.get(req.params.caseId);
  if (!data) return res.status(404).json({ error: "Case not found" });
  res.json(data);
});

module.exports = {
  router,
  caseDatabase
};
