const { callModel } = require('./aiClient');

const CONFIDENCE_THRESHOLD = 0.75;

function buildSystemPrompt() {
  return `You evaluate whether a candidate qualifies for a job listing.
Respond ONLY with JSON in this exact shape:
{
  "qualifies": true | false,
  "confidence": 0.0-1.0,
  "missing_requirements": ["..."],
  "borderline_factors": ["..."],
  "reasoning": "one or two sentences"
}
Use a LOWER confidence score whenever requirements are vague, partially met,
or the candidate is close to (but not clearly over or under) a stated
threshold such as years of experience or a degree requirement. Reserve high
confidence for clear, unambiguous matches or mismatches.`;
}

function buildUserPrompt(profile, listing) {
  return `CANDIDATE PROFILE:\n${JSON.stringify(profile, null, 2)}\n\nJOB LISTING:\n${JSON.stringify(listing, null, 2)}\n\nEvaluate fit and respond with the JSON shape described.`;
}

async function evaluateJobFit(profile, listing, settings) {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(profile, listing);

  const tier1 = await callModel(settings.tier1_model, settings.tier1_api_key, systemPrompt, userPrompt);

  if (tier1.confidence >= CONFIDENCE_THRESHOLD) {
    return { ...tier1, modelUsed: settings.tier1_model, escalated: false };
  }

  const tier2 = await callModel(settings.tier2_model, settings.tier2_api_key, systemPrompt, userPrompt);
  return { ...tier2, modelUsed: settings.tier2_model, escalated: true };
}

module.exports = { evaluateJobFit };
