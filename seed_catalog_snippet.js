// Paste into the browser console on the running game, then run the printed SQL in Supabase.
(() => {
  const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
  const rows = HandzoCatalog.map((s) => `(${q(s.id)},${s.price},${q(s.currency)},${s.price ? s.winRequirement : 0},${s.tier})`);
  const e = window.HandzoEconomyConfig || {};
  console.log(`insert into public.skin_catalog(id,price,currency,win_req,tier) values\n${rows.join(',\n')}\non conflict (id) do update set price=excluded.price,currency=excluded.currency,win_req=excluded.win_req,tier=excluded.tier;\nupdate public.game_config set value=${e.MYSTERY_BOX_COST || 150} where key='box_cost';\nupdate public.game_config set value=${e.MYSTERY_BOX_PITY_THRESHOLD || 30} where key='box_pity';`);
})();
