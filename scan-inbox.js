const { supabaseAdmin } = require('../../lib/supabaseAdmin');
const { scanUserInbox } = require('../../lib/scanUser');

module.exports = async (req, res) => {
  // Vercel Cron sends this header automatically using CRON_SECRET if you've
  // set one; this rejects anyone else who finds the URL.
  const authHeader = req.headers.authorization || '';
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { data: sources } = await supabaseAdmin
    .from('listing_sources')
    .select('user_id')
    .not('oauth_refresh_token_enc', 'is', null);

  const results = [];
  for (const s of sources || []) {
    try {
      const r = await scanUserInbox(s.user_id);
      results.push({ user_id: s.user_id, ...r });
    } catch (e) {
      results.push({ user_id: s.user_id, error: e.message });
    }
  }

  res.status(200).json({ processed: results.length, results });
};
