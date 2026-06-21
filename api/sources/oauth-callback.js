const { supabaseAdmin } = require('../../lib/supabaseAdmin');
const { exchangeCodeForTokens } = require('../../lib/google');
const { encrypt } = require('../../lib/crypto');

module.exports = async (req, res) => {
  const { code, state, error: oauthError } = req.query;
  const appUrl = process.env.APP_BASE_URL || '/';

  if (oauthError || !code || !state) {
    res.writeHead(302, { Location: `${appUrl}?source_error=1` });
    return res.end();
  }

  let uid;
  try {
    const decoded = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
    uid = decoded.uid;
  } catch (e) {
    res.writeHead(302, { Location: `${appUrl}?source_error=1` });
    return res.end();
  }

  try {
    const tokens = await exchangeCodeForTokens(code);

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = profileRes.ok ? await profileRes.json() : {};

    const update = {
      user_id: uid,
      oauth_provider: 'google',
      oauth_email: profile.email || null,
      oauth_access_token_enc: encrypt(tokens.access_token),
      oauth_connected_at: new Date().toISOString(),
    };
    if (tokens.refresh_token) {
      update.oauth_refresh_token_enc = encrypt(tokens.refresh_token);
    }

    await supabaseAdmin.from('listing_sources').upsert(update);

    res.writeHead(302, { Location: `${appUrl}?source_connected=1` });
    res.end();
  } catch (e) {
    res.writeHead(302, { Location: `${appUrl}?source_error=1` });
    res.end();
  }
};
