const express = require('express');
const { generateInvestigationReport } = require('../services/pdfService');
const { caseDatabase } = require('./investigate'); // Import the shared in-memory map

const router = express.Router();

/**
 * GET /api/report/:caseId/pdf
 * Generates and downloads the PDF report for a given case ID.
 */
router.get('/:caseId/pdf', async (req, res) => {
  try {
    const caseId = req.params.caseId;
    const caseData = caseDatabase.get(caseId);

    if (!caseData) {
      return res.status(404).json({ error: `Case ${caseId} not found in memory.` });
    }

    const pdfBytes = await generateInvestigationReport(caseId, caseData);

    // Send the PDF buffer as a downloadable file
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Investigation_Report_${caseId}.pdf"`);
    res.setHeader('Content-Length', pdfBytes.length);
    
    res.send(Buffer.from(pdfBytes));

  } catch (error) {
    console.error("Report Generation Error:", error);
    res.status(500).json({ error: "Failed to generate PDF report." });
  }
});

module.exports = router;
