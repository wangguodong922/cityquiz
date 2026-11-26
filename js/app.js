/* ============================================================
   应用层：路由 / 激活检票 / 30 题测试 / MBTI 式计分 / 结果 / 分享车票
   纯静态：授权码离线验证（哈希表），设备绑定 localStorage
   ============================================================ */
"use strict";

/* ---------- 工具 ---------- */
const $app = document.getElementById("app");
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const SS = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
};
function djb2(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h.toString(36); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* ---------- 设备与激活状态 ---------- */
const deviceKey = djb2(navigator.userAgent + "|" + screen.width + "x" + screen.height);
function getAct() { try { return JSON.parse(LS.get("cq_act", "null")); } catch (e) { return null; } }
const isActive = () => !!getAct();

/* ---------- 路由 ---------- */
function route() {
  const h = (location.hash || "#/").replace(/^#/, "") || "/";
  window.scrollTo(0, 0);
  if (h === "/") return renderHome();
  if (h === "/activate") return renderActivate();
  if (h === "/quiz") {
    if (!isActive()) { location.hash = "#/activate"; return; }
    return renderQuiz();
  }
  if (h === "/result") {
    const res = loadResult();
    if (!res) { location.hash = "#/quiz"; return; }
    return renderResult(res);
  }
  location.hash = "#/";
}
window.addEventListener("hashchange", route);

/* ---------- 首页 ---------- */
function renderHome() {
  const active = isActive();
  const cards = CITIES.map(c => {
    const im = CITY_IMG[c.name] || {};
    const ph = im.img
      ? `<img src="${esc(im.img)}" alt="${esc(c.name)}" loading="lazy">`
      : `<span class="zi">${esc(c.name[0])}</span>`;
    return `
    <button class="citycard" data-city="${esc(c.name)}">
      <div class="ph">${ph}<span class="code">${esc(c.code)}</span></div>
      <div class="info"><b>${esc(c.name)}</b><span>${esc(c.line)}</span></div>
    </button>`;
  }).join("");
  const steps = COPY.steps.map((s, i) => `
    <div class="step"><span class="num">${i + 1}</span><b>${esc(s.t)}</b><p>${esc(s.p)}</p></div>`).join("");
  const faq = COPY.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  $app.innerHTML = `
  <div class="page">
    <div class="wrap">
      <div class="topbar">
        <div class="brand">${esc(CONFIG.BRAND)}<small>${esc(CONFIG.BRAND_SUB)}</small></div>
        ${active ? '<span class="stamp mini">已检票</span>'
                 : '<a class="btn btn-ghost btn-sm" href="#/activate">激活车票</a>'}
      </div>
      <div class="hero">
        <div><span class="stamp">启程</span></div>
        <h1>你适合居住在<br>哪个城市？</h1>
        <p>30 题 · 2 分钟 · 测出你的四维城市人格码，找到与你灵魂同频的那座城。</p>
        <div class="desc-row">
          <a class="btn btn-primary" href="${active ? '#/quiz' : '#/activate'}">${active ? '直接开始测试' : '输入车票号 · 开始测试'}</a>
          <a class="btn btn-ghost" href="#/">逛逛 16 城图鉴 ↓</a>
        </div>
      </div>

      <div class="sec-title"><h2>三步拿票</h2><span class="tie"></span></div>
      <div class="steps">${steps}</div>

      <div class="sec-title"><h2>城市图鉴 · 16 城 16 种人格</h2><span class="tie"></span></div>
      <div class="atlas">${cards}</div>

      <div class="sec-title"><h2>常见问题</h2><span class="tie"></span></div>
      <div class="faq">${faq}</div>

      <div class="footer-note">${esc(CONFIG.BRAND)} · 复古车票风趣味测试 · 结果仅供娱乐</div>
    </div>
    ${active ? "" : `<div class="sticky-cta"><a class="btn btn-primary" href="#/activate">凭票进站 · 开始测试</a></div>`}
  </div>`;
  document.querySelectorAll(".citycard").forEach(b => b.addEventListener("click", () => openCityModal(b.dataset.city)));
}

function openCityModal(name) {
  const c = CITIES.find(x => x.name === name);
  if (!c) return;
  const im = CITY_IMG[c.name] || {};
  const tags = c.cover.map(t => `<span class="tag">${esc(t)}</span>`).join("");
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-card">
      <button class="modal-close" aria-label="关闭">✕</button>
      ${im.img ? `<div class="modal-img"><img src="${esc(im.img)}" alt="${esc(c.name)}"></div>` : ""}
      <div><span class="stamp mini">${esc(c.code)}</span></div>
      <h3>${esc(c.name)}</h3>
      <div class="tone">${esc(c.line)}</div>
      <div class="tags">${tags}</div>
      <p style="font-size:14.5px;line-height:1.8">${esc(c.interp)}</p>
      <p class="fact">${esc(c.fact)}</p>
      ${im.credit ? `<p class="credit">${esc(im.credit)}</p>` : ""}
      <a class="btn btn-primary btn-block mt" href="${isActive() ? '#/quiz' : '#/activate'}">测测你适合哪座城</a>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener("click", e => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.remove(); });
}

/* ---------- 激活页 ---------- */
let lockTimer = null;
function renderActivate() {
  const locked = lockRemaining() > 0;
  $app.innerHTML = `
  <div class="page"><div class="wrap">
    <div class="topbar">
      <a class="brand" href="#/" style="text-decoration:none">${esc(CONFIG.BRAND)}<small>${esc(CONFIG.BRAND_SUB)}</small></a>
    </div>
    <div class="activate-box">
      <div class="tkt">
        <div class="tkt-head"><span class="hole l"></span><span class="hole r"></span>
          进站检票 · 输入你的车票号</div>
        <div class="tkt-body">
          <p class="hint">车票号在购买平台的订单详情里（查看物流）——共 4 组。</p>
          <input class="field" id="codeInput" inputmode="text" autocomplete="off" spellcheck="false"
                 placeholder="CQ26-XXXXX-XXXXX-XXXXX" maxlength="23" aria-label="授权码">
          <div class="err" id="codeErr"></div>
          <button class="btn btn-primary btn-block" id="codeBtn">验 证 车 票</button>
          <p style="font-size:13px;color:var(--muted);margin-top:16px">
            ${CONFIG.DEMO ? "演示模式：任意符合 CQ26 格式的车票号均可通过（上线前关闭）。" : ""}
            <br>没有车票？<a href="#/">查看购买方式</a>
          </p>
        </div>
        <div class="tkt-foot">一票一设备 · 可测 ${CONFIG.TEST_LIMIT} 次 · 输错 ${CONFIG.MAX_WRONG} 次将短暂锁票</div>
      </div>
    </div>
  </div></div>`;
  const input = document.getElementById("codeInput");
  const btn = document.getElementById("codeBtn");
  const err = document.getElementById("codeErr");
  input.addEventListener("input", () => {
    let raw = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (raw.startsWith(CONFIG.CODE_PREFIX)) raw = raw.slice(CONFIG.CODE_PREFIX.length);
    raw = raw.slice(0, 15);
    const g = [raw.slice(0, 5), raw.slice(5, 10), raw.slice(10, 15)].filter(Boolean);
    input.value = g.length ? CONFIG.CODE_PREFIX + "-" + g.join("-") : "";
  });
  const submit = async () => {
    err.textContent = "";
    if (lockRemaining() > 0) return;
    const code = input.value.trim().toUpperCase();
    if (!code) { err.textContent = "请输入车票号。"; return; }
    const m = code.match(new RegExp("^" + CONFIG.CODE_PREFIX + "-([A-HJ-KM-NP-Z2-9]{5})-([A-HJ-KM-NP-Z2-9]{5})-([A-HJ-KM-NP-Z2-9]{5})$"));
    if (!m) { onWrong(err, btn); return; }
    const ok = await verifyCode(code);
    if (ok) {
      LS.set("cq_act", JSON.stringify({ ch: djb2(code), dev: deviceKey, at: Date.now() }));
      LS.set("cq_tests", String(CONFIG.TEST_LIMIT));
      LS.del("cq_tries"); LS.del("cq_lock");
      location.hash = "#/quiz";
    } else onWrong(err, btn);
  };
  btn.addEventListener("click", submit);
  input.addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  if (locked) startLockUI(btn);
}
function onWrong(err, btn) {
  const t = parseInt(LS.get("cq_tries", "0"), 10) + 1;
  LS.set("cq_tries", String(t));
  if (t >= CONFIG.MAX_WRONG) {
    const ms = CONFIG.LOCK_BASE_MS * Math.pow(2, t - CONFIG.MAX_WRONG);
    LS.set("cq_lock", String(Date.now() + ms));
    err.textContent = `输错次数过多，车票锁定 ${Math.round(ms / 1000)} 秒。`;
    startLockUI(btn);
  } else {
    err.textContent = `车票号无效，请核对后重试（还可尝试 ${CONFIG.MAX_WRONG - t} 次）。`;
  }
}
function lockRemaining() {
  const until = parseInt(LS.get("cq_lock", "0"), 10);
  return Math.max(0, until - Date.now());
}
function startLockUI(btn) {
  if (lockTimer) clearInterval(lockTimer);
  btn.disabled = true;
  btn.textContent = "车票锁定中…";
  lockTimer = setInterval(() => {
    const r = lockRemaining();
    if (r <= 0) {
      clearInterval(lockTimer); lockTimer = null;
      btn.disabled = false; btn.textContent = "验 证 车 票";
    } else {
      btn.textContent = `车票锁定中 ${Math.ceil(r / 1000)}s`;
    }
  }, 1000);
}
async function verifyCode(code) {
  if (CONFIG.DEMO) return true;
  const norm = code.replace(/-/g, "");
  const digest = await sha256Hex(CONFIG.CODE_SALT + ":" + norm);
  try {
    const r = await fetch("codes-hash.json", { cache: "no-store" });
    const list = await r.json();
    return list.includes(digest);
  } catch (e) {
    return false;
  }
}
async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ---------- 测试页 ---------- */
function renderQuiz() {
  const ans = SS.get("cq_ans", "");
  if (ans) return renderQuestion(JSON.parse(ans));
  $app.innerHTML = `
  <div class="page"><div class="wrap">
    <div class="topbar">
      <div class="brand">${esc(CONFIG.BRAND)}<small>第 30 站 · 终点见</small></div>
      <span class="stamp mini">已检票</span>
    </div>
    <div class="activate-box"><div class="tkt">
      <div class="tkt-head"><span class="hole l"></span><span class="hole r"></span>${esc(COPY.intro.title)}</div>
      <div class="tkt-body">
        <ol style="padding-left:20px;font-size:15px;line-height:2.1">
          ${COPY.intro.items.map(i => `<li>${esc(i)}</li>`).join("")}
        </ol>
        <button class="btn btn-primary btn-block mt" id="startBtn">开始旅程 🚂</button>
      </div>
    </div></div>
  </div></div>`;
  document.getElementById("startBtn").addEventListener("click", () => {
    SS.set("cq_ans", "[]");
    renderQuestion([]);
  });
}

let qIdx = 0;
function renderQuestion(answers) {
  qIdx = Math.min(answers.length, QUESTIONS.length - 1);
  const q = QUESTIONS[qIdx];
  const done = answers.length;
  const pos = Math.min(100, (done / QUESTIONS.length) * 100);
  const axis = AXES[q.axis];
  $app.innerHTML = `
  <div class="page"><div class="wrap">
    <div class="topbar">
      <div class="brand">${esc(CONFIG.BRAND)}<small>${esc(axis.neg)} ↔ ${esc(axis.pos)}</small></div>
      <span class="stamp mini">已检票</span>
    </div>
    <div class="activate-box" style="max-width:640px"><div class="tkt">
      <div class="tkt-head"><span class="hole l"></span><span class="hole r"></span>
        第 ${qIdx + 1} / ${QUESTIONS.length} 站</div>
      <div class="tkt-body">
        <div class="journey">
          <div class="meta"><span>🚂 旅程进行中</span><span>已行 ${done} 站</span></div>
          <div class="trackline">
            <div class="rail"></div>
            <span class="train" style="left:calc(${pos}% - 12px)">🚂</span>
          </div>
        </div>
        <div class="qtitle">${esc(q.q)}</div>
        <div class="opts">
          <button class="opt" data-pick="A"><span class="tick">✓</span>${esc(q.a)}</button>
          <button class="opt" data-pick="B"><span class="tick">✓</span>${esc(q.b)}</button>
        </div>
        <button class="backbtn" id="backBtn" ${qIdx === 0 ? 'style="visibility:hidden"' : ""}>← 返回上一站</button>
      </div>
    </div></div>
  </div></div>`;
  const opts = document.querySelectorAll(".opt");
  const sel = answers[qIdx];
  if (sel !== undefined) {
    opts[sel === "A" ? 0 : 1].classList.add("sel");
  }
  opts.forEach((b, i) => b.addEventListener("click", () => {
    if (b.classList.contains("sel")) return;
    const pick = b.dataset.pick;
    const next = answers.slice(0, qIdx);
    next.push(pick);
    if (qIdx + 1 < QUESTIONS.length) {
      qIdx++;
      SS.set("cq_ans", JSON.stringify(next));
      renderQuestion(next);
    } else {
      SS.set("cq_ans", JSON.stringify(next));
      finishQuiz(next);
    }
  }));
  document.getElementById("backBtn").addEventListener("click", () => {
    if (qIdx === 0) return;
    qIdx--;
    const next = answers.slice(0, qIdx);
    SS.set("cq_ans", JSON.stringify(next));
    renderQuestion(next);
  });
}

/* ---------- 计分（与 scripts/simulate.py 同逻辑） ---------- */
function computeResult(answers) {
  const votes = [[0, 0], [0, 0], [0, 0], [0, 0]]; // [负端票, 正端票]
  const counts = [0, 0, 0, 0];
  answers.forEach((pick, i) => {
    const ax = QUESTIONS[i].axis;
    counts[ax]++;
    if (pick === "A") votes[ax][0]++; else votes[ax][1]++;
  });
  const vec = votes.map((v, i) => (v[0] - v[1]) / Math.max(1, counts[i]) * 2);
  const code = vec.map((v, i) => (v >= 0 ? AXES[i].posL : AXES[i].negL)).join("");
  const spectrum = votes.map((v, i) => ({
    axis: AXES[i],
    negPct: Math.round((v[0] / Math.max(1, counts[i])) * 100),
    posPct: Math.round((v[1] / Math.max(1, counts[i])) * 100),
  }));
  const nUser = Math.hypot(...vec);
  const scored = CITIES.map(c => {
    let sim;
    if (nUser < 1e-9) {
      const d = Math.hypot(...vec.map((v, i) => v - c.vec[i]));
      sim = 1 - d; // 退化到距离
    } else {
      sim = vec.reduce((s, v, i) => s + v * c.vec[i], 0) / (nUser * Math.hypot(...c.vec));
    }
    return { city: c, sim };
  }).sort((a, b) => b.sim - a.sim);
  const top = scored[0];
  const pct = Math.max(62, Math.min(96, Math.round(60 + top.sim * 36)));
  const perfect = code === top.city.code;
  return {
    answers, vec, code, spectrum, pct, perfect,
    main: top.city.name, mainSim: top.sim,
    bside: scored.slice(1, 3).map(x => x.city.name),
  };
}

/* ---------- 完成 & 结果 ---------- */
function finishQuiz(answers) {
  const res = computeResult(answers);
  SS.set("cq_res", JSON.stringify(res));
  const tests = parseInt(LS.get("cq_tests", String(CONFIG.TEST_LIMIT)), 10);
  LS.set("cq_tests", String(Math.max(0, tests - 1)));
  location.hash = "#/result";
}
function loadResult() {
  try {
    const v = JSON.parse(SS.get("cq_res", "null"));
    if (v && v.main) return v;
  } catch (e) {}
  return null;
}

function reasonOne(city, res) {
  const chosen = res.answers.map((pick, i) => (pick === "A" ? QUESTIONS[i].a : QUESTIONS[i].b));
  const hits = city.pool.filter(p => chosen.some(t => t.includes(p)));
  if (hits.length === 0) return "你的答案，和这座城市的人不谋而合。";
  if (hits.length === 1) return `你选了「${esc(hits[0])}」——${city.t1}`;
  return `你选了「${esc(hits[0])}」和「${esc(hits[1])}」——${city.t1}`;
}

function renderResult(res, cityName) {
  const city = CITIES.find(c => c.name === (cityName || res.main)) || CITIES[0];
  const im = CITY_IMG[city.name] || {};
  const isMain = city.name === res.main;
  const pct = isMain ? res.pct : Math.max(62, res.pct - 9);
  const specs = res.spectrum.map(s => {
    const neg = s.axis.neg, pos = s.axis.pos;
    return `<div class="spec">
      <div class="labels"><span class="neg">${esc(neg)} ${esc(s.axis.negL)}</span><span class="pos">${esc(s.axis.posL)} ${esc(pos)}</span></div>
      <div class="track"><div class="fill-n" style="width:${s.negPct}%"></div><div class="fill-p" style="width:${s.posPct}%"></div></div>
      <div class="pcts"><span>${s.negPct}%</span><span>${s.posPct}%</span></div>
    </div>`;
  }).join("");
  const perfect = isMain && res.perfect;
  const bsideHtml = (isMain ? res.bside : [res.main].concat(res.bside.filter(n => n !== city.name)).slice(0, 2))
    .map(n => `<a href="javascript:;" class="bside-link" data-city="${esc(n)}">${esc(n)}（${esc(CITIES.find(c => c.name === n).code)}）</a>`).join("　·　");
  $app.innerHTML = `
  <div class="page"><div class="wrap">
    <div class="topbar">
      <a class="brand" href="#/" style="text-decoration:none">${esc(CONFIG.BRAND)}<small>${esc(CONFIG.BRAND_SUB)}</small></a>
      <span class="stamp mini">已检票</span>
    </div>
    <div class="tkt">
      <div class="tkt-head"><span class="hole l"></span><span class="hole r"></span>终点站 · 你的城市到了</div>
      <div class="tkt-body">
        ${im.img ? `<div class="result-img"><img src="${esc(im.img)}" alt="${esc(city.name)}">${im.credit ? `<span class="credit">${esc(im.credit)}</span>` : ""}</div>` : ""}
        <div class="result-zone">
          <div><span class="stamp big">${esc(res.code)}</span></div>
          ${perfect ? '<div class="perfect"><span class="stamp">★ 完美同频</span></div>' : ""}
          <div class="match">与 <b>${esc(city.name)}</b> 的匹配度</div>
          <div class="match"><b>${pct}%</b></div>
          <div class="city-name">${esc(city.name)}</div>
          <div class="stamp mini">${esc(city.code)}</div>
          <div class="tone mt" style="color:var(--stamp);font-family:var(--serif);font-weight:700;font-size:17px">${esc(city.tone)}</div>
        </div>
        <div class="sec-title" style="margin-top:26px"><h2 style="font-size:19px">你的四维城市人格</h2><span class="tie"></span></div>
        ${specs}
        <div class="sec-title" style="margin-top:26px"><h2 style="font-size:19px">为什么是 ${esc(city.name)}</h2><span class="tie"></span></div>
        <div class="rline">① ${reasonOne(city, res)}</div>
        <div class="rline">② ${esc(city.r2)}</div>
        <div class="rline">③ ${esc(city.r3)}</div>
        <div class="bside">你的 B 面城市：${bsideHtml}</div>
        <p class="fact">冷知识：${esc(city.fact)}</p>
        <div class="desc-row">
          <button class="btn btn-primary" id="shareBtn">📷 保存车票 · 分享</button>
          <button class="btn btn-ghost" id="retryBtn">再测一次</button>
        </div>
      </div>
      <div class="tkt-foot">${esc(CONFIG.BRAND)} · 结果仅供娱乐 · 分享给朋友看看 TA 的城市</div>
    </div>
  </div></div>`;
  document.getElementById("shareBtn").addEventListener("click", () => openShare(city, pct, res));
  document.getElementById("retryBtn").addEventListener("click", () => {
    const tests = parseInt(LS.get("cq_tests", String(CONFIG.TEST_LIMIT)), 10);
    if (tests <= 0) { alert("这张车票的测试次数已用完。可在购买平台私信补发新车票。"); return; }
    SS.del("cq_ans"); SS.del("cq_res");
    location.hash = "#/quiz";
  });
  document.querySelectorAll(".bside-link").forEach(a => a.addEventListener("click", () => {
    renderResult(res, a.dataset.city);
  }));
}

/* ---------- 分享车票（canvas 1080×1440） ---------- */
function openShare(city, pct, res) {
  const W = 1080, H = 1440;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  // 纸面
  x.fillStyle = "#F6F1E7"; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(185,138,95,.55)"; x.lineWidth = 3; x.setLineDash([14, 10]);
  x.strokeRect(40, 40, W - 80, H - 80);
  x.setLineDash([]);
  // 票头
  x.fillStyle = "#2F4A3E"; x.fillRect(40, 40, W - 80, 150);
  x.fillStyle = "#F6F1E7"; x.textAlign = "center";
  x.font = "700 40px 'Noto Serif SC','Songti SC','SimSun',serif";
  x.fillText("城市人格测试 · 终点站", W / 2, 92);
  x.font = "400 28px 'Noto Sans SC','PingFang SC',sans-serif";
  x.fillText("你适合居住在哪个城市", W / 2, 142);
  // 打孔
  x.fillStyle = "#F6F1E7";
  x.beginPath(); x.arc(40, 115, 13, 0, 7); x.fill();
  x.beginPath(); x.arc(W - 40, 115, 13, 0, 7); x.fill();
  // 人格码章
  x.save();
  x.translate(W / 2, 330); x.rotate(-0.09);
  x.strokeStyle = "#C94F3D"; x.lineWidth = 6;
  x.strokeRect(-190, -62, 380, 124);
  x.fillStyle = "#C94F3D";
  x.font = "700 92px 'Noto Serif SC','Songti SC','SimSun',serif";
  x.fillText(res.code, 0, 12);
  x.restore();
  // 城市名
  x.fillStyle = "#2B2620";
  x.font = "700 150px 'Noto Serif SC','Songti SC','SimSun',serif";
  x.fillText(city.name, W / 2, 590);
  x.fillStyle = "#C94F3D";
  x.font = "700 40px 'Noto Serif SC','Songti SC','SimSun',serif";
  x.fillText(city.tone, W / 2, 690);
  // 匹配度
  x.fillStyle = "#2F4A3E";
  x.font = "700 36px 'Noto Sans SC','PingFang SC',sans-serif";
  x.fillText("匹配度", W / 2, 810);
  x.fillStyle = "#C94F3D";
  x.font = "700 120px Georgia,serif";
  x.fillText(pct + "%", W / 2, 940);
  // 人设句
  x.fillStyle = "#3A3630";
  x.font = "400 34px 'Noto Serif SC','Songti SC','SimSun',serif";
  const lines = wrapText(x, city.line, W - 300);
  lines.forEach((ln, i) => x.fillText(ln, W / 2, 1060 + i * 56));
  // 底部水印
  x.fillStyle = "#8F3727";
  x.font = "700 30px 'Noto Sans SC','PingFang SC',sans-serif";
  x.fillText(CONFIG.SHARE_WATERMARK, W / 2, H - 110);
  const url = cv.toDataURL("image/png");
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-card center">
      <button class="modal-close" aria-label="关闭">✕</button>
      <h3 style="font-family:var(--serif);font-size:22px">你的车票已生成</h3>
      <img src="${url}" alt="城市人格测试车票" style="border-radius:10px;margin:14px 0">
      <p style="font-size:13px;color:var(--muted)">长按图片保存到相册，分享给朋友看看 TA 的城市</p>
      <a class="btn btn-primary btn-block mt" download="城市人格测试-${city.name}.png" href="${url}">下载图片</a>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener("click", e => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.remove(); });
}
function wrapText(x, text, maxW) {
  const chars = [...text]; const lines = []; let cur = "";
  for (const ch of chars) {
    if (x.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

/* ---------- 启动 ---------- */
route();
