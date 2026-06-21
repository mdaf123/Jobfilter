const { requireUser } = require('../lib/requireUser');
const { supabaseAdmin } = require('../lib/supabaseAdmin');

module.exports = async (req, res) => {
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const { data, error } = await supabaseAdmin
    .from('listings')
    .select('*')
    .eq('user_id', user.id)
    .eq('qualifies', true)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json(data || []);
};
