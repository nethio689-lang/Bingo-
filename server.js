// Multiplayer 75-ball bingo. Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const rooms = new Map();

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
