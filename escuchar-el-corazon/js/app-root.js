(() => {
  const DATA = window.ESC_DATA.days;
  const THEMES = window.ESC_DATA.weekThemes;
  const CONFIG = window.APP_CONFIG || {};
  const STORAGE_KEY = 'escuchar_corazon_junio_2026_v2';
  const MODE_KEY = 'escuchar_corazon_modo_visual_v1';
  const app = document.getElementById('app');

  const hasInitialDayParam = new URLSearchParams(location.search).has('dia');
  const state = {
    screen: hasInitialDayParam ? 'day' : 'home',
    day: getInitialDay(),
    step: 'reconozco',
    weekFilter: 0,
    breathing: null,
    mode: localStorage.getItem(MODE_KEY) || 'day',
  };

  const EMOTIONS = [
    ['tranquilo','🙂','Tranquilo'], ['cansado','😴','Cansado'],
    ['ansioso','😟','Ansioso'], ['alegre','😊','Alegre'],
    ['triste','😔','Triste'], ['enojado','😠','Enojado'],
    ['confundido','😕','Confundido'], ['esperanzado','✨','Esperanzado']
  ];

  function getInitialDay(){
    const params = new URLSearchParams(location.search);
    const fromQuery = Number(params.get('dia'));
    if(fromQuery >= 1 && fromQuery <= 30) return fromQuery;
    const today = new Date();
    if(today.getFullYear() === 2026 && today.getMonth() === 5) return today.getDate();
    const last = Number(localStorage.getItem('escuchar_corazon_last_day'));
    return (last >= 1 && last <= 30) ? last : 1;
  }

  function dayToday(){
    const today = new Date();
    if(today.getFullYear() === 2026 && today.getMonth() === 5) return Math.min(30, Math.max(1, today.getDate()));
    return getInitialDay();
  }

  function applyMode(){
    const mode = state.mode === 'night' ? 'night' : 'day';
    document.documentElement.dataset.mode = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'night' ? '#0b1020' : '#7c3aed');
  }

  function toggleMode(){
    state.mode = state.mode === 'night' ? 'day' : 'night';
    localStorage.setItem(MODE_KEY, state.mode);
    applyMode();
    render();
  }

  function getStore(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch(e){ return {}; }
  }
  function setStore(data){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  function getDayStore(day){ return getStore()[day] || {}; }
  function patchDayStore(day, patch){
    const all = getStore();
    all[day] = { ...(all[day] || {}), ...patch, updatedAt: new Date().toISOString() };
    setStore(all);
  }
  function setTheme(dayObj){
    const t = dayObj?.theme || THEMES[1];
    document.documentElement.style.setProperty('--primary', t.primary);
    document.documentElement.style.setProperty('--secondary', t.secondary);
    document.documentElement.style.setProperty('--soft', t.soft);
    document.documentElement.style.setProperty('--dark', t.dark);
  }
  function showToast(msg='Guardado'){
    let el = document.querySelector('.saved-toast');
    if(!el){
      el = document.createElement('div');
      el.className = 'saved-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(()=>el.classList.remove('show'), 1600);
  }
  function updateUrlDay(day){
    const url = new URL(location.href);
    url.searchParams.set('dia', day);
    history.replaceState(null,'',url);
    localStorage.setItem('escuchar_corazon_last_day', String(day));
  }
  function dayObj(day=state.day){ return DATA.find(d => d.day === day) || DATA[0]; }

  function render(){
    stopBreathing();
    applyMode();
    const d = dayObj();
    setTheme(d);
    app.innerHTML = '';
    if(state.screen === 'home') renderHome();
    if(state.screen === 'day') renderDay();
    if(state.screen === 'month') renderMonth();
    if(state.screen === 'path') renderPath();
    renderBottomNav();
  }

  function renderHome(){
    document.documentElement.style.setProperty('--cover', `url('escuchar-el-corazon/assets/img/cover.png')`);
    app.innerHTML = `
      <main class="screen home-hero">
        <img class="home-bg-img" src="escuchar-el-corazon/assets/img/cover.png" alt="" loading="eager" decoding="async">
        <section class="home-content">
          <div class="kicker">Junio 2026 · Sagrado Corazón</div>
          <h1 class="home-title">Escuchar<br>el corazón</h1>
          <p class="home-subtitle">Una pausa diaria para reconocer lo que pasa por dentro, nombrarlo con verdad, respirar y disponerse mejor.</p>
          <div class="home-actions">
            <button class="primary-btn" data-go-day="${state.day}">Abrir día ${state.day}</button>
            <button class="secondary-btn" data-go-today>Ir al día de hoy</button>
          </div>
          <button class="ghost-btn" data-screen="month">Elegir otro día</button>
          <button class="ghost-btn" data-back-bd>Volver a Buenos Días</button>
        </section>
        <section class="home-cards" aria-label="Recorrido diario">
          <div class="home-card"><span>👀</span>Reconozco</div>
          <div class="home-card"><span>🗣️</span>Nombro</div>
          <div class="home-card"><span>🌬️</span>Respiro</div>
          <div class="home-card"><span>💛</span>Me dispongo</div>
        </section>
      </main>
    `;
    bindCommon();
  }

  function renderDay(){
    const d = dayObj();
    updateUrlDay(d.day);
    const saved = getDayStore(d.day);
    document.documentElement.style.setProperty('--day-image', `url('${d.image}')`);
    app.innerHTML = `
      <main class="screen day-screen">
        <section class="day-top">
          <img class="day-bg-img" src="${d.image}" alt="" loading="eager" decoding="async">
          <div class="top-bar">
            <button class="icon-btn" data-screen="home" aria-label="Volver a portada">⌂</button>
            <div style="display:flex;gap:8px">
              <button class="icon-btn" data-prev-day aria-label="Día anterior">‹</button>
              <button class="icon-btn" data-next-day aria-label="Día siguiente">›</button>
            </div>
          </div>
          <div class="day-hero-copy">
            <div class="day-pill">${escapeHtml(d.date)}</div>
            <h2 class="day-title">${escapeHtml(d.keyword)}</h2>
            <div class="week-line">${escapeHtml(d.weekTitle)}</div>
          </div>
        </section>
        <section class="day-content">
          <nav class="step-tabs" aria-label="Pasos de la pausa">
            ${tab('reconozco','RECONOZCO')}
            ${tab('nombro','NOMBRO')}
            ${tab('respiro','RESPIRO')}
            ${tab('dispongo','ME DISPONGO')}
          </nav>
          <div id="stepMount"></div>
          <div class="save-row">
            <button class="mini-btn" data-share>Compartir</button>
            <button class="mini-btn" data-back-bd>Volver a Buenos Días</button>
            <button class="mini-btn hot" data-complete>${saved.completed ? 'Día vivido ✓' : 'Marcar como vivido'}</button>
          </div>
        </section>
      </main>
      <div class="share-sheet" id="shareSheet"></div>
    `;
    renderStep();
    bindCommon();
    bindDay();
  }

  function tab(step,label){
    return `<button class="step-tab ${state.step === step ? 'active' : ''}" data-step="${step}">${label}</button>`;
  }

  function renderStep(){
    const mount = document.getElementById('stepMount');
    if(!mount) return;
    const d = dayObj();
    const saved = getDayStore(d.day);
    const body = {
      reconozco: renderReconozco(d,saved),
      nombro: renderNombro(d,saved),
      respiro: renderRespiro(d,saved),
      dispongo: renderDispongo(d,saved)
    }[state.step];
    mount.innerHTML = body;
    bindStep();
  }

  function renderReconozco(d,saved){
    const selected = saved.emotion || '';
    return `
      <article class="step-card">
        <div class="step-header"><h3 class="step-name">Reconozco</h3><div class="step-badge">👀</div></div>
        <p class="step-text">${escapeHtml(d.reconozco)}</p>
        <p class="hint">Elegí una emoción. No hace falta explicarla todavía. Primero la reconocés.</p>
        <div class="emotion-grid">
          ${EMOTIONS.map(([id,emoji,label]) => `<button class="emotion-btn ${selected===id?'active':''}" data-emotion="${id}"><span>${emoji}</span>${label}</button>`).join('')}
        </div>
        <div class="result-box ${selected ? '' : 'hidden'}" id="emotionResult">
          <small>Hoy te sentís:</small>
          <strong>${emotionLabel(selected)}</strong>
        </div>
      </article>`;
  }

  function renderNombro(d,saved){
    const txt = saved.named || '';
    return `
      <article class="step-card">
        <div class="step-header"><h3 class="step-name">Nombro</h3><div class="step-badge">🗣️</div></div>
        <p class="step-text">${escapeHtml(d.nombro)}</p>
        <div class="field">
          <label for="namedText">Ahora escribilo con tus palabras</label>
          <textarea id="namedText" data-save-field="named" placeholder="Ej.: Hoy me siento saturado, pero también con ganas de ordenar lo que llevo adentro...">${escapeHtml(txt)}</textarea>
          <div class="counter" id="namedCounter">${txt.length} caracteres</div>
        </div>
        <div class="save-row"><button class="mini-btn hot" data-save-text="named">Guardar</button><button class="mini-btn" data-next-step="respiro">Seguir a Respiro</button></div>
      </article>`;
  }

  function renderRespiro(d,saved){
    return `
      <article class="step-card">
        <div class="step-header"><h3 class="step-name">Respiro</h3><div class="step-badge">🌬️</div></div>
        <p class="step-text">${escapeHtml(d.respiro)}</p>
        <div class="breathe-wrap">
          <div class="breathe-circle" id="breatheCircle"><div class="breathe-label" id="breatheLabel">Pausa<small>tocá comenzar</small></div></div>
          <p class="breathe-status" id="breatheStatus">Un minuto breve. Respirás, bajás el ritmo y dejás que el corazón se acomode.</p>
          <div class="save-row"><button class="mini-btn hot" data-breathe-start>Comenzar</button><button class="mini-btn" data-next-step="dispongo">Seguir</button></div>
        </div>
      </article>`;
  }

  function renderDispongo(d,saved){
    const commitment = saved.commitment || '';
    const note = saved.note || '';
    return `
      <article class="step-card">
        <div class="step-header"><h3 class="step-name">Me dispongo</h3><div class="step-badge">💛</div></div>
        <p class="step-text">${escapeHtml(d.dispongo)}</p>
        <div class="field">
          <label for="commitmentText">Mi compromiso posible para hoy</label>
          <input type="text" id="commitmentText" data-save-field="commitment" value="${escapeAttr(commitment)}" placeholder="Ej.: hablar con más calma, escuchar mejor, pedir perdón..." />
        </div>
        <div class="field">
          <label for="noteText">Nota personal privada</label>
          <textarea id="noteText" data-save-field="note" placeholder="Esto queda guardado solo en este dispositivo.">${escapeHtml(note)}</textarea>
          <div class="counter" id="noteCounter">${note.length} caracteres</div>
        </div>
        <div class="save-row"><button class="mini-btn hot" data-save-all>Guardar mi pausa</button><button class="mini-btn" data-complete>Marcar como vivido</button></div>
      </article>`;
  }

  function bindCommon(){
    document.querySelectorAll('[data-screen]').forEach(btn => btn.addEventListener('click', () => { state.screen = btn.dataset.screen; render(); }));
    document.querySelectorAll('[data-go-day]').forEach(btn => btn.addEventListener('click', () => { state.day = Number(btn.dataset.goDay); state.screen='day'; state.step='reconozco'; render(); }));
    document.querySelectorAll('[data-go-today]').forEach(btn => btn.addEventListener('click', () => { state.day = dayToday(); state.screen='day'; state.step='reconozco'; render(); }));
    document.querySelectorAll('[data-back-bd]').forEach(btn => btn.addEventListener('click', goBuenosDias));
  }

  function bindDay(){
    document.querySelectorAll('[data-step]').forEach(btn => btn.addEventListener('click', () => { state.step = btn.dataset.step; document.querySelectorAll('.step-tab').forEach(b=>b.classList.toggle('active', b.dataset.step === state.step)); renderStep(); }));
    document.querySelector('[data-prev-day]')?.addEventListener('click', () => { state.day = state.day === 1 ? 30 : state.day - 1; state.step='reconozco'; render(); });
    document.querySelector('[data-next-day]')?.addEventListener('click', () => { state.day = state.day === 30 ? 1 : state.day + 1; state.step='reconozco'; render(); });
    document.querySelectorAll('[data-complete]').forEach(btn => btn.addEventListener('click', () => { patchDayStore(state.day,{completed:true}); showToast('Día marcado como vivido'); renderDay(); }));
    document.querySelector('[data-share]')?.addEventListener('click', shareCurrentDay);
  }

  function bindStep(){
    document.querySelectorAll('[data-emotion]').forEach(btn => btn.addEventListener('click', () => {
      patchDayStore(state.day,{emotion:btn.dataset.emotion});
      document.querySelectorAll('[data-emotion]').forEach(b=>b.classList.toggle('active', b===btn));
      const box = document.getElementById('emotionResult');
      if(box){ box.classList.remove('hidden'); box.querySelector('strong').textContent = emotionLabel(btn.dataset.emotion); }
      showToast('Emoción guardada');
    }));
    document.querySelectorAll('[data-save-field]').forEach(el => el.addEventListener('input', () => {
      const field = el.dataset.saveField;
      patchDayStore(state.day,{[field]:el.value});
      const counter = document.getElementById(field === 'named' ? 'namedCounter' : 'noteCounter');
      if(counter && (field === 'named' || field === 'note')) counter.textContent = `${el.value.length} caracteres`;
    }));
    document.querySelectorAll('[data-save-text]').forEach(btn => btn.addEventListener('click', () => showToast('Texto guardado')));
    document.querySelector('[data-save-all]')?.addEventListener('click', () => {
      const commitment = document.getElementById('commitmentText')?.value || '';
      const note = document.getElementById('noteText')?.value || '';
      patchDayStore(state.day,{commitment,note});
      showToast('Pausa guardada');
    });
    document.querySelectorAll('[data-next-step]').forEach(btn => btn.addEventListener('click', () => { state.step = btn.dataset.nextStep; renderDay(); }));
    document.querySelector('[data-breathe-start]')?.addEventListener('click', startBreathing);
  }

  function startBreathing(){
    stopBreathing();
    const circle = document.getElementById('breatheCircle');
    const label = document.getElementById('breatheLabel');
    const status = document.getElementById('breatheStatus');
    const phases = [
      {name:'Inhalá', sub:'tomá aire', cls:'grow', ms:4000},
      {name:'Sostené', sub:'sin apuro', cls:'grow', ms:2000},
      {name:'Exhalá', sub:'soltá despacio', cls:'shrink', ms:5000},
      {name:'Pausa', sub:'quedate un segundo', cls:'shrink', ms:2000},
    ];
    let i = 0, round = 1;
    status.textContent = 'Vamos con tres respiraciones tranquilas.';
    function phase(){
      const p = phases[i % phases.length];
      circle.classList.remove('grow','shrink');
      circle.classList.add(p.cls);
      label.innerHTML = `${p.name}<small>${p.sub}</small>`;
      i++;
      if(i % phases.length === 0) round++;
      if(round > 3){
        label.innerHTML = `Gracias<small>respirá normal</small>`;
        circle.classList.remove('grow'); circle.classList.add('shrink');
        status.textContent = 'Listo. El corazón no se apura: se acomoda de a poco.';
        patchDayStore(state.day,{breathed:true});
        state.breathing = null;
        return;
      }
      state.breathing = setTimeout(phase, p.ms);
    }
    phase();
  }
  function stopBreathing(){
    if(state.breathing){ clearTimeout(state.breathing); state.breathing = null; }
  }

  function renderMonth(){
    const store = getStore();
    const activeTheme = state.weekFilter ? THEMES[state.weekFilter] : THEMES[dayObj().week];
    document.documentElement.style.setProperty('--primary', activeTheme.primary);
    document.documentElement.style.setProperty('--secondary', activeTheme.secondary);
    document.documentElement.style.setProperty('--soft', activeTheme.soft);
    const filtered = state.weekFilter ? DATA.filter(d=>d.week===state.weekFilter) : DATA;
    app.innerHTML = `
      <main class="month-screen">
        <header class="simple-header">
          <div><p class="hint" style="margin:0 0 4px">Junio 2026</p><h1 class="simple-title">Elegí tu pausa</h1></div>
          <button class="icon-btn" style="background:var(--primary)" data-screen="home">⌂</button>
        </header>
        <div class="week-selector">
          <button class="week-chip ${state.weekFilter===0?'active':''}" data-week="0">Todos</button>
          ${Object.keys(THEMES).map(w=>`<button class="week-chip ${state.weekFilter===Number(w)?'active':''}" data-week="${w}">Semana ${w}</button>`).join('')}
        </div>
        <section class="day-grid">
          ${filtered.map(d => `<button class="day-tile ${store[d.day]?.completed ? 'done' : ''}" data-open-day="${d.day}">
            <img class="tile-img" src="${d.image}" alt="" loading="lazy" decoding="async">
            ${store[d.day]?.completed ? '<span class="tile-check">✓</span>' : ''}
            <span class="tile-copy"><span class="tile-num">${d.day}</span><span class="tile-key">${escapeHtml(d.keyword)}</span></span>
          </button>`).join('')}
        </section>
      </main>`;
    document.querySelectorAll('[data-week]').forEach(btn => btn.addEventListener('click', () => { state.weekFilter = Number(btn.dataset.week); renderMonth(); }));
    document.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => { state.day=Number(btn.dataset.openDay); state.screen='day'; state.step='reconozco'; render(); }));
    bindCommon();
  }

  function renderPath(){
    const store = getStore();
    const entries = DATA.map(d => ({...d, saved:store[d.day]||{}})).filter(x => x.saved.emotion || x.saved.named || x.saved.commitment || x.saved.note || x.saved.completed);
    const done = DATA.filter(d=>store[d.day]?.completed).length;
    const pct = Math.round(done/30*100);
    app.innerHTML = `
      <main class="month-screen notes-screen">
        <header class="simple-header">
          <div><p class="hint" style="margin:0 0 4px">Lo que fuiste guardando</p><h1 class="simple-title">Mis notas</h1></div>
          <button class="icon-btn" style="background:var(--primary)" data-screen="home">⌂</button>
        </header>
        <section class="path-card">
          <div class="progress-ring">
            <div class="progress-num" style="--progress:${pct}%"><span>${done}/30</span></div>
            <div><strong>Días marcados como vividos</strong><p class="hint" style="margin:4px 0 0">Tus emociones, textos y compromisos quedan guardados solo en este celular.</p></div>
          </div>
        </section>
        <section class="path-list">
          ${entries.length ? entries.map(item => pathItem(item)).join('') : `<div class="empty-state">Todavía no guardaste notas. Cuando escribas en Nombro, Me dispongo o marques una emoción, aparecerá acá para volver a leerlo.</div>`}
        </section>
      </main>`;
    bindCommon();
    document.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => { state.day=Number(btn.dataset.openDay); state.screen='day'; state.step='reconozco'; render(); }));
  }

  function pathItem(item){
    const s = item.saved;
    return `
      <article class="note-card">
        <div class="note-head">
          <div>
            <strong>Día ${item.day} · ${escapeHtml(item.keyword)} ${s.completed ? '✓' : ''}</strong>
            <small>${escapeHtml(item.date)}</small>
          </div>
          ${s.emotion ? `<span class="note-emotion">${emotionLabel(s.emotion)}</span>` : ''}
        </div>
        ${s.named ? `<div class="note-block"><b>Nombro</b><p>${escapeHtml(s.named)}</p></div>` : ''}
        ${s.note ? `<div class="note-block"><b>Nota personal</b><p>${escapeHtml(s.note)}</p></div>` : ''}
        ${s.commitment ? `<div class="note-block"><b>Compromiso</b><p>${escapeHtml(s.commitment)}</p></div>` : ''}
        <button class="mini-btn" data-open-day="${item.day}">Abrir este día</button>
      </article>`;
  }

  function renderBottomNav(){
    const nav = document.createElement('nav');
    nav.className = 'bottom-nav';
    const modeIcon = state.mode === 'night' ? '☀️' : '🌙';
    const modeText = state.mode === 'night' ? 'Día' : 'Noche';
    nav.innerHTML = `
      <button class="nav-btn ${state.screen==='home'?'active':''}" data-nav="home"><span>🏠</span>Inicio</button>
      <button class="nav-btn ${state.screen==='day'?'active':''}" data-nav="day"><span>💓</span>Día</button>
      <button class="nav-btn ${state.screen==='month'?'active':''}" data-nav="month"><span>📅</span>Mes</button>
      <button class="nav-btn ${state.screen==='path'?'active':''}" data-nav="path"><span>📝</span>Notas</button>
      <button class="nav-btn" data-toggle-mode><span>${modeIcon}</span>${modeText}</button>
    `;
    document.body.appendChild(nav);
    document.querySelectorAll('.bottom-nav').forEach((n,i,arr)=>{ if(i < arr.length-1) n.remove(); });
    nav.querySelectorAll('[data-nav]').forEach(btn => btn.addEventListener('click', () => { state.screen = btn.dataset.nav; render(); }));
    nav.querySelector('[data-toggle-mode]')?.addEventListener('click', toggleMode);
  }

  function shareCurrentDay(){
    const d = dayObj();
    const text = `Escuchar el corazón · Día ${d.day}: ${d.keyword}\n${d.dispongo}`;
    const url = location.href;
    if(navigator.share){
      navigator.share({title:'Escuchar el corazón', text, url}).catch(()=>{});
      return;
    }
    navigator.clipboard?.writeText(`${text}\n${url}`);
    const sheet = document.getElementById('shareSheet');
    if(sheet){
      sheet.innerHTML = `<p>Copié una invitación para compartir este día.</p><div class="share-actions"><button class="mini-btn" data-close-share>Cerrar</button></div>`;
      sheet.classList.add('show');
      sheet.querySelector('[data-close-share]')?.addEventListener('click',()=>sheet.classList.remove('show'));
    } else showToast('Copiado');
  }

  function goBuenosDias(){
    const base = CONFIG.buenosDiasUrl || '../';
    const url = new URL(base, location.href);
    url.searchParams.set('dia', String(state.day));
    location.href = url.href;
  }

  function emotionLabel(id){
    const found = EMOTIONS.find(e => e[0] === id);
    return found ? `${found[1]} ${found[2]}` : '';
  }
  function truncate(str,n){ return str.length > n ? str.slice(0,n-1)+'…' : str; }
  function escapeHtml(str=''){
    return String(str).replace(/[&<>"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
  }
  function escapeAttr(str=''){
    return escapeHtml(str).replace(/'/g,'&#039;');
  }

  if('serviceWorker' in navigator){
    window.addEventListener('load', () => Promise.resolve());
  }
  render();
})();
