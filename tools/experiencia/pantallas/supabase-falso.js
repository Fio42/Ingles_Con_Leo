window.supabase = { createClient: function(){
  var cfg = window.__FAKE || {};
  var SESSION = { user:{ id:'m1', email:'ana@example.com' }, access_token:'t' };
  function builder(table){
    var st = { table:table, op:'select', payload:null };
    var b = new Proxy({}, { get: function(_, k){
      if(k === 'then') return function(res, rej){ return run().then(res, rej); };
      if(k === 'insert'||k==='upsert') return function(p){ st.op = 'insert'; st.payload = p; return b; };
      if(k === 'update') return function(p){ st.op = 'update'; st.payload = p; return b; };
      if(k === 'single' || k === 'maybeSingle') return function(){ st.single = true; return b; };
      return function(){ return b; };
    }});
    async function run(){
      if(st.table === 'profiles' && st.op === 'select'){ var row = { id:'m1', is_member:!!cfg.member, level:'facil', level_source:'self', onboarded_at:'2026-12-01T00:00:00Z', display_name:'Ana', created_at:'2026-12-10T00:00:00Z', free_daily_count:cfg.fc||0, free_daily_date:(function(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})() }; return { data: st.single ? row : [row], error:null }; }
      return { data: st.single ? null : [], error:null };
    }
    return b;
  }
  return { auth:{ getSession: async function(){ return { data:{ session: SESSION } }; }, getUser: async function(){ return { data:{ user: SESSION.user } }; }, onAuthStateChange: function(cb){ setTimeout(function(){ try{cb('SIGNED_IN',SESSION)}catch(e){} },0); return { data:{ subscription:{ unsubscribe:function(){} } } }; }, signOut: async function(){ return {}; } },
    from: builder, rpc: async function(name,args){ window.__RPC=(window.__RPC||[]); window.__RPC.push(name); if(name==='xp_resumen'){ var c=window.__RPC.filter(function(x){return x==='xp_resumen'}).length; return { data: (cfg.xpAfter && (c>1) && window.__XP_FIN) ? cfg.xpAfter : (cfg.xp||null), error:null }; } if(name==='xp_importar_invitado'){ window.__IMPORT=args; return { data:{ok:true,xp:13,resumen:cfg.xpAfter||cfg.xp}, error:null }; } return { data:[], error:null }; }, functions:{ invoke: async function(){ return { data:null, error:null }; } }, channel:function(){return {on:function(){return this},subscribe:function(){return this}}} };
} };
