const { createClient } = require('@supabase/supabase-js');

// Service role key bypasses RLS, so every query built on this client MUST
// be manually filtered by a verified user id (see lib/requireUser.js).
// Never expose this client or its key to the browser.
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

module.exports = { supabaseAdmin };
