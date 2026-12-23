-- HANDZO online-only schema. Run once in Supabase SQL Editor, then run the catalog seed.
-- Clients get SELECT only; every write goes through a SECURITY DEFINER function.

create table if not exists public.game_config (key text primary key, value int not null);
insert into public.game_config values
  ('box_cost',150),('box_pity',30),('ticket_price',100),('start_gold',100),('start_silver',150)
on conflict (key) do nothing;

create table if not exists public.skin_catalog (
  id text primary key, price int not null check (price >= 0),
  currency text not null check (currency in ('gold','silver')),
  win_req int not null default 0, tier int not null default 1);

create table if not exists public.player_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins int not null default 100 check (coins >= 0),
  silver int not null default 150 check (silver >= 0),
  tickets int not null default 0 check (tickets >= 0),
  crate_tokens int not null default 0,
  unlocked_skins text[] not null default '{}',
  wins int not null default 0, matches int not null default 0,
  gifts_opened int not null default 0, pity int not null default 0,
  ads_date date, ads_used int not null default 0,
  cup_round int not null default 0,
  doc jsonb not null default '{}',
  updated_at timestamptz not null default now());

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  is_cup boolean not null default false,
  started_at timestamptz not null default now(), finished_at timestamptz,
  outcome text, gold int not null default 0, silver int not null default 0,
  doubled boolean not null default false);
create index if not exists matches_user_idx on public.matches(user_id, started_at);

create table if not exists public.auction_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby','bidding','done','cancelled')),
  captain_a uuid, captain_b uuid,
  purse_a int not null default 1000, purse_b int not null default 1000,
  lot_user uuid, current_bid int not null default 0, lead_team char(1),
  deadline timestamptz, created_at timestamptz not null default now());

create table if not exists public.auction_members (
  room_id uuid not null references public.auction_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, team char(1) check (team in ('A','B')),
  price int not null default 0, joined_at timestamptz not null default now(),
  primary key (room_id, user_id));

create or replace function public.hz_uid() returns uuid language plpgsql stable as $$
begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  return auth.uid();
end $$;

create or replace function public.hz_cfg(k text) returns int
language sql stable security definer set search_path = public as
$$ select value from game_config where key = k $$;

create or replace function public.hz_today() returns date language sql stable as
$$ select (now() at time zone 'Asia/Kolkata')::date $$;

create or replace function public.hz_is_member(p_room uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from auction_members where room_id = p_room and user_id = auth.uid()) $$;

alter table public.game_config     enable row level security;
alter table public.skin_catalog    enable row level security;
alter table public.player_state    enable row level security;
alter table public.matches         enable row level security;
alter table public.auction_rooms   enable row level security;
alter table public.auction_members enable row level security;

revoke all on public.game_config, public.skin_catalog, public.player_state,
  public.matches, public.auction_rooms, public.auction_members from anon, authenticated;
grant select on public.game_config, public.skin_catalog, public.player_state,
  public.matches, public.auction_rooms, public.auction_members to authenticated;

drop policy if exists cfg_read on public.game_config;
create policy cfg_read on public.game_config for select to authenticated using (true);
drop policy if exists cat_read on public.skin_catalog;
create policy cat_read on public.skin_catalog for select to authenticated using (true);
drop policy if exists own_state on public.player_state;
create policy own_state on public.player_state for select to authenticated using (user_id = auth.uid());
drop policy if exists own_matches on public.matches;
create policy own_matches on public.matches for select to authenticated using (user_id = auth.uid());
drop policy if exists room_read on public.auction_rooms;
create policy room_read on public.auction_rooms for select to authenticated using (public.hz_is_member(id));
drop policy if exists member_read on public.auction_members;
create policy member_read on public.auction_members for select to authenticated using (public.hz_is_member(room_id));

-- ---------- profile ----------
create or replace function public.get_state() returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; u uuid := hz_uid();
begin
  insert into player_state(user_id, coins, silver)
  values (u, hz_cfg('start_gold'), hz_cfg('start_silver')) on conflict do nothing;
  select * into s from player_state where user_id = u;
  if s.ads_date is distinct from hz_today() then s.ads_used := 0; end if;
  return s;
