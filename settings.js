const { requireUser } = require('../lib/requireUser');
const { supabaseAdmin } = require('../lib/supabaseAdmin');

// AI model/keys are no longer per-user — see lib/aiSettings.js, which
// reads one shared configuration from environment variables. This
// endpoint now only handles notification preferences.
module.exports = async (req, res) => {
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method === 'GET') {
    const { data } = await supabaseAdmin.from('settings').select('*').eq('user_id', user.id).single();
    return res.status(200).json({
      notify_email: data ? data.notify_email : true,
      weekly_digest: data ? data.weekly_digest : true,
    });
  }

  if (req.method === 'PUT') {
    const body = req.body || {};
    const { error } = await supabaseAdmin.from('settings').upsert({
      user_id: user.id,
      notify_email: body.notify_email,
      weekly_digest: body.weekly_digest,
    });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
};
