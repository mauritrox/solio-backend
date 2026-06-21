// Vercel serverless function — proxies The Odds API server-side.
// Keeps your API key SECRET (set as env var ODDS_API_KEY in Vercel, never in frontend).

const ODDS_BASE = 'https://api.the-odds-api.com/v4';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const key = process.env.ODDS_API_KEY;
  if (!key) return res.status(500).json({ error: 'ODDS_API_KEY not configured' });

  const url = `${ODDS_BASE}/sports/soccer_epl/odds/?apiKey=${key}&regions=uk&markets=h2h,totals&oddsFormat=decimal`;

  try {
    const r = await fetch(url);
    if (!r.ok) return res.status(r.status).json({ error: `Odds API ${r.status}` });
    const data = await r.json();
    // odds change slowly — cache 30 min
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
