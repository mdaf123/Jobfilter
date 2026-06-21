const crypto = require('crypto');
const { requireUser } = require('../../lib/requireUser');
const { getAuthUrl } = require('../../lib/google');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  // A full-page redirect can't carry an Authorization header, so the
  // frontend calls this endpoint first (with the header) to get a URL,
  // then navigates the browser there itself. The state round-trips through
  // Google so the callback knows which user this belongs to.
  // For production hardening, sign and time-limit this rather than just
  // base64-encoding it.
  const state = Buffer.from(JSON.stringify({ uid: user.id, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');

  res.status(200).json({ url: getAuthUrl(state) });
};
