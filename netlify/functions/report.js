// =============================================================================
// Netlify Serverless Function: /api/report
// Generates a PDF from the case data sent by the frontend.
// =============================================================================
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

async function generatePDF(caseId, caseData) {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([600, 800]);
  const { width, height } = page.getSize();

  const font     = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let yPos = height - 50;

  const drawText = (text, options = {}) => {
    const f = options.bold ? boldFont : font;
    const size = options.size || 12;
    const color = options.color || rgb(0, 0, 0);
    const maxWidth = options.maxWidth || width - 100;
    const inputLines = text.split('\n');

    for (const lineText of inputLines) {
      if (!lineText) { yPos -= (size + 4); continue; }
      const words = lineText.split(' ');
      let line = '';

      for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const textWidth = f.widthOfTextAtSize(testLine, size);
        if (textWidth > maxWidth && i > 0) {
          page.drawText(line, { x: 50, y: yPos, font: f, size, color });
          line = words[i] + ' ';
          yPos -= (size + 4);
          if (yPos < 50) { page = pdfDoc.addPage([600, 800]); yPos = height - 50; }
        } else {
          line = testLine;
        }
      }
      page.drawText(line, { x: 50, y: yPos, font: f, size, color });
      yPos -= (size + 8);
    }
  };

  // Header
  drawText('SCAM SWARM', { bold: true, size: 24, color: rgb(0.8, 0.2, 0.2) });
  yPos -= 10;
  drawText('AI Fraud Investigation Report', { bold: true, size: 18 });
  drawText(`Case ID: ${caseId}`, { bold: true, size: 14 });
  drawText(`Date: ${new Date().toLocaleString()}`, { size: 12 });
  yPos -= 20;

  const reporter = caseData.reporter || {};
  drawText('OVERALL VERDICT', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
  drawText(reporter.verdict || 'PENDING', { size: 12 });
  yPos -= 10;
  drawText(`Final Risk Score: ${reporter.finalRiskScore || 0}/100`, { bold: true, size: 12 });
  yPos -= 10;

  const analyzer = caseData.analyzer || {};
  if (analyzer.flaggedPatterns?.length) {
    drawText('FLAGGED PATTERNS:', { bold: true, size: 12 });
    analyzer.flaggedPatterns.forEach(p => drawText(`• ${p}`, { size: 10 }));
    yPos -= 10;
  }

  drawText('RECOMMENDATION', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
  drawText(reporter.recommendation || 'No recommendation.', { size: 12 });
  yPos -= 20;

  const evidence = caseData.evidence || {};
  if (evidence.evidence?.length) {
    drawText('KEY EVIDENCE', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
    evidence.evidence.forEach(item => drawText(`• ${item}`, { size: 10 }));
    yPos -= 20;
  }

  if (evidence.timeline?.length) {
    drawText('INVESTIGATION TIMELINE', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
    evidence.timeline.forEach(e => drawText(`[${new Date(e.time).toLocaleTimeString()}] ${e.agent}: ${e.finding}`, { size: 10 }));
    yPos -= 20;
  }

  if (reporter.complaintDraft) {
    page = pdfDoc.addPage([600, 800]);
    yPos = height - 50;
    drawText('DRAFT CYBERCRIME COMPLAINT SUMMARY', { bold: true, size: 16, color: rgb(0.8, 0.2, 0.2) });
    drawText('DISCLAIMER: AI-generated summary for your convenience. Not a legally binding document.', { bold: true, size: 10, color: rgb(0.5, 0.5, 0.5) });
    yPos -= 20;
    drawText(reporter.complaintDraft, { size: 12 });
  }

  return await pdfDoc.save();
}

exports.handler = async function(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { caseId, caseData } = body;

    if (!caseId || !caseData) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing caseId or caseData' }) };
    }

    const pdfBytes = await generatePDF(caseId, caseData);

    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Investigation_Report_${caseId}.pdf"`
      },
      body: Buffer.from(pdfBytes).toString('base64'),
      isBase64Encoded: true
    };

  } catch (error) {
    console.error('Report error:', error);
    return {
      statusCode: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to generate PDF' })
    };
  }
};
