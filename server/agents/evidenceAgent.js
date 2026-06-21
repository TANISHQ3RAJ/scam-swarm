/**
 * The Evidence Agent is a deterministic agent that compiles the evidence and timeline.
 * Since it's purely aggregative, we don't strictly need Gemini for it unless we wanted to 
 * summarize the evidence in a complex way. The prompt requested: 
 * "compile a clean evidence list and a timestamped investigation timeline (use real timestamps from when each agent ran)"
 * 
 * @param {object} collectorOutput 
 * @param {object} analyzerOutput 
 * @param {object} verifierOutput 
 * @param {Array} timelineEvents - Array of {time, agent, finding} passed from the orchestration layer
 */
async function runEvidence(collectorOutput, analyzerOutput, verifierOutput, timelineEvents) {
  // Compile the evidence list
  const evidenceList = [];

  if (collectorOutput.phone && collectorOutput.phone.length > 0) {
    evidenceList.push(`Extracted Phone Numbers: ${collectorOutput.phone.join(', ')}`);
  }
  if (collectorOutput.url && collectorOutput.url.length > 0) {
    evidenceList.push(`Extracted URLs: ${collectorOutput.url.join(', ')}`);
  }
  if (collectorOutput.email && collectorOutput.email.length > 0) {
    evidenceList.push(`Extracted Emails: ${collectorOutput.email.join(', ')}`);
  }
  if (collectorOutput.bankRef && collectorOutput.bankRef.length > 0) {
    evidenceList.push(`Extracted Bank/Payment Info: ${collectorOutput.bankRef.join(', ')}`);
  }

  if (analyzerOutput.flaggedPatterns && analyzerOutput.flaggedPatterns.length > 0) {
    evidenceList.push(`Analyzer Flagged Patterns: ${analyzerOutput.flaggedPatterns.join(' | ')}`);
  }

  if (verifierOutput.indicators && verifierOutput.indicators.length > 0 && verifierOutput.domain !== 'None') {
    evidenceList.push(`Verifier Indicators for ${verifierOutput.domain}: ${verifierOutput.indicators.join(' | ')}`);
  }

  // Create the final timeline event for the evidence agent
  const currentTimeline = [...timelineEvents];
  currentTimeline.push({
    time: new Date().toISOString(),
    agent: "Evidence Agent",
    finding: "Evidence list and timeline successfully compiled."
  });

  return {
    evidence: evidenceList,
    timeline: currentTimeline
  };
}

module.exports = {
  runEvidence
};
