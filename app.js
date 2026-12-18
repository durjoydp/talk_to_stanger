(async function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const rnd = (n) => Math.floor(Math.random() * n);
  const rid = (n) => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
  const store = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };

  const ADJ = ['Quiet','Sleepy','Curious','Brave','Gentle','Wandering','Cosmic','Cozy','Sunny','Mellow','Clever','Swift','Dreamy','Jolly','Midnight','Amber'];
  const ANI = [['Otter','🦦'],['Fox','🦊'],['Owl','🦉'],['Panda','🐼'],['Whale','🐋'],['Gecko','🦎'],['Hedgehog','🦔'],['Penguin','🐧'],['Koala','🐨'],['Moth','🦋'],['Octopus','🐙'],['Sloth','🦥'],['Rabbit','🐰'],['Crab','🦀'],['Lynx','🐱'],['Duck','🦆']];
  const ICE = [
    "What's a small thing that made you smile this week?",
    "Would you rather always be 10 minutes late or 20 minutes early?",
    "What's the best meal you've ever had?",
    "If you could live in any city for a year, where would it be?",
    "What's a skill you'd love to learn overnight?",
    "Which song never gets old for you?",
    "Would you rather have a rewind button or a pause button for your life?",
    "What did you want to be when you were ten?",
    "What's the most useful thing you own?",
    "Describe your perfect rainy day.",
    "Would you rather speak every language or play every instrument?",
    "What's a place that felt like another planet?",
    "What's something you believed as a kid that turned out wrong?",
    "Which fictional world would you move to?",
    "What's your go-to comfort food?",
    "Would you rather explore the deep ocean or outer space?",
    "What's one tiny habit that improved your life?",
    "If you wrote a book, what would it be about?",
    "What's the kindest thing a stranger ever did for you?",
    "Coffee, tea, or something stranger?",
    "What's a hobby you'd never admit to at a party?",
    "What's the last thing that made you laugh out loud?",
    "Would you rather be famous for a year or unknown but comfortable?",
    "What are you looking forward to next month?"
  ];
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const BEATS = { r: 's', p: 'r', s: 'p' };
  const HANDS = [['r','✊','Rock'],['p','✋','Paper'],['s','✌️','Scissors']];

  const newAlias = () => { const a = ADJ[rnd(ADJ.length)], an = ANI[rnd(ANI.length)]; return { alias: a + ' ' + an[0], emoji: an[1], hue: rnd(360) }; };
  const uid = 'u' + rid(12);
  let me = newAlias();

  const S = {
    phase: 'lobby', lobby: new Map(), rid: null, partner: null, peer: null, roomStart: 0,
    msgs: new Map(), ttt: null, rps: null, unsubs: [], leftRooms: new Set(), matching: false,
    usedCards: new Set(), lastPeer: '', serverOk: false, noteTimer: null, crowd: 0, lobbyUnsub: null, partnerSeen: false, tttMade: false, rpsMade: false, rpsDone: -1, game: 'ttt'
  };
  let db = null, configured = false;
  const cfg = window.FIREBASE_CONFIG;
  const hasKeys = !!(cfg && cfg.apiKey && !/^YOUR_/.test(cfg.apiKey));

  let skew = 0;
  const now = () => Date.now() + skew;
  const fresh = (d) => d && now() - (d.seen || 0) < 70000;
  const expiry = () => new Date(Date.now() + 864e5);
  const myDoc = () => db.doc('lobby/' + uid);
  const isNarrow = () => window.matchMedia('(max-width:860px)').matches;
  let tt; const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500); };
  const errMsg = (e) => {
    const c = (e && e.code) || '';
    if (/permission/.test(c)) return 'The database rules block this. Publish firestore.rules in Firebase, then try again.';
    if (/unavailable|not-found|deadline/.test(c)) return "Can't reach the database. Make sure Firestore is created in your Firebase project.";
    return 'Something went wrong' + (c ? ' (' + c + ')' : '') + '. Try again.';
  };
  const paint = (node, p) => { node.textContent = p.emoji; node.style.background = 'hsl(' + p.hue + ' 55% 24%)'; node.style.boxShadow = '0 0 0 2px hsl(' + p.hue + ' 80% 65%)'; };

  /* ---------- night sky ---------- */
  const cv = $('#sky'), cx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 0, H = 0, stars = [], lans = [];
  function seedSky() {
    stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + .3, p: Math.random() * 6.28 }));
    lans = Array.from({ length: 8 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 12 + Math.random() * 20, v: 8 + Math.random() * 14, ph: Math.random() * 6.28, h: 28 + Math.random() * 14 }));
  }
  function sizeSky() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); seedSky(); drawSky(0);
  }
  let last = 0;
  function drawSky(t) {
    const dt = last ? Math.min((t - last) / 1000, .1) : 0; last = t;
    cx.clearRect(0, 0, W, H);
    for (const s of stars) {
      cx.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(t / 900 + s.p));
      cx.fillStyle = '#f3eee4'; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.28); cx.fill();
    }
    for (const l of lans) {
      l.y -= l.v * dt; if (l.y < -60) { l.y = H + 60; l.x = Math.random() * W; }
      const x = l.x + Math.sin(t / 1800 + l.ph) * 14, y = l.y, s = l.s;
      const g = cx.createRadialGradient(x, y, 0, x, y, s * 3.2);
      g.addColorStop(0, 'hsla(' + l.h + ',100%,65%,.35)'); g.addColorStop(1, 'hsla(' + l.h + ',100%,65%,0)');
      cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, s * 3.2, 0, 6.28); cx.fill();
      cx.fillStyle = 'hsl(' + l.h + ',100%,66%)';
      cx.beginPath(); cx.ellipse(x, y, s * .55, s * .75, 0, 0, 6.28); cx.fill();
      cx.fillStyle = 'rgba(255,230,170,.55)'; cx.beginPath(); cx.ellipse(x, y - s * .05, s * .25, s * .5, 0, 0, 6.28); cx.fill();
    }
    cx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(drawSky);
  }
  window.addEventListener('resize', sizeSky);
  sizeSky(); if (!reduce) requestAnimationFrame(drawSky);

  /* ---------- lobby ---------- */
  function renderMe() { paint($('#meAv'), me); $('#meName').textContent = me.alias; paint($('#searchAv'), me); }
  function renderCrowd() {
    $('#crowd').textContent = db ? 'Two people have to press the button at the same time to be paired. Open the page on a second device to try it yourself.' : '';
  }
  function setFindState() {
    const b = $('#find'), note = $('#accessNote');
    if (!configured) {
      b.disabled = true; b.textContent = 'Setup needed'; note.hidden = false;
      note.textContent = hasKeys
        ? "Couldn't load Firebase. Check your connection or turn off the ad blocker for this page."
        : 'Add your Firebase keys to js/config.js, then reload. The README has the five-minute steps.';
      return;
    }
    if (!db) { b.disabled = true; b.textContent = 'Chat unavailable'; return; }
    b.disabled = false; b.textContent = 'Find a stranger'; note.hidden = true;
  }
  $('#reroll').onclick = () => { me = newAlias(); renderMe(); };

  function show() {
    for (const p of ['lobby', 'search', 'room']) $('#v-' + p).hidden = S.phase !== p;
    document.body.dataset.phase = S.phase;
    renderCrowd();
    if (S.phase === 'room') { S.lastPeer = ''; renderPeer(); renderLog(); renderTTT(); renderRPS(); renderIce(); }
  }

  let hb = null, hbBusy = false;
  function startHeartbeat() {
    stopHeartbeat();
    hb = setInterval(async () => {
      if (hbBusy || !db || S.phase === 'lobby') return;
      hbBusy = true; try { await myDoc().update({ seen: now() }); } catch (e) { /* ignore */ }
      hbBusy = false;
    }, 25000);
  }
  function stopHeartbeat() { if (hb) clearInterval(hb); hb = null; }

  $('#find').onclick = async () => {
    if (!db || S.phase !== 'lobby') return;
    S.phase = 'search'; S.serverOk = false; show();
    const note = $('#searchNote'); note.hidden = true;
    clearTimeout(S.noteTimer);
    S.noteTimer = setTimeout(() => {
      if (S.phase === 'search' && !S.serverOk) {
        note.hidden = false;
        note.textContent = "Still can't reach the database. In Firebase, check that Firestore is created and the rules are published.";
      }
    }, 12000);
    try {
      const t0 = Date.now();
      await myDoc().set({ uid, alias: me.alias, emoji: me.emoji, hue: me.hue, joinedAt: t0, seen: t0, room: null, partner: null, expireAt: expiry(), ts: firebase.firestore.FieldValue.serverTimestamp() });
      try { const snap = await myDoc().get(); const ts = snap.exists && snap.data().ts; if (ts && ts.toMillis) skew = ts.toMillis() - t0; } catch (e) { /* keep skew 0 */ }
      if (S.phase !== 'search') return;
      const t1 = now();
      await myDoc().update({ joinedAt: t1, seen: t1 });
      if (S.phase !== 'search') return;
      startHeartbeat(); S.lobby = new Map(); watchLobby();
    } catch (e) {
      clearTimeout(S.noteTimer);
      S.phase = 'lobby'; show(); toast(errMsg(e));
    }
  };
  async function backToLobby() {
    S.phase = 'lobby'; clearTimeout(S.noteTimer); stopHeartbeat(); unwatch(); S.lobby = new Map(); show();
    try { await myDoc().delete(); } catch (e) { /* ignore */ }
    refreshCrowd();
  }
  $('#cancel').onclick = backToLobby;

  /* ---------- listeners (kept narrow to stay inside the free Firestore quota) ---------- */
  function unwatch() { if (S.lobbyUnsub) { try { S.lobbyUnsub(); } catch (e) { /* ignore */ } S.lobbyUnsub = null; } }
  function watchLobby() {
    unwatch();
    S.lobbyUnsub = db.collection('lobby').where('seen', '>', now() - 90000).onSnapshot((snap) => {
      if (!snap.metadata.fromCache) { S.serverOk = true; const n = $('#searchNote'); if (n) n.hidden = true; }
      S.lobby = new Map(snap.docs.map((d) => [d.id, d.data()]));
      onLobby();
    }, (e) => {
      const n = $('#searchNote'); if (n) { n.hidden = false; n.textContent = errMsg(e); }
      toast(errMsg(e));
    });
  }
  function watchPartner(pid) {
    unwatch();
    S.lobbyUnsub = db.doc('lobby/' + pid).onSnapshot((s) => {
      if (s.exists) S.lobby.set(pid, s.data()); else S.lobby.delete(pid);
      onLobby();
    }, () => {});
  }
  function refreshCrowd() { renderCrowd(); }

  /* ---------- matching ---------- */
  function onLobby() {
    renderCrowd();
    if (S.phase === 'search') tryMatch();
    else if (S.phase === 'room') renderPeer();
  }
  async function tryMatch() {
    if (S.matching) return;
    const mine = S.lobby.get(uid); if (!mine) return;
    const ok = (r) => r && !S.leftRooms.has(r);
    if (ok(mine.room)) return enterRoom(mine.room, mine.partner);
    for (const [id, d] of S.lobby) {
      if (id !== uid && fresh(d) && d.partner === uid && ok(d.room)) return enterRoom(d.room, id);
    }
    const waiting = [...S.lobby.entries()].filter(([, d]) => fresh(d) && !d.room)
      .sort((a, b) => (a[1].joinedAt - b[1].joinedAt) || (a[0] < b[0] ? -1 : 1));
    const i = waiting.findIndex(([id]) => id === uid); if (i < 0) return;
    const j = i % 2 === 0 ? i + 1 : i - 1;
    if (j < 0 || j >= waiting.length) return;
    const [pid, pd] = waiting[j];
    const room = [uid, pid].sort().join('-') + '-' + Math.max(mine.joinedAt, pd.joinedAt).toString(36);
    return enterRoom(room, pid);
  }
  async function enterRoom(room, pid) {
    if (S.matching) return; S.matching = true; clearTimeout(S.noteTimer);
    try { await myDoc().update({ room, partner: pid }); } catch (e) { S.matching = false; return; }
    const pd = S.lobby.get(pid) || {};
    S.peer = { alias: pd.alias || 'Stranger', emoji: pd.emoji || '🙂', hue: pd.hue == null ? 200 : pd.hue };
    S.rid = room; S.partner = pid; S.roomStart = Date.now();
    S.partnerSeen = false; S.lobby = new Map([[pid, pd]]); watchPartner(pid);
    S.msgs.clear(); S.ttt = null; S.rps = null; S.tttMade = false; S.rpsMade = false; S.rpsDone = -1; S.usedCards.clear();
    S.phase = 'room'; S.matching = false;
    subscribeRoom(); setPane('chat'); setGame('ttt'); show();
  }
  const amX = () => uid === [uid, S.partner].sort()[0];
  const newTtt = (g, round) => {
    const [x, o] = [uid, S.partner].sort();
    return { board: '.........', turn: round % 2 ? 'O' : 'X', round, x, o, winner: null, line: null, scores: g ? g.scores : { X: 0, O: 0, D: 0 }, expireAt: expiry() };
  };
  const newRps = (g, round) => {
    const [x, o] = [uid, S.partner].sort();
    return { round, x, o, picks: {}, resolved: false, result: null, scores: g ? g.scores : { [x]: 0, [o]: 0 }, expireAt: expiry() };
  };
  function subscribeRoom() {
    const base = 'rooms/' + S.rid;
    S.unsubs.push(db.collection(base + '/msgs').orderBy('ts', 'desc').limit(200).onSnapshot((snap) => {
      let theirs = false;
      snap.docChanges().forEach((c) => {
        if (c.type === 'removed') return;
        const d = c.doc.data(); S.msgs.set(c.doc.id, d);
        if (c.type === 'added' && d.from !== uid) theirs = true;
      });
      renderLog(); renderIce();
      if (theirs && isNarrow() && $('.room-body').dataset.pane === 'play') $('#tabChat').classList.add('dot');
    }, () => toast('Lost the connection to the chat.')));
    S.unsubs.push(db.doc(base + '/game/ttt').onSnapshot((s) => {
      if (s.exists) S.ttt = s.data();
      else if (!S.tttMade && amX() && !s.metadata.fromCache) { S.tttMade = true; db.doc(base + '/game/ttt').set(newTtt(null, 0)).catch(() => {}); }
      renderTTT();
    }));
    S.unsubs.push(db.doc(base + '/game/rps').onSnapshot((s) => {
      if (s.exists) {
        const g = S.rps = s.data();
        const p = g.picks || {};
        if (g.x === uid && !g.resolved && p[g.x] && p[g.o] && S.rpsDone !== g.round) { S.rpsDone = g.round; finalizeRps(g); }
      } else if (!S.rpsMade && amX() && !s.metadata.fromCache) { S.rpsMade = true; db.doc(base + '/game/rps').set(newRps(null, 0)).catch(() => {}); }
      renderRPS();
    }));
  }
  function peerState() {
    const pd = S.lobby.get(S.partner), young = Date.now() - S.roomStart;
    if (pd && pd.room === S.rid) S.partnerSeen = true;
    if (!pd) return (!S.partnerSeen && young < 8000) ? 'connecting' : 'left';
    if (pd.room !== S.rid) return (!S.partnerSeen && !pd.room && young < 15000) ? 'connecting' : 'left';
    return fresh(pd) ? 'here' : 'away';
  }

  /* ---------- room chrome ---------- */
  function renderPeer() {
    const st = peerState();
    paint($('#peerAv'), S.peer); $('#peerName').textContent = S.peer.alias;
    const ps = $('#peerStatus'); ps.dataset.s = st;
    ps.textContent = { here: 'Online', away: 'Went quiet', left: 'Left the chat', connecting: 'Joining…' }[st];
    const bn = $('#banner'), bt = $('#bannerText'), bb = $('#bannerNext');
    bn.hidden = st === 'here';
    bb.hidden = st !== 'left';
    bt.textContent = st === 'left' ? S.peer.alias + ' left. This chat stays here until you move on.'
      : st === 'away' ? S.peer.alias + ' went quiet. They may be back.'
      : 'Waiting for ' + S.peer.alias + ' to join…';
    const gone = st === 'left';
    $('#msg').disabled = gone; $('#composer .send').disabled = gone;
    if (S.lastPeer !== st) { S.lastPeer = st; renderTTT(); renderRPS(); }
  }
  function setPane(p) {
    $('.room-body').dataset.pane = p;
    $('#tabChat').classList.toggle('on', p === 'chat'); $('#tabPlay').classList.toggle('on', p === 'play');
    if (p === 'chat') { $('#tabChat').classList.remove('dot'); const l = $('#log'); l.scrollTop = l.scrollHeight; }
  }
  $('#tabChat').onclick = () => setPane('chat');
  $('#tabPlay').onclick = () => setPane('play');
  function setGame(g) {
    S.game = g;
    for (const b of document.querySelectorAll('#gameTabs button')) b.classList.toggle('on', b.dataset.game === g);
    for (const k of ['ttt', 'rps', 'ice']) $('#g-' + k).hidden = k !== g;
  }
  $('#gameTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setGame(b.dataset.game); };

  /* ---------- chat ---------- */
  function renderLog() {
    const log = $('#log');
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
    const rows = [...S.msgs].map(([id, m]) => Object.assign({ id }, m)).sort((a, b) => (a.ts - b.ts) || (a.id < b.id ? -1 : 1));
    const frag = document.createDocumentFragment();
    frag.append(el('div', 'sysline', "You're connected to " + S.peer.alias + '. Say hi, or draw an icebreaker card from the Play panel.'));
    for (const m of rows) {
      const mine = m.from === uid;
      if (m.kind === 'card') {
        const c = el('div', 'icecard'); c.append(el('small', null, 'Icebreaker · drawn by ' + (mine ? 'you' : S.peer.alias)), el('p', null, m.text)); frag.append(c);
      } else {
        const b = el('div', 'msg ' + (mine ? 'me' : 'them'), m.text); b.title = new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); frag.append(b);
      }
    }
    log.replaceChildren(frag);
    if (near || rows.length < 2) log.scrollTop = log.scrollHeight;
  }
  let lastSend = 0;
  async function send(text, kind) {
    await db.collection('rooms/' + S.rid + '/msgs').add({ from: uid, text, ts: now(), kind: kind || 'msg', expireAt: expiry() });
  }
  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#msg'), t = inp.value.trim();
    if (!t || !db || S.phase !== 'room' || peerState() === 'left' || Date.now() - lastSend < 350) return;
    lastSend = Date.now(); inp.value = '';
    send(t).catch(() => { toast("Message didn't send. Try again."); inp.value = t; });
  });

  /* ---------- icebreakers ---------- */
  function renderIce() {
    const cards = [...S.msgs.values()].filter((m) => m.kind === 'card').sort((a, b) => a.ts - b.ts);
    const box = $('#lastCard');
    if (!cards.length) { box.textContent = 'No card drawn yet.'; box.className = 'lastcard empty'; return; }
    box.textContent = cards[cards.length - 1].text; box.className = 'lastcard';
  }
  $('#draw').onclick = () => {
    if (S.phase !== 'room' || peerState() === 'left') return;
    if (S.usedCards.size >= ICE.length) S.usedCards.clear();
    let i; do { i = rnd(ICE.length); } while (S.usedCards.has(i));
    S.usedCards.add(i);
    send(ICE[i], 'card').then(() => { if (isNarrow()) setPane('chat'); }).catch(() => toast("Couldn't draw a card. Try again."));
  };

  /* ---------- tic-tac-toe ---------- */
  function judge(b) {
    for (const l of LINES) if (b[l[0]] !== '.' && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { winner: b[l[0]], line: l };
    return b.includes('.') ? { winner: null, line: null } : { winner: 'draw', line: null };
  }
  function renderTTT() {
    if (S.phase !== 'room') return;
    const g = S.ttt, box = $('#board'), gone = peerState() === 'left';
    const you = g ? (g.x === uid ? 'X' : 'O') : null;
    box.replaceChildren();
    for (let i = 0; i < 9; i++) {
      const v = g ? g.board[i] : '.';
      const c = el('button', 'cell' + (v === 'X' ? ' x' : v === 'O' ? ' o' : '') + (g && g.line && g.line.includes(i) ? ' win' : ''), v === 'X' ? '✕' : v === 'O' ? '○' : '');
      c.type = 'button';
      c.setAttribute('aria-label', 'Square ' + (i + 1) + (v === '.' ? ', empty' : v === 'X' ? ', cross' : ', circle'));
      c.disabled = !g || !!g.winner || v !== '.' || g.turn !== you || gone;
      c.onclick = () => tttMove(i);
      box.append(c);
    }
    $('#tThemName').textContent = S.peer.alias;
    if (g) { const them = you === 'X' ? 'O' : 'X'; $('#tYou').textContent = g.scores[you]; $('#tThem').textContent = g.scores[them]; $('#tDraw').textContent = g.scores.D; }
    let t;
    if (!g) t = 'Setting up the board…';
    else if (g.winner === 'draw') t = "It's a draw.";
    else if (g.winner) t = g.winner === you ? 'You win!' : S.peer.alias + ' wins.';
    else if (gone) t = 'Game paused.';
    else t = g.turn === you ? 'Your move. You are ' + (you === 'X' ? '✕' : '○') + '.' : 'Waiting for ' + S.peer.alias + '…';
    $('#tStatus').textContent = t;
    $('#tAgain').hidden = !(g && g.winner) || gone;
  }
  async function tttMove(i) {
    const g = S.ttt; if (!g || g.winner) return;
    const you = g.x === uid ? 'X' : 'O';
    if (g.turn !== you || g.board[i] !== '.') return;
    const b = g.board.slice(0, i) + you + g.board.slice(i + 1), r = judge(b);
    const scores = Object.assign({}, g.scores);
    if (r.winner) scores[r.winner === 'draw' ? 'D' : r.winner]++;
    try { await db.doc('rooms/' + S.rid + '/game/ttt').set(Object.assign({}, g, { board: b, turn: you === 'X' ? 'O' : 'X', winner: r.winner, line: r.line, scores })); }
    catch (e) { toast("That move didn't go through."); }
  }
  $('#tAgain').onclick = () => {
    const g = S.ttt; if (!g || !g.winner) return;
    db.doc('rooms/' + S.rid + '/game/ttt').set(newTtt(g, g.round + 1)).catch(() => toast("Couldn't start a new game."));
  };

  /* ---------- rock paper scissors ---------- */
  function finalizeRps(g) {
    const a = g.picks[g.x], b = g.picks[g.o];
    let result = 'draw'; if (a !== b) result = BEATS[a] === b ? g.x : g.o;
    const scores = Object.assign({}, g.scores); if (result !== 'draw') scores[result] = (scores[result] || 0) + 1;
    return db.doc('rooms/' + S.rid + '/game/rps').set(Object.assign({}, g, { resolved: true, result, scores })).catch(() => { S.rpsDone = -1; });
  }
  function renderRPS() {
    if (S.phase !== 'room') return;
    const g = S.rps, gone = peerState() === 'left';
    const picks = (g && g.picks) || {}, mine = picks[uid], theirs = picks[S.partner];
    $('#rThemName').textContent = S.peer.alias;
    $('#rYou').textContent = g && g.scores[uid] || 0; $('#rThem').textContent = g && g.scores[S.partner] || 0;
    const hands = $('#hands'); hands.replaceChildren();
    for (const [k, em, nm] of HANDS) {
      const b = el('button', 'hand' + (mine === k ? ' mine' : '')); b.type = 'button';
      b.append(el('span', null, em), document.createTextNode(nm));
      b.disabled = !g || !!mine || g.resolved || gone;
      b.onclick = () => rpsPick(k);
      hands.append(b);
    }
    const rv = $('#rReveal'); rv.replaceChildren();
    const em = (k) => HANDS.find((h) => h[0] === k)[1];
    let t;
    if (!g) t = 'Setting up the game…';
    else if (g.resolved) {
      const y = el('div'); y.append(el('div', null, em(picks[uid])), el('small', null, 'You'));
      const o = el('div'); o.append(el('div', null, em(picks[S.partner])), el('small', null, S.peer.alias));
      rv.append(y, el('div', null, 'vs'), o);
      t = g.result === 'draw' ? 'Same pick. A draw.' : g.result === uid ? 'You win this round!' : S.peer.alias + ' wins this round.';
    }
    else if (gone) t = 'Game paused.';
    else if (mine) t = 'Locked in. Waiting for ' + S.peer.alias + '…';
    else if (theirs) t = S.peer.alias + ' has picked. Your turn.';
    else t = 'Pick one.';
    $('#rStatus').textContent = t;
    $('#rAgain').hidden = !(g && g.resolved) || gone;
  }
  function rpsPick(k) {
    const g = S.rps; if (!g || g.resolved || (g.picks || {})[uid]) return;
    db.doc('rooms/' + S.rid + '/game/rps').set({ picks: { [uid]: k } }, { merge: true }).catch(() => toast("Your pick didn't go through."));
  }
  $('#rAgain').onclick = () => {
    const g = S.rps; if (!g || !g.resolved) return;
    db.doc('rooms/' + S.rid + '/game/rps').set(newRps(g, g.round + 1)).catch(() => toast("Couldn't start the next round."));
  };

  /* ---------- leaving ---------- */
  async function cleanup(room) {
    const base = 'rooms/' + room;
    try { const q = await db.collection(base + '/msgs').where('from', '==', uid).limit(300).get(); for (const d of q.docs) await db.doc(base + '/msgs/' + d.id).delete(); } catch (e) { /* ignore */ }
    try { await db.doc(base + '/game/ttt').delete(); await db.doc(base + '/game/rps').delete(); } catch (e) { /* ignore */ }
  }
  async function exitRoom(requeue) {
    const room = S.rid; if (!room) return;
    S.leftRooms.add(room);
    S.unsubs.forEach((u) => { try { u(); } catch (e) { /* ignore */ } }); S.unsubs = [];
    S.rid = null; S.partner = null; unwatch();
    if (requeue) {
      S.phase = 'search'; S.lobby = new Map(); show(); watchLobby();
      try { await myDoc().update({ room: null, partner: null, joinedAt: now(), seen: now() }); } catch (e) { toast("Couldn't rejoin the queue."); }
    } else { await backToLobby(); }
    cleanup(room);
  }
  $('#next').onclick = () => exitRoom(true);
  $('#bannerNext').onclick = () => exitRoom(true);
  $('#leave').onclick = () => exitRoom(false);
  window.addEventListener('pagehide', () => { if (db && S.phase !== 'lobby') { try { myDoc().delete(); } catch (e) { /* ignore */ } } });

  /* ---------- go ---------- */
  renderMe(); show();
  configured = hasKeys && !!window.firebase;
  if (configured) {
    try { firebase.initializeApp(window.FIREBASE_CONFIG); db = firebase.firestore(); } catch (e) { db = null; }
    if (db) { try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { /* ignore */ } }
  }
  setFindState();
  if (!db) return;
  refreshCrowd();
  db.collection('lobby').where('seen', '<', Date.now() - 600000).limit(5).get()
    .then((q) => q.docs.forEach((d) => d.ref.delete())).catch(() => {});
  setInterval(onLobby, 5000);
})();
