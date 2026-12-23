/* HANDZO online layer: auth session, server state, saves, friends auction rooms. */
(function (global) {
  'use strict';
  const cfg = global.HANDZO_CONFIG || {};
  const sb = global.supabase && global.supabase.createClient
    ? global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  let hooks = null, user = null, ready = false, loading = false, loadedUid = null;
  let saveTimer = null, lastDoc = '', config = {};
  let room = null, live = null, arena = false, arenaEl = null, seen = '', balls = [], paid = '', members = [], channel = null, ticker = null, skew = 0, ticks = 0, codeDraft = '', panelEl = null, busy = false;
  const invite = new URLSearchParams(global.location.search).get('room');

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ERRORS = {
    auth_required: 'Sign in first.', insufficient_funds: 'Not enough coins.', no_ticket: 'You need a Room Ticket.',
    room_not_found: 'Room not found.', room_full: 'Room is full (22 players).', already_started: 'Auction already started.',
    bid_too_low: 'Bid is too low.', purse_exceeded: 'Keep 50 per empty squad slot.', lot_closed: 'Bidding closed.',
    squad_full: 'Your squad is full.', already_leading: 'You already lead this lot.', ad_limit: 'Daily ad limit reached.',
    pick_two_captains: 'Pick two different captains.', ball_over: 'That ball is already over.',
    not_your_turn: 'Not your turn.', draft_not_done: 'Finish the draft first.', win_locked: 'Win goal not reached.', all_owned: 'All skins owned!',
  };
  const message = (e) => ERRORS[e && e.message] || (e && e.message) || 'Network error.';
  const status = (s) => { if (hooks) hooks.status(s); };

  async function call(name, args) {
    if (!sb || !user || !global.navigator.onLine) { status('ONLINE REQUIRED'); throw new Error('auth_required'); }
    const res = await sb.rpc(name, args || {});
    if (res.error) throw res.error;
    return res.data;
  }

  async function load() {
    if (!user || loading) return;
    loading = true;
    status('CONNECTING...');
    try {
      const state = await call('get_state');
      const c = await sb.from('game_config').select('key, value');
      if (c.error) throw c.error;
      config = Object.fromEntries(c.data.map((r) => [r.key, r.value]));
      hooks.load(state, user);
      ready = true;
      loadedUid = user.id;
      status('CLOUD SYNCED');
      hooks.render();
      await resumeRoom();
    } catch (e) {
      ready = false;
      status('ONLINE REQUIRED');
      hooks.toast(message(e));
    } finally { loading = false; }
  }

  async function flush() {
    global.clearTimeout(saveTimer);
    saveTimer = null;
    if (!ready) return;
    const doc = hooks.snapshot();
    const text = JSON.stringify(doc);
    if (text === lastDoc) return;
    try {
      await call('save_profile', { p_doc: doc });
      lastDoc = text;
      status('CLOUD SYNCED');
    } catch (e) {
      status('ONLINE REQUIRED');
      hooks.toast(`Save failed: ${message(e)}`);
    }
  }

  function queueSave() {
    if (!ready) return;
    global.clearTimeout(saveTimer);
    saveTimer = global.setTimeout(flush, 600);
  }

  function init(h) {
    hooks = h;
    if (!sb) { status('ONLINE REQUIRED'); return; }
    status('CONNECTING...');
    sb.auth.onAuthStateChange((event, session) => {
      // Deferred: calling Supabase inside this callback can deadlock supabase-js.
      global.setTimeout(() => {
        const next = session ? session.user : null;
        if (loadedUid && (!next || next.id !== loadedUid)) { global.location.reload(); return; }
        user = next;
        hooks.user(user);
        if (!user) status('ONLINE REQUIRED');
        else if (!ready) load();
      }, 0);
    });
    global.addEventListener('offline', () => { ready = false; status('ONLINE REQUIRED'); });
    global.addEventListener('online', load);
    panelListeners();
  }

  // ---------------- friends auction ----------------
  async function resumeRoom() {
    try {
      if (invite && !room) return await enter(await call('join_room', { p_code: invite, p_name: hooks.name() }));
      const res = await sb.from('auction_members').select('room_id, joined_at, auction_rooms!inner(status)')
        .eq('user_id', user.id).in('auction_rooms.status', ['lobby', 'bidding'])
        .order('joined_at', { ascending: false }).limit(1);
      if (res.data && res.data[0]) return await enter(res.data[0].room_id);
      const running = await sb.from('live_matches').select('room_id').eq('status', 'playing').limit(1);
      if (running.data && running.data[0]) await enter(running.data[0].room_id);
    } catch (e) { hooks.toast(message(e)); }
  }

  async function enter(id) {
    exit();
    room = { id };
    channel = sb.channel(`room:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_rooms', filter: `id=eq.${id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_members', filter: `room_id=eq.${id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_matches', filter: `room_id=eq.${id}` }, refresh)
      .subscribe();
    ticker = global.setInterval(tick, 1000);
    await refresh();
    hooks.open();
  }

  function exit() {
    if (channel) sb.removeChannel(channel);
    global.clearInterval(ticker);
    channel = ticker = room = live = null;
    arena = false;
    seen = '';
    balls = [];
    members = [];
  }

  async function refresh() {
    if (!room) return;
    const id = room.id;
    try {
      const data = await call('get_room', { p_room: id });
      if (!room || room.id !== id) return;
      skew = Date.parse(data.now) - Date.now();
      room = data.room;
      members = data.members || [];
      const before = live && live.status;
      live = data.live || null;
      track();
      if (live && live.status === 'playing' && before !== 'playing') { arena = true; hooks.showLive(); }
      // Reload the wallet once per finished match so a won ticket shows up.
      const done = live && live.status === 'finished' ? `${id}:${live.seq}:${live.deadline}` : '';
      if (done && done !== paid) { hooks.money(await call('get_state')); paid = done; hooks.render(); }
      if (room.status === 'cancelled') { exit(); hooks.toast('The host closed the room.'); }
    } catch (e) { if (e.message === 'not_member') exit(); }
    draw();
  }

  const secondsLeft = () => {
    const end = live && live.status === 'playing' ? live.deadline : room && room.deadline;
    return end ? Math.max(0, Math.ceil((Date.parse(end) - Date.now() - skew) / 1000)) : 0;
  };

  // Remember the balls of this innings for the scoreboard dots.
  function track() {
    if (!live) { balls = []; seen = ''; return; }
    const key = `${live.innings}:${live.seq}`;
    if (key === seen) return;
    if (!live.balls) balls = [];
    else if (seen && live.last_bat) balls = [...balls, live.last_out ? 'W' : String(live.last_bat)].slice(-6);
    seen = key;
  }

  async function tick() {
    if (!room || !ready) return;
    const left = secondsLeft();
    for (const root of [panelEl, arenaEl]) {
      if (!root) continue;
      const el = root.querySelector('[data-hz-timer]');
      if (el) el.textContent = `${left}s`;
      const bar = root.querySelector('[data-hz-bar]');
      if (bar) bar.style.width = `${Math.min(100, left * 10)}%`;
    }
    ticks += 1;
    const playing = live && live.status === 'playing';
    if (left === 0 && (playing || room.status === 'bidding')) {
      try { await call(playing ? 'live_timeout' : 'settle_lot', { p_room: room.id }); } catch (_) {}
      refresh();
    } else if (playing || ticks % 3 === 0) refresh(); // fallback if realtime drops
  }

  const button = (act, label, tone, val, off) =>
    `<button type="button" class="btn ${tone}" style="min-height:48px" data-hz="${act}" data-val="${esc(val)}" ${off || busy ? 'disabled' : ''}>${label}</button>`;
  const member = (id) => members.find((m) => m.user_id === id) || {};
  const tone = (t) => (t === 'A' ? '#F5B942' : '#00D4FF');
  const isCaptain = (id) => id === room.captain_a || id === room.captain_b;

  // ---------- live match: same arena layout as the CPU match ----------
  function liveHtml() {
    const me = member(user.id);
    const bat = live.batting, bowl = bat === 'A' ? 'B' : 'A';
    const playing = live.status === 'playing';
    const role = !playing ? null : user.id === live.batter ? 'BAT' : user.id === live.bowler ? 'BOWL' : null;
    const runs = bat === 'A' ? live.runs_a : live.runs_b;
    const chase = live.target && playing
      ? `Target ${live.target} · Need ${Math.max(0, live.target - runs)} from ${live.overs * 6 - live.balls} balls` : '';
    const result = live.winner === 'TIE' ? 'MATCH TIED' : `TEAM ${live.winner} WINS`;
    const callout = !playing ? result : live.last_bat ? (live.last_out ? 'OUT!' : `+${live.last_bat} RUNS`) : '';

    let dock;
    if (!playing) {
      const host = room.host_id === user.id;
      dock = `<div style="width:100%;max-width:660px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">
        <div class="display-font text-gold" style="font-size:26px;font-weight:900">${result}${live.winner === me.team ? ' &middot; YOU WON!' : ''}</div>
        <div style="font-size:12px;color:#CBD5E1">A ${live.runs_a} &middot; B ${live.runs_b}${live.winner !== 'TIE' && members.length >= 4 ? ' &middot; Winning team gets 1 Room Ticket (max 2 a day)' : ''}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          ${host ? [1, 2, 5].map((n) => button('live', `Rematch ${n} Ov`, 'btn-gold', n)).join('') : ''}
          ${button('back', 'Back to Room', 'btn-dark')}
        </div></div>`;
    } else {
      const prompt = !role ? 'Watching &middot; your turn will come'
        : live.picked ? 'Locked in &middot; waiting for the other player'
        : `You are ${role === 'BAT' ? 'BATTING' : 'BOWLING'} &middot; Tap 1–6`;
      dock = `<div style="width:100%;max-width:660px;margin:0 auto;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#94A3B8;padding:0 4px">
          <span>${prompt}</span><span class="mono text-gold" data-hz-timer>${secondsLeft()}s</span></div>
        <div class="finger-grid">${[1, 2, 3, 4, 5, 6].map((n) => `
          <button type="button" class="finger-pad ${n === 6 ? 'pad-six' : n === 4 ? 'pad-four' : ''}" data-hz="pick" data-val="${n}" ${!role || live.picked || busy ? 'disabled' : ''}>
            <span class="finger-num">${n}</span><span class="finger-lbl">${n === 6 ? 'THUMB' : n === 4 ? 'FOUR' : 'RUN'}</span>
          </button>`).join('')}</div></div>`;
    }

    const end = (cls, team, id, value, orient, label) => `
      <div class="duel-end ${cls}">
        <div class="duel-nameplate ${cls === 'duel-player' ? 'player' : 'cpu'}" style="border-color:${tone(team)}AA">
          ${hooks.emblem(team === 'A' ? 'bolt' : 'shield', tone(team), 14)}
          <span class="duel-name-full">${esc(member(id).name || `Team ${team}`)}</span>
          <span class="duel-name-tag">${label}</span>
        </div>
        ${cls === 'duel-player' ? '<div class="player-hand-row">' : ''}
          <div class="hand-stage-slot"><div class="hand-shake-wrap ${cls === 'duel-player' ? 'hand-player' : 'hand-cpu'} ${value ? 'is-revealing' : ''}">${hooks.hand(value || 0, orient, tone(team))}</div></div>
        ${cls === 'duel-player' ? '</div>' : ''}
        <div class="duel-value-badge ${cls === 'duel-player' ? 'player' : 'cpu'} ${value ? 'revealed' : ''}">
          ${value ? `<span class="duel-val-num">${value}</span><span class="duel-val-sub">${value === 6 ? 'THUMB' : 'PICK'}</span>` : `<span class="duel-val-sub">${label}</span>`}
        </div>
      </div>`;

    return `<div class="arena-live-shell">
      <div class="arena-main">
        <div class="broadcast-ribbon">
          <div class="broadcast-top">
            <div class="broadcast-score-group">
              <span class="team-tag-chip" style="background:${tone(bat)}">TEAM ${bat}</span>
              <span class="broadcast-score-num">${runs}/${live.wickets}</span>
              <span style="font-size:12px;font-weight:700;color:#CBD5E1">OVR ${Math.floor(live.balls / 6)}.${live.balls % 6}/${live.overs}</span>
              <span class="pill pill-cyan" style="font-size:10px;padding:2px 7px">${role ? (role === 'BAT' ? 'BATTING' : 'BOWLING') : 'LIVE'}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <div class="balls-tracker" aria-label="Last 6 balls">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="ball-dot ${!balls[i] ? '' : balls[i] === 'W' ? 'wicket' : Number(balls[i]) >= 4 ? 'boundary' : 'run'}">${balls[i] || '&middot;'}</span>`).join('')}</div>
              <button type="button" class="pill" style="cursor:pointer;font-size:10px;padding:4px 8px" data-hz="back">Room</button>
            </div>
          </div>
          <div class="broadcast-stats-row">
            <div><strong>BAT:</strong> ${esc(member(live.batter).name || '-')}<span style="color:#475569;margin:0 6px">|</span><strong>BOWL:</strong> ${esc(member(live.bowler).name || '-')}<span style="color:#475569;margin:0 6px">|</span>A <span class="text-gold">${live.runs_a}</span> &middot; B <span class="text-cyan">${live.runs_b}</span></div>
            ${chase ? `<span class="chase-pill">${chase}</span>` : ''}
          </div>
        </div>
        <div class="duel-stage"><div class="duel-faceoff-row">
          ${end('duel-player', bat, live.batter, live.last_bat, 'east', 'BAT')}
          <div class="callout-zone">${callout ? `<div class="callout-banner tone-${live.last_out && playing ? 'crimson' : 'gold'}"><div class="callout-headline">${callout}</div></div>` : '<div class="duel-vs-crest" aria-hidden="true">VS</div>'}</div>
          ${end('duel-cpu', bowl, live.bowler, live.last_bowl, 'west', 'BOWL')}
        </div></div>
      </div>
      <div class="action-dock">${dock}</div>
    </div>`;
  }

  // ---------- room: same cards as the AI auction ----------
  const header = (pill, sub, actions) => `
    <div class="glass-card auction-header-card">
      <div style="min-width:0;flex:1">
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px">
          <span class="pill pill-gold" style="font-size:10px">Online Draft with Friends</span>
          <span class="pill pill-cyan" style="font-size:10px">${pill}</span>
        </div>
        <h1 class="display-font" style="margin:0;font-size:34px;text-transform:uppercase;line-height:1">Friends Auction</h1>
        <div style="font-size:11px;color:#94A3B8;margin-top:3px">${sub}</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${actions}</div>
    </div>`;

  function purseCard(t) {
    const list = members.filter((m) => m.team === t);
    const cap = Math.ceil(members.length / 2);
    const purse = t === 'A' ? room.purse_a : room.purse_b;
    const captain = member(t === 'A' ? room.captain_a : room.captain_b);
    return `<div class="purse-card ${room.status === 'bidding' && room.lead_team === t ? (t === 'A' ? 'leading-you' : 'leading-ai') : ''}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          ${hooks.emblem(t === 'A' ? 'bolt' : 'shield', tone(t), 22)}
          <div style="min-width:0">
            <div style="font-size:10px;font-weight:900;color:${tone(t)};text-transform:uppercase">Captain ${esc(captain.name)}</div>
            <div class="display-font" style="font-size:22px;font-weight:900;line-height:1">TEAM ${t}</div>
          </div>
        </div>
        <div class="display-font ${t === 'A' ? 'text-gold' : 'text-cyan'}" style="font-size:28px;font-weight:900">${purse} <span style="font-size:13px">G</span></div>
      </div>
      <div class="purse-bar-track"><div class="purse-bar-fill" style="width:${purse / 10}%;background:${tone(t)}"></div></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="purse-slots-row">${Array.from({ length: cap }, (_, i) => `<span class="slot-pip ${i < list.length ? (t === 'A' ? 'filled-gold' : 'filled-cyan') : ''}"></span>`).join('')}</div>
        <span style="font-size:11px;font-weight:800;color:#CBD5E1">${list.length} / ${cap}</span>
      </div>
    </div>`;
  }

  const squadCard = (t) => `<div class="glass-card" style="border-color:${tone(t)}88">
    <h2 class="display-font" style="margin:0;font-size:28px;color:${tone(t)}">TEAM ${t}</h2>
    <div style="display:flex;flex-direction:column;gap:7px">${members.filter((m) => m.team === t).map((m) => `
      <div class="draft-player-row ${isCaptain(m.user_id) ? 'is-captain' : ''} ${m.user_id === user.id ? 'is-user-card' : ''}">
        <strong style="font-size:13px;flex:1">${esc(m.name)}${isCaptain(m.user_id) ? ' <span class="pill pill-gold" style="font-size:9px">&#9733; CPT</span>' : ''}</strong>
        <span class="coin-chip coin-gold" style="font-size:10px;padding:3px 7px">${m.price}G</span>
      </div>`).join('')}</div></div>`;

  function html() {
    if (!ready) return '<div class="notice-bar notice-gold">ONLINE REQUIRED: sign in to play Friends Auction.</div>';
    const tickets = hooks.tickets();
    if (!room) {
      return `<h2 class="display-font text-gold" style="margin:0;font-size:24px;text-transform:uppercase">Friends Auction &middot; 2-22 Players</h2>
        <div style="font-size:12px;color:#94A3B8">Room Tickets: <strong class="text-gold">${tickets}</strong></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${button('ticket', `Buy Ticket (${config.ticket_price}G)`, 'btn-gold')}
          ${button('create', 'Create Room (1 Ticket)', 'btn-cyan', '', tickets < 1)}
          <input class="input-field mono" data-hz-code maxlength="6" placeholder="ROOM CODE" value="${esc(codeDraft)}" style="max-width:160px">
          ${button('join', 'Join Room', 'btn-dark')}
        </div>`;
    }
    if (!room.status) return '<div class="notice-bar notice-cyan">CONNECTING...</div>';
    const host = room.host_id === user.id;
    const code = `Room Code <strong class="mono text-gold">${esc(room.code)}</strong>`;

    if (room.status === 'lobby') {
      const options = (pick) => members.map((m, i) => `<option value="${esc(m.user_id)}" ${i === pick ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
      return `${header(`Lobby ${members.length} / 22`, code, button('invite', 'Copy Invite Link', 'btn-ghost-cyan') + button('leave', host ? 'Close Room' : 'Leave', 'btn-danger-soft'))}
        <div class="glass-card">
          <h2 class="display-font text-gold" style="margin:0;font-size:24px;text-transform:uppercase">Players in Room</h2>
          <div style="display:flex;flex-direction:column;gap:7px">${members.map((m) => `<div class="draft-player-row ${m.user_id === user.id ? 'is-user-card' : ''}"><strong style="font-size:13px">${esc(m.name)}</strong></div>`).join('')}</div>
          ${host ? `<div class="grid-2">
              <label class="field-label"><span>Captain A</span><select class="input-field" data-hz-cap="a">${options(0)}</select></label>
              <label class="field-label"><span>Captain B</span><select class="input-field" data-hz-cap="b">${options(1)}</select></label></div>
            ${button('start', '&#9654; Start Auction', 'btn-gradient btn-lg', '', members.length < 2)}`
            : '<div class="notice-bar notice-cyan">Waiting for the host to pick captains...</div>'}
        </div>`;
    }

    const purses = `<div class="auction-purse-grid">${purseCard('A')}${purseCard('B')}</div>`;
    if (room.status === 'bidding') {
      const lot = member(room.lot_user);
      const captain = user.id === room.captain_a ? 'A' : user.id === room.captain_b ? 'B' : null;
      const size = members.filter((m) => m.team === captain).length;
      const cap = Math.ceil(members.length / 2);
      const max = (captain === 'A' ? room.purse_a : room.purse_b) - (cap - 1 - size) * 50;
      const sold = members.filter((m) => m.team && !isCaptain(m.user_id)).length;
      const bid = (step, cls) => {
        const amount = room.current_bid + step;
        const off = !captain || size >= cap || amount > max || room.lead_team === captain || busy;
        return `<button type="button" class="auction-bid-btn ${cls}" data-hz="bid" data-val="${amount}" ${off ? 'disabled' : ''}>
          <span class="bid-main">BID ${amount}G</span><span class="bid-sub">+${step}</span></button>`;
      };
      const box = (label, value) => `<div class="inner-box" style="text-align:center;padding:10px"><div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">${label}</div><div class="display-font text-gold" style="font-size:28px;font-weight:900">${value}</div></div>`;
      return `${header(`Lot ${sold + 1} / ${members.length - 2}`, code, '')}${purses}
        <section class="glass-card lot-stage-card">
          <div class="lot-player-banner"><div style="min-width:0;flex:1">
            <div style="font-size:10px;font-weight:900;color:#94A3B8;text-transform:uppercase">On the block</div>
            <h2 class="display-font" style="margin:0;font-size:38px;font-weight:900;text-transform:uppercase;line-height:1">${esc(lot.name)}</h2></div></div>
          <div class="lot-bid-spotlight">${box('Current Bid', `${room.current_bid}G`)}${box('Status', room.lead_team ? `TEAM ${room.lead_team} LEADS` : 'OPENING')}${box('Time', `<span data-hz-timer>${secondsLeft()}s</span>`)}</div>
          <div class="auction-timer-wrap"><div class="auction-timer-track"><div class="auction-timer-fill" data-hz-bar style="width:${Math.min(100, secondsLeft() * 10)}%"></div></div></div>
          ${captain ? `<div class="auction-bid-controls">${bid(50, 'btn-bid-gold')}${bid(100, 'btn-bid-blue')}</div>`
            : '<div class="notice-bar notice-cyan">Captains are bidding...</div>'}
        </section>`;
    }

    const playing = live && live.status === 'playing';
    const start = playing ? button('arena', '&#9654; Return to Live Match', 'btn-gradient btn-lg')
      : host ? [1, 2, 5].map((n) => button('live', `&#9654; Play Live ${n} Over${n > 1 ? 's' : ''}`, 'btn-gradient btn-lg', n)).join('')
      : '<div class="notice-bar notice-cyan">Waiting for the host to start the live match...</div>';
    return `${header('Draft Complete', code, playing ? '' : button('exit', 'Exit Room', 'btn-dark'))}${purses}
      <div class="glass-card"><div style="display:flex;flex-wrap:wrap;gap:10px">${start}</div></div>
      <div class="draft-squad-grid">${squadCard('A')}${squadCard('B')}</div>`;
  }

  function paint(el, next) {
    if (!el || !el.isConnected) return;
    // Skip identical redraws so open dropdowns and the code field keep focus.
    const key = next.replace(/<span[^>]*data-hz-timer>\d+s<\/span>/g, '').replace(/data-hz-bar style="[^"]*"/, '');
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = next;
  }

  function draw() {
    paint(panelEl, html());
    if (arena && live) paint(arenaEl, liveHtml());
  }

  function mountRooms(view) {
    if (!view || !hooks) return;
    const doc = global.document;
    if (room) {
      view.innerHTML = '';
      panelEl = doc.createElement('div');
      panelEl.className = 'page-wrap';
      view.append(panelEl);
    } else {
      // Inside the auction page wrapper, so it lines up and scrolls with the rest.
      const wrap = view.querySelector('.page-wrap') || view;
      panelEl = wrap.querySelector('[data-hz-panel]');
      if (!panelEl) {
        panelEl = doc.createElement('section');
        panelEl.className = 'glass-card';
        panelEl.dataset.hzPanel = '1';
        wrap.prepend(panelEl);
      }
    }
    delete panelEl.dataset.key;
    draw();
  }

  function mountLive(el) {
    arenaEl = el;
    delete el.dataset.key;
    draw();
  }

  async function act(name, val) {
    if (name === 'ticket') { hooks.money(await call('buy_room_ticket')); hooks.render(); }
    else if (name === 'create') {
      const id = await call('create_room', { p_name: hooks.name() });
      hooks.money(await call('get_state'));
      await enter(id);
    }
    else if (name === 'join') await enter(await call('join_room', { p_code: codeDraft, p_name: hooks.name() }));
    else if (name === 'invite') {
      const link = `${global.location.origin}${global.location.pathname}?room=${room.code}`;
      await global.navigator.clipboard.writeText(link).catch(() => {});
      hooks.toast(link);
    }
    else if (name === 'start') {
      const cap = (k) => panelEl.querySelector(`[data-hz-cap="${k}"]`).value;
      await call('start_auction', { p_room: room.id, p_captain_a: cap('a'), p_captain_b: cap('b') });
    }
    else if (name === 'bid') await call('place_bid', { p_room: room.id, p_amount: Number(val) });
    else if (name === 'leave') { await call('leave_room', { p_room: room.id }); exit(); hooks.render(); }
    else if (name === 'exit') { exit(); hooks.render(); }
    else if (name === 'back') { arena = false; hooks.open(); }
    else if (name === 'arena') { arena = true; hooks.showLive(); }
    else if (name === 'live') await call('start_live', { p_room: room.id, p_overs: Number(val) });
    else if (name === 'pick') await call('submit_pick', { p_room: room.id, p_seq: live.seq, p_pick: Number(val) });
  }

  function panelListeners() {
    global.document.addEventListener('input', (e) => {
      if (e.target.matches('[data-hz-code]')) codeDraft = e.target.value.toUpperCase();
    });
    global.document.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-hz]');
      if (!b || busy || !ready) return;
      busy = true;
      try { await act(b.dataset.hz, b.dataset.val); } catch (err) { hooks.toast(message(err)); }
      busy = false;
      await refresh();
      draw();
    });
  }

  global.HandzoOnline = Object.freeze({
    client: () => sb, ready: () => ready, userId: () => (user ? user.id : ''),
    inRoom: () => Boolean(room), liveOn: () => Boolean(arena && live), mountLive, init, call, message, queueSave, flush, mountRooms,
  });
})(window);
