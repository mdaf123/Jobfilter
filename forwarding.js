const crypto = require('crypto');
const { requireUser } = require('../../lib/requireUser');
const { supabaseAdmin } = require('../../lib/supabaseAdmin');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const slug = (user.email || 'user').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
  const suffix = crypto.randomBytes(4).toString('hex');
  const domain = process.env.FORWARDING_DOMAIN || 'mail.example.com';
  const address = `${slug}-${suffix}@${domain}`;

  const { error } = await supabaseAdmin.from('listing_sources').upsert({
    user_id: user.id,
    forwarding_address: address,
    forwarding_connected_at: new Date().toISOString(),
  });
  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({ address });
};
