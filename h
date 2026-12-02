warning: in the working copy of 'DEVLOG.txt', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'miembros.html', LF will be replaced by CRLF the next time Git touches it
[1mdiff --git a/DEVLOG.txt b/DEVLOG.txt[m
[1mindex ca4faca..88484bf 100644[m
[1m--- a/DEVLOG.txt[m
[1m+++ b/DEVLOG.txt[m
[36m@@ -4094,3 +4094,8 @@[m [mclases-particulares.html: se mantiene la clase de US$25 y el boton de reservar.[m
 - video/promo-ingles-con-leo.mp4 (1280x720, H.264 + AAC, faststart) y video/promo-ingles-con-leo-poster.webp. Musica: NastelBom "Corporate Soft" (Pixabay Content License).[m
 - style.css: bloque .home-video* al final; index.html pide style.css?v=20261118v.[m
 - Video del inicio: titulo ahora "Asi funciona Ingles con Leo en 35 segundos" (tambien en el VideoObject) y encabezado + recuadro centrados desde 700 px; en telefono queda como estaba.[m
[32m+[m[32m2026-11-18 (registro: de donde nos conocio)[m
[32m+[m[32m- miembros.html: al crear cuenta aparece un selector '¿Como nos conociste?' debajo de la contrasena (Facebook, Instagram, TikTok, YouTube, Google, amigo o familiar, otro). No es obligatorio ni dice 'opcional': si lo dejan vacio la cuenta se crea igual. En 'Entrar' no se ve.[m
[32m+[m[32m- backend.js: signUp(email, password, heardFrom) lo guarda en user_metadata.heard_from de Supabase Auth (sin migracion). Solo altas por correo.[m
[32m+[m[32m- Google queda como estaba: NO guarda heard_from (no hay aun una forma fiable de confirmar que esa operacion creo la cuenta; se retoma despues). Sin evento GA4 nuevo: el conteo se hace en Supabase (auth.users, raw_user_meta_data->>'heard_from').[m
[32m+[m[32m- miembros.html pide backend.js?v=20261118a.[m
[1mdiff --git a/backend.js b/backend.js[m
[1mindex 1224f6f..3ac1267 100644[m
[1m--- a/backend.js[m
[1m+++ b/backend.js[m
[36m@@ -76,11 +76,16 @@[m [mconst LeoBackend = (function(){[m
   /* Crea la cuenta con correo + contraseña. No manda ningún[m
      correo (la confirmación de email está apagada en Supabase),[m
      así que si no hay error queda logueado al instante. */[m
[31m-  async function signUp(email, password){[m
[32m+[m[32m  /* heardFrom (opcional): de dónde conoció Inglés con Leo. Se guarda[m
[32m+[m[32m     en los datos de la cuenta (user_metadata.heard_from). Si viene[m
[32m+[m[32m     vacío, no se manda nada y el alta funciona igual que siempre. */[m
[32m+[m[32m  async function signUp(email, password, heardFrom){[m
     const sb = getClient();[m
     if(!sb) return { ok:false, error:'not_configured' };[m
     try{[m
[31m-      const { data, error } = await sb.auth.signUp({ email, password });[m
[32m+[m[32m      const creds = { email, password };[m
[32m+[m[32m      if(heardFrom && /^[a-z]{2,20}$/.test(heardFrom)) creds.options = { data: { heard_from: heardFrom } };[m
[32m+[m[32m      const { data, error } = await sb.auth.signUp(creds);[m
       if(error) return { ok:false, error: error.message };[m
       if(!data.session) return { ok:false, error: 'no_session' };[m
       if(typeof LeoScope !== 'undefined') LeoScope.rebind();   // esta página pasa al espacio de la cuenta nueva[m
[1mdiff --git a/miembros.html b/miembros.html[m
[1mindex 5dbc145..3121dd8 100644[m
[1m--- a/miembros.html[m
[1m+++ b/miembros.html[m
[36m@@ -164,6 +164,18 @@[m
             <svg viewBox="0 0 24 24" fill="none"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/></svg>[m
           </button>[m
         </div>[m
[32m+[m[32m        <div id="heardFromWrap" style="display:none;margin-top:10px;">[m
[32m+[m[32m          <select class="gate-input" id="heardFromInput" aria-label="¿Cómo conociste Inglés con Leo?" style="margin-bottom:0;background:#fff;color:#757575;">[m
[32m+[m[32m            <option value="">¿Cómo nos conociste?</option>[m
[32m+[m[32m            <option value="facebook">Facebook</option>[m
[32m+[m[32m            <option value="instagram">Instagram</option>[m
[32m+[m[32m            <option value="tiktok">TikTok</option>[m
[32m+[m[32m            <option value="youtube">YouTube</option>[m
[32m+[m[32m            <option value="google">Buscando en Google</option>[m
[32m+[m[32m            <option value="amigo">Un amigo o familiar</option>[m
[32m+[m[32m            <option value="otro">Otro</option>[m
[32m+[m[32m          </select>[m
[32m+[m[32m        </div>[m
         <button class="btn btn-primary btn-block" id="authBtn" style="margin-top:10px;">Entrar</button>[m
         <p class="gate-hint" style="margin-top:10px;"><a href="#" id="toggleModeLink" style="color:var(--blue);font-weight:600;">¿Primera vez? Crea tu cuenta</a></p>[m
         <p class="gate-hint" id="freeAcctHint" style="margin-top:2px;font-size:12px;color:var(--ink-faint);">Crear tu cuenta es gratis, no pide tarjeta.</p>[m
[36m@@ -603,7 +615,7 @@[m
 <script src="academia-cursos.js?v=20261115a"></script>[m
 <script src="inicio-alumno.js?v=20261108c"></script>[m
 <script src="app.js?v=20261114a"></script>[m
[31m-<script src="backend.js?v=20261116b"></script>[m
[32m+[m[32m<script src="backend.js?v=20261118a"></script>[m
 <script>[m
 /* Carga diferida de LeoBot (mismo patron que Google Analytics/Meta[m
    Pixel en index.html): no compite con el primer render. Se descarga[m
[36m@@ -837,15 +849,20 @@[m
     paypalRecheckBtn.addEventListener('click', startCheckoutConfirming);[m
   }[m
 [m
[32m+[m[32m  const heardFromWrap = document.getElementById('heardFromWrap');[m
[32m+[m[32m  const heardFromInput = document.getElementById('heardFromInput');[m
[32m+[m[32m  if(heardFromInput) heardFromInput.addEventListener('change', ()=>{ heardFromInput.style.color = heardFromInput.value ? 'var(--ink)' : '#757575'; });[m
   function updateAuthModeUI(){[m
     if(authMode === 'signup'){[m
       authBtn.textContent = 'Crear cuenta';[m
       toggleModeLink.textContent = '¿Ya tienes cuenta? Inicia sesión';[m
       forgotPasswordLink.parentElement.style.display = 'none';[m
[32m+[m[32m      if(heardFromWrap) heardFromWrap.style.display = 'block';[m
     } else {[m
       authBtn.textContent = 'Entrar';[m
       toggleModeLink.textContent = '¿Primera vez? Crea tu cuenta';[m
       forgotPasswordLink.parentElement.style.display = 'block';[m
[32m+[m[32m      if(heardFromWrap) heardFromWrap.style.display = 'none';[m
     }[m
   }[m
 [m
[36m@@ -1190,7 +1207,7 @@[m
     authBtn.textContent = authMode === 'signup' ? 'Creando cuenta...' : 'Entrando...';[m
     const wasSignup = authMode === 'signup';[m
     const res = wasSignup[m
[31m-      ? await LeoBackend.signUp(email, password)[m
[32m+[m[32m      ? await LeoBackend.signUp(email, password, heardFromInput ? heardFromInput.value : '')[m
       : await LeoBackend.signInWithPassword(email, password);[m
     authBtn.disabled = false;[m
     authBtn.textContent = defaultLabel;[m
