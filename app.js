/* ===== Chi l'ha detto? — logica del quiz ===== */
(() => {
  'use strict';

  const TOTAL = 10;          // domande per partita
  const SELECT_DELAY = 200;  // ms di animazione di selezione prima della domanda successiva

  const MESSAGGI_TROLL = [
    'se le cose non le sai studiale mica posso dirti tutto io',
    'ehhhh .... volevi',
    'onestamente nemmeno io so quali sono corrette',
    'il dottor farò direbbe che sei un debole, combatti per sapere le cose'
  ];

  ];

  const $ = (s) => document.querySelector(s);
  const screens = { start: $('#screen-start'), quiz: $('#screen-quiz'), result: $('#screen-result') };

  let db = [];        // tutte le citazioni da frasi.json
  let quiz = [];      // domande della partita corrente
  let current = 0;    // indice domanda
  let score = 0;      // risposte corrette (non mostrate fino alla fine)
  let locked = false; // evita doppi click durante la transizione

  /* ---------- Utilità ---------- */
  // Fisher-Yates: rimescolamento imparziale
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function show(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
  }

  /* ---------- Tema chiaro / scuro ---------- */
  $('#theme-toggle').addEventListener('click', () => {
    const root = document.documentElement;
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('tema', next); } catch (e) { /* storage non disponibile */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#131318' : '#5b4fd6';
  });

  /* ---------- Ripple (delegato) ---------- */
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.ripple');
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const dot = document.createElement('span');
    dot.className = 'ripple-dot';
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    el.appendChild(dot);
    dot.addEventListener('animationend', () => dot.remove());
  });

  /* ---------- Caricamento dati ---------- */
  async function loadData() {
    const btn = $('#btn-start');
    const err = $('#load-error');
    try {
      const res = await fetch('frasi.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data) || data.length < 4) throw new Error('Formato non valido o troppe poche frasi');
      db = data.filter((d) => d && d.frase && d.autore);
      if (new Set(db.map((d) => d.autore)).size < 4) throw new Error('Servono almeno 4 autori diversi');
      btn.disabled = false;
    } catch (e) {
      console.error(e);
      err.hidden = false;
      err.textContent = 'Impossibile caricare frasi.json. Se hai aperto il file direttamente dal disco, avvia un piccolo server locale (es. "python -m http.server") oppure usa GitHub Pages.';
    }
  }

  /* ---------- Costruzione della partita ---------- */
  function buildQuiz() {
    const picked = shuffle(db).slice(0, Math.min(TOTAL, db.length)); // domande non ripetute
    const authors = [...new Set(db.map((d) => d.autore))];          // autori unici (Set)

    return picked.map((q) => {
      // Distrattori: autori unici, diversi dal corretto e distinti tra loro
      const wrong = shuffle(authors.filter((a) => a !== q.autore)).slice(0, 3);
      return { frase: q.frase, corretta: q.autore, opzioni: shuffle([q.autore, ...wrong]) };
    });
  }

  function startGame() {
    quiz = buildQuiz();
    current = 0;
    score = 0;
    show('quiz');
    renderQuestion();
  }

  /* ---------- Render domanda ---------- */
  function renderQuestion() {
    const q = quiz[current];
    locked = false;
    $('#progress-label').textContent = `Domanda ${current + 1} di ${quiz.length}`;
    $('#progress-bar').style.width = `${(current / quiz.length) * 100}%`;
    $('.progress').setAttribute('aria-valuenow', current + 1);
    $('.progress').setAttribute('aria-valuemax', quiz.length);
    $('#quote').textContent = `“${q.frase}”`;

    const box = $('#options');
    box.replaceChildren();
    q.opzioni.forEach((nome) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'option ripple';
      b.textContent = nome;
      b.addEventListener('click', () => choose(b, nome));
      box.appendChild(b);
    });
  }

  /* ---------- Scelta: nessun feedback giusto/sbagliato ---------- */
  function choose(btn, nome) {
    if (locked) return;
    locked = true;
    if (nome === quiz[current].corretta) score++; // registrato in silenzio
    btn.classList.add('selected');                // evidenziazione neutra

    setTimeout(() => {
      current++;
      if (current >= quiz.length) return showResult();
      const body = $('#quiz-body');
      body.classList.add('fade');
      setTimeout(() => { renderQuestion(); body.classList.remove('fade'); }, 150);
    }, SELECT_DELAY);
  }

  /* ---------- Risultato ---------- */
  function messaggio(p) {
    if (p <= 2) return 'NON sai un cazzo bro';
    if (p <= 6) return 'Devi migliorare cazzo';
    if (p <= 9) return 'Sei un cazzo di drago';
    return 'minchia sei grosso come il dottor farò';
  }

  function showResult() {
    $('#progress-bar').style.width = '100%';
    $('#score').textContent = `${score} / ${quiz.length}`;
    $('#result-msg').textContent = messaggio(score);
    show('result');
  }

  /* ---------- Pulsante troll ---------- */
  $('#btn-show').addEventListener('click', () => {
    $('#dialog-text').textContent = MESSAGGI_TROLL[Math.floor(Math.random() * MESSAGGI_TROLL.length)];
    $('#dialog').showModal();
  });

  $('#btn-start').addEventListener('click', startGame);
  $('#btn-again').addEventListener('click', startGame);

  loadData();
})();
