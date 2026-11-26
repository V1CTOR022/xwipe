const $ = (id) => document.getElementById(id);

const REPO_URL = "https://github.com/V1CTOR022/xwipe";
$("github").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: REPO_URL });
});
$("xprofile").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: "https://x.com/vargaskoss" });
});

const I18N = {
  pt: {
    title: "Xwipe", skipped: "Ignorados",
    speed: "Velocidade", slow: "Lenta", normal: "Normal", fast: "Rápida", adjust: "Ajustar",
    warn: "Abaixo de 1 s aumenta o risco de bloqueio.",
    period: "Apagar posts de", all: "Todos", m1: "+1 mês", m6: "+6 meses", y1: "+1 ano", date: "Data",
    start: "Iniciar", stop: "Parar",
    postsDone: "Posts apagados",
    rtDone: "RTs desfeitos",
    confirmTitle: "Apagar seus posts?", confirmYes: "Apagar", confirmNo: "Cancelar",
    confirm: "Isso apaga seus posts de forma irreversível. Não dá para desfazer.",
    openX: "Abra uma página do x.com nesta aba.", reload: "Recarregue a página do X (F5) e tente de novo.",
    waiting: "Aguardando.", idle: "Parado", running: "Apagando…",
    end: "Fim: nada mais para tratar nesta página.", userStop: "Parado pelo usuário", error: "Erro",
    decimal: ",",
  },
  en: {
    title: "Xwipe", skipped: "Skipped",
    speed: "Speed", slow: "Slow", normal: "Normal", fast: "Fast", adjust: "Custom",
    warn: "Below 1 s raises the risk of being rate-limited.",
    period: "Delete posts from", all: "All", m1: "+1 month", m6: "+6 months", y1: "+1 year", date: "Date",
    start: "Start", stop: "Stop",
    postsDone: "Posts deleted",
    rtDone: "RTs undone",
    confirmTitle: "Delete your posts?", confirmYes: "Delete", confirmNo: "Cancel",
    confirm: "This deletes your posts permanently. It cannot be undone.",
    openX: "Open an x.com page in this tab.", reload: "Reload the X page (F5) and try again.",
    waiting: "Waiting.", idle: "Stopped", running: "Deleting…",
    end: "Done: nothing left to process on this page.", userStop: "Stopped by user", error: "Error",
    decimal: ".",
  },
  es: {
    title: "Xwipe", skipped: "Omitidos",
    speed: "Velocidad", slow: "Lenta", normal: "Normal", fast: "Rápida", adjust: "Ajustar",
    warn: "Por debajo de 1 s aumenta el riesgo de bloqueo.",
    period: "Borrar posts de", all: "Todos", m1: "+1 mes", m6: "+6 meses", y1: "+1 año", date: "Fecha",
    start: "Iniciar", stop: "Parar",
    postsDone: "Posts borrados",
    rtDone: "RTs deshechos",
    confirmTitle: "¿Borrar tus posts?", confirmYes: "Borrar", confirmNo: "Cancelar",
    confirm: "Esto borra tus posts de forma irreversible. No se puede deshacer.",
    openX: "Abre una página de x.com en esta pestaña.", reload: "Recarga la página de X (F5) e inténtalo de nuevo.",
    waiting: "Esperando.", idle: "Detenido", running: "Borrando…",
    end: "Fin: no queda nada por procesar en esta página.", userStop: "Detenido por el usuario", error: "Error",
    decimal: ",",
  },
  ru: {
    title: "Xwipe", skipped: "Пропущено",
    speed: "Скорость", slow: "Медленно", normal: "Обычно", fast: "Быстро", adjust: "Своя",
    warn: "Меньше 1 с повышает риск блокировки.",
    period: "Удалить посты старше", all: "Все", m1: "+1 мес.", m6: "+6 мес.", y1: "+1 год", date: "Дата",
    start: "Начать", stop: "Стоп",
    postsDone: "Постов удалено",
    rtDone: "Ретвитов отменено",
    confirmTitle: "Удалить ваши посты?", confirmYes: "Удалить", confirmNo: "Отмена",
    confirm: "Это навсегда удалит ваши посты. Отменить это будет невозможно.",
    openX: "Откройте страницу x.com в этой вкладке.", reload: "Обновите страницу X (F5) и попробуйте снова.",
    waiting: "Ожидание.", idle: "Остановлено", running: "Удаление…",
    end: "Готово: на этой странице больше нечего обрабатывать.", userStop: "Остановлено пользователем", error: "Ошибка",
    decimal: ",",
  },
};

