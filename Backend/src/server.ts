import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bodyParser from 'body-parser';
import axios from 'axios';
import supabase from './supabase.js';

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ENV
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET!;
const LOGIN_USER = process.env.LOGIN_USER!;
const LOGIN_PASS = process.env.LOGIN_PASS!;
const GOOGLE_KEY = process.env.GOOGLE_MAPS_API_KEY!;

// --- Auth middleware
function auth(req: any, res: any, next: any) {
  const hdr = req.headers.authorization;
  if (!hdr?.startsWith('Bearer ')) return res.status(401).json({ error: 'no token' });
  try {
    const token = hdr.split(' ')[1];
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'invalid token' });
  }
}

// --- Login (single user)
app.post('/auth/login', (req, res) => {
  const { user, pass } = req.body;
  if (user === LOGIN_USER && pass === LOGIN_PASS) {
    const token = jwt.sign({ u: user }, JWT_SECRET, { expiresIn: '12h' });
    return res.json({ token });
  }
  return res.status(401).json({ error: 'invalid credentials' });
});

// --- SSE connections por runId
const sseClients = new Map<string, Set<any>>();

app.get('/events/:runId', auth, (req, res) => {
  const { runId } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!sseClients.has(runId)) sseClients.set(runId, new Set());
  sseClients.get(runId)!.add(res);

  req.on('close', () => {
    sseClients.get(runId)!.delete(res);
  });
});

function emit(runId: string, data: any) {
  const clients = sseClients.get(runId);
  if (!clients) return;
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  clients.forEach((res) => res.write(payload));
}

// --- Start search
app.post('/search/start', auth, async (req, res) => {
  const { segment, uf, maxResults = 50 } = req.body as { segment: string; uf: string; maxResults: number };
  if (!segment || !uf) return res.status(400).json({ error: 'segment and uf are required' });

  const { data: run, error: runErr } = await supabase
    .from('runs')
    .insert({ query: segment, uf, max_results: maxResults })
    .select('*')
    .single();

  if (runErr) return res.status(500).json({ error: runErr.message });

  // dispara processamento async mas já responde com runId
  processRun(run.id, segment, uf, maxResults).catch(console.error);
  return res.json({ runId: run.id });
});

async function processRun(runId: string, segment: string, uf: string, maxResults: number) {
  const started = Date.now();
  let found = 0;
  let inserted = 0;

  function progress(status: 'running' | 'done' | 'error', extra: any = {}) {
    const elapsedMs = Date.now() - started;
    emit(runId, { status, found, inserted, elapsedMs, ...extra });
  }

  try {
    const query = `${segment} em ${uf}, Brasil`;
    let pageToken: string | undefined;
    const pageDelay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    while (true) {
      const url = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json');
      url.searchParams.set('query', query);
      url.searchParams.set('key', GOOGLE_KEY);
      url.searchParams.set('region', 'br');
      url.searchParams.set('language', 'pt-BR');
      if (pageToken) url.searchParams.set('pagetoken', pageToken);

      // se houver pagetoken, Google exige ~2s antes da próxima chamada
      if (pageToken) await pageDelay(2000);

      const resp = await axios.get(url.toString());
      const results = resp.data?.results ?? [];
      found += results.length;

      for (const r of results) {
        if (inserted >= maxResults) break;

        // detalhes para telefone/website (opcional, cobre só o necessário)
        let phone: string | null = null;
        let website: string | null = null;
        try {
          const detUrl = new URL('https://maps.googleapis.com/maps/api/place/details/json');
          detUrl.searchParams.set('place_id', r.place_id);
          detUrl.searchParams.set('key', GOOGLE_KEY);
          detUrl.searchParams.set('fields', 'formatted_phone_number,international_phone_number,website');
          detUrl.searchParams.set('language', 'pt-BR');
          const det = await axios.get(detUrl.toString());
          phone = det.data?.result?.international_phone_number || det.data?.result?.formatted_phone_number || null;
          website = det.data?.result?.website || null;
        } catch { /* segue sem bloquear */ }

        const endereco = r.formatted_address || null;
        const types: string[] = r.types || [];
        const categoria = types[0] || segment;

        // heurística simples pra cidade a partir do endereço
        let cidade = null;
        try {
          const m = endereco?.match(/,\s*([^,]+)\s*-\s*[A-Z]{2},/);
          if (m) cidade = m[1].trim();
        } catch {}

        const { error: insErr } = await supabase.from('leads').insert({
          run_id: runId,
          place_id: r.place_id,
          nome: r.name,
          categoria,
          endereco,
          cidade,
          estado: uf,
          telefone: phone,
          website,
          rating: r.rating ?? null,
          total_reviews: r.user_ratings_total ?? null
        });

        if (!insErr) inserted += 1;
        progress('running');
        if (inserted >= maxResults) break;
      }

      if (inserted >= maxResults) break;

      pageToken = resp.data?.next_page_token;
      if (!pageToken) break;
    }

    await supabase.from('runs').update({ status: 'done', finished_at: new Date().toISOString() }).eq('id', runId);
    progress('done');
  } catch (e: any) {
    await supabase.from('runs').update({ status: 'error', finished_at: new Date().toISOString() }).eq('id', runId);
    progress('error', { message: e?.message || 'unknown error' });
  }
}

app.get('/runs/:runId/export', auth, async (req, res) => {
  const { runId } = req.params;
  const { data, error } = await supabase.from('leads').select('*').eq('run_id', runId).order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  // CSV simples
  const headers = ['nome','categoria','endereco','cidade','estado','telefone','website','rating','total_reviews'];
  const lines = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((h) => {
        const v = row[h] ?? '';
        const s = String(v).replace(/"/g, '""');
        return /,|\n|"/.test(s) ? `"${s}"` : s;
      }).join(',')
    )
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="leads_${runId}.csv"`);
  res.send('\uFEFF' + lines.join('\n')); // BOM p/ Excel PT-BR
});

app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`)); 