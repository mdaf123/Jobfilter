const { requireUser } = require('../lib/requireUser');
const { supabaseAdmin } = require('../lib/supabaseAdmin');

module.exports = async (req, res) => {
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method === 'GET') {
    const { data } = await supabaseAdmin.from('profiles').select('*').eq('user_id', user.id).single();
    return res.status(200).json(data || {});
  }

  if (req.method === 'PUT') {
    const body = req.body || {};
    const { error } = await supabaseAdmin
      .from('profiles')
      .upsert({ user_id: user.id, ...body, updated_at: new Date().toISOString() });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
};
