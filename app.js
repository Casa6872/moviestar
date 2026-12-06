(() => {
  'use strict';

  const FILMS = window.MOVIESTAR_FILMS || [];
  const CATS = window.MOVIESTAR_CATEGORIES || {};
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const STORAGE_KEY = 'moviestar-session-v1';

  const defaultConfig = () => ({
    mode: 'timeline',
    rounds: 10,
    teamCount: 2,
    teamNames: ['Team Lumière', 'Team Oscar', 'Team Popcorn', 'Team Kamera'],
    categories: ['scene', 'soundtrack', 'quote', 'star']
  });

  let state = {
    screen: 'home',
    config: defaultConfig(),
    deck: [], currentIndex: 0, activeTeamIndex: 0,
    teams: [], recognized: false, placementCorrect: null,
    partyChecks: [false, false, false]
  };
  let player = null;
  let playerReady = false;
  let mediaTimer = null;
  let mediaSeconds = 0;
  let savedSession = loadSaved();

  const escapeHTML = value => String(value ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

  function loadSaved() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (parsed && parsed.deck?.length && parsed.teams?.length && parsed.screen !== 'end') return parsed;
    } catch (_) { /* ignore invalid storage */ }
    return null;
  }

  function save() {
    if (['challenge', 'place', 'reveal'].includes(state.screen)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      savedSession = JSON.parse(JSON.stringify(state));
    }
  }

  function clearSaved() {
    localStorage.removeItem(STORAGE_KEY);
    savedSession = null;
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function currentFilm() { return state.deck[state.currentIndex]; }
  function activeTeam() { return state.teams[state.activeTeamIndex]; }
  function category(film = currentFilm()) { return CATS[film?.category] || {label:'Challenge', icon:'🎬', color:'#8a7dff'}; }

  function teardownMedia() {
    clearInterval(mediaTimer); mediaTimer = null; mediaSeconds = 0;
    if (player?.destroy) { try { player.destroy(); } catch (_) {} }
    player = null; playerReady = false;
  }

  function topbar(backAction = 'home', label = 'MOVIESTAR') {
    return `<header class="topbar">
      <button class="icon-btn" data-action="${backAction}" aria-label="Zurück">←</button>
      <div class="brand-mini"><span class="brand-star">★</span>${escapeHTML(label)}</div>
      <button class="icon-btn" data-action="howto" aria-label="Spielanleitung">?</button>
    </header>`;
  }

  function render() {
    teardownMedia();
    const screens = {
      home: renderHome, setup: renderSetup, howto: renderHowto, catalog: renderCatalog,
      challenge: renderChallenge, place: renderPlace, reveal: renderReveal, end: renderEnd
    };
    app.innerHTML = (screens[state.screen] || renderHome)();
    window.scrollTo({top:0, behavior:'smooth'});
    hydrate();
  }

  function renderHome() {
    return `<main>
      <section class="hero">
        <div class="logo-mark" aria-hidden="true">★</div>
        <h1 class="wordmark"><span>MOVIE<br>STAR</span></h1>
        <p class="tagline">Watch it. Hear it. Guess it. Place it.</p>
        <p class="hero-copy">Das digitale Filmspiel für einen gemeinsamen Bildschirm: Szenen sehen, Musik hören, Zitate und Stars erkennen – und Filme in die richtige Zeit einordnen.</p>
      </section>
      <div class="button-stack home-actions">
        <button class="btn btn-primary" data-action="new-game">Spiel starten <span>→</span></button>
        ${savedSession ? '<button class="btn btn-secondary" data-action="resume">Partie fortsetzen</button>' : ''}
        <button class="btn btn-ghost" data-action="howto">So funktioniert’s</button>
        <button class="btn btn-ghost" data-action="catalog">Die 20 Filme ansehen</button>
      </div>
      <p class="legal-note">Prototyp: Externe Film- und Musikmedien werden eingebettet, nicht mitgeliefert. Internetverbindung erforderlich; Verfügbarkeit kann je nach Land variieren.</p>
    </main>`;
  }

  function renderSetup() {
    const cfg = state.config;
    return `<main>
      ${topbar('home', 'NEUES SPIEL')}
      <span class="eyebrow">Erster Prototyp · 20 Filme</span>
      <h1 class="section-title">Wie wollt ihr spielen?</h1>
      <p class="section-lead">Ein Smartphone genügt. Antworten werden mündlich gegeben; die Spielleitung tippt nur die Entscheidung an.</p>

      <section class="setup-section">
        <h2>Spielmodus</h2>
        <div class="choice-grid">
          <div class="choice"><input id="mode-timeline" type="radio" name="mode" value="timeline" ${cfg.mode==='timeline'?'checked':''}><label for="mode-timeline"><strong>📅 Timeline</strong><small>Film richtig zwischen die bereits gewonnenen Jahre legen.</small></label></div>
          <div class="choice"><input id="mode-party" type="radio" name="mode" value="party" ${cfg.mode==='party'?'checked':''}><label for="mode-party"><strong>🎉 Party</strong><small>Bis zu drei Punkte pro Runde manuell vergeben.</small></label></div>
        </div>
      </section>

      <section class="setup-section">
        <h2>Kategorien</h2>
        <div class="category-grid">
          ${Object.entries(CATS).map(([key, cat]) => `<div class="category-toggle" style="--cat:${cat.color}"><input id="cat-${key}" type="checkbox" value="${key}" ${cfg.categories.includes(key)?'checked':''}><label for="cat-${key}"><span class="category-icon">${cat.icon}</span><strong>${cat.label}</strong></label></div>`).join('')}
        </div>
      </section>

      <section class="setup-section">
        <h2>Runden</h2>
        <div class="segmented">${[5,10,20].map(n => `<button data-action="set-rounds" data-value="${n}" class="${cfg.rounds===n?'active':''}">${n}</button>`).join('')}</div>
      </section>

      <section class="setup-section">
        <h2>Teams</h2>
        <div class="segmented">${[1,2,3,4].map(n => `<button data-action="set-teams" data-value="${n}" class="${cfg.teamCount===n?'active':''}">${n}</button>`).join('')}</div>
        <div class="team-list" style="margin-top:10px">
          ${cfg.teamNames.slice(0,cfg.teamCount).map((name,i) => `<label class="team-row"><span>${i+1}</span><input data-team-name="${i}" maxlength="24" value="${escapeHTML(name)}" aria-label="Name von Team ${i+1}"></label>`).join('')}
        </div>
      </section>

      <div class="button-stack"><button class="btn btn-primary" data-action="start-game">Film ab! <span>▶</span></button></div>
    </main>`;
  }

  function renderHowto() {
    return `<main>
      ${topbar(state.deck?.length ? 'return-game' : 'home', 'SPIELANLEITUNG')}
      <span class="eyebrow">Ein Telefon · alle spielen</span>
      <h1 class="section-title">So spielt ihr MOVIESTAR</h1>
      <p class="section-lead">Stellt das Smartphone in die Mitte oder spiegelt den Bildschirm auf einen Fernseher.</p>
      <div class="howto">
        <div class="howto-step"><div><h3>Challenge erleben</h3><p>Seht eine Szene, hört Filmmusik, lest ein Zitat oder erkennt einen Star. Der Filmtitel bleibt zunächst verborgen.</p></div></div>
        <div class="howto-step"><div><h3>Mündlich raten</h3><p>Einigt euch im Team auf Film und ungefähres Erscheinungsjahr. Niemand braucht ein eigenes Gerät.</p></div></div>
        <div class="howto-step"><div><h3>Timeline oder Punkte</h3><p>Im Timeline-Modus wählt ihr die Position zwischen euren Filmen. Im Party-Modus vergibt die Spielleitung bis zu drei Punkte.</p></div></div>
        <div class="howto-step"><div><h3>Auflösung feiern</h3><p>Die App zeigt Titel, Jahr, Regie, Stars und einen kurzen Hinweis. Danach ist das nächste Team dran.</p></div></div>
      </div>
      <div class="card" style="margin-top:16px"><strong>🏆 Timeline-Ziel</strong><p class="section-lead" style="margin-bottom:0">Jede richtig platzierte Challenge wird Teil eurer persönlichen Film-Zeitlinie. Nach der gewählten Rundenzahl gewinnt das Team mit den meisten Karten.</p></div>
      <div class="button-stack" style="margin-top:18px"><button class="btn btn-primary" data-action="${state.deck?.length?'return-game':'new-game'}">${state.deck?.length?'Zurück zum Spiel':'Spiel einrichten'}</button></div>
      <p class="legal-note">Hinweis: Der Prototyp maskiert Titelbereiche des eingebetteten Players, kann externe Einblendungen, Werbung oder System-Medienanzeigen aber nicht vollständig kontrollieren.</p>
    </main>`;
  }

  function renderCatalog() {
    return `<main>
      ${topbar('home', 'FILMKATALOG')}
      <span class="eyebrow">Inhalt des Prototyps</span>
      <h1 class="section-title">20 Filme. Vier Kategorien.</h1>
      <p class="section-lead">Die Auflösungsliste ist nur für die Spielleitung gedacht.</p>
      <div class="film-catalog">${[...FILMS].sort((a,b)=>a.year-b.year).map(f => {
        const c=CATS[f.category]; return `<div class="catalog-row" style="--cat:${c.color}"><span class="catalog-icon">${c.icon}</span><div><strong>${escapeHTML(f.germanTitle)}</strong><small>${escapeHTML(c.label)} · ${escapeHTML(f.director)}</small></div><strong>${f.year}</strong></div>`;
      }).join('')}</div>
      <div class="button-stack" style="margin-top:18px"><button class="btn btn-primary" data-action="new-game">Spiel starten</button></div>
    </main>`;
  }

  function gameHeader() {
    const film = currentFilm();
    const team = activeTeam();
    const progress = ((state.currentIndex + 1) / state.deck.length) * 100;
    const scoreText = state.config.mode === 'timeline' ? `${team.cards} Karten` : `${team.score} Punkte`;
    return `${topbar('confirm-quit', 'MOVIESTAR')}
      <div class="game-meta"><span>Runde ${state.currentIndex+1} von ${state.deck.length}</span><span>${escapeHTML(category(film).label)}</span></div>
      <div class="progress"><span style="width:${progress}%"></span></div>
      <div class="turn-banner"><strong>${escapeHTML(team.name)} ist dran</strong><span class="score-pill">${scoreText}</span></div>`;
  }

  function renderChallenge() {
    const film = currentFilm(); const cat = category(film);
    return `<main>
      ${gameHeader()}
      <section class="challenge-card card" style="--cat:${cat.color}">
        <div class="challenge-head"><span class="category-chip">${cat.icon} ${escapeHTML(cat.label)}</span><h1 class="challenge-title">${escapeHTML(film.prompt)}</h1><p class="challenge-note">Erst gemeinsam raten, dann unten die Entscheidung antippen.</p></div>
        ${challengeMedia(film)}
        <div class="challenge-actions">
          ${state.config.mode === 'timeline'
            ? `<button class="btn btn-primary" data-action="recognized" data-value="yes">✓ Film erkannt</button><button class="btn btn-secondary" data-action="recognized" data-value="no">? Noch nicht sicher</button>`
            : `<button class="btn btn-primary" data-action="reveal-party">Antwort aufdecken</button>`}
        </div>
      </section>
    </main>`;
  }

  function challengeMedia(film) {
    if (film.category === 'quote') {
      return `<div class="quote-stage"><div><div class="quote-mark">“</div><blockquote class="quote-text">${escapeHTML(film.quote)}</blockquote><div class="quote-translation">${escapeHTML(film.quoteTranslation)}</div></div></div>`;
    }
    if (film.category === 'star') {
      return `<div class="star-stage" id="star-stage"><div class="star-fallback" id="star-fallback"><div class="silhouette">👤</div><p>Porträt wird geladen …</p></div><div class="clues">${film.clues.map((clue,i)=>`<span class="clue">Tipp ${i+1}: ${escapeHTML(clue)}</span>`).join('')}</div></div>`;
    }
    const audio = film.category === 'soundtrack';
    return `<div class="media-stage ${audio?'is-audio':''}">
      <div id="yt-player"></div><div class="media-mask-top"></div>
      ${audio?`<div class="audio-cover"><div><div id="audio-orb" class="audio-orb">♫</div><p>Bild bleibt absichtlich verborgen</p></div></div>`:''}
      <div class="media-controls"><button class="btn btn-small" data-action="play-media" id="play-media">▶ ${audio?'Musik':'Ausschnitt'} starten</button><button class="btn btn-small" data-action="stop-media">■</button><span class="btn btn-small countdown" id="countdown">${film.duration}s</span></div>
    </div>`;
  }

  function renderPlace() {
    const team = activeTeam(); const film = currentFilm(); const cat = category(film);
    const timeline = [...team.timeline].sort((a,b)=>a.year-b.year);
    return `<main>
      ${gameHeader()}
      <span class="eyebrow">${cat.icon} ${escapeHTML(cat.label)}</span>
      <h1 class="section-title">Wo gehört der Film hin?</h1>
      <p class="section-lead">Tippt auf die vermutete Position. Der genaue Titel und das Jahr bleiben bis dahin geheim.</p>
      <div class="timeline-wrap">
        <div class="timeline-heading"><h2>${escapeHTML(team.name)}s Timeline</h2><span>${timeline.length} Karten</span></div>
        <div class="timeline">
          ${timeline.length === 0
            ? `<button class="slot-btn" data-action="place" data-slot="0">Erste Karte ablegen</button><div class="empty-timeline">Noch keine Filme – die erste Position ist automatisch richtig.</div>`
            : timeline.map((item,i)=>`${slotButton(timeline,i)}<div class="film-node"><strong class="film-year">${item.year}</strong><span class="film-name">${escapeHTML(item.germanTitle)}</span></div>`).join('') + slotButton(timeline,timeline.length)}
        </div>
      </div>
    </main>`;
  }

  function slotButton(timeline, index) {
    let label;
    if (index === 0) label = `Vor ${timeline[0].year}`;
    else if (index === timeline.length) label = `Nach ${timeline.at(-1).year}`;
    else label = `Zwischen ${timeline[index-1].year} und ${timeline[index].year}`;
    return `<button class="slot-btn" data-action="place" data-slot="${index}">＋ ${label}</button>`;
  }

  function renderReveal() {
    const film = currentFilm(); const team = activeTeam(); const cat = category(film);
    const timelineMode = state.config.mode === 'timeline';
    const correct = state.placementCorrect;
    const labels = film.category === 'star'
      ? [film.bonusLabel, 'Film erkannt', 'Jahr höchstens ±2']
      : ['Film erkannt', 'Jahr höchstens ±2', film.bonusLabel];
    return `<main>
      ${gameHeader()}
      <section class="card reveal-hero">
        ${timelineMode ? `<div class="result-icon ${correct?'good':'bad'}">${correct?'✓':'×'}</div><span class="eyebrow">${correct?'Richtig eingeordnet':'Knapp daneben'}</span>` : `<span class="category-chip" style="--cat:${cat.color}">${cat.icon} Auflösung</span>`}
        <h1 class="reveal-title">${escapeHTML(film.germanTitle)}</h1>
        ${film.title !== film.germanTitle ? `<p class="reveal-sub">Originaltitel: ${escapeHTML(film.title)}</p>` : ''}
        <div class="reveal-year">${film.year}</div>
        <p class="reveal-sub">${escapeHTML(film.fact)}</p>
      </section>
      <div class="facts">
        <div class="fact"><small>Regie</small><strong>${escapeHTML(film.director)}</strong></div>
        <div class="fact"><small>Star</small><strong>${escapeHTML(film.star)}</strong></div>
        <div class="fact fact-wide"><small>Musik</small><strong>${escapeHTML(film.composer)}</strong></div>
      </div>
      ${timelineMode
        ? `<div class="card"><strong>${correct?'Karte gewonnen!':'Keine Karte – nächstes Mal klappt’s.'}</strong><p class="section-lead" style="margin-bottom:0">${state.recognized?'Den Filmtitel hattet ihr außerdem erkannt.':'Der Filmtitel war diesmal noch offen.'}</p></div>`
        : `<section class="card"><strong>Punkte für ${escapeHTML(team.name)}</strong><p class="section-lead" style="margin-bottom:12px">Die Spielleitung markiert nur, was mündlich richtig war.</p><div class="scoring">${labels.map((label,i)=>`<button class="score-toggle ${state.partyChecks[i]?'active':''}" data-action="toggle-score" data-index="${i}"><span>${escapeHTML(label)}</span><span>${state.partyChecks[i]?'+1':'○'}</span></button>`).join('')}</div></section>`}
      <div class="button-stack" style="margin-top:16px">
        ${timelineMode ? `<button class="btn btn-primary" data-action="next-round">Nächster Film →</button>` : `<button class="btn btn-primary" data-action="submit-score">${state.partyChecks.filter(Boolean).length} Punkte eintragen</button>`}
      </div>
    </main>`;
  }

  function renderEnd() {
    const sorted = [...state.teams].sort((a,b) => {
      const av = state.config.mode==='timeline' ? a.cards : a.score;
      const bv = state.config.mode==='timeline' ? b.cards : b.score;
      return bv-av;
    });
    const topValue = state.config.mode==='timeline' ? sorted[0]?.cards : sorted[0]?.score;
    return `<main>
      <section class="hero" style="padding-top:4vh;padding-bottom:1rem"><div class="end-star">🏆</div><span class="eyebrow">Abspann</span><h1 class="section-title">${escapeHTML(sorted[0]?.name || 'Ihr')} gewinnt!</h1><p class="section-lead">${state.deck.length} Challenges – und jede Menge Kinoerinnerungen.</p></section>
      <div class="scoreboard">${sorted.map((team,i)=>{ const value=state.config.mode==='timeline'?team.cards:team.score; return `<div class="score-row ${value===topValue?'winner':''}"><span class="rank">${i+1}</span><div><strong>${escapeHTML(team.name)}</strong><small style="display:block;color:var(--muted);margin-top:3px">${state.config.mode==='timeline'?`${team.recognizedCount} Filme erkannt`:'Party-Punkte'}</small></div><span class="score-value">${value}</span></div>`;}).join('')}</div>
      <div class="button-stack"><button class="btn btn-primary" data-action="play-again">Noch eine Partie</button><button class="btn btn-secondary" data-action="home">Zum Start</button></div>
    </main>`;
  }

  function hydrate() {
    if (state.screen === 'challenge') {
      const film = currentFilm();
      if (film.category === 'scene' || film.category === 'soundtrack') initYouTube(film);
      if (film.category === 'star') loadStarImage(film);
    }
  }

  function initYouTube(film, attempts = 0) {
    if (window.YT?.Player) {
      try {
        player = new YT.Player('yt-player', {
          videoId: film.youtubeId,
          playerVars: {playsinline:1, controls:0, disablekb:1, rel:0, modestbranding:1, fs:0, iv_load_policy:3, start:film.start || 0},
          events: {
            onReady: () => { playerReady = true; },
            onError: () => toast('Dieses Video ist hier nicht verfügbar. Nutzt eine andere Runde oder ersetzt den Link in data.js.')
          }
        });
      } catch (_) { toast('Der Medienplayer konnte nicht geladen werden.'); }
    } else if (attempts < 30) {
      setTimeout(() => { if (state.screen === 'challenge') initYouTube(film, attempts+1); }, 250);
    } else toast('YouTube ist blockiert oder offline. Zitat- und Star-Runden funktionieren weiterhin.');
  }

  async function loadStarImage(film) {
    const stage = document.getElementById('star-stage');
    const fallback = document.getElementById('star-fallback');
    if (!stage) return;
    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&origin=*&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=1100&titles=${encodeURIComponent(film.wikiPage)}`;
    try {
      const response = await fetch(endpoint);
      const data = await response.json();
      const page = Object.values(data.query?.pages || {})[0];
      const src = page?.thumbnail?.source;
      if (!src) throw new Error('no image');
      const img = new Image();
      img.alt = 'Porträt für die Star-Challenge';
      img.onload = () => { if (document.getElementById('star-stage')) { fallback?.remove(); stage.prepend(img); } };
      img.onerror = () => { if (fallback) fallback.innerHTML = '<div class="silhouette">👤</div><p>Bild nicht verfügbar – nutzt die Tipps.</p>'; };
      img.src = src;
    } catch (_) {
      if (fallback) fallback.innerHTML = '<div class="silhouette">👤</div><p>Offline – nutzt die drei Tipps.</p>';
    }
  }

  function startMedia() {
    const film = currentFilm();
    if (!playerReady || !player) { toast('Player lädt noch …'); return; }
    clearInterval(mediaTimer);
    try { player.seekTo(film.start || 0, true); player.playVideo(); } catch (_) { toast('Wiedergabe konnte nicht gestartet werden.'); return; }
    mediaSeconds = film.duration || 28;
    document.getElementById('audio-orb')?.classList.add('playing');
    updateCountdown();
    mediaTimer = setInterval(() => {
      mediaSeconds -= 1; updateCountdown();
      if (mediaSeconds <= 0) stopMedia();
    }, 1000);
  }

  function updateCountdown() {
    const el = document.getElementById('countdown');
    if (el) el.textContent = `${Math.max(0,mediaSeconds)}s`;
  }

  function stopMedia() {
    clearInterval(mediaTimer); mediaTimer = null;
    try { player?.pauseVideo?.(); } catch (_) {}
    document.getElementById('audio-orb')?.classList.remove('playing');
  }

  function readSetupInputs() {
    const mode = document.querySelector('input[name="mode"]:checked')?.value;
    if (mode) state.config.mode = mode;
    const selected = [...document.querySelectorAll('.category-toggle input:checked')].map(i=>i.value);
    state.config.categories = selected;
    document.querySelectorAll('[data-team-name]').forEach(input => {
      const i = Number(input.dataset.teamName);
      state.config.teamNames[i] = input.value.trim() || `Team ${i+1}`;
    });
  }

  function beginGame() {
    readSetupInputs();
    if (!state.config.categories.length) { toast('Wählt mindestens eine Kategorie.'); return; }
    const pool = FILMS.filter(f => state.config.categories.includes(f.category));
    if (!pool.length) { toast('Für diese Auswahl gibt es noch keine Filme.'); return; }
    const roundCount = Math.min(state.config.rounds, pool.length);
    state.deck = shuffle(pool).slice(0, roundCount);
    state.teams = state.config.teamNames.slice(0,state.config.teamCount).map((name,i)=>({id:i,name,score:0,cards:0,recognizedCount:0,timeline:[]}));
    state.currentIndex = 0; state.activeTeamIndex = 0; state.recognized = false; state.placementCorrect = null; state.partyChecks=[false,false,false]; state.screen='challenge';
    save(); render();
    if (roundCount < state.config.rounds) toast(`Diese Kategorien enthalten ${roundCount} Filme – daher spielt ihr ${roundCount} Runden.`);
  }

  function placeFilm(slot) {
    const team = activeTeam(); const film = currentFilm();
    const timeline = [...team.timeline].sort((a,b)=>a.year-b.year);
    const lower = slot > 0 ? timeline[slot-1].year : -Infinity;
    const upper = slot < timeline.length ? timeline[slot].year : Infinity;
    state.placementCorrect = film.year >= lower && film.year <= upper;
    if (state.placementCorrect) {
      team.timeline.push({id:film.id,germanTitle:film.germanTitle,year:film.year});
      team.timeline.sort((a,b)=>a.year-b.year);
      team.cards += 1;
    }
    if (state.recognized) team.recognizedCount += 1;
    state.screen='reveal'; save(); render();
  }

  function finishRound() {
    if (state.currentIndex + 1 >= state.deck.length) {
      state.screen='end'; clearSaved(); render(); return;
    }
    state.currentIndex += 1;
    state.activeTeamIndex = (state.activeTeamIndex + 1) % state.teams.length;
    state.recognized=false; state.placementCorrect=null; state.partyChecks=[false,false,false]; state.screen='challenge';
    save(); render();
  }

  app.addEventListener('change', event => {
    if (state.screen !== 'setup') return;
    if (event.target.matches('input[name="mode"], .category-toggle input')) readSetupInputs();
    if (event.target.matches('[data-team-name]')) readSetupInputs();
  });

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    if (action === 'home') { state.screen='home'; render(); }
    else if (action === 'new-game') { state={...state,screen:'setup',config:defaultConfig(),deck:[],teams:[]}; render(); }
    else if (action === 'resume' && savedSession) { state=JSON.parse(JSON.stringify(savedSession)); render(); }
    else if (action === 'howto') { state.screenBeforeHelp = state.screen; state.screen='howto'; render(); }
    else if (action === 'return-game') { state.screen=state.screenBeforeHelp || 'challenge'; render(); }
    else if (action === 'catalog') { state.screen='catalog'; render(); }
    else if (action === 'set-rounds') { readSetupInputs(); state.config.rounds=Number(button.dataset.value); render(); }
    else if (action === 'set-teams') { readSetupInputs(); state.config.teamCount=Number(button.dataset.value); render(); }
    else if (action === 'start-game') beginGame();
    else if (action === 'play-media') startMedia();
    else if (action === 'stop-media') stopMedia();
    else if (action === 'recognized') { state.recognized=button.dataset.value==='yes'; state.screen='place'; save(); render(); }
    else if (action === 'reveal-party') { state.placementCorrect=null; state.partyChecks=[false,false,false]; state.screen='reveal'; save(); render(); }
    else if (action === 'place') placeFilm(Number(button.dataset.slot));
    else if (action === 'toggle-score') { const i=Number(button.dataset.index); state.partyChecks[i]=!state.partyChecks[i]; save(); render(); }
    else if (action === 'submit-score') { activeTeam().score += state.partyChecks.filter(Boolean).length; finishRound(); }
    else if (action === 'next-round') finishRound();
    else if (action === 'play-again') { state.screen='setup'; state.deck=[]; state.teams=[]; render(); }
    else if (action === 'confirm-quit') {
      if (confirm('Partie beenden? Der aktuelle Stand bleibt gespeichert.')) { state.screen='home'; render(); }
    }
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }

  render();
})();
