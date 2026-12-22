/* HANDZO online layer: auth session, server state, saves, friends auction rooms. */
(function (global) {
  'use strict';
  const cfg = global.HANDZO_CONFIG || {};
  const sb = global.supabase && global.supabase.createClient
    ? global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  let hooks = null, user = null, ready = false, loading = false, loadedUid = null;
  let saveTimer = null, lastDoc = '', config = {};
  let room = null, members = [], channel = null, ticker = null, skew = 0, ticks = 0, codeDraft = '', panelEl = null, busy = false;
  const invite = new URLSearchParams(global.location.search).get('room');

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ERRORS = {
    auth_required: 'Sign in first.', insufficient_funds: 'Not enough coins.', no_ticket: 'You need a Room Ticket.',
    room_not_found: 'Room not found.', room_full: 'Room is full (10 players).', already_started: 'Auction already started.',
    bid_too_low: 'Bid is too low.', purse_exceeded: 'Keep 50 per empty squad slot.', lot_closed: 'Bidding closed.',
    squad_full: 'Your squad is full.', already_leading: 'You already lead this lot.', ad_limit: 'Daily ad limit reached.',
    pick_two_captains: 'Pick two different captains.', win_locked: 'Win goal not reached.', all_owned: 'All skins owned!',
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
      if (res.data && res.data[0]) await enter(res.data[0].room_id);
    } catch (e) { hooks.toast(message(e)); }
  }

  async function enter(id) {
    exit();
    room = { id };
    channel = sb.channel(`room:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_rooms', filter: `id=eq.${id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_members', filter: `room_id=eq.${id}` }, refresh)
      .subscribe();
    ticker = global.setInterval(tick, 1000);
    await refresh();
    hooks.open();
  }

  function exit() {
    if (channel) sb.removeChannel(channel);
    global.clearInterval(ticker);
    channel = ticker = room = null;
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
      if (room.status === 'cancelled') { exit(); hooks.toast('The host closed the room.'); }
    } catch (e) { if (e.message === 'not_member') exit(); }
    draw();
  }

  const secondsLeft = () => room && room.deadline
    ? Math.max(0, Math.ceil((Date.parse(room.deadline) - Date.now() - skew) / 1000)) : 0;

  async function tick() {
    if (!room || !ready) return;
    const el = panelEl && panelEl.querySelector('[data-hz-timer]');
    if (el) el.textContent = `${secondsLeft()}s`;
    ticks += 1;
    if (room.status === 'bidding' && secondsLeft() === 0) {
      try { await call('settle_lot', { p_room: room.id }); } catch (_) {}
      refresh();
    } else if (ticks % 3 === 0 && room.status !== 'done') refresh(); // fallback if realtime drops
  }

  const button = (act, label, tone, val, off) =>
    `<button type="button" class="btn btn-sm ${tone}" style="min-height:44px" data-hz="${act}" data-val="${esc(val)}" ${off || busy ? 'disabled' : ''}>${label}</button>`;

  function html() {
    if (!ready) return '<div class="notice-bar notice-gold">ONLINE REQUIRED: sign in to play Friends Auction.</div>';
    const tickets = hooks.tickets();
    if (!room) {
      return `<strong class="display-font" style="font-size:22px">FRIENDS AUCTION &middot; 5v5</strong>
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
      return `${head}<div>${members.length}/10: ${members.map((m) => esc(m.name)).join(', ')}</div>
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
      const max = purse - (4 - members.filter((m) => m.team === captain).length) * 50;
      const bids = captain ? [50, 100].map((step) => {
        const amount = room.current_bid + step;
        return button('bid', `BID ${amount}`, step === 50 ? 'btn-gold' : 'btn-cyan', amount, amount > max || room.lead_team === captain);
      }).join('') : '';
      return `${head}<div>On the block: <strong>${esc(lot.name)}</strong> &middot; <span data-hz-timer>${secondsLeft()}s</span></div>
        <div>${room.lead_team ? `Team ${room.lead_team} leads at ${room.current_bid}` : 'No bids yet'}</div>
        <div style="display:flex;gap:8px">${bids}</div>${teams}`;
    }
    return `${head}<div class="notice-bar notice-emerald">Draft complete.</div>${teams}
      <div style="display:flex;gap:8px">${me.team ? button('play', 'Play Match vs CPU', 'btn-gold') : ''}${button('exit', 'Exit Room', 'btn-dark')}</div>`;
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
    else if (name === 'play') hooks.play(members, members.find((m) => m.user_id === user.id).team, room);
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
