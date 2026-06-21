// Vercel serverless function — proxies the FPL API server-side.
// CORS doesn't apply server-to-server, so this is reliable where browser fetch fails.
// Deploy: drop this repo on Vercel, get a URL like https://your-app.vercel.app/api/fpl

const FPL_BASE = 'https://fantasy.premierleague.com/api';

export default async function handler(req, res) {
  // Allow your frontend to call this
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { endpoint, managerId, gw, playerId } = req.query;

  let url;
  switch (endpoint) {
    case 'bootstrap':
      url = `${FPL_BASE}/bootstrap-static/`;
      break;
    case 'fixtures':
      url = `${FPL_BASE}/fixtures/`;
      break;
    case 'picks':
      url = `${FPL_BASE}/entry/${managerId}/event/${gw}/picks/`;
      break;
    case 'entry':
      url = `${FPL_BASE}/entry/${managerId}/`;
      break;
    case 'element':
      // per-player gameweek history — needed for true rolling features (captaincy fix)
      url = `${FPL_BASE}/element-summary/${playerId}/`;
      break;
    default:
      return res.status(400).json({ error: 'Unknown endpoint' });
  }

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SolioFPL/1.0)' }
    });
    if (!r.ok) return res.status(r.status).json({ error: `FPL API ${r.status}` });
    const data = await r.json();
    // cache at the edge for 5 min to avoid hammering FPL + speed up repeat loads
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
