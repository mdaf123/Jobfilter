const { supabaseAdmin } = require('./supabaseAdmin');
const { decrypt } = require('./crypto');
const { refreshAccessToken, findIndeedMessages, getMessageHtml } = require('./google');
const { extractListingsFromEmail } = require('./emailParser');
const { evaluateJobFit } = require('./jobMatcher');
const { getAiSettings } = require('./aiSettings');

// Shared by both the daily cron job and the on-demand "Check now" button.
// Only handles the inbox-connection (OAuth) path — the forwarding-address
// path is event-driven and handled directly in api/sources/email-webhook.js
// whenever a forwarded email arrives.
async function scanUserInbox(userId) {
  const { data: source } = await supabaseAdmin
    .from('listing_sources')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!source || !source.oauth_refresh_token_enc) {
    return { scanned: 0, qualified: 0, reason: 'no_oauth_connection' };
  }

  const { settings: resolvedSettings, configured } = getAiSettings();
  if (!configured) {
    return { scanned: 0, qualified: 0, reason: 'no_model_configured' };
  }

  const { data: profile } = await supabaseAdmin.from('profiles').select('*').eq('user_id', userId).single();

  const refreshToken = decrypt(source.oauth_refresh_token_enc);
  const { access_token } = await refreshAccessToken(refreshToken);

  const since = source.oauth_last_scanned_at
    ? new Date(source.oauth_last_scanned_at)
    : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const sinceStr = `${since.getFullYear()}/${since.getMonth() + 1}/${since.getDate()}`;

  const messages = await findIndeedMessages(access_token, sinceStr);

  let qualifiedCount = 0;
  let listingsSeen = 0;

  for (const m of messages) {
    const html = await getMessageHtml(access_token, m.id);
    const found = await extractListingsFromEmail({
      html,
      tier1Model: resolvedSettings.tier1_model,
      tier1ApiKey: resolvedSettings.tier1_api_key,
    });

    for (const listing of found) {
      listingsSeen += 1;
      const result = await evaluateJobFit(profile || {}, listing, resolvedSettings);
      if (result.qualifies) qualifiedCount += 1;

      await supabaseAdmin.from('listings').insert({
        user_id: userId,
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
  }

  await supabaseAdmin
    .from('listing_sources')
    .update({ oauth_last_scanned_at: new Date().toISOString() })
    .eq('user_id', userId);

  return { scanned: listingsSeen, qualified: qualifiedCount, emailsChecked: messages.length };
}

module.exports = { scanUserInbox };
