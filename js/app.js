(() => {
  const D = window.BD_DIAS || [];
  const SEMANAS = window.BD_SEMANAS || [];
  const app = document.getElementById('app');
  const topTitle = document.getElementById('topTitle');
  const topEyebrow = document.getElementById('topEyebrow');
  const backBtn = document.getElementById('backBtn');
  const themeBtn = document.getElementById('themeBtn');
  const toastEl = document.getElementById('toast');
  const installModal = document.getElementById('installModal');
  const installNowBtn = document.getElementById('installNowBtn');
  let deferredInstallPrompt = null;
  const APP_URL = new URL('./', location.href).href;
  const EMOCIONAL_APP_URL = 'escuchar-corazon.html';

  const LS = {
    mode: 'bd_junio_2026_mode',
    theme: 'bd_junio_2026_theme',
    done: 'bd_junio_2026_done',
    fav: 'bd_junio_2026_fav',
    notes: 'bd_junio_2026_notes',
    installTip: 'bd_junio_2026_install_tip_seen'
  };


  function initialStateFromUrl(){
    const params = new URLSearchParams(location.search);
    const raw = params.get('dia') || params.get('day');
    const n = Number(raw);
    const hasDay = raw !== null && Number.isFinite(n) && n >= 1 && n <= D.length;
    return {
      route: hasDay ? 'day' : 'home',
      cur: hasDay ? n - 1 : 0
    };
  }
  const initial = initialStateFromUrl();

  let state = {
    route: initial.route,
    cur: initial.cur,
    mode: localStorage.getItem(LS.mode) || 'rapido',
    week: 'todas',
    q: ''
  };

  const parseList = (key) => {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); }
    catch { return new Set(); }
  };
  const writeList = (key, set) => localStorage.setItem(key, JSON.stringify([...set].sort((a,b)=>a-b)));
  const parseNotes = () => { try { return JSON.parse(localStorage.getItem(LS.notes) || '{}'); } catch { return {}; } };
  const writeNotes = (notes) => localStorage.setItem(LS.notes, JSON.stringify(notes));

  function setTheme(theme){
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(LS.theme, theme);
    themeBtn.textContent = theme === 'dark' ? '☀️' : '◐';
  }
  setTheme(localStorage.getItem(LS.theme) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  function toast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(()=>toastEl.classList.remove('show'), 2200);
  }

  function isStandalone(){ return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function setInstallSeen(value='yes'){ localStorage.setItem(LS.installTip, value); }
  function refreshInstallButton(){
    if(!installNowBtn) return;
    if(isStandalone()){
      installNowBtn.textContent = '✅ Ya está instalada';
      installNowBtn.disabled = true;
      return;
    }
    installNowBtn.disabled = false;
    installNowBtn.textContent = deferredInstallPrompt ? '📲 Instalar ahora' : '📲 Ver cómo instalar';
  }
  function showInstallModal(force=false){
    if(!installModal || isStandalone()) return;
    if(!force){
      const installPref = localStorage.getItem(LS.installTip);
      if(installPref === 'never' || installPref === 'installed') return;
    }
    refreshInstallButton();
    installModal.classList.add('show');
    installModal.setAttribute('aria-hidden','false');
  }
  function closeInstallModal(markSeen=true){
    if(!installModal) return;
    installModal.classList.remove('show');
    installModal.setAttribute('aria-hidden','true');
    if(markSeen) setInstallSeen('later');
  }
  async function installNow(){
    if(isStandalone()){
      toast('La app ya está instalada');
      closeInstallModal(true);
      return;
    }
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(()=>null);
      deferredInstallPrompt = null;
      refreshInstallButton();
      closeInstallModal(true);
      return;
    }
    toast('Usá Compartir o el menú del navegador para agregarla a inicio');
  }

  function esc(s=''){ return String(s).replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  function nl(s=''){ return esc(s).split('\n').map(l=>`<p>${l}</p>`).join(''); }
  function dayNum(d){ return D.indexOf(d)+1; }
  function doneSet(){ return parseList(LS.done); }
  function favSet(){ return parseList(LS.fav); }
  function notesObj(){ return parseNotes(); }
  function progressPct(){ return Math.round((doneSet().size / Math.max(D.length,1)) * 100); }
  function dayShareText(d){ return `Buenos Días · ${d.f}\n\n${d.t}\n${d.l}\n\nEvangelio: ${d.ev} (${d.r})${d.song ? `\n\nCanción del día: ${d.song.title}\n${d.song.url}` : ''}\n\nHoy: ${d.inv?.[0] || ''}\n\nAbrir la app: ${APP_URL}\n\nColegio Don Bosco · Río Grande`; }
  function educatorBlock(d){
    return `
      <div class="challenge">
        <div class="challenge-item"><div class="num">1</div><p><strong>Tiempo sugerido:</strong> 3 a 5 minutos.</p></div>
        <div class="challenge-item"><div class="num">2</div><p><strong>Pregunta disparadora:</strong> ¿Dónde se nota hoy, en nuestro curso, que hace falta ${esc(d.l.toLowerCase())}?</p></div>
        <div class="challenge-item"><div class="num">3</div><p><strong>Gesto comunitario:</strong> elegir una acción sencilla y concreta para vivir durante la jornada.</p></div>
        <div class="challenge-item"><div class="num">4</div><p><strong>Cierre:</strong> invitar a que cada uno nombre interiormente qué le está diciendo Jesús hoy.</p></div>
      </div>`;
  }


  function quickModeCard(d){
    return `
      <section id="modo-rapido" class="quick-mode-card">
        <span class="pill">🔥 Modo rápido</span>
        <h3>Para vivirlo en dos minutos</h3>
        <div class="quick-mode-grid">
          <div><strong>📖 Evangelio</strong><p>${esc(d.ev)} <small>(${esc(d.r)})</small></p></div>
          <div><strong>✅ Gesto de hoy</strong><p>${esc(d.inv?.[0] || 'Elegí un gesto sencillo para vivir hoy.')}</p></div>
          <div><strong>🙏 Oración breve</strong><p>${esc((d.or || '').split('\n').filter(Boolean).slice(0,3).join(' '))}</p></div>
        </div>
      </section>`;
  }

  function emotionUrl(dayIndex){
    const day = Math.max(1, Math.min(D.length, (dayIndex || 0) + 1));
    const url = new URL(EMOCIONAL_APP_URL, location.href);
    url.searchParams.set('dia', String(day).padStart(2,'0'));
    return url.href;
  }
  function emotionLinkCard(dayIndex){
    return `
      <section id="emocional" class="emotion-link-card day-emotion-link">
        <div class="emotion-link-copy">
          <div class="emotion-link-content">
            <span class="pill">💓 Pausa emocional</span>
            <p>Hacé tu pausa emocional del día. Tocá el botón y recorré, paso a paso, este camino: reconocé cómo estás, poné nombre a lo que sentís, respirá y disponé el corazón para vivir mejor.</p>
            <a class="emotion-cta" href="${esc(emotionUrl(dayIndex))}">💓 ESCUCHAR EL CORAZÓN</a>
          </div>
        </div>
      </section>`;
  }


  function songSection(d){
    if(!d.song || !d.song.url) return '';
    return section('musica','🎵','Para profundizar con música', `
      <div class="song-card">
        <div class="song-ico">🎧</div>
        <div class="song-copy">
          <span class="label">Canción del día</span>
          <h4>${esc(d.song.title || 'Escuchar canción')}</h4>
          <p>Una propuesta musical para seguir rezando, pensando o conversando lo que abre el Buenos Días de hoy.</p>
          <a class="song-btn" href="${esc(d.song.url)}" target="_blank" rel="noopener noreferrer">Abrir en Spotify</a>
        </div>
      </div>`, false);
  }

  function setTop(title, eyebrow='Junio 2026'){
    topTitle.textContent = title;
    topEyebrow.textContent = eyebrow;
    backBtn.hidden = state.route === 'home';
    document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active', b.dataset.route === state.route));
  }
  function go(route, opts={}){
    state = {...state, route, ...opts};
    render();
    app.focus({preventScroll:true});
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function pickToday(){
    const today = new Date();
    const start = new Date(2026,5,1);
    const end = new Date(2026,5,30,23,59,59);
    if(today < start){ toast('Junio todavía no comenzó. Te llevo al día 1.'); return 0; }
    if(today > end){ toast('El mes ya terminó. Te llevo al cierre.'); return D.length-1; }
    return Math.max(0, Math.min(D.length-1, today.getDate()-1));
  }

  function renderHome(){
    setTop('Buenos Días','Sagrado Corazón · 2026');
    const pct = progressPct();
    app.innerHTML = `
      <section class="cover">
        <img src="img/portada.jpg" alt="Portada Buenos Días Junio 2026" loading="eager">
        <div class="cover-content">
          <span class="badge">❤️ Junio 2026 · Sagrado Corazón</span>
          <h2>Buenos<br>Días</h2>
          <p class="lead">Una app juvenil para empezar cada jornada con Evangelio, corazón salesiano y un gesto concreto.</p>
          <div class="cover-actions">
            <button class="btn light" data-route="today" type="button">📍 Ir al día de hoy</button>
            <button class="btn ghost" data-route="days" type="button">Ver los 30 días →</button>
            <button class="btn ghost" data-action="showInstall" type="button">📲 Instalar</button>
          </div>
          <div class="cover-stats">
            <div class="cover-stat"><strong>30</strong><small>días</small></div>
            <div class="cover-stat"><strong>💓</strong><small>app emocional</small></div>
            <div class="cover-stat"><strong>✅</strong><small>gesto diario</small></div>
          </div>
          <div class="cover-scrollhint"><span></span><small>Deslizá y empezá</small></div>
        </div>
      </section>

      <section class="quick-launch-card">
        <div class="quick-launch-head">
          <div>
            <span class="pill">⚡ Atajos</span>
            <h3>Entrá rápido</h3>
          </div>
          <span class="quick-launch-meta">Todo en un toque</span>
        </div>
        <div class="quick-launch-grid">
          <button class="launch-tile" data-route="today" type="button"><span class="tile-ico">📍</span><strong>Hoy</strong><small>Abrir el día actual</small></button>
          <button class="launch-tile" data-route="days" type="button"><span class="tile-ico">🗓️</span><strong>Recorrido</strong><small>Ver los 30 días</small></button>
          <button class="launch-tile" data-route="favorites" type="button"><span class="tile-ico">⭐</span><strong>Favoritos</strong><small>Volver a lo guardado</small></button>
          <button class="launch-tile" data-route="notes" type="button"><span class="tile-ico">📝</span><strong>Mis ecos</strong><small>Notas y compromisos</small></button>
        </div>
      </section>

      <section class="card" style="margin-top:.85rem">
        <h2>Elegí cómo vivirlo</h2>
        <p>La misma propuesta puede abrirse de tres maneras, según el momento: rápido, para el aula o para una lectura personal.</p>
        <div class="mode-grid">
          ${modeCard('rapido','🔥','Modo rápido','Para comenzar en dos minutos.')}
          ${modeCard('aula','🎒','Modo aula','Para educadores y grupos.')}
          ${modeCard('personal','🌱','Modo personal','Para guardar notas y compromisos.')}
        </div>
      </section>

      <section class=\"card emotion-link-card\">
        <div class=\"emotion-link-copy\">
          <div class="emotion-link-content">
            <span class="pill">💓 Pausa emocional</span>
            <p>Hacé tu pausa emocional del día. Tocá el botón y recorré, paso a paso, este camino: reconocé cómo estás, poné nombre a lo que sentís, respirá y disponé el corazón para vivir mejor.</p>
            <a class="emotion-cta" href="escuchar-corazon.html">💓 ESCUCHAR EL CORAZÓN</a>
          </div>
        </div>
      </section>

      <section class=\"card\">
        <h3>Camino del mes</h3>
        <div class="progress-wrap">
          <div class="progress-top"><span>${doneSet().size} de ${D.length} días vividos</span><span>${pct}%</span></div>
          <div class="progress"><span style="width:${pct}%"></span></div>
        </div>
      </section>

      <section class="card">
        <h3>Presentación</h3>
        <p>Cada mañana abrimos un espacio para mirar la vida con los ojos del Evangelio y dejar que la Palabra de Jesús toque el corazón.</p>
        <p>Este mes, unido al Sagrado Corazón de Jesús y al camino salesiano de Caná, nos acompaña una invitación sencilla y fuerte: <strong>“Hagan lo que Él les diga”.</strong></p>
        <p>María nos enseña a mirar, confiar en Jesús y animarnos a dar un paso concreto.</p>
      </section>

      <section class="final-polish-card">
        <div class="final-polish-copy">
          <span class="pill">🚀 Lista para publicar</span>
          <h3>Una experiencia más ágil, visual y juvenil</h3>
          <p>Ahora la app combina Evangelio, gesto concreto, favoritos y notas en un recorrido más claro, directo y atractivo para chicos y chicas.</p>
        </div>
        <div class="final-polish-badges">
          <span>📲 instalable</span>
          <span>💓 vinculada</span>
          <span>🎒 aula</span>
          <span>⭐ favoritos</span>
        </div>
      </section>`;
  }
  function modeCard(id, emoji, title, text){ return `<button class="mode-card ${state.mode===id?'active':''}" data-mode="${id}" type="button"><span class="emoji">${emoji}</span><span><strong>${title}</strong><small>${text}</small></span></button>`; }

  function renderDays(){
    setTop('Los 30 días','Junio 2026');
    app.innerHTML = `
      <section class="card flat">
        <h2>Elegí un día o un tema</h2>
        <div class="searchbox"><span>🔎</span><input id="searchInput" value="${esc(state.q)}" type="search" placeholder="Buscar: perdón, confianza, servicio…"></div>
        <div class="week-scroll">
          ${SEMANAS.map(w=>`<button class="filter-chip ${state.week===w.id?'active':''}" data-week="${w.id}" type="button">${w.icon} ${w.label}</button>`).join('')}
        </div>
      </section>
      <section id="daysList" class="day-list"></section>`;
    applyDayFilters();
  }

  function applyDayFilters(){
    const holder = document.getElementById('daysList');
    if(!holder) return;
    const q = state.q.trim().toLowerCase();
    const week = SEMANAS.find(w=>w.id===state.week) || SEMANAS[0];
    const done = doneSet();
    const fav = favSet();
    const filtered = D.filter((d,i)=>{
      const n = i + 1;
      const inWeek = !week || week.id === 'todas' || (n >= week.rango[0] && n <= week.rango[1]);
      const text = `${d.f} ${d.t} ${d.l} ${d.ev} ${d.r} ${(d.m||[]).join(' ')} ${(d.inv||[]).join(' ')}`.toLowerCase();
      return inWeek && (!q || text.includes(q));
    });
    holder.innerHTML = filtered.length ? filtered.map(d=>dayCard(d, done, fav)).join('') : `<div class="empty"><span class="emoji">🔎</span>No encontré días con ese filtro.</div>`;
  }

  function dayCard(d, done, fav){
    const i = dayNum(d);
    return `<button class="day-card" data-day="${i-1}" type="button">
      <img src="${d.img}" alt="${esc(d.t)}" loading="lazy">
      <span><span class="date">${esc(d.f)}</span><h3>${esc(d.t)}</h3><span class="pill">❤️ ${esc(d.l)}</span></span>
      <span class="status-icons"><span title="Favorito">${fav.has(i)?'⭐':''}</span><span title="Vivido">${done.has(i)?'✅':''}</span></span>
    </button>`;
  }

  function renderDay(){
    const d = D[state.cur];
    if(!d) return renderDays();
    setTop(`Día ${state.cur+1}`, d.l);
    const fav = favSet().has(state.cur+1);
    const done = doneSet().has(state.cur+1);
    const notes = notesObj();
    const note = notes[state.cur+1] || '';
    const open = {
      eco: state.mode !== 'rapido',
      msg: state.mode !== 'rapido',
      inv: true,
      or: state.mode !== 'aula',
      edu: state.mode === 'aula',
      note: state.mode === 'personal'
    };
    app.innerHTML = `
      <section class="hero">
        <img src="${d.img}" alt="${esc(d.t)}" loading="eager">
        <div class="hero-content">
          <span class="date">${esc(d.f)}</span>
          <h2>${esc(d.t)}</h2>
          <span class="badge">❤️ ${esc(d.l)}</span>
          <div class="quick-panel mode-panel">
            <button class="btn mode-hero ${state.mode==='rapido'?'active':''}" data-mode="rapido" type="button">🔥 Rápido</button>
            <button class="btn mode-hero ${state.mode==='aula'?'active':''}" data-mode="aula" type="button">🎒 Aula</button>
            <button class="btn mode-hero ${state.mode==='personal'?'active':''}" data-mode="personal" type="button">🌱 Personal</button>
            <button class="btn" data-action="share" type="button">📲 Compartir</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="progress-wrap">
          <div class="progress-top"><span>Día ${state.cur+1} de ${D.length}</span><span>${progressPct()}% del mes</span></div>
          <div class="progress"><span style="width:${progressPct()}%"></span></div>
        </div>
        <div class="toolbar">
          <button class="tool-btn ${fav?'active':''}" data-action="fav" type="button">${fav?'⭐ Guardado':'☆ Guardar'}</button>
          <button class="tool-btn ${done?'done':''}" data-action="done" type="button">${done?'✅ Vivido':'✔️ Marcar vivido'}</button>
          <button class="tool-btn" data-action="copy" type="button">📋 Copiar</button>
          <button class="tool-btn" data-action="email" type="button">📩 Email</button>
        </div>
      </section>

      ${state.mode === 'rapido' ? quickModeCard(d) : ''}

      <section class="day-flow-card">
        <div class="day-flow-head">
          <span class="pill">🧭 Ruta del día</span>
          <small>Recorré la jornada en este orden</small>
        </div>
        <div class="day-flow-chips">
          <button class="flow-chip" data-jump="evangelio" type="button">📖 Evangelio</button>
          <button class="flow-chip" data-jump="eco" type="button">💬 Dilexit Nos</button>
          <button class="flow-chip" data-jump="mensaje" type="button">☀️ Mensaje</button>
          <button class="flow-chip" data-jump="musica" type="button">🎵 Música</button>
          <button class="flow-chip flow-heart" data-action="openEmotion" type="button">💓 Escuchar el corazón</button>
          <button class="flow-chip" data-jump="desafio" type="button">✅ Gesto</button>
          <button class="flow-chip" data-jump="oracion" type="button">🙏 Oración</button>
        </div>
      </section>

      <section id="evangelio" class="verse"><blockquote>${esc(d.ev)}</blockquote><cite>${esc(d.r)}</cite></section>

      ${section('eco','💬','Eco de Dilexit Nos', `<p>${esc(d.ec)}</p>`, open.eco)}
      ${section('mensaje','☀️','Mensaje y relato', `${(d.m||[]).map(p=>`<p>${esc(p)}</p>`).join('')}<div class="relato"><span class="label">📖 Relato</span>${(d.re||[]).map(p=>`<p>${esc(p)}</p>`).join('')}</div>`, open.msg)}
      ${songSection(d)}
      ${emotionLinkCard(state.cur)}
      ${section('desafio','✅','Hagan lo que Él les diga', `<div class="challenge">${(d.inv||[]).map((v,i)=>`<div class="challenge-item"><div class="num">${i+1}</div><p>${esc(v)}</p></div>`).join('')}</div>`, open.inv)}
      ${section('oracion','🙏','Oración', nl(d.or), open.or)}
      ${section('educadores','🎒','Para trabajar en el aula', educatorBlock(d), open.edu)}
      ${section('nota','🌱','Mi compromiso personal', noteBox(note), open.note)}

      <div class="row-actions" style="margin:1rem 0">
        <button class="btn soft" data-action="prev" ${state.cur===0?'disabled':''} type="button">← Anterior</button>
        <button class="btn primary" data-action="next" ${state.cur===D.length-1?'disabled':''} type="button">Siguiente →</button>
      </div>`;
    updateCounter();
  }

  function section(id, emoji, title, body, isOpen=false){ return `<details class="section" id="${id}" ${isOpen?'open':''}><summary><span class="summary-left"><span class="ico">${emoji}</span>${title}</span><span class="chev">⌄</span></summary><div class="section-body">${body}</div></details>`; }
  function noteBox(note){ return `<div class="note-area"><textarea id="noteText" placeholder="Escribí aquí una frase, compromiso o eco personal…">${esc(note)}</textarea><div class="counter" id="noteCounter"></div><button class="btn primary" data-action="saveNote" type="button">Guardar compromiso</button>${note?`<p class="saved-note">${esc(note)}</p>`:''}</div>`; }

  function renderFavorites(){
    setTop('Favoritos','Guardados');
    const fav = favSet();
    const done = doneSet();
    const items = D.filter((_,i)=>fav.has(i+1));
    app.innerHTML = `<section class="card"><h2>Favoritos</h2><p>Estos son los Buenos Días que marcaste para volver a leer o compartir.</p></section><section class="day-list">${items.length?items.map(d=>dayCard(d,done,fav)).join(''):`<div class="empty"><span class="emoji">⭐</span>Todavía no guardaste favoritos.</div>`}</section>`;
  }

  function renderNotes(){
    setTop('Notas','Compromisos');
    const notes = notesObj();
    const keys = Object.keys(notes).filter(k=>notes[k] && notes[k].trim()).map(Number).sort((a,b)=>a-b);
    app.innerHTML = `<section class="card"><h2>Mis compromisos</h2><p>Lo que se escribe queda guardado solo en este dispositivo.</p></section>
      <section class="grid">${keys.length?keys.map(k=>noteCard(k,notes[k])).join(''):`<div class="empty"><span class="emoji">📝</span>Todavía no hay compromisos guardados.</div>`}</section>`;
  }
  function noteCard(k,text){
    const d = D[k-1];
    return `<article class="card"><span class="pill">Día ${k} · ${esc(d?.l||'')}</span><h3>${esc(d?.t||'')}</h3><p class="saved-note">${esc(text)}</p><button class="btn soft" data-day="${k-1}" type="button">Abrir día</button></article>`;
  }

  function renderClassroom(){
    const d = D[state.cur];
    setTop('Modo aula', d.l);
    app.innerHTML = `<section class="classroom">
      <img src="${d.img}" alt="${esc(d.t)}">
      <div class="classroom-content">
        <span class="date">${esc(d.f)}</span>
        <h2>${esc(d.t)}</h2>
        <blockquote>${esc(d.ev)} <small>(${esc(d.r)})</small></blockquote>
        <p class="big-word">❤️ ${esc(d.l)}</p>
        <p class="intent"><strong>Gesto de hoy:</strong> ${esc(d.inv?.[0] || '')}</p>
        <div class="row-actions"><button class="btn light" data-route="day" type="button">Volver al día</button><button class="btn ghost" data-action="copy" type="button">Copiar</button></div>
      </div>
    </section>`;
  }

  function render(){
    if(state.route === 'home') return renderHome();
    if(state.route === 'today') return go('day',{cur:pickToday()});
    if(state.route === 'days') return renderDays();
    if(state.route === 'day') return renderDay();
    if(state.route === 'favorites') return renderFavorites();
    if(state.route === 'notes') return renderNotes();
    if(state.route === 'classroom') return renderClassroom();
    renderHome();
  }

  function updateCounter(){
    const ta = document.getElementById('noteText');
    const c = document.getElementById('noteCounter');
    if(ta && c) c.textContent = `${ta.value.trim().length} caracteres`;
  }

  function scrollToSection(id){
    const el = document.getElementById(id);
    if(!el) return;
    const topbar = document.getElementById('topbar');
    const offset = (topbar?.offsetHeight || 72) + 14;
    const y = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({top: Math.max(0, y), behavior:'smooth'});
  }

  document.addEventListener('click', async (e)=>{
    const routeBtn = e.target.closest('[data-route]');
    if(routeBtn){ go(routeBtn.dataset.route); return; }

    const modeBtn = e.target.closest('[data-mode]');
    if(modeBtn){
      const selectedMode = modeBtn.dataset.mode;
      state.mode = selectedMode;
      localStorage.setItem(LS.mode, selectedMode);
      toast(`Modo ${modeBtn.innerText.split('\\n')[0].trim()} activado`);
      render();
      if(state.route === 'day'){
        const target = selectedMode === 'rapido' ? 'modo-rapido' : selectedMode === 'aula' ? 'educadores' : 'nota';
        setTimeout(() => scrollToSection(target), 80);
      }
      return;
    }

    const weekBtn = e.target.closest('[data-week]');
    if(weekBtn){ state.week = weekBtn.dataset.week; renderDays(); return; }

    const dayBtn = e.target.closest('[data-day]');
    if(dayBtn){ go('day',{cur:Number(dayBtn.dataset.day)}); return; }

    const jump = e.target.closest('[data-jump]');
    if(jump){ scrollToSection(jump.dataset.jump); return; }

    const action = e.target.closest('[data-action]')?.dataset.action;
    if(!action) return;
    if(action === 'showInstall'){ showInstallModal(true); return; }
    if(action === 'installNow'){ await installNow(); return; }
    if(action === 'closeInstall'){ closeInstallModal(true); return; }
    if(action === 'neverInstall'){ setInstallSeen('never'); closeInstallModal(false); toast('No volveré a mostrar el aviso'); return; }
    if(action === 'openEmotion'){ window.location.href = emotionUrl(state.cur); return; }
    if(action === 'openEmotionHome'){ window.location.href = new URL(EMOCIONAL_APP_URL, location.href).href; return; }
    const d = D[state.cur];
    if(action === 'classroom'){ go('classroom'); return; }
    if(action === 'prev'){ if(state.cur>0) go('day',{cur:state.cur-1}); return; }
    if(action === 'next'){ if(state.cur<D.length-1) go('day',{cur:state.cur+1}); return; }
    if(action === 'fav'){
      const s = favSet(); const n=state.cur+1; s.has(n)?s.delete(n):s.add(n); writeList(LS.fav,s); toast(s.has(n)?'Guardado en favoritos':'Quitado de favoritos'); renderDay(); return;
    }
    if(action === 'done'){
      const s = doneSet(); const n=state.cur+1; s.has(n)?s.delete(n):s.add(n); writeList(LS.done,s); toast(s.has(n)?'Marcado como vivido':'Marca quitada'); renderDay(); return;
    }
    if(action === 'saveNote'){
      const ta = document.getElementById('noteText'); const notes = notesObj(); notes[state.cur+1] = ta?.value.trim() || ''; writeNotes(notes); toast('Compromiso guardado'); renderDay(); return;
    }
    if(action === 'copy'){
      try{ await navigator.clipboard.writeText(dayShareText(d)); toast('Texto copiado'); } catch { toast('No pude copiar automáticamente'); }
      return;
    }
    if(action === 'share'){
      const text = dayShareText(d);
      if(navigator.share){ try{ await navigator.share({title:`Buenos Días · ${d.f}`, text}); } catch{} }
      else { try{ await navigator.clipboard.writeText(text); toast('Texto copiado para compartir'); } catch { toast('Compartir no disponible'); } }
      return;
    }
    if(action === 'email'){
      const to = prompt('Escribí el correo de destino. También podés dejarlo vacío y completarlo en tu app de correo.','') || '';
      const subject = encodeURIComponent(`Buenos Días · ${d.f}`);
      const body = encodeURIComponent(dayShareText(d));
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${subject}&body=${body}`;
    }
  });

  app.addEventListener('input', (e)=>{
    if(e.target.id === 'searchInput'){ state.q = e.target.value; applyDayFilters(); }
    if(e.target.id === 'noteText') updateCounter();
  });

  backBtn.addEventListener('click', ()=>{
    if(state.route === 'day' || state.route === 'classroom') go('days');
    else if(state.route === 'favorites' || state.route === 'notes' || state.route === 'days') go('home');
    else go('home');
  });
  themeBtn.addEventListener('click', ()=>setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>go(b.dataset.route)));

  window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); deferredInstallPrompt = e; refreshInstallButton(); });
  window.addEventListener('appinstalled', ()=>{ deferredInstallPrompt = null; setInstallSeen('installed'); closeInstallModal(false); toast('App instalada en la pantalla de inicio'); refreshInstallButton(); });

  if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{})); }
  render();
  setTimeout(()=>showInstallModal(false), 900);
})();
