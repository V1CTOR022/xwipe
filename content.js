(() => {
  if (window.__xCleaner) return;

  const DELETE_WORDS = ["delete", "excluir", "apagar", "eliminar", "supprimer", "löschen", "elimina", "удалить"];
  const state = {
    running: false,
    deleted: 0,
    unretweeted: 0,
    skipped: 0,
    message: "idle",
    delay: 2500,
    before: null,
  };
  const seen = new Set();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jitter = (ms) => ms + Math.random() * ms * 0.5;

  async function waitFor(fn, timeout = 4000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const el = fn();
      if (el) return el;
      await sleep(100);
    }
    return null;
  }

  const profileHandle = () => (location.pathname.split("/")[1] || "").toLowerCase();

  function articleKey(article) {
    const link = article.querySelector('a[href*="/status/"] time')?.closest("a");
    return link ? link.getAttribute("href") : null;
  }

  function articleAuthor(article) {
    const a = article.querySelector('[data-testid="User-Name"] a[href^="/"]');
    return a ? a.getAttribute("href").split("/")[1].toLowerCase() : "";
  }

  function articleDate(article) {
    const t = article.querySelector("time");
    return t ? new Date(t.getAttribute("datetime")) : null;
  }

  function findTarget() {
    const handle = profileHandle();
    for (const article of document.querySelectorAll('article[data-testid="tweet"]')) {
      const key = articleKey(article) || article.innerText.slice(0, 80);
      if (seen.has(key)) continue;

      const date = articleDate(article);
      if (state.before && date && date >= state.before) {
        seen.add(key);
        state.skipped++;
        continue;
      }

      if (article.querySelector('[data-testid="unretweet"]')) {
        return { article, key, kind: "retweet" };
      }
      if (articleAuthor(article) === handle && article.querySelector('[data-testid="caret"]')) {
        return { article, key, kind: "post" };
      }
      seen.add(key);
    }
    return null;
  }

  async function deletePost({ article, key }) {
    article.scrollIntoView({ block: "center" });
    await sleep(300);
    article.querySelector('[data-testid="caret"]').click();
    const item = await waitFor(() =>
      [...document.querySelectorAll('[role="menuitem"]')].find((el) =>
        DELETE_WORDS.some((w) => el.innerText.trim().toLowerCase().startsWith(w))
      )
    );
    if (!item) {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      seen.add(key);
      state.skipped++;
      return;
    }
    item.click();
    const confirm = await waitFor(() => document.querySelector('[data-testid="confirmationSheetConfirm"]'));
    if (!confirm) {
      seen.add(key);
      state.skipped++;
      return;
    }
    confirm.click();
    state.deleted++;
    seen.add(key);
  }

  async function undoRetweet({ article, key }) {
    article.scrollIntoView({ block: "center" });
    await sleep(300);
    article.querySelector('[data-testid="unretweet"]').click();
    const confirm = await waitFor(() => document.querySelector('[data-testid="unretweetConfirm"]'));
    if (!confirm) {
      seen.add(key);
      state.skipped++;
      return;
    }
    confirm.click();
    state.unretweeted++;
    seen.add(key);
  }

  const el = (tag, cls, text, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };

  let hudHost = null;
  function showHud(texts) {
    const t = texts || {};
    if (hudHost) hudHost.remove();
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483646;";
    const root = host.attachShadow({ mode: "open" });
    el("style", "", `
      .card { width:230px; background:#fff; color:#000; border:1px solid #000; border-radius:18px; padding:16px 18px; box-shadow:0 10px 40px rgba(0,0,0,.35); font:13px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif; }
      .head { display:flex; justify-content:space-between; align-items:center; padding-bottom:10px; border-bottom:1px solid #000; }
      .head b { font-size:14px; letter-spacing:-.01em; }
      .x { border:0; background:none; font-size:18px; line-height:1; cursor:pointer; color:#000; padding:0 2px; }
      .big { margin-top:12px; font-size:44px; font-weight:700; line-height:1; letter-spacing:-.04em; font-variant-numeric:tabular-nums; }
      .cap { margin-top:4px; font-size:10px; text-transform:uppercase; letter-spacing:.08em; color:#666; }
      .sub { margin-top:10px; font-size:12px; color:#333; }
      .stat { margin-top:4px; font-size:11px; color:#666; min-height:15px; }
      .stop { width:100%; margin-top:12px; padding:9px; border:1px solid #000; border-radius:999px; background:#000; color:#fff; font:inherit; font-weight:600; cursor:pointer; }
      .stop:hover { background:#fff; color:#000; }
    `, root);
    const card = el("div", "card", "", root);
    const head = el("div", "head", "", card);
    el("b", "", "Xwipe", head);
    const closeBtn = el("button", "x", "×", head);
    const big = el("div", "big", "0", card);
    el("div", "cap", t.deleted || "", card);
    const sub = el("div", "sub", "", card);
    const stat = el("div", "stat", "", card);
    const stop = el("button", "stop", t.stop || "Stop", card);

    const label = (m) => {
      if (m && m.startsWith("error:")) return `${t.error || "Error"}: ${m.slice(6)}`;
      return (t.status && t.status[m]) || m || "";
    };
    const tick = () => {
      big.textContent = state.deleted;
      sub.textContent = `${t.rts || "RTs"}: ${state.unretweeted}  ·  ${t.skipped || "Skipped"}: ${state.skipped}`;
      stat.textContent = label(state.message);
      stop.style.display = state.running ? "" : "none";
    };
    const timer = setInterval(tick, 500);
    tick();
    closeBtn.onclick = () => { clearInterval(timer); host.remove(); hudHost = null; };
    stop.onclick = () => { state.running = false; state.message = "user_stop"; tick(); };
    document.documentElement.appendChild(host);
    hudHost = host;
  }

  function askConfirm(texts) {
    return new Promise((resolve) => {
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;inset:0;z-index:2147483647;";
      const root = host.attachShadow({ mode: "open" });
      const t = texts || {};
      el("style", "", `
        .wrap { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.6); font:14px/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif; }
        .card { width:min(380px,calc(100vw - 32px)); background:#fff; color:#000; border:1px solid #000; border-radius:20px; padding:28px; box-shadow:0 20px 60px rgba(0,0,0,.4); }
        h2 { margin:0 0 10px; font-size:18px; letter-spacing:-.01em; }
        p { margin:0 0 24px; color:#333; }
        .btns { display:flex; gap:10px; }
        button { flex:1; padding:12px; border:1px solid #000; border-radius:999px; font:inherit; font-weight:600; cursor:pointer; background:#fff; color:#000; }
        button:hover { background:#000; color:#fff; }
        .ok { background:#000; color:#fff; }
        .ok:hover { background:#fff; color:#000; }
      `, root);
      const wrap = el("div", "wrap", "", root);
      const card = el("div", "card", "", wrap);
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-modal", "true");
      el("h2", "", t.title || "Xwipe", card);
      el("p", "", t.text || "", card);
      const btns = el("div", "btns", "", card);
      el("button", "no", t.cancel || "Cancel", btns);
      el("button", "ok", t.ok || "OK", btns);
      const close = (v) => {
        document.removeEventListener("keydown", onKey, true);
        host.remove();
        resolve(v);
      };
      const onKey = (e) => {
        if (e.key === "Escape") { e.stopPropagation(); close(false); }
      };
      document.addEventListener("keydown", onKey, true);
      root.querySelector(".no").onclick = () => close(false);
      root.querySelector(".ok").onclick = () => close(true);
      root.querySelector(".wrap").addEventListener("click", (e) => {
        if (e.target.classList.contains("wrap")) close(false);
      });
      document.documentElement.appendChild(host);
      root.querySelector(".no").focus();
    });
  }

  async function run() {
    let emptyRounds = 0;
    state.message = "running";
    while (state.running) {
      const target = findTarget();
      if (!target) {
        const before = document.documentElement.scrollHeight;
        window.scrollBy(0, window.innerHeight * 0.9);
        await sleep(1500);
        const grew = document.documentElement.scrollHeight > before;
        emptyRounds = grew ? 0 : emptyRounds + 1;
        if (emptyRounds >= 4) {
          state.message = "end";
          break;
        }
        continue;
      }
      emptyRounds = 0;
      try {
        target.kind === "retweet" ? await undoRetweet(target) : await deletePost(target);
      } catch (e) {
        state.message = "error:" + e.message;
        seen.add(target.key);
      }
      await sleep(jitter(state.delay));
    }
    state.running = false;
    if (state.message === "running") state.message = "idle";
  }

  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg.type === "start" && !state.running) {
      askConfirm(msg.texts).then((ok) => {
        if (!ok || state.running) return;
        Object.assign(state, {
          running: true,
          delay: Math.max(500, Number(msg.delay) || 2500),
          before: msg.before ? new Date(msg.before) : null,
          deleted: 0,
          unretweeted: 0,
          skipped: 0,
        });
        seen.clear();
        showHud(msg.texts);
        run();
      });
    } else if (msg.type === "stop") {
      state.running = false;
      state.message = "user_stop";
    }
    reply({ ...state, handle: profileHandle() });
  });

  window.__xCleaner = true;
})();
