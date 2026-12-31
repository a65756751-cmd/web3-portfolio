/* ==========================================================================
   CUTE RAGDOLL CAT AI CUSTOMER SERVICE WIDGET (MINI-RAG + 3-STRIKE LOCK)
   - Dual Mode:
     1) Live PHP + SQLite Mini-RAG API (/api.php?action=chat_send) -> saves all chats to SQLite
     2) Pure Static Fallback (chatbot-kb.json) -> identical Mini-RAG TF-IDF + 3-strike lock on GitHub Pages
   ========================================================================== */
(function () {
  'use strict';

  const scriptEl = document.currentScript || document.querySelector('script[data-bot-root]');
  const ROOT = (scriptEl && scriptEl.getAttribute('data-bot-root')) || './';
  const SESS_KEY = 'jerry_ai_bot_session_v1';
  const STATIC_STATE_KEY = 'jerry_ai_bot_static_state_v1';

  // Super Cute Ragdoll Cat AI Mascot SVG (sparkling eyes, glasses, orange AI headset/halo)
  const CUTE_CAT_SVG = `
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="catHalo" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ff8a4c"/>
          <stop offset="100%" stop-color="#ff4d12"/>
        </linearGradient>
        <linearGradient id="catFur" x1="32" y1="14" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#ece8e4"/>
        </linearGradient>
      </defs>
      <!-- Glowing AI Antenna Spark -->
      <line x1="32" y1="7" x2="32" y2="14" stroke="url(#catHalo)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="32" cy="5.5" r="3.2" fill="#ff7336"/>
      <!-- Left & Right Cute Cat Ears -->
      <g class="cat-ear-l">
        <path d="M15 27L12 12L25 19Z" fill="#7c8798" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M16.5 23.5L15 15.5L22 19.5Z" fill="#ffb8a8"/>
      </g>
      <g class="cat-ear-r">
        <path d="M49 27L52 12L39 19Z" fill="#7c8798" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M47.5 23.5L49 15.5L42 19.5Z" fill="#ffb8a8"/>
      </g>
      <!-- Ragdoll Face Base -->
      <ellipse cx="32" cy="36" rx="20" ry="17.5" fill="url(#catFur)"/>
      <!-- Soft Ragdoll Grey-Blue Fur Patches -->
      <path d="M14 31C14 22 22 18.5 30 19C26 24 22 29 14 32Z" fill="#8996aa" opacity="0.72"/>
      <path d="M50 31C50 22 42 18.5 34 19C38 24 42 29 50 32Z" fill="#8996aa" opacity="0.72"/>
      <!-- Orange AI Headset Pods -->
      <rect x="8.5" y="30" width="4.8" height="11" rx="2.4" fill="url(#catHalo)"/>
      <rect x="50.7" y="30" width="4.8" height="11" rx="2.4" fill="url(#catHalo)"/>
      <!-- Sparkling Big Blue Eyes -->
      <circle cx="24" cy="35" r="4.6" fill="#182238"/>
      <circle cx="24" cy="35" r="3.4" fill="#3da2ff"/>
      <circle cx="24" cy="35" r="1.9" fill="#0d1424"/>
      <circle cx="22.6" cy="33.4" r="1.25" fill="#ffffff"/>
      <circle cx="25.4" cy="36.4" r="0.6" fill="#ffffff"/>

      <circle cx="40" cy="35" r="4.6" fill="#182238"/>
      <circle cx="40" cy="35" r="3.4" fill="#3da2ff"/>
      <circle cx="40" cy="35" r="1.9" fill="#0d1424"/>
      <circle cx="38.6" cy="33.4" r="1.25" fill="#ffffff"/>
      <circle cx="41.4" cy="36.4" r="0.6" fill="#ffffff"/>
      <!-- Cute Round Gold Glasses -->
      <circle cx="24" cy="35" r="6.4" stroke="#f3be72" stroke-width="1.35"/>
      <circle cx="40" cy="35" r="6.4" stroke="#f3be72" stroke-width="1.35"/>
      <line x1="30.4" y1="35" x2="33.6" y2="35" stroke="#f3be72" stroke-width="1.35"/>
      <!-- Rosy Cheeks -->
      <ellipse cx="17.5" cy="40.5" rx="2.8" ry="1.6" fill="#ff9684" opacity="0.55"/>
      <ellipse cx="46.5" cy="40.5" rx="2.8" ry="1.6" fill="#ff9684" opacity="0.55"/>
      <!-- Tiny Pink Nose & Happy Cat Smile -->
      <path d="M30.4 39.8L33.6 39.8L32 41.6Z" fill="#ff7d8d"/>
      <path d="M28.5 42.8C29.6 44.3 31.2 44.3 32 42.6C32.8 44.3 34.4 44.3 35.5 42.8" stroke="#3a3338" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;

  function getOrCreateSessionId() {
    try {
      let sid = sessionStorage.getItem(SESS_KEY);
      if (!sid) {
        sid = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(SESS_KEY, sid);
      }
      return sid;
    } catch (e) {
      return 'sess_' + Date.now().toString(36);
    }
  }

  let sessionId = getOrCreateSessionId();
  let apiEndpoint = null; // null = static fallback mode
  let staticKb = null;
  let persona = {
    botName: '布偶 AI 客服小編',
    botTitle: '林孝誠專案諮詢助理 · Mini-RAG',
    welcomeMessage: '嗨～我是林孝誠（Jerry Lin）的布偶 AI 客服小編 🐾！\n你可以問我關於 AI Agent 工作流、實戰作品、AI 影音或合作聯絡方式喔～',
    refusalMessage: '不好意思呀～我只專心負責介紹林孝誠（Jerry Lin）的 AI Agent 工作流、作品集與專案合作服務 🐾 這個問題超出我的服務範圍了，歡迎改問我們的產品或服務喔！',
    disconnectMessage: '非常抱歉，因連續超過 3 次詢問與本網站產品及服務無關的問題，AI 客服小編已立即中斷連線並停止回覆。',
    maxOffTopic: 3,
    ragThreshold: 0.14,
    personaTone: 'friendly',
    quickPrompts: [
      '請問提供哪些 AI 與設計服務？',
      '有哪些 AI Agent 實戰專案與影音作品？',
      '如何合作、洽談顧問或下載履歷？'
    ]
  };
  let offTopicCount = 0;
  let isDisconnected = false;
  let isSending = false;
  let hasOpenedOnce = false;

  // Build Floating Widget DOM
  const rootEl = document.createElement('div');
  rootEl.className = 'ai-bot-root';
  rootEl.id = 'aiChatbotRoot';
  rootEl.innerHTML = `
    <div class="ai-bot-hint" id="aiBotHint" role="button" tabindex="0">嗨！有專案問題找我 🐾</div>
    <section class="ai-bot-panel" id="aiBotPanel" role="dialog" aria-label="AI 客服小編" aria-hidden="true">
      <header class="ai-bot-head">
        <div class="ai-bot-head-left">
          <span class="ai-bot-mini-avatar">${CUTE_CAT_SVG}</span>
          <div style="min-width:0;">
            <div class="ai-bot-name" id="aiBotName">布偶 AI 客服小編</div>
            <div class="ai-bot-sub">
              <span class="ai-bot-status-pill" id="aiBotStatus">● Mini-RAG 在線</span>
              <span id="aiBotSubTitle">· 專案諮詢</span>
            </div>
          </div>
        </div>
        <button type="button" class="ai-bot-close" id="aiBotCloseBtn" aria-label="關閉客服視窗">
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M3 3L11 11M11 3L3 11"/>
          </svg>
        </button>
      </header>
      <div class="ai-bot-messages" id="aiBotMessages" aria-live="polite"></div>
      <div class="ai-bot-quick" id="aiBotQuick"></div>
      <form class="ai-bot-form" id="aiBotForm">
        <input type="text" class="ai-bot-input" id="aiBotInput" placeholder="輸入產品、作品或合作相關問題..." maxlength="500" autocomplete="off" />
        <button type="submit" class="ai-bot-send" id="aiBotSendBtn">送出</button>
      </form>
      <div class="ai-bot-foot-note">
        <span id="aiBotModeLabel">Mini-RAG 知識檢索</span>
        <span id="aiBotStrikeLabel">離題提醒：0 / 3</span>
      </div>
    </section>
    <button type="button" class="ai-bot-fab" id="aiBotFab" aria-label="開啟 AI 客服小編" aria-expanded="false">
      ${CUTE_CAT_SVG}
      <span class="ai-bot-online-dot" aria-hidden="true"></span>
    </button>
  `;
  document.body.appendChild(rootEl);

  const fabBtn = document.getElementById('aiBotFab');
  const hintEl = document.getElementById('aiBotHint');
  const panelEl = document.getElementById('aiBotPanel');
  const closeBtn = document.getElementById('aiBotCloseBtn');
  const msgsEl = document.getElementById('aiBotMessages');
  const quickEl = document.getElementById('aiBotQuick');
  const formEl = document.getElementById('aiBotForm');
  const inputEl = document.getElementById('aiBotInput');
  const sendBtn = document.getElementById('aiBotSendBtn');
  const nameEl = document.getElementById('aiBotName');
  const subTitleEl = document.getElementById('aiBotSubTitle');
  const statusEl = document.getElementById('aiBotStatus');
  const modeLabelEl = document.getElementById('aiBotModeLabel');
  const strikeLabelEl = document.getElementById('aiBotStrikeLabel');

  function appendMessage(role, content, opts = {}) {
    const row = document.createElement('div');
    row.className = `ai-msg-row ${role}` + (opts.isOffTopic ? ' is-offtopic' : '');
    const bubble = document.createElement('div');
    bubble.className = 'ai-msg-bubble';
    bubble.textContent = content;
    row.appendChild(bubble);

    if (Array.isArray(opts.sources) && opts.sources.length > 0) {
      const srcWrap = document.createElement('div');
      srcWrap.className = 'ai-msg-sources';
      opts.sources.forEach((s) => {
        const chip = document.createElement('span');
        chip.className = 'ai-msg-src-chip';
        chip.textContent = `📚 ${s.label}`;
        srcWrap.appendChild(chip);
      });
      row.appendChild(srcWrap);
    }

    msgsEl.appendChild(row);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function syncUiState() {
    const maxN = persona.maxOffTopic || 3;
    nameEl.textContent = persona.botName || '布偶 AI 客服小編';
    subTitleEl.textContent = persona.botTitle ? `· ${persona.botTitle}` : '';
    strikeLabelEl.textContent = isDisconnected
      ? `已斷線（超過 ${maxN} 次無關提問）`
      : `離題次數：${offTopicCount} / ${maxN}`;

    fabBtn.classList.toggle('is-disconnected', isDisconnected);
    statusEl.classList.toggle('disconnected', isDisconnected);
    statusEl.textContent = isDisconnected ? '● 已中斷連線' : '● Mini-RAG 在線';

    inputEl.disabled = isDisconnected || isSending;
    sendBtn.disabled = isDisconnected || isSending;
    if (isDisconnected) {
      inputEl.value = '';
      inputEl.placeholder = 'AI 客服小編已中斷連線，停止回覆';
      quickEl.classList.add('hidden');
    } else {
      inputEl.placeholder = '輸入產品、作品或合作相關問題...';
    }
  }

  function renderQuickPrompts() {
    const list = Array.isArray(persona.quickPrompts) ? persona.quickPrompts : [];
    if (!list.length || isDisconnected) {
      quickEl.classList.add('hidden');
      return;
    }
    quickEl.classList.remove('hidden');
    quickEl.innerHTML = '';
    list.slice(0, 4).forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ai-quick-btn';
      btn.textContent = q;
      btn.addEventListener('click', () => {
        if (isDisconnected || isSending) return;
        sendUserMessage(q);
      });
      quickEl.appendChild(btn);
    });
  }

  function togglePanel(forceOpen) {
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !panelEl.classList.contains('open');
    panelEl.classList.toggle('open', willOpen);
    panelEl.setAttribute('aria-hidden', String(!willOpen));
    fabBtn.classList.toggle('is-open', willOpen);
    fabBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      hasOpenedOnce = true;
      hintEl.classList.add('hidden');
      if (!isDisconnected) setTimeout(() => inputEl.focus(), 200);
    }
  }

  fabBtn.addEventListener('click', () => togglePanel());
  hintEl.addEventListener('click', () => togglePanel(true));
  closeBtn.addEventListener('click', () => togglePanel(false));

  // Auto-hide floating hint after 9s so it never feels intrusive
  setTimeout(() => {
    if (!hasOpenedOnce) hintEl.classList.add('hidden');
  }, 9000);

  // =========================================================================
  // CLIENT-SIDE MINI-RAG ENGINE (FALLBACK FOR PURE STATIC GITHUB PAGES)
  // =========================================================================
  function clientTokenize(text) {
    const lower = String(text || '').toLowerCase();
    const tokens = [];
    const eng = lower.match(/[a-z0-9][a-z0-9+\-/._]{1,24}/g) || [];
    eng.forEach((w) => {
      const clean = w.replace(/^[.\-_/]+|[.\-_/]+$/g, '');
      if (clean.length >= 2) tokens.push(clean);
    });
    const stops = ['請問一下', '請問', '可以嗎', '有沒有', '是什麼', '什麼是', '怎麼樣', '如何', '想要', '我想', '幫我', '告訴我', '介紹一下', '一下', '你們', '這個', '那個'];
    let cjk = lower;
    stops.forEach((s) => { cjk = cjk.split(s).join(' '); });
    const runs = cjk.match(/[\u4e00-\u9fff]+/g) || [];
    const sStop = new Set(['的', '了', '嗎', '呢', '啊', '吧', '喔', '哦', '是', '有', '在', '和', '與', '跟', '或', '也', '都', '就', '很', '會', '要', '能', '把', '給', '你', '我', '他', '這', '那']);
    runs.forEach((run) => {
      const chars = Array.from(run);
      if (chars.length === 1) {
        if (!sStop.has(chars[0])) tokens.push(chars[0]);
        return;
      }
      for (let i = 0; i < chars.length - 1; i++) {
        if (sStop.has(chars[i]) && sStop.has(chars[i + 1])) continue;
        tokens.push(chars[i] + chars[i + 1]);
      }
      for (let i = 0; i < chars.length - 2; i++) {
        tokens.push(chars[i] + chars[i + 1] + chars[i + 2]);
      }
    });
    return tokens;
  }

  function clientIsGreeting(msg) {
    const s = msg.trim().toLowerCase().replace(/[\s!?.,，。！？~～🐾👋]+/g, '');
    return ['你好', '您好', '哈囉', '哈嘍', '嗨', '嗨嗨', '安安', '早安', '午安', '晚安', 'hi', 'hello', 'hey', '謝謝', '感謝', 'thanks', 'thx', 'ok', '好的', '了解', '掰掰', 'bye'].includes(s);
  }

  function clientHasNoDomainAnchor(msg) {
    const lower = msg.toLowerCase();
    const anchors = ['ai', 'agent', '工作流', '自動化', '作品', '專案', '服務', '產品', '林孝誠', 'jerry', 'ui', 'ux', 'figma', 'seo', 'geo', '行銷', '轉換', '漏斗', '電商', '網站', '後台', '靜態', '履歷', 'pdf', '聯絡', '信箱', 'email', '合作', '報價', '價格', '費用', '預算', '顧問', '外包', '接案', '面試', '職缺', '影片', '影音', '廣告', '短影音', 'reels', 'shorts', '保時捷', '惡靈古堡', '熱紅酒', '布偶', '保單', '健檢', '朗讀', '聲閱', '電子書', '語音', 'tts', 'pos', '50嵐', 'chrome', '資安', 'nda', '保密', '版權', '學歷', '證照', '經歷', '經驗', '團隊', '組長', '文章', '專欄', 'faq', '常見問題', '流程'];
    return !anchors.some((a) => lower.includes(a));
  }

  function clientRunStaticRag(userMsg) {
    const maxN = persona.maxOffTopic || 3;
    if (isDisconnected) {
      return { reply: '', isOffTopic: true, offTopicCount, isDisconnected: true, sources: [] };
    }
    if (clientIsGreeting(userMsg)) {
      const isThx = userMsg.includes('謝') || userMsg.toLowerCase().includes('thank');
      return {
        reply: isThx ? '不客氣呀～隨時有 AI 工作流、作品或合作問題都可以再問我喔 🐾' : persona.welcomeMessage,
        isOffTopic: false,
        offTopicCount,
        isDisconnected: false,
        sources: []
      };
    }

    const corpus = (staticKb && Array.isArray(staticKb.corpus)) ? staticKb.corpus : [];
    const qTokens = clientTokenize(userMsg);
    const N = corpus.length;
    const df = {};
    const docToks = corpus.map((d) => {
      const toks = clientTokenize(`${d.title} ${d.keywords} ${d.keywords} ${d.content}`);
      new Set(toks).forEach((t) => { df[t] = (df[t] || 0) + 1; });
      return toks;
    });

    const qTf = {};
    qTokens.forEach((t) => { qTf[t] = (qTf[t] || 0) + 1; });
    const qVec = {};
    let qNormSq = 0;
    Object.keys(qTf).forEach((t) => {
      const idf = Math.log((N + 1) / ((df[t] || 0) + 1)) + 1;
      const w = (1 + Math.log(qTf[t])) * idf;
      qVec[t] = w;
      qNormSq += w * w;
    });
    const qNorm = Math.sqrt(qNormSq) || 1;
    const qLower = userMsg.toLowerCase();

    const scored = corpus.map((doc, idx) => {
      const dTf = {};
      docToks[idx].forEach((t) => { dTf[t] = (dTf[t] || 0) + 1; });
      let dot = 0, dNormSq = 0;
      Object.keys(dTf).forEach((t) => {
        const idf = Math.log((N + 1) / ((df[t] || 0) + 1)) + 1;
        const dw = (1 + Math.log(dTf[t])) * idf;
        dNormSq += dw * dw;
        if (qVec[t]) dot += qVec[t] * dw;
      });
      const cos = dot / (qNorm * (Math.sqrt(dNormSq) || 1));
      const kws = String(doc.keywords || '').toLowerCase().split(/[,，、\s]+/).filter((k) => k.length >= 2);
      let kwHits = 0;
      kws.forEach((k) => { if (qLower.includes(k)) kwHits++; });
      const score = Number((cos * (doc.weight || 1) + Math.min(0.32, kwHits * 0.14)).toFixed(4));
      return { chunk: doc, score, kwHits };
    }).filter((x) => x.score > 0.01).sort((a, b) => b.score - a.score);

    const top = scored.slice(0, 3);
    const topScore = top.length ? top[0].score : 0;
    const topKwHits = top.length ? top[0].kwHits : 0;
    const thresh = persona.ragThreshold || 0.14;
    const offTopic = (topScore < thresh) || (clientHasNoDomainAnchor(userMsg) && topScore < 0.38);

    if (offTopic) {
      offTopicCount += 1;
      isDisconnected = offTopicCount > maxN;
      saveStaticState();
      if (isDisconnected) {
        return { reply: persona.disconnectMessage, isOffTopic: true, offTopicCount, isDisconnected: true, sources: [] };
      }
      const suffix = offTopicCount === maxN
        ? `\n\n（溫馨提醒：無關提問已達 ${offTopicCount}/${maxN} 次，若再提問與本專案無關內容，小編將立即中斷連線喔！）`
        : `\n\n（無關提問提醒：${offTopicCount}/${maxN} 次，超過 ${maxN} 次將自動斷線）`;
      return { reply: (persona.refusalMessage || '') + suffix, isOffTopic: true, offTopicCount, isDisconnected: false, sources: [] };
    }

    let reply = top[0].chunk.content;
    if (persona.personaTone === 'friendly') {
      reply += '\n\n如果還想深入了解細節或預約洽談，隨時都可以再問我喔 🐾';
    } else if (persona.personaTone === 'professional') {
      reply = `您好，針對您的詢問整理如下：\n\n${reply}\n\n如需進一步討論專案需求，歡迎直接寄信至 a65756751@yahoo.com.tw。`;
    }
    return {
      reply,
      isOffTopic: false,
      offTopicCount,
      isDisconnected: false,
      sources: top.slice(0, 2).map((r) => ({ label: r.chunk.sourceLabel, title: r.chunk.title, score: r.score }))
    };
  }

  function saveStaticState() {
    try {
      sessionStorage.setItem(STATIC_STATE_KEY, JSON.stringify({ offTopicCount, isDisconnected }));
    } catch (e) {}
  }

  async function initChatbot() {
    // 1. Try live PHP+SQLite API first (works on local PHP server & XAMPP)
    const candidates = window.location.protocol === 'file:'
      ? []
      : [ROOT + 'api.php', ROOT + '../local-admin/api.php'];

    for (const url of candidates) {
      try {
        const res = await fetch(`${url}?action=chat_config&sessionId=${encodeURIComponent(sessionId)}`, { credentials: 'same-origin' });
        if (res.ok) {
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (data && data.ok && data.persona) {
              apiEndpoint = url;
              persona = Object.assign(persona, data.persona);
              offTopicCount = (data.session && data.session.offTopicCount) || 0;
              isDisconnected = !!(data.session && data.session.isDisconnected);
              modeLabelEl.textContent = 'Mini-RAG · SQLite 同步中';
              msgsEl.innerHTML = '';
              appendMessage('assistant', persona.welcomeMessage);
              if (Array.isArray(data.history) && data.history.length > 0) {
                data.history.forEach((m) => {
                  appendMessage(m.role, m.content, { isOffTopic: m.isOffTopic, sources: m.sources });
                });
              }
              syncUiState();
              renderQuickPrompts();
              return;
            }
          }
        }
      } catch (e) {}
    }

    // 2. Fallback to static compiled Mini-RAG knowledge bundle (GitHub Pages mode)
    try {
      const saved = JSON.parse(sessionStorage.getItem(STATIC_STATE_KEY) || '{}');
      offTopicCount = Number(saved.offTopicCount || 0);
      isDisconnected = !!saved.isDisconnected;
    } catch (e) {}

    try {
      const kbRes = await fetch(ROOT + 'chatbot-kb.json');
      if (kbRes.ok) {
        staticKb = await kbRes.json();
        if (staticKb && staticKb.persona) {
          persona = Object.assign(persona, staticKb.persona);
        }
      }
    } catch (e) {}

    modeLabelEl.textContent = 'Mini-RAG 靜態知識檢索';
    msgsEl.innerHTML = '';
    appendMessage('assistant', persona.welcomeMessage);
    if (isDisconnected) {
      appendMessage('system', persona.disconnectMessage, { isOffTopic: true });
    }
    syncUiState();
    renderQuickPrompts();
  }

  async function sendUserMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text || isDisconnected || isSending) return;

    isSending = true;
    inputEl.value = '';
    quickEl.classList.add('hidden');
    appendMessage('user', text);
    syncUiState();

    try {
      let data;
      if (apiEndpoint) {
        const res = await fetch(`${apiEndpoint}?action=chat_send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            sessionId,
            message: text,
            page: window.location.pathname || '/'
          })
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || '連線異常');
        }
        data = json;
        if (data.sessionId) {
          sessionId = data.sessionId;
          try { sessionStorage.setItem(SESS_KEY, sessionId); } catch (e) {}
        }
      } else {
        data = clientRunStaticRag(text);
      }

      offTopicCount = Number(data.offTopicCount || 0);
      isDisconnected = !!data.isDisconnected;

      if (data.reply) {
        appendMessage(isDisconnected ? 'system' : 'assistant', data.reply, {
          isOffTopic: !!data.isOffTopic,
          sources: data.sources || []
        });
        if (!isDisconnected && /作品|專案|案例|影音|影片|portfolio|work/i.test(text)) {
          const row=document.createElement('div'); row.className='ai-msg-row assistant';
          const btn=document.createElement('button'); btn.type='button'; btn.className='ai-msg-jump-btn'; btn.textContent='👉 前往精選作品區塊';
          btn.addEventListener('click',()=>{ togglePanel(false); const el=document.getElementById('work'); if(el){ el.scrollIntoView({behavior:'smooth',block:'start'}); } else { window.location.href=ROOT+'index.html#work'; } });
          row.appendChild(btn); msgsEl.appendChild(row); msgsEl.scrollTop=msgsEl.scrollHeight;
        }
      }
    } catch (err) {
      appendMessage('system', '抱歉，目前連線稍忙，請稍後再試或直接來信 a65756751@yahoo.com.tw。');
    } finally {
      isSending = false;
      syncUiState();
      if (!isDisconnected) inputEl.focus();
    }
  }

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    sendUserMessage(inputEl.value);
  });

  initChatbot();
})();
