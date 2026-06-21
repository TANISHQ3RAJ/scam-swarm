const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

/**
 * Generates a PDF investigation report for a given case.
 * 
 * @param {string} caseId - The unique case identifier
 * @param {object} caseData - The combined data from all 5 agents
 * @returns {Promise<Uint8Array>} The generated PDF bytes
 */
async function generateInvestigationReport(caseId, caseData) {
  try {
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();
    
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    let yPos = height - 50;
    
    const drawText = (text, options = {}) => {
      const f = options.bold ? boldFont : font;
      const size = options.size || 12;
      const color = options.color || rgb(0, 0, 0);
      
      // Handle simple text wrapping
      const maxWidth = options.maxWidth || width - 100;
      // Handle newlines first
      const inputLines = text.split('\n');
      
      for (let j = 0; j < inputLines.length; j++) {
        const lineText = inputLines[j];
        if (!lineText) {
          yPos -= (size + 4);
          continue;
        }

        const words = lineText.split(' ');
        let line = '';
        let currentY = yPos;
        
        for (let i = 0; i < words.length; i++) {
          const testLine = line + words[i] + ' ';
          const textWidth = f.widthOfTextAtSize(testLine, size);
          
          if (textWidth > maxWidth && i > 0) {
            page.drawText(line, { x: 50, y: currentY, font: f, size, color });
            line = words[i] + ' ';
            currentY -= (size + 4);
            
            if (currentY < 50) {
              page = pdfDoc.addPage([600, 800]);
              currentY = height - 50;
            }
          } else {
            line = testLine;
          }
        }
        
        page.drawText(line, { x: 50, y: currentY, font: f, size, color });
        yPos = currentY - (size + 8); // Add spacing
      }
    };

    // Header
    drawText('SCAM SWARM', { bold: true, size: 24, color: rgb(0.8, 0.2, 0.2) });
    yPos -= 10;
    drawText('AI Fraud Investigation Report', { bold: true, size: 18 });
    drawText(`Case ID: ${caseId}`, { bold: true, size: 14 });
    drawText(`Date: ${new Date().toLocaleString()}`, { size: 12 });
    yPos -= 20;

    // Reporter Output (Verdict & Risk Score)
    const reporter = caseData.reporter || {};
    drawText('OVERALL VERDICT', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
    drawText(reporter.verdict || 'PENDING', { size: 12 });
    yPos -= 10;
    
    drawText(`Final Risk Score: ${reporter.finalRiskScore || 0}/100`, { bold: true, size: 12 });
    yPos -= 10;

    // Analyzer Findings
    const analyzer = caseData.analyzer || {};
    if (analyzer.flaggedPatterns && analyzer.flaggedPatterns.length > 0) {
      drawText('FLAGGED PATTERNS:', { bold: true, size: 12 });
      analyzer.flaggedPatterns.forEach(pattern => {
        drawText(`• ${pattern}`, { size: 10 });
      });
      yPos -= 10;
    }

    // Recommendation
    drawText('RECOMMENDATION', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
    drawText(reporter.recommendation || 'No recommendation available.', { size: 12 });
    yPos -= 20;

    // Evidence
    const evidence = caseData.evidence || {};
    if (evidence.evidence && evidence.evidence.length > 0) {
      drawText('KEY EVIDENCE', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
      evidence.evidence.forEach(item => {
        drawText(`• ${item}`, { size: 10 });
      });
      yPos -= 20;
    }

    // Timeline
    if (evidence.timeline && evidence.timeline.length > 0) {
      drawText('INVESTIGATION TIMELINE', { bold: true, size: 14, color: rgb(0.2, 0.4, 0.8) });
      evidence.timeline.forEach(event => {
        drawText(`[${new Date(event.time).toLocaleTimeString()}] ${event.agent}: ${event.finding}`, { size: 10 });
      });
      yPos -= 20;
    }
    
    // Draft Complaint
    if (reporter.complaintDraft) {
      // Add new page for complaint
      page = pdfDoc.addPage([600, 800]);
      yPos = height - 50;
      
      drawText('DRAFT CYBERCRIME COMPLAINT SUMMARY', { bold: true, size: 16, color: rgb(0.8, 0.2, 0.2) });
      drawText('DISCLAIMER: This is an AI-generated summary for your convenience. It is not a legally binding document.', { bold: true, size: 10, color: rgb(0.5, 0.5, 0.5) });
      yPos -= 20;
      
      drawText(reporter.complaintDraft, { size: 12 });
    }

    const pdfBytes = await pdfDoc.save();
    return pdfBytes;
  } catch (error) {
    console.error("PDF Generation Error:", error);
    throw new Error("Failed to generate PDF report");
  }
}

module.exports = {
  generateInvestigationReport
};
