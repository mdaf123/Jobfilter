// Deploy this as a Cloudflare Email Worker (free on Cloudflare's Email
// Routing product), then point your forwarding domain's catch-all route at
// it. Set WEBHOOK_URL as a var and WEBHOOK_SECRET as a secret (see
// wrangler.toml / README) — WEBHOOK_SECRET must match EMAIL_WEBHOOK_SECRET
// in your Vercel project.
//
// Uses postal-mime to properly parse the incoming MIME message into clean
// html/text, matching Cloudflare's current documented pattern for email
// workers, rather than forwarding the raw MIME blob.

import * as PostalMime from 'postal-mime';

export default {
  async email(message, env, ctx) {
    const parser = new PostalMime.default();
    const rawEmail = new Response(message.raw);
    const email = await parser.parse(await rawEmail.arrayBuffer());

    await fetch(env.WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-secret': env.WEBHOOK_SECRET,
      },
      body: JSON.stringify({
        to: message.to,
        html: email.html || '',
        text: email.text || '',
      }),
    });
  },
};
