/* Japanlearn：30 天日文口說練習（純前端，內容來自 content/*.yml） */
(function () {
  'use strict';

  const TOTAL_DAYS = 30;
  const STORE_KEY = 'japanlearn-progress-v1';
  const BOX_DAYS = [1, 2, 4, 7, 15, 30]; // 複習間隔（天）
  const app = document.getElementById('app');

  let site = {};
  const days = {}; // day number -> data
  let state = loadState();

  // ---------- 小工具 ----------
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const pad = (n) => String(n).padStart(2, '0');
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const addDays = (dateStr, n) => {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const cardId = (day, i) => `d${pad(day)}s${i + 1}`;

  function loadState() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === 'object') {
        return Object.assign({ done: {}, studyDates: [], cards: {}, settings: {} }, s);
      }
    } catch (e) { /* 忽略壞掉的資料 */ }
    return { done: {}, studyDates: [], cards: {}, settings: {} };
  }
  function saveState() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  function markStudied() {
    const t = todayStr();
    if (!state.studyDates.includes(t)) { state.studyDates.push(t); saveState(); }
  }
  function streak() {
    const set = new Set(state.studyDates);
    let n = 0; let d = todayStr();
    if (!set.has(d)) d = addDays(d, -1); // 今天還沒練也不歸零
    while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function dueCards() {
    const t = todayStr();
    return Object.entries(state.cards)
      .filter(([, c]) => c.due <= t)
      .map(([id, c]) => ({ id, ...c }));
  }
  function gradeCard(id, remembered) {
    const c = state.cards[id] || { box: 0, due: todayStr() };
    c.box = remembered ? Math.min(c.box + 1, BOX_DAYS.length - 1) : 0;
    c.due = addDays(todayStr(), remembered ? BOX_DAYS[c.box] : 1);
    state.cards[id] = c;
    saveState();
  }
  function nextDay() {
    for (let i = 1; i <= TOTAL_DAYS; i++) if (!state.done[i]) return i;
    return TOTAL_DAYS;
  }

  // ---------- 讀取內容 ----------
  async function loadYaml(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path} 讀取失敗（${res.status}）`);
    return jsyaml.load(await res.text());
  }
  async function loadContent() {
    site = (await loadYaml('content/site.yml')) || {};
    const tasks = [];
    for (let i = 1; i <= TOTAL_DAYS; i++) {
      tasks.push(loadYaml(`content/days/day-${pad(i)}.yml`)
        .then((d) => { days[i] = d; })
        .catch((e) => { days[i] = { day: i, title: '（內容讀取失敗）', error: e.message, vocab: [], sentences: [] }; }));
    }
    await Promise.all(tasks);
    if (site.title) {
      document.getElementById('brand').textContent = site.title;
      document.title = `${site.title}｜30 天日文口說`;
    }
  }

  // ---------- 語音合成（朗讀） ----------
  let jaVoice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang));
    const wanted = state.settings.voice;
    jaVoice = voices.find((v) => v.name === wanted) || voices[0] || null;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = () => {
      pickVoice();
      // iPhone 常在頁面載入後才拿到聲音清單；在設定頁時重畫一次下拉選單
      if ((location.hash || '').startsWith('#/settings') && typeof route === 'function') route();
    };
  }
  // iPhone Safari 注意事項：
  // 1. 沒在唸的時候呼叫 cancel()，接著馬上 speak() 常會把句子吞掉，所以只在真的在唸時才 cancel。
  // 2. 一定要在點擊事件裡同步呼叫 speak()，不能放進 setTimeout 或 await 之後。
  // 3. 朗讀物件要留一個參照，否則可能在唸完前被回收、聲音中斷。
  let currentUtterance = null;
  let speechUnlocked = false;
  function stopSpeaking() {
    if (!('speechSynthesis' in window)) return;
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  }
  function unlockSpeech() {
    // 第一次碰觸畫面時先唸一段無聲的空白，讓 iPhone 允許之後的朗讀
    if (speechUnlocked || !('speechSynthesis' in window)) return;
    speechUnlocked = true;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.lang = 'ja-JP';
      speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  document.addEventListener('touchend', unlockSpeech, { once: true, passive: true });
  function speak(text, slow) {
    if (!('speechSynthesis' in window)) { alertBox('這個瀏覽器不支援朗讀。'); return; }
    speechUnlocked = true;
    if (!jaVoice) pickVoice();
    stopSpeaking();
    if (speechSynthesis.paused) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    if (jaVoice) u.voice = jaVoice;
    u.rate = slow ? Number(state.settings.slowRate || site.slow_rate || 0.8) : 1;
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      alertBox(`朗讀失敗（${e.error || '未知原因'}）。請確認手機沒有開靜音，並在設定選一個日文聲音再試。`);
    };
    currentUtterance = u;
    speechSynthesis.speak(u);
  }

  // ---------- 錄音與語音辨識（辨識只當參考） ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recorder = null; let chunks = []; let lastAudioUrl = null; let recognizer = null;

  async function startRecording(onResult, onStateChange) {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      alertBox('這個瀏覽器不支援錄音，可以改用「說出來再看答案」自我檢查。');
      return false;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      alertBox('沒有取得麥克風權限。請在瀏覽器設定允許麥克風後再試。');
      return false;
    }
    chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (lastAudioUrl) URL.revokeObjectURL(lastAudioUrl);
      lastAudioUrl = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
      onStateChange('stopped');
    };
    recorder.start();
    if (SR) {
      try {
        recognizer = new SR();
        recognizer.lang = 'ja-JP';
        recognizer.interimResults = false;
        recognizer.maxAlternatives = 3;
        recognizer.onresult = (e) => {
          const alts = Array.from(e.results[0]).map((a) => a.transcript);
          onResult(alts);
        };
        recognizer.onerror = () => {};
        recognizer.start();
      } catch (e) { recognizer = null; }
    }
    onStateChange('recording');
    return true;
  }
  function stopRecording() {
    if (recorder && recorder.state === 'recording') recorder.stop();
    if (recognizer) { try { recognizer.stop(); } catch (e) { /* 已停止 */ } recognizer = null; }
  }
  function playMine() {
    if (!lastAudioUrl) return;
    new Audio(lastAudioUrl).play();
  }

  // 正規化：片假名轉平假名、去標點、數字與常見英文字轉換
  const DIGITS = '〇一二三四五六七八九';
  function normalize(s) {
    return String(s || '')
      .replace(/wi-?fi/gi, 'わいふぁい')
      .replace(/[0-9０-９]/g, (c) => DIGITS[(c.charCodeAt(0) & 0xf) % 10])
      .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s、。，．,.!?！？「」『』（）()・…〜~ー-]/g, (c) => (c === 'ー' ? 'ー' : ''))
      .toLowerCase();
  }
  function similarity(a, b) {
    a = normalize(a); b = normalize(b);
    if (!a.length && !b.length) return 1;
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return 1 - prev[n] / Math.max(m, n);
  }
  function scoreAgainst(sentence, alts, useCasual) {
    const targets = useCasual && sentence.casual
      ? [sentence.casual]
      : [sentence.reading, sentence.ja].concat(sentence.also_accept || []);
    let best = 0; let heard = alts[0] || '';
    alts.forEach((alt) => targets.forEach((t) => {
      const s = similarity(alt, t);
      if (s > best) { best = s; heard = alt; }
    }));
    return { score: Math.round(best * 100), heard };
  }

  function alertBox(msg) {
    const el = document.getElementById('flash');
    if (el) { el.textContent = msg; el.hidden = false; } else { window.alert(msg); }
  }

  // ---------- 頁面：首頁 ----------
  function renderHome() {
    const next = nextDay();
    const doneCount = Object.keys(state.done).length;
    const due = dueCards().length;
    const weeks = site.weeks || [];
    let html = `
      <section class="card hero">
        <h1>${esc(site.subtitle || '30 天日文口說')}</h1>
        <p class="goal">${esc(site.goal || '')}</p>
        <a class="btn primary big" href="#/day/${next}">開始 Day ${next}（${esc(site.daily_minutes || 15)} 分鐘）</a>
        ${due ? `<a class="btn big" href="#/review">先複習 ${due} 句</a>` : ''}
      </section>
      <section class="stats" aria-label="學習統計">
        <div class="stat"><b>${doneCount}/30</b><span>完成天數</span></div>
        <div class="stat"><b>${streak()}</b><span>連續天數</span></div>
        <div class="stat"><b>${due}</b><span>今天要複習</span></div>
      </section>`;
    [1, 2, 3, 4].forEach((w) => {
      const wk = weeks.find((x) => Number(x.week) === w) || {};
      html += `<h2>Week ${w}${wk.title ? `｜${esc(wk.title)}` : ''}</h2><div class="days">`;
      for (let i = 1; i <= TOTAL_DAYS; i++) {
        const d = days[i];
        if (Number(d.week) !== w) continue;
        const cls = ['day-tile', state.done[i] ? 'done' : '', i === next && !state.done[i] ? 'next' : ''].join(' ');
        const tag = d.type === 'review' ? '｜複習日' : d.type === 'final' ? '｜結業' : '';
        html += `<a class="${cls}" href="#/day/${i}"><span class="num">Day ${i}${tag}</span><span class="t">${esc(d.title)}</span></a>`;
      }
      html += '</div>';
    });
    html += `<p class="footer-links">進度只存在這台裝置的瀏覽器裡，可以在<a href="#/settings">設定</a>匯出備份。</p>`;
    app.innerHTML = html;
  }

  // ---------- 頁面：每日課程 ----------
  function renderDay(n) {
    const d = days[n];
    if (!d) { app.innerHTML = '<p>找不到這一天。</p><a href="#/">回首頁</a>'; return; }
    if (d.error) { app.innerHTML = `<div class="card"><h1>Day ${n}</h1><p>${esc(d.error)}</p></div>`; return; }
    markStudied();
    const sentences = d.sentences || [];
    const vocab = d.vocab || [];
    // 步驟：單字 → 跟讀（每句一張）→ 盲測（每句一張）→ 完成
    const steps = [];
    if (vocab.length) steps.push({ kind: 'vocab' });
    sentences.forEach((s, i) => steps.push({ kind: 'shadow', i }));
    sentences.forEach((s, i) => steps.push({ kind: 'blind', i }));
    steps.push({ kind: 'finish' });
    let idx = 0;
    const view = { showReading: true, showZh: false, casual: false, revealed: false, result: null, recState: 'idle' };

    function stage(kind) {
      return kind === 'vocab' ? 0 : kind === 'shadow' ? 1 : kind === 'blind' ? 2 : 3;
    }
    function bar() {
      const st = stage(steps[idx].kind);
      const labels = ['單字', '跟讀', '盲測', '完成'];
      return `<div class="steps" aria-hidden="true">${labels.map((l, i) => `<span class="${i <= st ? 'on' : ''}"></span>`).join('')}</div>
        <div class="step-label">Day ${n}｜${esc(d.title)}｜步驟 ${st + 1}/4：${labels[st]}</div>`;
    }
    function badge(s) {
      const r = s.register || 'green';
      const text = { green: '✓ 對誰都可以用', yellow: '△ 看場合', red: '! 只對朋友' }[r] || r;
      return `<span class="badge ${esc(r)}">${text}</span>`;
    }
    function resultHtml() {
      if (!view.result) return '';
      const { score, heard } = view.result;
      const cls = score >= 90 ? 'good' : score >= 70 ? 'warn' : 'bad';
      const label = score >= 90 ? '✓ 很接近' : score >= 70 ? '△ 差一點' : '✗ 再試一次';
      return `<div class="result ${cls}"><b>${label}（${score}%）</b>
        <small>辨識到：<span lang="ja">${esc(heard)}</span></small>
        <small>語音辨識只當參考，請以「聽自己的錄音」對照原音為主。</small></div>`;
    }

    function render() {
      const step = steps[idx];
      let body = ''; let thumb = '';
      if (step.kind === 'vocab') {
        body = `<div class="card"><h1>今天的單字</h1>${d.focus ? `<p class="muted">複習重點：${esc(d.focus)}</p>` : ''}
          <div class="vocab">${vocab.map((v, i) => `
            <div class="row"><div><div class="w" lang="ja">${esc(v.word)}</div><div class="m">${esc(v.meaning)}</div></div>
            <button class="btn" data-say="${i}" aria-label="朗讀 ${esc(v.word)}">🔊</button></div>`).join('')}
          </div></div>`;
        thumb = `<div class="inner two"><a class="btn" href="#/">回首頁</a><button class="btn primary" data-act="next">開始跟讀 →</button></div>`;
      } else if (step.kind === 'shadow') {
        const s = sentences[step.i];
        const text = view.casual && s.casual ? s.casual : s.ja;
        body = `<div class="card">
          <div>${view.casual && s.casual ? badge({ register: 'red' }) : badge(s)} <span class="muted">第 ${step.i + 1}/${sentences.length} 句</span></div>
          <p class="sentence" lang="ja">${esc(text)}</p>
          ${view.showReading && !view.casual ? `<p class="reading" lang="ja">${esc(s.reading)}</p>` : ''}
          ${view.showZh ? `<p class="zh">${esc(s.zh)}</p>` : ''}
          ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
          ${view.casual && s.casual ? `<p class="casual">這是口語版，只對朋友用。課本版：<span lang="ja">${esc(s.ja)}</span></p>` : ''}
          <div class="toggles">
            <button class="btn" data-act="reading" aria-pressed="${view.showReading}">${view.showReading ? '隱藏' : '顯示'}讀音</button>
            <button class="btn" data-act="zh" aria-pressed="${view.showZh}">${view.showZh ? '隱藏' : '顯示'}中文</button>
            ${s.casual ? `<button class="btn" data-act="casual" aria-pressed="${view.casual}">${view.casual ? '課本版' : '口語版'}</button>` : ''}
            ${lastAudioUrl && view.recState === 'stopped' ? '<button class="btn" data-act="mine">▶ 聽我的錄音</button>' : ''}
          </div>
          <p class="muted" style="margin-top:12px">做法：先按慢速聽，再按原速，然後按錄音跟著說，最後聽自己的錄音對照。</p>
          <p class="kbd-hint">鍵盤：S 慢速、Space 原速、R 錄音、P 聽錄音、Enter 下一句</p>
          ${resultHtml()}
          <p id="flash" class="result bad" hidden></p>
        </div>`;
        thumb = `<div class="inner">
          <button class="btn" data-act="slow">🐢<small>慢速</small></button>
          <button class="btn" data-act="normal">🔊<small>原速</small></button>
          <button class="btn ${view.recState === 'recording' ? 'recording' : ''}" data-act="rec">${view.recState === 'recording' ? '■<small>停止</small>' : '🎤<small>錄音</small>'}</button>
          <button class="btn primary" data-act="next">→<small>下一步</small></button></div>`;
      } else if (step.kind === 'blind') {
        const s = sentences[step.i];
        body = `<div class="card">
          <div class="muted">盲測 ${step.i + 1}/${sentences.length}：看中文，直接說出日文</div>
          <p class="zh" style="font-size:22px">${esc(s.zh)}</p>
          ${view.revealed ? `<p class="sentence" lang="ja">${esc(s.ja)}</p><p class="reading" lang="ja">${esc(s.reading)}</p>` : '<p class="muted">想好了就大聲說出來，再按「看答案」。</p>'}
          ${resultHtml()}
          <p id="flash" class="result bad" hidden></p>
        </div>`;
        thumb = view.revealed
          ? `<div class="inner"><button class="btn" data-act="normal">🔊<small>聽答案</small></button>
             <button class="btn" data-act="rec">${view.recState === 'recording' ? '■<small>停止</small>' : '🎤<small>再說一次</small>'}</button>
             <button class="btn" data-grade="0">✗<small>還不行</small></button>
             <button class="btn primary" data-grade="1">✓<small>說對了</small></button></div>`
          : `<div class="inner two"><button class="btn ${view.recState === 'recording' ? 'recording' : ''}" data-act="rec">${view.recState === 'recording' ? '■ 停止' : '🎤 錄下來'}</button>
             <button class="btn primary" data-act="reveal">看答案</button></div>`;
      } else {
        const done = !!state.done[n];
        body = `<div class="card hero"><h1>${done ? 'Day ' + n + ' 已完成 ✓' : '最後一步'}</h1>
          ${d.mission ? `<p><b>口說任務：</b>${esc(d.mission)}</p>` : ''}
          ${d.final_test ? `<p class="muted">${esc(d.final_test)}</p>` : ''}
          ${d.next_steps ? `<p><b>之後怎麼繼續：</b>${esc(d.next_steps)}</p>` : ''}
          <p class="muted">今天的 ${sentences.length} 句會加入複習，明天開始出現。</p></div>`;
        thumb = `<div class="inner two"><button class="btn" data-act="restart">再練一次</button>
          <button class="btn primary" data-act="finish">${done ? '回首頁' : '完成今天 ✓'}</button></div>`;
      }
      app.innerHTML = bar() + body + `<nav class="thumbbar" aria-label="操作">${thumb}</nav>`;
    }

    function resetView() {
      stopRecording();
      Object.assign(view, { revealed: false, result: null, recState: 'idle', casual: false });
      if (lastAudioUrl) { URL.revokeObjectURL(lastAudioUrl); lastAudioUrl = null; }
    }
    async function toggleRec(sentence) {
      if (view.recState === 'recording') { stopRecording(); return; }
      view.result = null;
      await startRecording(
        (alts) => { view.result = scoreAgainst(sentence, alts, view.casual); render(); },
        (st) => { view.recState = st; render(); }
      );
    }

    app.onclick = async (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      const step = steps[idx];
      const s = step.i != null ? sentences[step.i] : null;
      if (t.dataset.say != null) { speak(vocab[Number(t.dataset.say)].word, false); return; }
      if (t.dataset.grade != null) {
        gradeCard(cardId(n, step.i), t.dataset.grade === '1');
        idx++; resetView(); render(); window.scrollTo(0, 0); return;
      }
      switch (t.dataset.act) {
        case 'next': idx = Math.min(idx + 1, steps.length - 1); resetView(); render(); window.scrollTo(0, 0); break;
        case 'slow': speak(view.casual && s.casual ? s.casual : s.ja, true); break;
        case 'normal': speak(view.casual && s.casual ? s.casual : s.ja, false); break;
        case 'reading': view.showReading = !view.showReading; render(); break;
        case 'zh': view.showZh = !view.showZh; render(); break;
        case 'casual': view.casual = !view.casual; view.result = null; render(); break;
        case 'mine': playMine(); break;
        case 'rec': await toggleRec(s); break;
        case 'reveal': stopRecording(); view.revealed = true; render(); break;
        case 'restart': idx = 0; resetView(); render(); break;
        case 'finish':
          if (!state.done[n]) {
            state.done[n] = todayStr();
            sentences.forEach((_, i) => {
              const id = cardId(n, i);
              if (!state.cards[id]) state.cards[id] = { box: 0, due: addDays(todayStr(), 1) };
            });
            saveState();
          }
          location.hash = '#/';
          break;
        default: break;
      }
    };
    keyHandler = (e) => {
      if (e.target.matches('input, select, textarea')) return;
      const map = { s: 'slow', ' ': 'normal', r: 'rec', p: 'mine', Enter: 'next' };
      const act = map[e.key];
      if (!act) return;
      const btn = app.querySelector(`[data-act="${act}"]`);
      if (btn) { e.preventDefault(); btn.click(); }
    };
    render();
  }

  // ---------- 頁面：複習 ----------
  function renderReview() {
    const queue = dueCards();
    if (!queue.length) {
      app.innerHTML = `<div class="card hero"><h1>今天沒有要複習的句子</h1>
        <p class="muted">完成每天的課程後，句子會依記憶程度在 1、2、4、7、15、30 天後回來。</p>
        <a class="btn primary big" href="#/day/${nextDay()}">去上 Day ${nextDay()}</a></div>`;
      return;
    }
    markStudied();
    let k = 0; let revealed = false;
    function current() {
      const m = /^d(\d+)s(\d+)$/.exec(queue[k].id);
      const day = days[Number(m[1])];
      return { day: Number(m[1]), s: day && day.sentences ? day.sentences[Number(m[2]) - 1] : null };
    }
    function render() {
      if (k >= queue.length) {
        app.innerHTML = `<div class="card hero"><h1>複習完成 ✓</h1><p>共 ${queue.length} 句。</p><a class="btn primary big" href="#/">回首頁</a></div>`;
        return;
      }
      const { day, s } = current();
      if (!s) { k++; render(); return; } // 內容被刪掉的句子直接跳過
      app.innerHTML = `<div class="step-label">複習 ${k + 1}/${queue.length}（來自 Day ${day}）</div>
        <div class="card"><p class="zh" style="font-size:22px">${esc(s.zh)}</p>
        ${revealed ? `<p class="sentence" lang="ja">${esc(s.ja)}</p><p class="reading" lang="ja">${esc(s.reading)}</p>` : '<p class="muted">先說出日文，再看答案。</p>'}</div>
        <nav class="thumbbar" aria-label="操作">${revealed
          ? `<div class="inner"><button class="btn" data-act="normal">🔊<small>聽</small></button><button class="btn" data-act="slow">🐢<small>慢速</small></button>
             <button class="btn" data-g="0">✗<small>忘了</small></button><button class="btn primary" data-g="1">✓<small>記得</small></button></div>`
          : '<div class="inner two"><a class="btn" href="#/">回首頁</a><button class="btn primary" data-act="reveal">看答案</button></div>'}</nav>`;
    }
    app.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      const { s } = current();
      if (t.dataset.g != null) { gradeCard(queue[k].id, t.dataset.g === '1'); k++; revealed = false; render(); return; }
      if (t.dataset.act === 'reveal') { revealed = true; render(); }
      if (t.dataset.act === 'normal') speak(s.ja, false);
      if (t.dataset.act === 'slow') speak(s.ja, true);
    };
    render();
  }

  // ---------- 頁面：設定 ----------
  function renderSettings() {
    const voices = ('speechSynthesis' in window) ? speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang)) : [];
    const rate = state.settings.slowRate || site.slow_rate || 0.8;
    app.innerHTML = `<div class="card"><h1>設定</h1>
      <label class="setting">日文聲音<br><select id="voice">${voices.length
        ? voices.map((v) => `<option ${jaVoice && v.name === jaVoice.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')
        : '<option>這台裝置沒有日文語音（可在系統設定加裝）</option>'}</select></label>
      <label class="setting">慢速倍率<br><select id="rate">${[0.6, 0.7, 0.8, 0.9].map((r) => `<option ${Number(rate) === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <button class="btn" data-act="test">🔊 試聽</button></div>
      <div class="card"><h2>進度備份</h2>
      <p class="muted">進度只存在這個瀏覽器。換手機前請先匯出，再到新手機匯入。</p>
      <div class="row-actions"><button class="btn" data-act="export">匯出進度</button>
      <label class="btn">匯入進度<input type="file" id="import" accept="application/json" hidden></label></div>
      <p id="flash" class="result" hidden></p></div>
      <div class="card"><h2>內容編輯</h2><p class="muted">課程內容可以在 <a href="admin/">/admin</a> 用表單修改（需要 GitHub 帳號與權限）。</p></div>`;
    app.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.act === 'test') speak('こんにちは。今日も練習しましょう。', false);
      if (t.dataset.act === 'export') {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `japanlearn-progress-${todayStr()}.json`; a.click();
      }
    };
    document.getElementById('voice').onchange = (e) => { state.settings.voice = e.target.value; saveState(); pickVoice(); };
    document.getElementById('rate').onchange = (e) => { state.settings.slowRate = Number(e.target.value); saveState(); };
    document.getElementById('import').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || typeof data.done !== 'object') throw new Error('格式不對');
        state = Object.assign({ done: {}, studyDates: [], cards: {}, settings: {} }, data);
        saveState(); alertBox('已匯入進度。');
      } catch (err) { alertBox('匯入失敗：這不是 Japanlearn 的進度檔。'); }
    };
  }

  // ---------- 路由 ----------
  let keyHandler = null;
  document.addEventListener('keydown', (e) => { if (keyHandler) keyHandler(e); });
  function route() {
    stopRecording();
    stopSpeaking();
    keyHandler = null; app.onclick = null;
    const h = location.hash || '#/';
    const m = /^#\/day\/(\d+)/.exec(h);
    if (m) renderDay(Number(m[1]));
    else if (h.startsWith('#/review')) renderReview();
    else if (h.startsWith('#/settings')) renderSettings();
    else renderHome();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  loadContent().then(route).catch((e) => {
    app.innerHTML = `<div class="card"><h1>內容載入失敗</h1><p>${esc(e.message)}</p></div>`;
  });
})();
