// Multiplayer 75-ball bingo. Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const rooms = new Map();
// app icons and manifest, so the site can be installed like an app
const ICONS = { '/icon-192.png': 'iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAIAAADdvvtQAAAEP0lEQVR42u3dwXHUQBBGYVnFFXIgA7JwJgQBZwiCGxmRATk4AgLAqxrN9LR6Nd87ukrd9s7b1tZY8+/Lx9ffG9DL7iUAgUAgEAgEAggEAoFAIBBAIBAIBAKBAAKBQCAQCAQQCAQCgUAgEAggEAgEAoFAAIFAIBAIBAIIBAKBQCAQQCAQCAQCgUAggEAgEJ6PD/V/xc8//vz/w7/fv8zr+Pbt67s///TzV3LTqR1DeCn7VQfvejPVpEfeTF3XxqZlTaooUKM6gRq1qxO4qB1NC2q038Ce7qtG7Bm5sPvakY5LCDTiQd+1g0uS70E1h/Z72NNXIWQxzhYZb1rKof029pytE7gM7aWimtZxaL+TPe3VwhegpWBs0yIO2UjEkwsUO35aak567x6XndG0whAygUAgLCvQjPvXceWpY/9R8XlNL7+LmUAgEAgEAoFAAIGwkEDznkx9VHnqM1mPis9revkjZiYQCISVBZpxFzuuOWnsH5ed0bTCI9ImEJ5foNgh1FIt/L3bUjC2aZETGlUmUJRD7XUCF6C9VFTTOud7Ct3Cxh06WyFkGc4WGW9a6nRYrc9AIw71XTu4GH2XjzStdraw3IfoPg9GzOteknwPCp5MdTZ+czb+ngJJ55DOgc0+EEAgEAgEAoEAAmFbKqU1f4Pk0R5m/uaTfaBn2qJtP2edv/1tJ7p6fOnZU/rjDt0jpbWcQN1pAd0v7kjAQ7dG+X/mEh+i8+NLB+NB8qNhpbQWii8NCZfJj4aV0loivjQwmig/GlZK6/3jS6W03pnwZLR5UWubnej8d9JxzUmLnR8NK6UVJhAIdLP713HlqR9W8qNhpbTCBAKBAAKBQCAQCAQ8iUD5+bdTn2vOzxYW8wsTCAS62V3suOaku1h+trCY3+024dRTP1qZQCvm34r5fcoXt71O4MzIzxYW81si/zbEofxsYTG/hXJPBx3KzxaudoN2tHlztFm4wiZcgUDiXcS7YLMPBBAIBAKBQCCAQNjE/G6Xf/PSJZtP9Z8SsRN98RfO5X+vnv+Fxa9oX0TBYNOOmIeCGu33yIG7JPd0pGlfSEjBHLTVY34H41Hys4WrObR0zG9IuE5+tnAph9aN+Q2MZsrPFq7j0KIxv+HBXi0FY1e9iEM2EiHm92TNSbmC+dnCFYaQCQQCQcxvWuWpubj52cKX38VMIBAIBAKBQCCAQJDSOrHy1MdS86NhL3/EzAQCgSClNbPmpLtYfjRshUekTSBIaT1fLXwItRSMHRhFTmism9Ia6FB+NGyd8z1Lp7SGOJQfDVvqdNjqKa2DDuVHw1Y7W7jfI879kuDckaZ9HhQ8mepsvLPxUlqlcxAIm30gEAggEAgEAoFAAIFAIBAIBAIIBAKBQCAQQCAQCAQCgUAggEAgEAgEAgEEAoFAIBAIIBAIBAKBQACBQCAQCAQCgQACgUAgEAgEEAhJ/APDCxPNs0gWdgAAAABJRU5ErkJggg==', '/icon-512.png': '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' };
const MANIFEST = JSON.stringify({ name: 'Bingo Game', short_name: 'Bingo', start_url: '/', display: 'standalone',
  background_color: '#0d47a1', theme_color: '#0d47a1',
  icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' })) });

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);
// card[row][col]; column ranges B 1-15, I 16-30, N 31-45, G 46-60, O 61-75; 0 = free square
function makeCard() {
  const cols = range(0, 5).map(c => shuffle(range(c * 15 + 1, 15)).slice(0, 5));
  const card = range(0, 5).map(r => cols.map(col => col[r]));
  card[2][2] = 0;
  return card;
}
function hasBingo(card, called) {
  const hit = (r, c) => card[r][c] === 0 || called.includes(card[r][c]);
  const I = range(0, 5);
  return I.some(r => I.every(c => hit(r, c))) || I.some(c => I.every(r => hit(r, c))) ||
    I.every(i => hit(i, i)) || I.every(i => hit(i, 4 - i));
}

function view(room, p) {
  return { code: room.code, isHost: p.id === room.host, name: p.name, card: p.card, called: room.called,
    winners: room.winners, players: [...room.players.values()].map(x => x.name) };
}
const send = (room, p) => p.stream && p.stream.write(`data: ${JSON.stringify(view(room, p))}\n\n`);
const broadcast = room => { room.touched = Date.now(); room.players.forEach(p => send(room, p)); };

function addPlayer(room, name) {
  const p = { id: crypto.randomUUID(), name: String(name || '').trim().slice(0, 20) || 'Player', card: makeCard() };
  room.players.set(p.id, p);
  return p;
}
function act(action, b) {
  if (action === 'create') {
    if (rooms.size >= 500) return { error: 'Server is full' };
    let code;
    do code = crypto.randomBytes(3).toString('hex').toUpperCase(); while (rooms.has(code));
    const room = { code, players: new Map(), called: [], winners: [], bag: shuffle(range(1, 75)), touched: Date.now() };
    rooms.set(code, room);
    const p = addPlayer(room, b.name);
    room.host = p.id;
    return { code, id: p.id };
  }
  const room = rooms.get(String(b.code || '').toUpperCase());
  if (!room) return { error: 'Room not found' };
  if (action === 'join') {
    if (room.called.length) return { error: 'Game already started' };
    if (room.players.size >= 50) return { error: 'Room is full' };
    const p = addPlayer(room, b.name);
    broadcast(room);
    return { code: room.code, id: p.id };
  }
  if (b.id !== room.host) return { error: 'Only the host can do that' };
  if (action === 'draw') {
    if (room.winners.length || !room.bag.length) return { error: 'Game is over' };
    room.called.push(room.bag.pop());
    room.winners = [...room.players.values()].filter(p => hasBingo(p.card, room.called)).map(p => p.name);
  } else if (action === 'restart') {
    room.called = []; room.winners = []; room.bag = shuffle(range(1, 75));
    room.players.forEach(p => p.card = makeCard());
  } else return { error: 'Unknown action' };
  broadcast(room);
  return { ok: true };
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }
  if (req.method === 'GET' && url.pathname === '/manifest.json') {
    res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
    return res.end(MANIFEST);
  }
  if (req.method === 'GET' && Object.hasOwn(ICONS, url.pathname)) {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    return res.end(Buffer.from(ICONS[url.pathname], 'base64'));
  }
  if (req.method === 'GET' && url.pathname === '/events') {
    const room = rooms.get(url.searchParams.get('code'));
    const p = room && room.players.get(url.searchParams.get('id'));
    if (!p) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    p.stream = res;
    req.on('close', () => { if (p.stream === res) p.stream = null; });
    return send(room, p);
  }
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 1000) req.destroy(); });
    return req.on('end', () => {
      let out;
      try { out = act(url.pathname.slice(5), JSON.parse(body || '{}') || {}); } catch { out = { error: 'Bad request' }; }
      res.writeHead(out.error ? 400 : 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out));
    });
  }
  res.writeHead(404); res.end('Not found');
}).listen(PORT, () => console.log('Bingo running on http://localhost:' + PORT));

// keep connections alive, delete rooms idle for 3 hours
setInterval(() => rooms.forEach((r, code) => {
  r.players.forEach(p => p.stream && p.stream.write(': ping\n\n'));
  if (Date.now() - r.touched > 3 * 3600e3) rooms.delete(code);
}), 25000);
