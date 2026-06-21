const { supabaseAdmin } = require('./supabaseAdmin');

// Every protected API route calls this first. The frontend sends the
// Supabase access token in an Authorization: Bearer <token> header; this
// verifies it against Supabase and returns the real user, or null.
async function requireUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data || !data.user) return null;
  return data.user;
}

module.exports = { requireUser };
