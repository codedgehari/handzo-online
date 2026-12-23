/* HANDZO online layer: auth session, server state, saves, friends auction rooms. */
(function (global) {
  'use strict';
  const cfg = global.HANDZO_CONFIG || {};
  const sb = global.supabase && global.supabase.createClient
    ? global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  let hooks = null, user = null, ready = false, loading = false, loadedUid = null;
  let saveTimer = null, lastDoc = '', config = {};
  let room = null, live = null, paid = '', members = [], channel = null, ticker = null, skew = 0, ticks = 0, codeDraft = '', panelEl = null, busy = false;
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
      live = data.live || null;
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

  async function tick() {
    if (!room || !ready) return;
    const el = panelEl && panelEl.querySelector('[data-hz-timer]');
    if (el) el.textContent = `${secondsLeft()}s`;
    ticks += 1;
    const playing = live && live.status === 'playing';
    const due = secondsLeft() === 0 && (playing || room.status === 'bidding');
    if (due) {
      try { await call(playing ? 'live_timeout' : 'settle_lot', { p_room: room.id }); } catch (_) {}
      refresh();
    } else if (playing || ticks % 3 === 0) refresh(); // fallback if realtime drops
  }

  function liveHtml(me) {
    const name = (id) => esc((members.find((m) => m.user_id === id) || {}).name);
    const score = `<div class="display-font" style="font-size:24px"><span class="text-gold">A ${live.runs_a}</span> &middot; <span class="text-cyan">B ${live.runs_b}</span></div>
      <div>Innings ${live.innings} &middot; Team ${live.batting} batting &middot; ${Math.floor(live.balls / 6)}.${live.balls % 6}/${live.overs} ov &middot; ${live.wickets} wkt${live.target ? ` &middot; Target ${live.target}` : ''}</div>`;
    const last = live.last_bat ? `<div style="display:flex;justify-content:space-around;align-items:center">
        ${hooks.hand(live.last_bat, 'east')}<strong class="display-font" style="font-size:28px">${live.last_out ? 'OUT!' : `+${live.last_bat}`}</strong>${hooks.hand(live.last_bowl, 'west')}</div>` : '';
    if (live.status === 'finished') {
      const result = live.winner === 'TIE' ? 'MATCH TIED' : `TEAM ${live.winner} WINS`;
      return `${score}${last}<div class="notice-bar notice-emerald">${result}${live.winner === me.team ? ' &middot; You won!' : ''}${live.winner !== 'TIE' && members.length >= 4 ? '<br>Winning team: +1 Room Ticket (max 2 a day)' : ''}</div>`;
    }
    const role = user.id === live.batter ? 'BAT' : user.id === live.bowler ? 'BOWL' : null;
    const picks = !role ? '<div class="notice-bar notice-cyan">Watching. Your turn will come.</div>'
      : live.picked ? '<div class="notice-bar notice-cyan">Locked in. Waiting for the other player...</div>'
      : `<div>Your turn to <strong>${role}</strong>: pick a number</div><div style="display:flex;gap:6px;flex-wrap:wrap">
        ${[1, 2, 3, 4, 5, 6].map((n) => button('pick', n, role === 'BAT' ? 'btn-gold' : 'btn-cyan', n)).join('')}</div>`;
    return `${score}<div>${name(live.batter)} (bat) vs ${name(live.bowler)} (bowl) &middot; <span data-hz-timer>${secondsLeft()}s</span></div>${last}${picks}`;
  }

  const button = (act, label, tone, val, off) =>
    `<button type="button" class="btn btn-sm ${tone}" style="min-height:44px" data-hz="${act}" data-val="${esc(val)}" ${off || busy ? 'disabled' : ''}>${label}</button>`;

  function html() {
    if (!ready) return '<div class="notice-bar notice-gold">ONLINE REQUIRED: sign in to play Friends Auction.</div>';
    const tickets = hooks.tickets();
    if (!room) {
      return `<strong class="display-font" style="font-size:22px">FRIENDS AUCTION &middot; 2-22 PLAYERS</strong>
        <div>Room Tickets: <strong class="text-gold">${tickets}</strong></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${button('ticket', `Buy Ticket (${config.ticket_price}G)`, 'btn-gold')}
          ${button('create', 'Create Room (1 Ticket)', 'btn-cyan', '', tickets < 1)}
          <input class="input-field" data-hz-code maxlength="6" placeholder="ROOM CODE" value="${esc(codeDraft)}" style="max-width:150px">
          ${button('join', 'Join', 'btn-dark')}
        </div>`;
    }
    if (!room.status) return '<div class="notice-bar notice-cyan">CONNECTING...</div>';
    const me = members.find((m) => m.user_id === user.id) || {};
    const squad = (t) => {
      const list = members.filter((m) => m.team === t);
      const purse = t === 'A' ? room.purse_a : room.purse_b;
      return `<div style="flex:1;min-width:140px"><strong class="${t === 'A' ? 'text-gold' : 'text-cyan'}">TEAM ${t} &middot; ${purse}</strong>
        ${list.map((m) => `<div>${esc(m.name)}${[room.captain_a, room.captain_b].includes(m.user_id) ? ' (C)' : ` · ${m.price}`}</div>`).join('')}</div>`;
    };
    const teams = `<div style="display:flex;gap:12px;flex-wrap:wrap">${squad('A')}${squad('B')}</div>`;
    const head = `<strong class="display-font" style="font-size:22px">ROOM ${esc(room.code)}</strong>`;
    if (room.status === 'lobby') {
      const host = room.host_id === user.id;
      const options = (pick) => members.map((m, i) => `<option value="${esc(m.user_id)}" ${i === pick ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
      return `${head}<div>${members.length}/22: ${members.map((m) => esc(m.name)).join(', ')}</div>
        ${host ? `<label>Captain A <select class="input-field" data-hz-cap="a">${options(0)}</select></label>
          <label>Captain B <select class="input-field" data-hz-cap="b">${options(1)}</select></label>` : '<div>Waiting for the host to pick captains...</div>'}
        <div style="display:flex;gap:8px;flex-wrap:wrap">${button('invite', 'Copy Invite Link', 'btn-dark')}
          ${host ? button('start', 'Start Auction', 'btn-gold', '', members.length < 2) : ''}
          ${button('leave', host ? 'Close Room' : 'Leave', 'btn-danger-soft')}</div>`;
    }
    if (room.status === 'bidding') {
      const lot = members.find((m) => m.user_id === room.lot_user) || {};
      const captain = user.id === room.captain_a ? 'A' : user.id === room.captain_b ? 'B' : null;
      const purse = captain === 'A' ? room.purse_a : room.purse_b;
      const max = purse - (Math.ceil(members.length / 2) - 1 - members.filter((m) => m.team === captain).length) * 50;
      const bids = captain ? [50, 100].map((step) => {
        const amount = room.current_bid + step;
        const full = members.filter((m) => m.team === captain).length >= Math.ceil(members.length / 2);
        return button('bid', `BID ${amount}`, step === 50 ? 'btn-gold' : 'btn-cyan', amount, full || amount > max || room.lead_team === captain);
      }).join('') : '';
      return `${head}<div>On the block: <strong>${esc(lot.name)}</strong> &middot; <span data-hz-timer>${secondsLeft()}s</span></div>
        <div>${room.lead_team ? `Team ${room.lead_team} leads at ${room.current_bid}` : 'No bids yet'}</div>
        <div style="display:flex;gap:8px">${bids}</div>${teams}`;
    }
    const host = room.host_id === user.id;
    const start = host
      ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${[1, 2, 5].map((n) => button('live', `${live ? 'Rematch' : 'Play Live'} ${n} Over${n > 1 ? 's' : ''}`, 'btn-gold', n)).join('')}</div>`
      : '<div>Waiting for the host to start the live match...</div>';
    const exitRow = `<div>${button('exit', 'Exit Room', 'btn-dark')}</div>`;
    if (live && live.status === 'playing') return `${head}${liveHtml(me)}${teams}`;
    if (live) return `${head}${liveHtml(me)}${teams}${start}${exitRow}`;
    return `${head}<div class="notice-bar notice-emerald">Draft complete.</div>${teams}${start}${exitRow}`;
  }

  function draw() {
    if (!panelEl || !panelEl.isConnected) return;
    const next = html();
    // Skip identical redraws so open dropdowns and the code field keep focus.
    const key = next.replace(/<span data-hz-timer>\d+s<\/span>/, '');
    if (panelEl.dataset.key === key) return;
    panelEl.dataset.key = key;
    panelEl.innerHTML = next;
  }

  function mountRooms(view) {
    if (!view || !hooks) return;
    panelEl = view.querySelector('[data-hz-panel]');
    if (!panelEl) {
      panelEl = global.document.createElement('section');
      panelEl.className = 'glass-card';
      panelEl.dataset.hzPanel = '1';
      panelEl.style.cssText = 'display:flex;flex-direction:column;gap:10px;padding:14px;margin-bottom:12px';
      view.prepend(panelEl);
    }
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
    inRoom: () => Boolean(room), init, call, message, queueSave, flush, mountRooms,
  });
})(window);