end $$;

-- Non-currency data only (name, team, settings, history, cup bracket).
create or replace function public.save_profile(p_doc jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if pg_column_size(p_doc) > 200000 then raise exception 'doc_too_large'; end if;
  update player_state set doc = p_doc, updated_at = now() where user_id = hz_uid();
end $$;

-- ---------- shop ----------
create or replace function public.buy_skin(p_skin text) returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; k skin_catalog; u uuid := hz_uid();
begin
  select * into k from skin_catalog where id = p_skin;
  if not found then raise exception 'unknown_skin'; end if;
  select * into s from player_state where user_id = u for update;
  if p_skin = any(s.unlocked_skins) or k.price = 0 then raise exception 'already_owned'; end if;
  if s.wins < k.win_req then raise exception 'win_locked'; end if;
  if (k.currency = 'gold' and s.coins < k.price) or (k.currency = 'silver' and s.silver < k.price) then
    raise exception 'insufficient_funds'; end if;
  update player_state set
    coins  = coins  - case when k.currency = 'gold'   then k.price else 0 end,
    silver = silver - case when k.currency = 'silver' then k.price else 0 end,
    unlocked_skins = array_append(unlocked_skins, p_skin), updated_at = now()
  where user_id = u returning * into s;
  return s;
end $$;

create or replace function public.open_box() returns jsonb
language plpgsql security definer set search_path = public as $$
declare s player_state; v_skin text; v_pity boolean; u uuid := hz_uid(); cost int := hz_cfg('box_cost');
begin
  select * into s from player_state where user_id = u for update;
  if s.coins < cost then raise exception 'insufficient_funds'; end if;
  v_pity := s.pity + 1 >= hz_cfg('box_pity');
  select id into v_skin from skin_catalog
   where price > 0 and not (id = any(s.unlocked_skins))
   order by (v_pity and tier = 3) desc, random() limit 1;
  if v_skin is null then raise exception 'all_owned'; end if;
  update player_state set coins = coins - cost, gifts_opened = gifts_opened + 1,
    pity = case when v_pity or (select tier from skin_catalog where id = v_skin) = 3 then 0 else pity + 1 end,
    unlocked_skins = array_append(unlocked_skins, v_skin), updated_at = now()
  where user_id = u returning * into s;
  return jsonb_build_object('skin_id', v_skin, 'is_pity', v_pity, 'state', to_jsonb(s));
end $$;

-- ---------- ads ----------
create or replace function public.claim_ad() returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; u uuid := hz_uid(); used int;
begin
  select * into s from player_state where user_id = u for update;
  used := case when s.ads_date = hz_today() then s.ads_used else 0 end;
  if used >= 5 then raise exception 'ad_limit'; end if;
  update player_state set coins = coins + 40, silver = silver + 60, crate_tokens = crate_tokens + 1,
    ads_date = hz_today(), ads_used = used + 1, updated_at = now()
  where user_id = u returning * into s;
  return s;
end $$;

-- ---------- matches ----------
create or replace function public.start_match(p_cup boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  insert into matches(user_id, is_cup) values (hz_uid(), p_cup) returning id into v;
  return v;
end $$;

create or replace function public.finish_match(p_match uuid, p_outcome text) returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; m matches; u uuid := hz_uid(); g int; sv int;
begin
  if p_outcome not in ('win','tie','loss') then raise exception 'bad_outcome'; end if;
  select * into s from player_state where user_id = u for update;
  select * into m from matches where id = p_match and user_id = u for update;
  if not found or m.finished_at is not null then raise exception 'match_closed'; end if;
  if now() - m.started_at < interval '5 seconds' then raise exception 'too_fast'; end if;
  if (select count(*) from matches where user_id = u and finished_at > now() - interval '1 day') >= 100 then
    raise exception 'daily_match_limit'; end if;
  g := case p_outcome when 'win' then 20 when 'tie' then 10 else 5 end; sv := g;
  update matches set finished_at = now(), outcome = p_outcome, gold = g, silver = sv where id = p_match;
  if m.is_cup and p_outcome = 'win' then
    g  := g  + (array[45,75,180])[s.cup_round + 1];
    sv := sv + (array[70,110,260])[s.cup_round + 1];
  end if;
  update player_state set coins = coins + g, silver = silver + sv, matches = matches + 1,
    wins = wins + (p_outcome = 'win')::int,
    cup_round = case when not m.is_cup or p_outcome = 'tie' then cup_round
                     when p_outcome = 'win' then (cup_round + 1) % 3 else 0 end,
    updated_at = now()
  where user_id = u returning * into s;
  return s;
end $$;

create or replace function public.reset_cup() returns void
language sql security definer set search_path = public as
$$ update player_state set cup_round = 0 where user_id = hz_uid() $$;

create or replace function public.double_match(p_match uuid) returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; m matches; u uuid := hz_uid();
begin
  s := claim_ad_slot();
  update matches set doubled = true
   where id = p_match and user_id = u and finished_at > now() - interval '10 minutes' and not doubled
   returning * into m;
  if not found then raise exception 'not_doublable'; end if;
  update player_state set coins = coins + m.gold, silver = silver + m.silver, updated_at = now()
   where user_id = u returning * into s;
  return s;
end $$;

-- A doubled reward is an ad view, so it uses one of the 5 daily ad slots.
create or replace function public.claim_ad_slot() returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; u uuid := hz_uid(); used int;
begin
  select * into s from player_state where user_id = u for update;
  used := case when s.ads_date = hz_today() then s.ads_used else 0 end;
  if used >= 5 then raise exception 'ad_limit'; end if;
  update player_state set ads_date = hz_today(), ads_used = used + 1 where user_id = u returning * into s;
  return s;
end $$;

-- ---------- room tickets ----------
create or replace function public.buy_room_ticket() returns public.player_state
language plpgsql security definer set search_path = public as $$
declare s player_state; price int := hz_cfg('ticket_price');
begin
  update player_state set coins = coins - price, tickets = tickets + 1, updated_at = now()
   where user_id = hz_uid() and coins >= price returning * into s;
  if not found then raise exception 'insufficient_funds'; end if;
  return s;
end $$;

-- ---------- friends auction ----------
create or replace function public.create_room(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := hz_uid(); v uuid;
begin
  update player_state set tickets = tickets - 1 where user_id = u and tickets > 0;
  if not found then raise exception 'no_ticket'; end if;
  insert into auction_rooms(code, host_id)
  values (upper(substr(replace(gen_random_uuid()::text,'-',''),1,6)), u) returning id into v;
  insert into auction_members(room_id, user_id, name)
  values (v, u, left(coalesce(nullif(trim(p_name),''),'Player'),22));
  return v;
end $$;

create or replace function public.join_room(p_code text, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := hz_uid(); r auction_rooms;
begin
  select * into r from auction_rooms where code = upper(trim(p_code)) for update;
  if not found or r.status = 'cancelled' then raise exception 'room_not_found'; end if;
  if exists(select 1 from auction_members where room_id = r.id and user_id = u) then return r.id; end if;
  if r.status <> 'lobby' then raise exception 'already_started'; end if;
  if (select count(*) from auction_members where room_id = r.id) >= 10 then raise exception 'room_full'; end if;
  insert into auction_members(room_id, user_id, name)
  values (r.id, u, left(coalesce(nullif(trim(p_name),''),'Player'),22));
  return r.id;
end $$;

create or replace function public.leave_room(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := hz_uid(); r auction_rooms;
begin
  select * into r from auction_rooms where id = p_room for update;
  if not found or r.status <> 'lobby' then return; end if;
  if r.host_id = u then update auction_rooms set status = 'cancelled' where id = p_room;
  else delete from auction_members where room_id = p_room and user_id = u; end if;
end $$;

-- Internal: put the next unsold player on the block, or finish.
create or replace function public.hz_next_lot(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid; na int; nb int;
begin
  select count(*) filter (where team='A'), count(*) filter (where team='B') into na, nb
    from auction_members where room_id = p_room;
  if na >= 5 then update auction_members set team = 'B' where room_id = p_room and team is null;
  elsif nb >= 5 then update auction_members set team = 'A' where room_id = p_room and team is null;
  end if;
  select user_id into v from auction_members where room_id = p_room and team is null order by random() limit 1;
  update auction_rooms set lot_user = v, current_bid = 0, lead_team = null,
    status = case when v is null then 'done' else 'bidding' end,
    deadline = case when v is null then null else now() + interval '10 seconds' end
  where id = p_room;
end $$;

create or replace function public.start_auction(p_room uuid, p_captain_a uuid, p_captain_b uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r auction_rooms;
begin
  select * into r from auction_rooms where id = p_room for update;
  if not found or r.host_id <> hz_uid() then raise exception 'host_only'; end if;
  if r.status <> 'lobby' then raise exception 'already_started'; end if;
  if p_captain_a is null or p_captain_b is null or p_captain_a = p_captain_b or
     (select count(*) from auction_members where room_id = p_room and user_id in (p_captain_a, p_captain_b)) <> 2
  then raise exception 'pick_two_captains'; end if;
  update auction_members set team = case user_id when p_captain_a then 'A' else 'B' end
   where room_id = p_room and user_id in (p_captain_a, p_captain_b);
  update auction_rooms set captain_a = p_captain_a, captain_b = p_captain_b where id = p_room;
  perform hz_next_lot(p_room);
end $$;

create or replace function public.place_bid(p_room uuid, p_amount int) returns void
language plpgsql security definer set search_path = public as $$
declare r auction_rooms; u uuid := hz_uid(); t char(1); n int; purse int;
begin
  select * into r from auction_rooms where id = p_room for update;
  if not found or r.status <> 'bidding' then raise exception 'not_bidding'; end if;
  if u = r.captain_a then t := 'A'; purse := r.purse_a;
  elsif u = r.captain_b then t := 'B'; purse := r.purse_b;
  else raise exception 'captains_only'; end if;
  if clock_timestamp() > r.deadline then raise exception 'lot_closed'; end if;
  if r.lead_team = t then raise exception 'already_leading'; end if;
  select count(*) into n from auction_members where room_id = p_room and team = t;
  if n >= 5 then raise exception 'squad_full'; end if;
  if p_amount is null or p_amount < r.current_bid + 50 then raise exception 'bid_too_low'; end if;
  if p_amount > purse - (4 - n) * 50 then raise exception 'purse_exceeded'; end if;
  update auction_rooms set current_bid = p_amount, lead_team = t,
    deadline = clock_timestamp() + interval '10 seconds' where id = p_room;
end $$;

-- Any member may call this after the timer; the server re-checks the time.
create or replace function public.settle_lot(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r auction_rooms; t char(1); v_price int := 0;
begin
  perform hz_uid();
  if not hz_is_member(p_room) then raise exception 'not_member'; end if;
  select * into r from auction_rooms where id = p_room for update;
  if r.status <> 'bidding' or clock_timestamp() < r.deadline then return; end if;
  if r.lead_team is null then
    -- unsold: free pick for the smaller squad
    select case when count(*) filter (where team='A') <= count(*) filter (where team='B') then 'A' else 'B' end
      into t from auction_members where room_id = p_room;
  else t := r.lead_team; v_price := r.current_bid; end if;
  update auction_members set team = t, price = v_price where room_id = p_room and user_id = r.lot_user;
  update auction_rooms set purse_a = purse_a - case when t='A' then v_price else 0 end,
    purse_b = purse_b - case when t='B' then v_price else 0 end where id = p_room;
  perform hz_next_lot(p_room);
end $$;

create or replace function public.get_room(p_room uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform hz_uid();
  if not hz_is_member(p_room) then raise exception 'not_member'; end if;
  return jsonb_build_object('now', clock_timestamp(),
    'room', (select to_jsonb(r) from auction_rooms r where id = p_room),
    'members', (select jsonb_agg(to_jsonb(m) order by m.joined_at) from auction_members m where room_id = p_room));
end $$;

-- ---------- permissions ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in
    ('hz_uid','hz_cfg','hz_today','hz_is_member','get_state','save_profile','buy_skin','open_box','claim_ad',
     'start_match','finish_match','reset_cup','double_match','claim_ad_slot','buy_room_ticket','create_room',
     'join_room','leave_room','hz_next_lot','start_auction','place_bid','settle_lot','get_room')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname not in ('hz_next_lot','claim_ad_slot','hz_cfg') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

-- ---------- realtime ----------
do $$ declare t text; begin
  foreach t in array array['auction_rooms','auction_members'] loop
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
-- HANDZO live friend-vs-friend match. Run after handzo_online.sql.
create table if not exists public.live_matches (
  room_id uuid primary key references public.auction_rooms(id) on delete cascade,
  status text not null default 'playing' check (status in ('playing','finished')),
  overs int not null, innings int not null default 1, batting char(1) not null,
  order_a uuid[] not null, order_b uuid[] not null,
  runs_a int not null default 0, runs_b int not null default 0,
  wickets int not null default 0, balls int not null default 0, seq int not null default 1,
  target int, winner text,
  last_bat int, last_bowl int, last_out boolean,
  deadline timestamptz not null);

-- Hidden picks: RLS on with no policy and no grant, so clients can never read them.
create table if not exists public.live_picks (
  room_id uuid not null references public.live_matches(room_id) on delete cascade,
  seq int not null, side text not null check (side in ('bat','bowl')),
  pick int not null check (pick between 1 and 6),
  primary key (room_id, seq, side));

alter table public.live_matches enable row level security;
alter table public.live_picks   enable row level security;
revoke all on public.live_matches, public.live_picks from anon, authenticated;
grant select on public.live_matches to authenticated;
drop policy if exists live_read on public.live_matches;
create policy live_read on public.live_matches for select to authenticated using (public.hz_is_member(room_id));

-- Current batter: next in order after the wickets. Bowler: rotates every over.
create or replace function public.hz_batter(l public.live_matches) returns uuid language sql immutable as $$
  select case when l.batting = 'A' then l.order_a[l.wickets + 1] else l.order_b[l.wickets + 1] end $$;
create or replace function public.hz_bowler(l public.live_matches) returns uuid language sql immutable as $$
  select case when l.batting = 'A' then l.order_b[(l.balls / 6) % cardinality(l.order_b) + 1]
              else l.order_a[(l.balls / 6) % cardinality(l.order_a) + 1] end $$;

create or replace function public.start_live(p_room uuid, p_overs int) returns void
language plpgsql security definer set search_path = public as $$
declare r auction_rooms; a uuid[]; b uuid[];
begin
  select * into r from auction_rooms where id = p_room for update;
  if not found or r.host_id <> hz_uid() then raise exception 'host_only'; end if;
  if r.status <> 'done' then raise exception 'draft_not_done'; end if;
  if p_overs not in (1,2,5) then raise exception 'bad_overs'; end if;
  if exists(select 1 from live_matches where room_id = p_room and status = 'playing') then
    raise exception 'already_started'; end if;
  select array_agg(user_id order by (user_id = r.captain_a) desc, joined_at) into a
    from auction_members where room_id = p_room and team = 'A';
  select array_agg(user_id order by (user_id = r.captain_b) desc, joined_at) into b
    from auction_members where room_id = p_room and team = 'B';
  delete from live_matches where room_id = p_room;
  insert into live_matches(room_id, overs, batting, order_a, order_b, deadline)
  values (p_room, p_overs, case when random() < 0.5 then 'A' else 'B' end, a, b,
          clock_timestamp() + interval '20 seconds');
end $$;

-- Internal: both picks are in, so score the ball. Caller holds the row lock.
create or replace function public.hz_resolve(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare l live_matches; bat int; bowl int; v_out boolean; side_size int; mine int;
begin
  select * into l from live_matches where room_id = p_room;
  select pick into bat  from live_picks where room_id = p_room and seq = l.seq and side = 'bat';
  select pick into bowl from live_picks where room_id = p_room and seq = l.seq and side = 'bowl';
  if bat is null or bowl is null then return; end if;
  v_out := bat = bowl;
  l.balls := l.balls + 1;
  if v_out then l.wickets := l.wickets + 1;
  elsif l.batting = 'A' then l.runs_a := l.runs_a + bat;
  else l.runs_b := l.runs_b + bat; end if;
  side_size := cardinality(case when l.batting = 'A' then l.order_a else l.order_b end);
  mine := case when l.batting = 'A' then l.runs_a else l.runs_b end;

  if l.innings = 2 and mine >= l.target then
    l.status := 'finished'; l.winner := l.batting;
  elsif l.wickets >= side_size or l.balls >= l.overs * 6 then
    if l.innings = 1 then
      l.innings := 2; l.target := mine + 1; l.wickets := 0; l.balls := 0;
      l.batting := case when l.batting = 'A' then 'B' else 'A' end;
    else
      l.status := 'finished';
      l.winner := case when mine = l.target - 1 then 'TIE' when l.batting = 'A' then 'B' else 'A' end;
    end if;
  end if;

  update live_matches set status = l.status, innings = l.innings, batting = l.batting,
    runs_a = l.runs_a, runs_b = l.runs_b, wickets = l.wickets, balls = l.balls, seq = l.seq + 1,
    target = l.target, winner = l.winner, last_bat = bat, last_bowl = bowl, last_out = v_out,
    deadline = clock_timestamp() + interval '15 seconds'
  where room_id = p_room;
end $$;

create or replace function public.submit_pick(p_room uuid, p_seq int, p_pick int) returns void
language plpgsql security definer set search_path = public as $$
declare l live_matches; u uuid := hz_uid(); v_side text;
begin
  select * into l from live_matches where room_id = p_room for update;
  if not found or l.status <> 'playing' then raise exception 'no_live_match'; end if;
  if p_seq <> l.seq then raise exception 'ball_over'; end if;
  if p_pick is null or p_pick not between 1 and 6 then raise exception 'bad_pick'; end if;
  if u = hz_batter(l) then v_side := 'bat';
  elsif u = hz_bowler(l) then v_side := 'bowl';
  else raise exception 'not_your_turn'; end if;
  insert into live_picks values (p_room, l.seq, v_side, p_pick) on conflict do nothing;
  perform hz_resolve(p_room);
end $$;

-- Timer ran out (player slow or disconnected): server picks a random number for them.
create or replace function public.live_timeout(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare l live_matches;
begin
  perform hz_uid();
  if not hz_is_member(p_room) then raise exception 'not_member'; end if;
  select * into l from live_matches where room_id = p_room for update;
  if not found or l.status <> 'playing' or clock_timestamp() < l.deadline then return; end if;
  insert into live_picks values (p_room, l.seq, 'bat',  1 + floor(random() * 6)::int) on conflict do nothing;
  insert into live_picks values (p_room, l.seq, 'bowl', 1 + floor(random() * 6)::int) on conflict do nothing;
  perform hz_resolve(p_room);
end $$;

create or replace function public.get_room(p_room uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l live_matches; live jsonb; u uuid := hz_uid();
begin
  if not hz_is_member(p_room) then raise exception 'not_member'; end if;
  select * into l from live_matches where room_id = p_room;
  if found then
    live := to_jsonb(l) || jsonb_build_object('batter', hz_batter(l), 'bowler', hz_bowler(l),
      'picked', exists(select 1 from live_picks p where p.room_id = p_room and p.seq = l.seq
        and ((p.side = 'bat' and hz_batter(l) = u) or (p.side = 'bowl' and hz_bowler(l) = u))));
  end if;
  return jsonb_build_object('now', clock_timestamp(), 'live', live,
    'room', (select to_jsonb(r) from auction_rooms r where id = p_room),
    'members', (select jsonb_agg(to_jsonb(m) order by m.joined_at) from auction_members m where room_id = p_room));
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in
    ('hz_batter','hz_bowler','start_live','hz_resolve','submit_pick','live_timeout','get_room')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('start_live','submit_pick','live_timeout','get_room') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='live_matches') then
    alter publication supabase_realtime add table public.live_matches;
  end if;
end $$;
-- HANDZO: 2 to 22 players, equal squads. Run after handzo_online.sql and handzo_live.sql.
create or replace function public.join_room(p_code text, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := hz_uid(); r auction_rooms;
begin
  select * into r from auction_rooms where code = upper(trim(p_code)) for update;
  if not found or r.status = 'cancelled' then raise exception 'room_not_found'; end if;
  if exists(select 1 from auction_members where room_id = r.id and user_id = u) then return r.id; end if;
  if r.status <> 'lobby' then raise exception 'already_started'; end if;
  if (select count(*) from auction_members where room_id = r.id) >= 22 then raise exception 'room_full'; end if;
  insert into auction_members(room_id, user_id, name)
  values (r.id, u, left(coalesce(nullif(trim(p_name),''),'Player'),22));
  return r.id;
end $$;

create or replace function public.hz_next_lot(p_room uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid; na int; nb int; cap int;
begin
  select count(*) filter (where team='A'), count(*) filter (where team='B'), (count(*) + 1) / 2 into na, nb, cap
    from auction_members where room_id = p_room;
  if na >= cap then update auction_members set team = 'B' where room_id = p_room and team is null;
  elsif nb >= cap then update auction_members set team = 'A' where room_id = p_room and team is null;
  end if;
  select user_id into v from auction_members where room_id = p_room and team is null order by random() limit 1;
  update auction_rooms set lot_user = v, current_bid = 0, lead_team = null,
    status = case when v is null then 'done' else 'bidding' end,
    deadline = case when v is null then null else now() + interval '10 seconds' end
  where id = p_room;
end $$;

create or replace function public.place_bid(p_room uuid, p_amount int) returns void
language plpgsql security definer set search_path = public as $$
declare r auction_rooms; u uuid := hz_uid(); t char(1); n int; purse int; cap int;
begin
  select * into r from auction_rooms where id = p_room for update;
  if not found or r.status <> 'bidding' then raise exception 'not_bidding'; end if;
  if u = r.captain_a then t := 'A'; purse := r.purse_a;
  elsif u = r.captain_b then t := 'B'; purse := r.purse_b;
  else raise exception 'captains_only'; end if;
  if clock_timestamp() > r.deadline then raise exception 'lot_closed'; end if;
  if r.lead_team = t then raise exception 'already_leading'; end if;
  select count(*) into n from auction_members where room_id = p_room and team = t;
  select (count(*) + 1) / 2 into cap from auction_members where room_id = p_room;
  if n >= cap then raise exception 'squad_full'; end if;
  if p_amount is null or p_amount < r.current_bid + 50 then raise exception 'bid_too_low'; end if;
  if p_amount > purse - (cap - 1 - n) * 50 then raise exception 'purse_exceeded'; end if;
  update auction_rooms set current_bid = p_amount, lead_team = t,
    deadline = clock_timestamp() + interval '10 seconds' where id = p_room;
end $$;
-- HANDZO: winning team gets a Room Ticket. Run after handzo_live.sql.
alter table public.player_state add column if not exists win_ticket_date date;
alter table public.player_state add column if not exists win_ticket_count int not null default 0;

-- Needs 4+ players in the match; each player can win at most 2 tickets a day.
create or replace function public.hz_win_ticket() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.winner in ('A','B') and cardinality(new.order_a) + cardinality(new.order_b) >= 4 then
    update player_state set tickets = tickets + 1,
      win_ticket_count = case when win_ticket_date = hz_today() then win_ticket_count + 1 else 1 end,
      win_ticket_date = hz_today(), updated_at = now()
    where user_id = any(case when new.winner = 'A' then new.order_a else new.order_b end)
      and (win_ticket_date is distinct from hz_today() or win_ticket_count < 2);
  end if;
  return new;
end $$;
revoke execute on function public.hz_win_ticket() from public, anon, authenticated;

drop trigger if exists live_win_ticket on public.live_matches;
create trigger live_win_ticket after update of status on public.live_matches
  for each row when (old.status = 'playing' and new.status = 'finished')
  execute function public.hz_win_ticket();
