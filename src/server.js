// src/server.js
// Pure Node.js HTTP server — zero dependencies!

import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { getAll, getByCode, create, registerClick, remove } from './store.js';
import { generateCode, isValidUrl, formatStats } from './utils.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data, null, 2));
}

function html(res, content) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(content);
}

// ─── Route Handlers ─────────────────────────────────────────────────────────

function handleIndex(req, res) {
  const page = readFileSync(join(__dirname, '../public/index.html'), 'utf8');
  html(res, page);
}

function handleCreateLink(req, res, body) {
  const { url, code: customCode } = body;

  if (!url) return json(res, 400, { error: 'Field "url" is required' });
  if (!isValidUrl(url)) return json(res, 400, { error: 'Invalid URL. Must start with http:// or https://' });

  const code = customCode?.trim() || generateCode(url);

  if (customCode && !/^[a-zA-Z0-9_-]{2,20}$/.test(customCode)) {
    return json(res, 400, { error: 'Custom code must be 2–20 alphanumeric chars (- and _ allowed)' });
  }

  try {
    const link = create(code, url);
    json(res, 201, {
      ...link,
      shortUrl: `${BASE_URL}/${code}`,
    });
  } catch (err) {
    json(res, 409, { error: err.message });
  }
}

function handleGetStats(req, res, code) {
  const link = getByCode(code);
  if (!link) return json(res, 404, { error: `Code "${code}" not found` });
  json(res, 200, { ...formatStats(link), shortUrl: `${BASE_URL}/${code}` });
}

function handleListAll(req, res) {
  const db = getAll();
  const links = Object.values(db).map(l => ({
    ...formatStats(l),
    shortUrl: `${BASE_URL}/${l.code}`,
  }));
  json(res, 200, { count: links.length, links });
}

function handleDelete(req, res, code) {
  const deleted = remove(code);
  if (!deleted) return json(res, 404, { error: `Code "${code}" not found` });
  json(res, 200, { message: `"${code}" deleted successfully` });
}

function handleRedirect(req, res, code) {
  const link = registerClick(code);
  if (!link) return json(res, 404, { error: `Short link "/${code}" not found` });
  res.writeHead(302, { Location: link.url });
  res.end();
}

// ─── Router ──────────────────────────────────────────────────────────────────

const server = createServer(async (req, res) => {
  // CORS for browser clients
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, BASE_URL);
  const path = url.pathname;

  try {
    // GET /  → Web UI
    if (req.method === 'GET' && path === '/') return handleIndex(req, res);

    // GET /api/links  → list all
    if (req.method === 'GET' && path === '/api/links') return handleListAll(req, res);

    // POST /api/links  → create
    if (req.method === 'POST' && path === '/api/links') {
      const body = await parseBody(req);
      return handleCreateLink(req, res, body);
    }

    // GET /api/links/:code  → stats
    const statsMatch = path.match(/^\/api\/links\/([^/]+)$/);
    if (req.method === 'GET' && statsMatch) return handleGetStats(req, res, statsMatch[1]);

    // DELETE /api/links/:code
    if (req.method === 'DELETE' && statsMatch) return handleDelete(req, res, statsMatch[1]);

    // GET /:code  → redirect
    const redirectMatch = path.match(/^\/([^/]+)$/);
    if (req.method === 'GET' && redirectMatch) return handleRedirect(req, res, redirectMatch[1]);

    json(res, 404, { error: 'Route not found' });
  } catch (err) {
    json(res, 500, { error: 'Internal server error', detail: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`\n🔗  URL Shortener running at ${BASE_URL}`);
  console.log(`📋  API docs  → ${BASE_URL}/api/links`);
  console.log(`🌐  Web UI   → ${BASE_URL}\n`);
});
