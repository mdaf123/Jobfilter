const { supabaseAdmin } = require('../../lib/supabaseAdmin');
const { extractListingsFromEmail } = require('../../lib/emailParser');
const { evaluateJobFit } = require('../../lib/jobMatcher');
const { getAiSettings } = require('../../lib/aiSettings');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // Protects this public endpoint — only your email worker should know this.
  const secret = req.headers['x-webhook-secret'];
  if (secret !== process.env.EMAIL_WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Invalid webhook secret' });
  }

  const { to, html, text } = req.body || {};
  if (!to) return res.status(400).json({ error: 'Missing "to" address' });

  const { data: source } = await supabaseAdmin
    .from('listing_sources')
    .select('user_id')
    .eq('forwarding_address', String(to).toLowerCase())
    .single();

  if (!source) return res.status(404).json({ error: 'No user matches this forwarding address' });

  const { data: profile } = await supabaseAdmin.from('profiles').select('*').eq('user_id', source.user_id).single();

  const { settings: resolvedSettings, configured } = getAiSettings();
  if (!configured) {
    return res.status(200).json({ ok: true, note: 'AI matching isn\'t configured on this app yet — email received but not processed' });
  }

  const found = await extractListingsFromEmail({
    html,
    text,
    tier1Model: resolvedSettings.tier1_model,
    tier1ApiKey: resolvedSettings.tier1_api_key,
  });

  for (const listing of found) {
    const result = await evaluateJobFit(profile || {}, listing, resolvedSettings);
    await supabaseAdmin.from('listings').insert({
      user_id: source.user_id,
      company: listing.company,
      title: listing.title,
      location: listing.location,
      source_url: listing.url,
      posted_at: listing.posted,
      qualifies: result.qualifies,
      confidence: result.confidence,
      tier_used: result.escalated ? 2 : 1,
      reasoning: result.reasoning,
      missing_requirements: result.missing_requirements || [],
    });
  }

  res.status(200).json({ ok: true, found: found.length });
};
