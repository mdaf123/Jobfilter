const { requireUser } = require('../../lib/requireUser');
const { supabaseAdmin } = require('../../lib/supabaseAdmin');

module.exports = async (req, res) => {
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const { data } = await supabaseAdmin.from('listing_sources').select('*').eq('user_id', user.id).single();

  res.status(200).json({
    oauth_connected: Boolean(data && data.oauth_connected_at),
    oauth_email: (data && data.oauth_email) || null,
    forwarding_connected: Boolean(data && data.forwarding_connected_at),
    forwarding_address: (data && data.forwarding_address) || null,
  });
};
