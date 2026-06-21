const cheerio = require('cheerio');
const { callModel } = require('./aiClient');

// Strips a job-alert email down to clean readable text plus its links, then
// asks the tier 1 model to pull out structured listings. This is more
// durable than hand-written CSS selectors, since Indeed (or LinkedIn, or
// any other sender) can change their email template without notice — the
// model reads it the way a person would instead of relying on exact markup.
function htmlToCleanText(html) {
  const $ = cheerio.load(html || '');
  $('script, style').remove();

  const links = [];
  $('a').each((_, el) => {
    const href = $(el).attr('href');
    const text = $(el).text().trim();
    if (href && text) links.push(`${text} -> ${href}`);
  });

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  return `TEXT:\n${bodyText}\n\nLINKS:\n${links.join('\n')}`;
}

async function extractListingsFromEmail({ html, text, tier1Model, tier1ApiKey }) {
  const cleaned = html ? htmlToCleanText(html) : (text || '');

  const systemPrompt = `You extract job listings from a job-alert email's raw text and links.
Respond ONLY with JSON in this exact shape:
{ "listings": [
  { "title": "...", "company": "...", "location": "...", "url": "...", "posted": "..." }
] }
Only include real individual job postings, not navigation links, ads, or the
unsubscribe footer. If a field isn't present in the email, use an empty
string for it. If you find no listings, return { "listings": [] }.`;

  // Truncated to keep token usage predictable on long digest emails.
  const result = await callModel(tier1Model, tier1ApiKey, systemPrompt, cleaned.slice(0, 12000));
  return Array.isArray(result.listings) ? result.listings : [];
}

module.exports = { extractListingsFromEmail };
