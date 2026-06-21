// One AI configuration, shared by every user on the app — set once as
// Vercel environment variables rather than per-user in the database.
function getAiSettings() {
  const settings = {
    tier1_model: process.env.TIER1_MODEL,
    tier1_api_key: process.env.TIER1_API_KEY,
    tier2_model: process.env.TIER2_MODEL || process.env.TIER1_MODEL,
    tier2_api_key: process.env.TIER2_API_KEY || process.env.TIER1_API_KEY,
  };
  const configured = Boolean(settings.tier1_model && settings.tier1_api_key);
  return { settings, configured };
}

module.exports = { getAiSettings };