let lang = "pt";
try { lang = localStorage.getItem("lang") || (navigator.language || "pt").slice(0, 2); } catch {}
if (!I18N[lang]) lang = "en";
const t = (k) => I18N[lang][k];

let delay = 2500;
let months = "0";
let last = null;

function pick(containerId, onPick) {
  $(containerId).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $(containerId).querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    onPick(b);
  });
}

const fmt = (ms) => (ms / 1000).toFixed(1).replace(".", t("decimal")) + " s";
function syncRange() {
  delay = Number($("range").value);
  $("rangeOut").textContent = fmt(delay);
  $("warn").classList.toggle("show", delay < 1000);
}

pick("speed", (b) => {
  const custom = b.dataset.v === "custom";
  $("speedCustom").classList.toggle("show", custom);
  if (custom) syncRange();
  else delay = Number(b.dataset.v);
});
$("range").addEventListener("input", syncRange);

pick("period", (b) => {
  months = b.dataset.m;
  $("custom").classList.toggle("show", months === "custom");
});

function beforeDate() {
  if (months === "0") return "";
  if (months === "custom") return $("before").value;
  const d = new Date();
  d.setMonth(d.getMonth() - Number(months));
  return d.toISOString().slice(0, 10);
}

function statusText(msg) {
  if (!msg) return t("waiting");
  const map = { idle: "idle", running: "running", end: "end", user_stop: "userStop" };
  if (map[msg]) return t(map[msg]);
  if (msg.startsWith("error:")) return `${t("error")}: ${msg.slice(6)}`;
  return msg;
}

function applyLang() {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $("langs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  syncRangeLabel();
  render(last);
}
function syncRangeLabel() { $("rangeOut").textContent = fmt(Number($("range").value)); }

$("langs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  lang = b.dataset.lang;
  try { localStorage.setItem("lang", lang); } catch {}
  applyLang();
});

async function send(msg) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/(x|twitter)\.com\//.test(tab.url || "")) {
    $("status").textContent = t("openX");
    return null;
  }
  try {
    return await chrome.tabs.sendMessage(tab.id, msg);
  } catch {
    $("status").textContent = t("reload");
    return null;
  }
}

function render(s) {
  if (!s) {
    if (!last) $("cap-del").textContent = t("postsDone"), $("cap-rt").textContent = t("rtDone");
    return;
  }
  last = s;
  $("handle").textContent = s.handle ? "@" + s.handle : "";
  $("n-del").textContent = s.deleted;
  $("n-rt").textContent = s.unretweeted;
  $("n-skip").textContent = s.skipped;
  $("cap-del").textContent = t("postsDone");
  $("cap-rt").textContent = t("rtDone");
  $("status").textContent = statusText(s.message);
}

$("start").onclick = async () => {
  const texts = {
    title: t("confirmTitle"), text: t("confirm"), ok: t("confirmYes"), cancel: t("confirmNo"),
    deleted: t("postsDone"), rts: t("rtDone"), skipped: t("skipped"), stop: t("stop"), error: t("error"),
    status: { idle: t("idle"), running: t("running"), end: t("end"), user_stop: t("userStop") },
  };
  const reply = await send({ type: "start", delay, before: beforeDate(), texts });
  if (reply) window.close();
};
$("stop").onclick = async () => render(await send({ type: "stop" }));

applyLang();
setInterval(async () => render(await send({ type: "status" })), 1000);
send({ type: "status" }).then(render);
