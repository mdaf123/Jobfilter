const { requireUser } = require('../../lib/requireUser');
const { scanUserInbox } = require('../../lib/scanUser');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const result = await scanUserInbox(user.id);
    res.status(200).json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
