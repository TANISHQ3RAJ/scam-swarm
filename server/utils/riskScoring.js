/**
 * Calculates a weighted overall risk score based on Analyzer and Verifier outputs.
 * 
 * @param {number} analyzerRiskScore - Risk score (0-100) from the Scam Analyzer
 * @param {number} verifierTrustScore - Trust score (0-100) from the Verifier (0 = no trust, 100 = full trust)
 * @returns {number} The combined risk score (0-100)
 */
function calculateOverallRiskScore(analyzerRiskScore, verifierTrustScore) {
  // Convert trust score to risk score (invert it)
  // If there's no verifier output (e.g., no URL found), we rely entirely on the analyzer.
  
  if (verifierTrustScore === undefined || verifierTrustScore === null) {
    return analyzerRiskScore;
  }

  const verifierRiskScore = 100 - verifierTrustScore;

  // Weighting: 
  // If a URL is highly suspicious (verifierRiskScore is high), it strongly indicates a scam.
  // We'll use a weighted average: 60% Analyzer (text patterns), 40% Verifier (URL patterns)
  // However, if the verifierRiskScore is extremely high (>90), we might want to boost the overall risk.
  
  let overallScore = (analyzerRiskScore * 0.6) + (verifierRiskScore * 0.4);

  if (verifierRiskScore >= 90) {
    overallScore = Math.max(overallScore, 85); // Floor it at 85 if domain is a known bad pattern
  }

  return Math.round(overallScore);
}

module.exports = {
  calculateOverallRiskScore
};
