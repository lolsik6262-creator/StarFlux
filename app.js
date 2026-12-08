/* =========================================================
   LUMENIX Mini App — vanilla JS
   ========================================================= */
(() => {
  "use strict";

  const tg = window.Telegram?.WebApp;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const AVATAR_EMOJI = {
    fox: "🦊", panda: "🐼", tiger: "🐯", unicorn: "🦄", octopus: "🐙", wolf: "🐺",
    frog: "🐸", owl: "🦉", koala: "🐨", hamster: "🐹", lion: "🦁", whale: "🐳",
  };
  const KIND_EMOJI = { subscribe: "📢", like: "❤️", comment: "💬", custom: "🧩" };
  const KIND_LABEL = { subscribe: "Подписка", like: "Лайк", comment: "Комментарий", custom: "Задание" };
  const TX_EMOJI = {
    game: "🎮", daily: "🎁", task: "✅", promo: "🎟", referral: "👥",
    withdraw: "💸", refund: "↩️", admin: "🛠", bonus: "✨", core: "⚛",
  };
  const TONES = {
    cyan: "#22d3ee", violet: "#8b5cf6", pink: "#f472b6", amber: "#f59e0b",
    lime: "#84cc16", blue: "#60a5fa", gold: "#fbbf24",
  };
  const FEED_TITLES = {
    game: "Игра", daily: "Ежедневный бонус", task: "Задание", promo: "Промокод",
    referral: "Реферал", withdraw: "Вывод", refund: "Возврат", admin: "Начисление",
    bonus: "Бонус", core: "Импульс ядра",
  };

  const state = {
    app: {},
    user: null,
    home: null,
    core: null,
    gate: null,
    games: [],
    tasks: [],
    friends: null,
    profile: null,
    leaderboard: [],
    currentScreen: "home",
    taskFilter: "all",
    onboardingAvatar: "fox",
    cooldowns: {},
    busy: {},
    coreBusy: false,
    coreReadyAt: 0,
    cached: { home: false, tasks: false, friends: false, profile: false },
  };

  /* ------------------------------ icons ------------------------------ */
  const ICONS = {
    home: '<path d="M3 10.6 12 3l9 7.6"/><path d="M5.6 9.4V21h12.8V9.4"/><path d="M9.6 21v-6h4.8v6"/>',
    games: '<rect x="3" y="6.2" width="18" height="11.6" rx="4.2"/><path d="M7.8 12h3.4M9.5 10.3v3.4"/><circle cx="15.7" cy="10.9" r=".9"/><circle cx="17.7" cy="13.2" r=".9"/>',
    bolt: '<path d="M13.2 2.5 4.9 13.4h5.7l-.8 8.1 8.3-10.9h-5.7z"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20.2c0-3.4 2.8-5.7 6.2-5.7s6.2 2.3 6.2 5.7"/><path d="M16 4.8a3.2 3.2 0 0 1 0 6.3"/><path d="M17.4 14.8c2.2.5 3.8 2.3 3.8 4.6"/>',
    user: '<circle cx="12" cy="8" r="3.7"/><path d="M4.3 20.5c0-3.7 3.4-6.4 7.7-6.4s7.7 2.7 7.7 6.4"/>',
    wheel: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3.2v4M12 16.8v4M3.2 12h4M16.8 12h4M5.8 5.8l2.8 2.8M15.4 15.4l2.8 2.8M18.2 5.8l-2.8 2.8M8.6 15.4l-2.8 2.8"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="8.6" cy="8.6" r="1"/><circle cx="15.4" cy="8.6" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.6" cy="15.4" r="1"/><circle cx="15.4" cy="15.4" r="1"/>',
    scratch: '<path d="M4 8V5.6A1.6 1.6 0 0 1 5.6 4H8M16 4h2.4A1.6 1.6 0 0 1 20 5.6V8M20 16v2.4a1.6 1.6 0 0 1-1.6 1.6H16M8 20H5.6A1.6 1.6 0 0 1 4 18.4V16"/><path d="M8.6 12h6.8"/><path d="M9.4 8.4h5.2M9.4 15.6h5.2"/>',
    chest: '<path d="M3.6 10.2h16.8V20H3.6z"/><path d="M3.6 10.2V8a4 4 0 0 1 4-4h8.8a4 4 0 0 1 4 4v2.2"/><path d="M9.8 10.2v3.6h4.4v-3.6"/><path d="M11.2 13.8h1.6"/>',
    orbit: '<circle cx="12" cy="12" r="2.8"/><ellipse cx="12" cy="12" rx="9.6" ry="4.2" transform="rotate(-24 12 12)"/><circle cx="19.4" cy="7.4" r="1.1"/><circle cx="4.6" cy="16.8" r=".8"/>',
    star: '<path d="m12 2.8 2.7 5.9 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.7 3.2 1.4-6.4-4.9-4.4 6.5-.7z"/>',
    check: '<path d="m4.2 12.6 4.9 4.9L19.8 6.8"/>',
    crown: '<path d="M3 7.4 7.2 11 12 4l4.8 7 4.2-3.6-2 12.1H5z"/>',
    fire: '<path d="M12 2.8c3 4 6 6.2 6 10a6 6 0 0 1-12 0c0-2.1 1-4.1 3-6.1 0 2 1 3 2 3 0-2.8 0-4.8 1-6.9z"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3.2"/><path d="M3 10.4h18"/><circle cx="16.8" cy="15.2" r="1.2"/>',
    copy: '<rect x="8.4" y="8.4" width="11" height="11" rx="2.4"/><path d="M15.6 5.4v-.6a1.8 1.8 0 0 0-1.8-1.8H5.8A1.8 1.8 0 0 0 4 4.8v8a1.8 1.8 0 0 0 1.8 1.8h.6"/>',
    share: '<circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="m8.3 10.7 7.4-3.8M8.3 13.3l7.4 3.8"/>',
    chevron: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
    gift: '<rect x="3.4" y="8.2" width="17.2" height="4.2" rx="1.4"/><path d="M5 12.4V20h14v-7.6M12 8.2V20"/><path d="M12 8.2C10.6 8.2 7.2 7.6 7.2 5.4a2 2 0 0 1 3.6-1.2c.7.9 1.2 2.4 1.2 4ZM12 8.2c1.4 0 4.8-.6 4.8-2.8a2 2 0 0 0-3.6-1.2c-.7.9-1.2 2.4-1.2 4Z"/>',
    ticket: '<path d="M3.6 8.4V6.2h16.8v2.2a2.4 2.4 0 0 0 0 4.8v2.2H3.6v-2.2a2.4 2.4 0 0 0 0-4.8Z"/><path d="M9 6.6v10.4" stroke-dasharray="1.8 2"/>',
    history: '<path d="M3.6 12a8.4 8.4 0 1 0 2.5-6"/><path d="M3.4 3.8v5h5"/><path d="M12 7.4V12l3 1.8"/>',
    support: '<path d="M4.4 13v-2a7.6 7.6 0 0 1 15.2 0v2"/><rect x="3.2" y="12.4" width="4" height="6" rx="2"/><rect x="16.8" y="12.4" width="4" height="6" rx="2"/><path d="M18.8 18.4a4 4 0 0 1-4 3.2h-2"/>',
    edit: '<path d="M14.8 4.6 19.4 9.2 8.8 19.8H4.2v-4.6z"/><path d="m12.8 6.6 4.6 4.6"/>',
    trophy: '<path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H4.6v1.8A3.6 3.6 0 0 0 8 10.8M16 5.4h3.4v1.8A3.6 3.6 0 0 1 16 10.8"/><path d="M12 13.2V17M8.4 20.4h7.2M9.4 20.4V18h5.2v2.4"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    refresh: '<path d="M20 11.4a8 8 0 1 0-.7 4.6"/><path d="M20.4 5.4v5.4H15"/>',
    lock: '<rect x="4.6" y="10" width="14.8" height="10" rx="3"/><path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10"/><circle cx="12" cy="15" r="1.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    spark: '<path d="M12 3.2 13.6 9l5.8 1.6-5.8 1.6L12 18l-1.6-5.8L4.6 10.6 10.4 9z"/>',
    arrow: '<path d="M4.6 12h14.8M13.4 6l6 6-6 6"/>',
    eye: '<path d="M2.8 12S6.4 5.8 12 5.8 21.2 12 21.2 12 17.6 18.2 12 18.2 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="2.7"/>',
  };
  const icon = (name, cls = "") =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`;

  /* ------------------------------ utils ------------------------------ */
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
  const nfmt = (n) => Number(n || 0).toLocaleString("ru-RU");
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const safeUrl = (url) => /^https?:\/\//i.test(String(url || "")) ? String(url) : "";

  function fmtAgo(iso) {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const diff = Math.max(0, (Date.now() - date.getTime()) / 1000);
    if (diff < 60) return "только что";
    if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
    if (diff < 172800) return "вчера";
    return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
  }
  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" }) +
      " · " + d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }
  function fmtCd(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    if (s <= 0) return "готово";
    if (s < 60) return `${s} сек`;
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m < 60) return `${m}:${String(r).padStart(2, "0")}`;
    return `${Math.floor(m / 60)} ч ${m % 60} мин`;
  }
  function haptic(kind = "light") {
    try {
      if (kind === "success") tg?.HapticFeedback?.notificationOccurred("success");
      else if (kind === "error") tg?.HapticFeedback?.notificationOccurred("error");
      else if (kind === "medium") tg?.HapticFeedback?.impactOccurred("medium");
      else tg?.HapticFeedback?.impactOccurred("light");
    } catch (_) { /* ignore */ }
  }
  function openLink(url) {
    const safe = safeUrl(url);
    if (!safe) return;
    try {
      if (tg?.openLink) tg.openLink(safe, { try_instant_view: false });
      else window.open(safe, "_blank", "noopener");
    } catch (_) {
      window.open(safe, "_blank", "noopener");
    }
  }
  function copyText(text) {
    const done = () => toast("Скопировано", "success");
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
        return;
      }
    } catch (_) { /* ignore */ }
    fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (_) { toast("Не удалось скопировать", "error"); }
    area.remove();
  }

  /* ------------------------------ toast / confetti ------------------------------ */
  function toast(message, type = "info") {
    const root = $("#toastRoot");
    if (!root) return;
    const icons = { success: "✅", error: "⚠️", gold: "⭐", info: "✦" };
    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    el.innerHTML = `<span class="toast__icon">${icons[type] || icons.info}</span><span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function confetti(count = 70) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#fbbf24", "#8b5cf6", "#22d3ee", "#f472b6", "#a3e635", "#fff3b0"];
    const wrap = document.createElement("div");
    wrap.className = "confetti";
    for (let i = 0; i < count; i += 1) {
      const s = document.createElement("span");
      s.style.left = `${Math.random() * 100}%`;
      s.style.background = colors[Math.floor(Math.random() * colors.length)];
      s.style.setProperty("--dx", `${(Math.random() - 0.5) * 180}px`);
      s.style.setProperty("--rot", `${360 + Math.random() * 900}deg`);
      s.style.setProperty("--dur", `${1.9 + Math.random() * 1.5}s`);
      s.style.animationDelay = `${Math.random() * 0.35}s`;
      s.style.width = `${5 + Math.random() * 6}px`;
      s.style.height = `${8 + Math.random() * 8}px`;
      wrap.appendChild(s);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3800);
  }

  /* ------------------------------ API ------------------------------ */
  const initData = () => tg?.initData || "";

  async function api(path, options = {}) {
    const { method = "GET", body = null, silent = false } = options;
    const headers = {};
    const rawInit = initData();
    if (rawInit) headers["X-Telegram-Init-Data"] = rawInit;
    if (body != null) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers,
        body: body != null ? JSON.stringify(body) : undefined,
        credentials: "same-origin",
      });
    } catch (_) {
      const err = new Error("Нет соединения с сервером");
      err.code = "network";
      if (!silent) toast(err.message, "error");
      throw err;
    }
    let data = null;
    try { data = await response.json(); } catch (_) { /* empty body */ }
    if (!response.ok || (data && data.ok === false)) {
      const err = new Error((data && data.message) || `Ошибка ${response.status}`);
      err.code = (data && data.code) || "http_error";
      err.status = response.status;
      err.gate = data && data.gate;
      err.data = data || {};
      if (!silent) {
        if (err.code === "access_required" && err.gate) {
          closeModal();
          showGate(err.gate);
        } else if (err.code === "banned") {
          showFatal("Доступ закрыт", err.message);
        } else if (err.code !== "cooldown" && err.code !== "daily_limit") {
          toast(err.message, "error");
        }
      }
      throw err;
    }
    return data;
  }

  /* ------------------------------ screens ------------------------------ */
  function hideLaunchScreens() {
    ["#bootScreen", "#gateScreen", "#onboardingScreen", "#fatalScreen", "#mainApp"].forEach((sel) => {
      $(sel)?.classList.add("hidden");
    });
  }

  function showFatal(title, text) {
    hideLaunchScreens();
    const screen = $("#fatalScreen");
    if (!screen) return;
    $("#fatalTitle").textContent = title || "Не удалось загрузиться";
    $("#fatalText").textContent = text || "Откройте приложение через Telegram и попробуйте снова.";
    screen.classList.remove("hidden");
  }

  function showGate(gate) {
    state.gate = gate || { ok: false, channels: [] };
    hideLaunchScreens();
    const screen = $("#gateScreen");
    if (!screen) return;
    const channels = state.gate.channels || [];
    const rows = channels.map((ch) => {
      const request = ch.mode === "request";
      const passed = ch.passed;
      const iconMark = passed ? "✅" : (request ? "📩" : "📢");
      const sub = passed
        ? "Доступ открыт"
        : request
          ? (ch.requested ? "Заявка отмечена — доступ открыт" : "Подай заявку — доступ откроется сразу")
          : "Подпишись на канал";
      const action = !passed && request
        ? `<button class="btn btn--soft btn--sm btn--block" data-action="gate-request" data-id="${ch.id}" ${ch.requested ? "disabled" : ""}>${ch.requested ? "Заявка отмечена ✓" : "Я подал(а) заявку"}</button>`
        : "";
      return `
        <div class="gate-channel ${request ? "is-request" : ""}" style="${passed ? "border-color:rgba(52,211,153,.2)" : ""}">
          <div class="gate-channel__icon">${iconMark}</div>
          <div class="gate-channel__body">
            <div class="gate-channel__title">${esc(ch.title)}</div>
            <div class="gate-channel__sub">${esc(sub)}</div>
          </div>
          ${passed ? `<span class="success-text">${icon("check")}</span>` : `<button class="btn btn--sm btn--ghost" data-link="${esc(ch.url)}">Открыть</button>`}
        </div>
        ${action}`;
    }).join("");
    const error = state.gate.message
      ? `<div class="gate__error">${esc(state.gate.message)}</div>`
      : "";
    screen.innerHTML = `
      <div class="gate__inner">
        <div class="gate__lock">🔒</div>
        <div class="eyebrow">LUMENIX · доступ</div>
        <h1>Остался один шаг<br>до твоей орбиты</h1>
        <p class="gate__lead">Подпишись на обязательные каналы — и откроются игры, задания, бонусы и вывод звёзд. Это займёт меньше минуты.</p>
        <div class="gate__list">${rows || `<div class="task-empty">Список каналов пуст. Нажми «Проверить доступ».</div>`}</div>
        ${error}
        <div class="gate__actions">
          <button class="btn btn--primary btn--lg btn--block" data-action="gate-check">${icon("refresh")} Проверить доступ</button>
          <div class="gate__note">После подписки нажми «Проверить доступ» — сервер проверит всё автоматически.</div>
        </div>
      </div>`;
    screen.classList.remove("hidden");
  }

  function showOnboarding() {
    hideLaunchScreens();
    const screen = $("#onboardingScreen");
    if (!screen) return;
    const user = state.user || {};
    const avatars = state.app.avatars?.length ? state.app.avatars : Object.keys(AVATAR_EMOJI);
    const selected = state.onboardingAvatar || user.avatar || "fox";
    const name = user.display_name || user.first_name || "";
    const choices = avatars.map((key) => `
      <button class="avatar-choice ${key === selected ? "is-selected" : ""}" data-avatar="${esc(key)}" aria-label="Аватар ${esc(key)}">
        ${AVATAR_EMOJI[key] || "✦"}
      </button>`).join("");
    screen.innerHTML = `
      <div class="onboarding__inner">
        <div class="onboarding__brand"><span class="brand__mark">✦</span> LUMENIX</div>
        <div class="eyebrow">Первый запуск</div>
        <h1>Создай свой<br><span class="grad">звёздный ник</span></h1>
        <p class="onboarding__lead">Так тебя увидят в таблице лидеров и рефералах. Можно использовать любые языки и эмодзи-аватары.</p>
        <div class="field-label"><span>Твой ник</span><span class="counter" id="nameCounter">0 / 20</span></div>
        <input class="text-input" id="onboardName" maxlength="20" autocomplete="off" spellcheck="false"
          value="${esc(name)}" placeholder="Например, Нова">
        <div class="field-label"><span>Аватар</span><span class="counter">12 образов</span></div>
        <div class="avatar-picker" id="avatarPicker">${choices}</div>
        <div class="onboarding__footer">
          <button class="btn btn--primary btn--lg btn--block" data-action="onboarding-submit" id="onboardSubmit">Войти в LUMENIX ${icon("arrow")}</button>
          <div class="onboarding__note">${icon("lock")} Ник можно изменить позже в профиле · никаких паролей</div>
          <div class="gate__error hidden" id="onboardError"></div>
        </div>
      </div>`;
    screen.classList.remove("hidden");
    const input = $("#onboardName");
    const counter = $("#nameCounter");
    const updateCounter = () => { if (counter && input) counter.textContent = `${input.value.trim().length} / 20`; };
    updateCounter();
    input?.addEventListener("input", () => {
      updateCounter();
      $("#onboardError")?.classList.add("hidden");
    });
    input?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") submitOnboarding();
    });
    $$("#avatarPicker .avatar-choice").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.onboardingAvatar = btn.dataset.avatar;
        $$("#avatarPicker .avatar-choice").forEach((b) => b.classList.toggle("is-selected", b === btn));
        haptic();
      });
    });
    setTimeout(() => { try { input?.focus(); } catch (_) { /* ignore */ } }, 350);
  }

  async function submitOnboarding() {
    const input = $("#onboardName");
    const button = $("#onboardSubmit");
    const error = $("#onboardError");
    const name = (input?.value || "").trim().replace(/\s+/g, " ");
    const showError = (text) => {
      if (!error) return;
      error.textContent = text;
      error.classList.remove("hidden");
    };
    error?.classList.add("hidden");
    if (name.length < 2) return showError("Ник должен быть от 2 до 20 символов");
    if (!/^[\p{L}\p{N}._\- ]{2,20}$/u.test(name)) return showError("Можно буквы, цифры, пробел, точку, дефис и _");
    if (!/\p{L}/u.test(name)) return showError("В нике должна быть хотя бы одна буква");
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Создаём профиль…`;
    }
    try {
      const data = await api("/onboarding", {
        method: "POST",
        body: { display_name: name, avatar: state.onboardingAvatar || "fox" },
      });
      state.user = data.user;
      state.home = data.home;
      state.core = data.home?.core || null;
      state.app = data.app || state.app;
      state.cached.home = true;
      syncCoreReady();
      haptic("success");
      enterMain();
    } catch (err) {
      showError(err.message);
      if (button) {
        button.disabled = false;
        button.innerHTML = `Войти в LUMENIX ${icon("arrow")}`;
      }
    }
  }

  function enterMain() {
    hideLaunchScreens();
    $("#mainApp")?.classList.remove("hidden");
    updateTopAvatar();
    if (!state.home) {
      loadHome({ silent: true }).finally(() => switchScreen(state.currentScreen, { force: true }));
    } else {
      state.games = state.home.games || state.games;
      state.user = state.home.user || state.user;
      state.core = state.home.core || state.core;
      syncCoreReady();
      switchScreen(state.currentScreen, { force: true });
    }
  }

  function updateTopAvatar() {
    const el = $("#topAvatar");
    if (!el || !state.user) return;
    el.dataset.a = state.user.avatar || "fox";
    el.textContent = AVATAR_EMOJI[state.user.avatar] || "🦊";
    el.setAttribute("aria-label", `Профиль ${state.user.name || ""}`);
  }

  async function boot() {
    try {
      const data = await api("/bootstrap", { silent: true });
      state.app = data.app || {};
      state.user = data.user || null;
      state.gate = data.gate || null;
      state.home = data.home || null;
      state.core = data.home?.core || null;
      state.games = data.home?.games || [];
      state.cached.home = Boolean(data.home);
      syncCoreReady();
      state.cached.tasks = false;
      state.cached.friends = false;
      state.cached.profile = false;
      if (data.maintenance) {
        showFatal("Технический перерыв", data.maintenance_text || "Скоро вернёмся. Загляни чуть позже ✨");
        return;
      }
      if (!data.gate?.ok) {
        showGate(data.gate || { ok: false, channels: [] });
        return;
      }
      if (!data.user?.onboarded) {
        state.onboardingAvatar = data.user?.avatar || "fox";
        showOnboarding();
        return;
      }
      enterMain();
    } catch (err) {
      if (err.code === "banned") {
        showFatal("Доступ закрыт", err.message);
        return;
      }
      if (err.code === "telegram_required") {
        showFatal("Открой через Telegram", "Это Mini App внутри Telegram. Запусти бота и нажми «Открыть LUMENIX».");
        return;
      }
      showFatal("Не удалось загрузиться", err.message || "Проверь соединение и попробуй ещё раз.");
    } finally {
      $("#bootScreen")?.classList.add("hidden");
    }
  }

  /* ------------------------------ navigation ------------------------------ */
  const SCREEN_LOADERS = {
    games: loadGames,
    tasks: loadTasks,
    friends: loadFriends,
    profile: loadProfile,
  };
  const SCREEN_RENDERERS = {
    home: renderHome,
    games: renderGames,
    tasks: renderTasks,
    friends: renderFriends,
    profile: renderProfile,
  };

  function switchScreen(name, options = {}) {
    if (!SCREEN_RENDERERS[name]) name = "home";
    state.currentScreen = name;
    $$(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.nav === name));
    $$(".screen").forEach((screen) => screen.classList.toggle("is-active", screen.dataset.screen === name));
    if (options.force || !$(`[data-screen="${name}"]`)?.dataset.rendered) {
      SCREEN_RENDERERS[name]();
    }
    const loader = SCREEN_LOADERS[name];
    if (loader && (options.force || !state.cached[name])) {
      loader({ silent: true });
    }
    if (options.scroll !== false) {
      const scroller = $("#screens");
      if (scroller) scroller.scrollTop = 0;
    }
  }

  function renderCurrent() {
    const renderer = SCREEN_RENDERERS[state.currentScreen] || renderHome;
    renderer();
  }

  async function loadHome(options = {}) {
    try {
      const data = await api("/home", { silent: options.silent });
      state.home = data;
      state.user = data.user;
      state.app = data.app || state.app;
      state.games = data.games || state.games;
      state.core = data.core || state.core;
      syncCoreReady();
      state.cached.home = true;
      updateTopAvatar();
      renderHome();
      if (state.currentScreen === "games") renderGames();
      return data;
    } catch (err) {
      if (err.code === "access_required" && err.gate) showGate(err.gate);
      return null;
    }
  }

  async function loadGames(options = {}) {
    try {
      const data = await api("/games", { silent: options.silent });
      state.games = data.games || state.games;
      state.user = data.user || state.user;
      state.cached.games = true;
      if (state.currentScreen === "games") renderGames();
      if (state.currentScreen === "home") renderHome();
    } catch (err) {
      if (err.code === "access_required" && err.gate) showGate(err.gate);
    }
  }

  async function refreshAfterEarn() {
    state.cached.tasks = false;
    state.cached.profile = false;
    state.cached.friends = false;
    await loadHome({ silent: true });
    renderCurrent();
  }

  function navigate(name) {
    haptic();
    switchScreen(name);
  }

  /* ------------------------------ home ------------------------------ */
  function renderHome() {
    const screen = $("#homeScreen");
    if (!screen || !state.home) {
      if (screen && !state.home) {
        screen.innerHTML = `<div class="task-empty" style="margin-top:40px"><div class="task-empty__icon">✦</div>Загружаем твой космос…</div>`;
        screen.dataset.rendered = "1";
      }
      return;
    }
    const home = state.home;
    const user = home.user || state.user;
    if (!user) return;
    const core = state.core || home.core || null;
    if (core) syncCoreReady();
    const caps = user.caps || {};
    const capPct = clamp(Math.round(((user.direct_today || 0) / Math.max(1, caps.direct || 60)) * 100), 0, 100);
    const daily = user.daily_bonus || {};
    const streak = user.streak || 0;
    const games = state.games?.length ? state.games : (home.games || []);
    const tasks = home.tasks || [];
    const feed = home.feed || [];
    const greeting = greetingForNow();
    const availableTasks = tasks.filter((t) => t.status === "available").length;
    const readyGames = games.filter((g) => g.ready !== false).length;

    screen.innerHTML = `
      <section class="home-hero">
        <div class="home-hero__glow"></div>
        <span class="home-hero__constellation home-hero__constellation--a"></span>
        <span class="home-hero__constellation home-hero__constellation--b"></span>
        <div class="home-hero__top">
          <div>
            <div class="home-hero__eyebrow"><span class="live-dot"></span>${esc(greeting)} · LUMENIX LIVE</div>
            <h1 class="home-hero__title">${esc(firstName(user))},<br><span class="grad">твой космос ждёт</span></h1>
          </div>
          ${avatarHtml(user, "avatar avatar--hero")}
        </div>
        <div class="home-balance">
          <div class="home-balance__label">${icon("star")} Баланс звёзд</div>
          <div class="home-balance__amount"><span id="homeBalanceValue">${nfmt(user.stars)}</span><span class="home-balance__unit">⭐</span></div>
          <div class="home-balance__meta">
            ${rankBadge(user)}
            <span class="home-balance__place">#${nfmt(user.rank?.position || 0)} в галактике</span>
          </div>
        </div>
        <div class="home-meter">
          <div class="home-meter__head">
            <span>Дневной прогресс</span>
            <span><b id="homeEarnedToday">${nfmt(user.direct_today)}</b> / ${nfmt(caps.direct || 60)} ⭐</span>
          </div>
          <div class="home-meter__bar"><div class="home-meter__fill" id="homeCapFill" style="width:${capPct}%"></div></div>
        </div>
        <div class="home-hero__actions">
          <button class="btn btn--primary" data-action="nav-games">${icon("games")} Играть</button>
          <button class="btn btn--gold" data-action="open-daily">${icon("gift")} ${daily.claimed ? "Бонус получен" : `Бонус +${daily.reward || 0}`}</button>
        </div>
        <div class="home-hero__stats">
          <div><b>${nfmt(user.total_earned)}</b><span>всего ⭐</span></div>
          <div><b>${nfmt(streak)}</b><span>серия дней</span></div>
          <div><b>${nfmt(user.stats?.referrals || 0)}</b><span>друзей</span></div>
          <div><b>${nfmt(readyGames)}</b><span>игр готово</span></div>
        </div>
      </section>

      <div id="coreCardWrap">${coreCardHtml(core)}</div>

      <section class="section">
        <div class="section-head">
          <div class="section-title">${icon("bolt")} Игры <span class="count">${readyGames} готово</span></div>
          <button class="link-btn" data-action="nav-games">Все ${icon("chevron")}</button>
        </div>
        <div class="game-rail">${games.slice(0, 6).map(gameCardHtml).join("")}</div>
      </section>

      ${dailyCardHtml(user)}

      <section class="section">
        <div class="section-head">
          <div class="section-title">${icon("check")} Задания <span class="count">${availableTasks}</span></div>
          <button class="link-btn" data-action="nav-tasks">Все ${icon("chevron")}</button>
        </div>
        ${tasks.length ? tasks.slice(0, 3).map(taskRowHtml).join("") : `<div class="task-empty"><div class="task-empty__icon">🧩</div>Задания появятся совсем скоро</div>`}
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("history")} Последние операции</div></div>
        ${feed.length ? `<div class="feed-card">${feed.slice(0, 5).map(feedRowHtml).join("")}</div>` : `<div class="task-empty">Пока пусто — заработай первую звезду ✨</div>`}
      </section>

      <div class="notice">LUMENIX · ${esc(state.app.tagline || "Играй. Сияй. Выводи.")}</div>
    `;
    screen.dataset.rendered = "1";
    updateTopAvatar();
    startCooldownTicker();
    startCoreLive();
  }

  /* ------------------------------ LUMENIX CORE ------------------------------ */
  function coreCooldownLeft() {
    if (!state.coreReadyAt) return 0;
    return Math.max(0, Math.ceil((state.coreReadyAt - Date.now()) / 1000));
  }

  function syncCoreReady() {
    const left = Number(state.core?.pulse?.cooldown_left || 0);
    state.coreReadyAt = left > 0 ? Date.now() + left * 1000 : 0;
  }

  function coreCardHtml(core) {
    if (!core || core.enabled === false) return "";
    const pct = clamp(Number(core.percent || 0), 0, 100);
    const complete = Boolean(core.complete);
    const my = core.my || {};
    const pulse = core.pulse || {};
    const top = core.top || [];
    const milestones = core.milestones || [];
    const readyIn = coreCooldownLeft();
    const busy = state.coreBusy;
    const label = busy
      ? "Синхронизация…"
      : complete
        ? "Запустить новый цикл"
        : readyIn > 0
          ? `Импульс через ${fmtCd(readyIn)}`
          : "Синхронизировать ядро";
    const sub = complete
      ? "Цикл завершён — забери награды выше"
      : `+${pulse.energy || 7} энергии · шанс на крит ×2`;
    const disabled = busy || readyIn > 0;
    const topRows = top.map((row) => `
      <div class="core-top__row ${row.is_me ? "is-me" : ""}">
        <span class="core-top__place">${row.place}</span>
        <span class="core-top__avatar">${row.avatar || "✦"}</span>
        <span class="core-top__name">${esc(row.name)}${row.is_me ? " · ты" : ""}</span>
        <span class="core-top__energy">${nfmt(row.energy)} ⚡</span>
      </div>`).join("");
    return `
      <section class="core-card ${complete ? "is-complete" : ""}" id="coreCard">
        <div class="core-card__aurora"></div>
        <div class="core-card__head">
          <div class="core-card__brand">
            <span class="core-card__mark">⚛</span>
            <div>
              <div class="core-card__title">LUMENIX CORE</div>
              <div class="core-card__sub">Галактический реактор · цикл #${nfmt(core.cycle)}</div>
            </div>
          </div>
          <span class="core-live"><span class="live-dot"></span>LIVE</span>
        </div>

        <div class="core-body">
          <div class="core-orb ${complete ? "is-complete" : ""}" style="--p:${pct}%">
            <span class="core-orb__ring"></span>
            <span class="core-orb__ring core-orb__ring--2"></span>
            <span class="core-orb__core"></span>
            <span class="core-orb__spark core-orb__spark--1"></span>
            <span class="core-orb__spark core-orb__spark--2"></span>
            <span class="core-orb__spark core-orb__spark--3"></span>
            <div class="core-orb__value">
              <b>${Math.floor(pct)}<i>%</i></b>
              <small>${complete ? "заряжено" : "энергия"}</small>
            </div>
          </div>
          <div class="core-meta">
            <div class="core-meta__energy"><b>${nfmt(core.energy)}</b><span>/ ${nfmt(core.target)} ⚡</span></div>
            <div class="core-meta__row">${icon("users")} <span>${nfmt(core.participants)} в синхронизации</span></div>
            <div class="core-meta__row">${icon("star")} <span>${nfmt(core.total_energy)} энергии всего</span></div>
            <div class="core-mine">
              <span>Твой вклад</span>
              <b>${nfmt(my.energy || 0)} ⚡</b>
              ${my.rank ? `<em>#${my.rank}</em>` : ""}
            </div>
          </div>
        </div>

        <div class="core-progress"><div class="core-progress__fill" style="width:${pct}%"></div></div>

        <div class="core-milestones">
          ${milestones.map(coreMilestoneHtml).join("")}
        </div>

        <button class="core-pulse ${complete ? "is-charged" : ""} ${disabled ? "is-disabled" : ""}" data-action="core-pulse" data-core-pulse ${disabled ? "disabled" : ""}>
          <span class="core-pulse__icon">${complete ? "✦" : "⚡"}</span>
          <span class="core-pulse__body">
            <b data-core-pulse-label>${label}</b>
            <small data-core-pulse-sub>${sub}</small>
          </span>
          <span class="core-pulse__reward">+1–${pulse.reward || 2} ⭐</span>
        </button>

        ${top.length ? `
          <div class="core-top">
            <div class="core-top__head"><span>Топ синхронизаторов</span><span>цикл #${nfmt(core.cycle)}</span></div>
            ${topRows}
          </div>` : `
          <div class="core-empty">${icon("spark")} Стань первым, кто разбудит ядро этой галактики.</div>`}

        ${core.last_winner ? `
          <div class="core-winner">
            <span class="core-winner__crown">♛</span>
            <div><b>${esc(core.last_winner.name)}</b><span>победитель цикла #${nfmt(core.last_winner.cycle)} · ${nfmt(core.last_winner.energy)} ⚡</span></div>
          </div>` : ""}
      </section>`;
  }

  function coreMilestoneHtml(m) {
    const claimed = Boolean(m.claimed);
    const claimable = Boolean(m.claimable);
    const reached = Boolean(m.reached);
    const cls = claimed ? "is-claimed" : claimable ? "is-ready" : reached ? "is-reached" : "is-locked";
    const note = claimed ? "получено" : claimable ? `+${m.reward} ⭐` : reached ? "нужен вклад" : `+${m.reward} ⭐`;
    return `
      <button class="core-ms ${cls}" ${claimable ? `data-action="core-claim" data-milestone="${m.percent}"` : "disabled"}>
        <span class="core-ms__pct">${m.percent}%</span>
        <span class="core-ms__note">${note}</span>
      </button>`;
  }

  let coreClock = null;
  let corePoll = null;

  function startCoreLive() {
    if (!coreClock) coreClock = setInterval(updateCoreCooldown, 1000);
    if (!corePoll) corePoll = setInterval(pollCoreState, 15000);
    updateCoreCooldown();
  }

  function updateCoreCooldown() {
    const btn = $("[data-core-pulse]");
    if (!btn) return;
    const left = coreCooldownLeft();
    const label = $("[data-core-pulse-label]", btn);
    const sub = $("[data-core-pulse-sub]", btn);
    const complete = Boolean(state.core?.complete);
    if (state.coreBusy) {
      if (label) label.textContent = "Синхронизация…";
      btn.disabled = true;
      return;
    }
    if (label) {
      label.textContent = complete
        ? "Запустить новый цикл"
        : left > 0
          ? `Импульс через ${fmtCd(left)}`
          : "Синхронизировать ядро";
    }
    if (sub) {
      sub.textContent = complete
        ? "Цикл завершён — забери награды выше"
        : `+${state.core?.pulse?.energy || 7} энергии · шанс на крит ×2`;
    }
    btn.disabled = left > 0;
    btn.classList.toggle("is-disabled", left > 0);
  }

  function refreshCoreCard() {
    const wrap = $("#coreCardWrap");
    if (!wrap) return;
    wrap.innerHTML = coreCardHtml(state.core);
    updateCoreCooldown();
  }

  async function pollCoreState() {
    if (document.hidden || state.currentScreen !== "home" || state.coreBusy) return;
    try {
      const data = await api("/core", { silent: true });
      if (!data?.core) return;
      state.core = data.core;
      if (data.user) state.user = data.user;
      syncCoreReady();
      refreshCoreCard();
    } catch (_) { /* silent live refresh */ }
  }

  async function pulseCore(button) {
    if (state.coreBusy || coreCooldownLeft() > 0) return;
    state.coreBusy = true;
    if (button) {
      button.disabled = true;
      button.classList.add("is-firing");
    }
    updateCoreCooldown();
    try {
      const data = await api("/core/pulse", { method: "POST" });
      state.core = data.core;
      state.user = data.user || state.user;
      if (state.home) {
        state.home.core = data.core;
        if (data.user) state.home.user = data.user;
      }
      syncCoreReady();
      updateTopAvatar();
      haptic(data.crit ? "success" : "medium");
      if (data.crit) confetti(36);
      const message = data.reward > 0
        ? `${data.crit ? "Критический импульс! " : ""}+${data.reward} ⭐ · +${data.energy_added} ⚡`
        : "Импульс отправлен · дневной лимит достигнут";
      toast(message, data.crit ? "success" : "gold");
      renderHome();
      const card = $("#coreCard");
      if (card) {
        requestAnimationFrame(() => card.classList.add("is-burst"));
        setTimeout(() => card?.classList.remove("is-burst"), 900);
      }
    } catch (err) {
      const extra = err.data || {};
      if (extra.cooldown_left != null && state.core?.pulse) {
        state.core.pulse.cooldown_left = Number(extra.cooldown_left) || 0;
        syncCoreReady();
      }
      toast(err.message, "error");
      refreshCoreCard();
    } finally {
      state.coreBusy = false;
      updateCoreCooldown();
    }
  }

  async function claimCore(milestone, button) {
    if (state.coreBusy) return;
    state.coreBusy = true;
    if (button) {
      button.disabled = true;
      button.classList.add("is-loading");
    }
    try {
      const data = await api("/core/claim", { method: "POST", body: { milestone: Number(milestone) } });
      state.core = data.core;
      state.user = data.user || state.user;
      if (state.home) {
        state.home.core = data.core;
        if (data.user) state.home.user = data.user;
      }
      syncCoreReady();
      updateTopAvatar();
      haptic("success");
      confetti(46);
      toast(`+${data.reward} ⭐ · награда ${milestone}% ядра`, "gold");
      renderHome();
      const card = $("#coreCard");
      if (card) {
        requestAnimationFrame(() => card.classList.add("is-burst"));
        setTimeout(() => card?.classList.remove("is-burst"), 900);
      }
    } catch (err) {
      if (["core_claimed", "daily_limit", "core_not_eligible"].includes(err.code)) {
        await pollCoreState();
      }
      toast(err.message, "error");
      refreshCoreCard();
    } finally {
      state.coreBusy = false;
      updateCoreCooldown();
    }
  }

  function firstName(user) {
    const raw = String(user?.display_name || user?.first_name || "Гость").trim();
    return raw.split(/\s+/)[0] || "Гость";
  }
  function greetingForNow() {
    const hour = new Date().getHours();
    if (hour < 5) return "Доброй ночи";
    if (hour < 12) return "Доброе утро";
    if (hour < 18) return "Добрый день";
    return "Добрый вечер";
  }

  function gameCardHtml(game) {
    const ready = game.ready !== false && cooldownLeft(game) <= 0;
    const cd = ready ? "готово" : fmtCd(cooldownLeft(game));
    return `
      <button class="game-card" data-action="play-game" data-game="${esc(game.key)}" data-accent="${esc(game.accent || "violet")}">
        <div class="game-card__top">
          <span class="game-icon">${icon(game.icon || "spark")}</span>
          <span class="game-card__cd ${ready ? "is-ready" : ""}" data-cd-for="${esc(game.key)}">${cd}</span>
        </div>
        <div class="game-card__title">${esc(game.title)}</div>
        <div class="game-card__sub">${esc(game.subtitle || "")}</div>
        <div class="game-card__play">${ready ? "Играть" : "Кулдаун"} ${icon(ready ? "arrow" : "clock")}</div>
      </button>`;
  }

  function cooldownLeft(game) {
    if (!game) return 0;
    const until = state.cooldowns[game.key];
    if (until) return Math.max(0, Math.ceil((until - Date.now()) / 1000));
    return Math.max(0, Number(game.cooldown_left || 0));
  }

  let cooldownTimer = null;
  function startCooldownTicker() {
    if (cooldownTimer) return;
    cooldownTimer = setInterval(() => {
      $$("[data-cd-for]").forEach((el) => {
        const key = el.dataset.cdFor;
        const game = state.games.find((g) => g.key === key);
        if (!game) return;
        const left = cooldownLeft(game);
        el.textContent = left > 0 ? fmtCd(left) : "готово";
        el.classList.toggle("is-ready", left <= 0);
        const card = el.closest(".game-card");
        const play = card?.querySelector(".game-card__play");
        if (play) play.innerHTML = `${left > 0 ? "Кулдаун" : "Играть"} ${icon(left > 0 ? "clock" : "arrow")}`;
      });
      $$("[data-game-cd]").forEach((el) => {
        const key = el.dataset.gameCd;
        const game = state.games.find((g) => g.key === key);
        if (!game) return;
        const left = cooldownLeft(game);
        el.textContent = left > 0 ? `через ${fmtCd(left)}` : "готово к запуску";
      });
    }, 1000);
  }

  function dailyCardHtml(user) {
    const daily = user.daily_bonus || {};
    const rewards = daily.rewards || state.app.daily_rewards || [3, 5, 7, 9, 12, 15, 20];
    const claimed = Boolean(daily.claimed);
    const currentIndex = claimed ? Math.max(0, (user.streak || 1) - 1) : Math.max(0, (daily.next_streak || 1) - 1);
    const dots = rewards.slice(0, 7).map((value, index) => {
      const done = index < (claimed ? (user.streak || 0) : Math.max(0, (daily.next_streak || 1) - 1));
      const isToday = index === currentIndex;
      return `<div class="day-dot ${done ? "is-done" : ""} ${isToday && !claimed ? "is-today" : ""}">
        <div class="day-dot__n">Д${index + 1}</div><div class="day-dot__v">${value}</div></div>`;
    }).join("");
    return `
      <section class="section">
        <div class="section-head"><div class="section-title">${icon("gift")} Бонус дня</div><span class="streak-pill">серия ${nfmt(user.streak)} дн.</span></div>
        <div class="daily-card">
          <div class="daily-card__top">
            <div class="daily-card__title">${claimed ? "Сегодняшний свет получен" : `Забери +${daily.reward || 0} ⭐`}</div>
            <span class="badge-soft">${claimed ? "возвращайся завтра" : "доступно сейчас"}</span>
          </div>
          <div class="streak-days">${dots}</div>
          <div class="daily-card__bottom">
            <div class="daily-card__hint">${claimed ? `Следующая награда: +${nextDailyReward(user)} ⭐` : "Не пропускай дни — серия усиливает награду"}</div>
            <button class="btn btn--sm ${claimed ? "btn--ghost" : "btn--gold"}" data-action="open-daily" ${claimed ? "disabled" : ""}>
              ${claimed ? "Получено" : "Забрать"}
            </button>
          </div>
        </div>
      </section>`;
  }

  function nextDailyReward(user) {
    const daily = user.daily_bonus || {};
    const rewards = daily.rewards || [];
    if (!rewards.length) return 0;
    const idx = Math.min(rewards.length - 1, Math.max(0, (user.streak || 0)));
    return rewards[idx];
  }

  function taskRowHtml(task) {
    const status = task.status || "available";
    const reward = status === "approved" ? (task.reward_paid || task.reward || 0) : (task.reward || 0);
    return `
      <button class="task-row" data-action="open-task" data-task="${task.id}">
        <span class="task-row__icon">${KIND_EMOJI[task.kind] || "🧩"}</span>
        <span class="task-row__body">
          <span class="task-row__title">${esc(task.title)}</span>
          <span class="task-row__sub">${KIND_LABEL[task.kind] || "Задание"} · ${status === "approved" ? "выполнено" : status === "pending" ? "на проверке" : status === "rejected" ? "отклонено" : task.verify_mode === "auto" ? "автопроверка" : "ручная проверка"}</span>
        </span>
        <span class="reward-pill">${status === "approved" ? "+" : ""}${nfmt(reward)} ⭐</span>
      </button>`;
  }

  function feedRowHtml(item) {
    const amount = Number(item.amount || 0);
    const cls = item.status === "pending" ? "pending" : amount >= 0 ? "plus" : "minus";
    const sign = amount > 0 ? "+" : "";
    return `
      <div class="feed-row">
        <span class="feed-icon">${TX_EMOJI[item.kind] || "✦"}</span>
        <div class="feed-body">
          <div class="feed-title">${esc(item.title || FEED_TITLES[item.kind] || "Операция")}</div>
          <div class="feed-date">${fmtAgo(item.created_at)}${item.status === "pending" ? " · в обработке" : ""}</div>
        </div>
        <div class="feed-amount ${cls}">${sign}${nfmt(amount)} ⭐</div>
      </div>`;
  }

  /* ------------------------------ games screen ------------------------------ */
  function renderGames() {
    const screen = $("#gamesScreen");
    if (!screen) return;
    const games = state.games?.length ? state.games : (state.app.games || []);
    const caps = state.user?.caps || {};
    screen.innerHTML = `
      <div class="screen-head">
        <div>
          <div class="eyebrow">Игровая зона</div>
          <h1 class="h1">Игры</h1>
          <p>Каждая игра — честный шанс на звёзды. Кулдаун проверяется сервером.</p>
        </div>
      </div>
      <div class="economy-note">
        <span class="economy-note__icon">⚡</span>
        <div>Игры и задания дают до <b>${nfmt(caps.direct || 60)} ⭐</b> в день. Рефералы — ещё до <b>${nfmt(caps.referral || 90)} ⭐</b>. Общий потолок — <b>${nfmt(caps.absolute || 200)} ⭐</b> в день.</div>
      </div>
      <section class="section">
        <div class="games-grid">
          ${games.map((game) => {
            const left = cooldownLeft(game);
            return `
              <button class="game-card" data-action="play-game" data-game="${esc(game.key)}" data-accent="${esc(game.accent || "violet")}">
                <div class="game-card__top">
                  <span class="game-icon">${icon(game.icon || "spark")}</span>
                  <span class="game-card__cd ${left <= 0 ? "is-ready" : ""}">${left <= 0 ? "готово" : "кулдаун"}</span>
                </div>
                <div class="game-card__title">${esc(game.title)}</div>
                <div class="game-card__sub">${esc(game.subtitle || "")}</div>
                <div class="game-card__play" data-game-cd="${esc(game.key)}">${left <= 0 ? "готово к запуску" : `через ${fmtCd(left)}`}</div>
              </button>`;
          }).join("")}
        </div>
      </section>
      <section class="section">
        <div class="section-head"><div class="section-title">${icon("spark")} Как это работает</div></div>
        <div class="rule-card">
          <div class="rule-line"><span class="rule-line__icon">⏱</span><div><b>Кулдаун.</b> У каждой игры свой перерыв: «Импульс» — 15 секунд, остальные — от 5 до 15 минут.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🎲</span><div><b>Честный рандом.</b> Результат определяется на сервере, анимация только показывает его.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🛡</span><div><b>Лимиты.</b> Награда может быть урезана, если достигнут дневной потолок.</div></div>
          <div class="rule-line"><span class="rule-line__icon">⭐</span><div><b>Баланс.</b> Звёзды зачисляются сразу и видны на главной.</div></div>
        </div>
      </section>`;
    screen.dataset.rendered = "1";
    startCooldownTicker();
  }

  function currentGame(key) {
    return state.games.find((g) => g.key === key)
      || (state.home?.games || []).find((g) => g.key === key)
      || (state.app.games || []).find((g) => g.key === key)
      || null;
  }

  async function openGame(key) {
    const game = currentGame(key);
    if (!game) return;
    const left = cooldownLeft(game);
    if (left > 0) {
      haptic("error");
      toast(`${game.title}: доступно через ${fmtCd(left)}`, "error");
      return;
    }
    const ordered = ["tap", "wheel", "dice", "scratch", "chest", "orbit"];
    const modal = openModal({
      kicker: "Игра",
      title: esc(game.title),
      sub: esc(game.subtitle || ""),
      className: "modal--game",
      body: `<div class="game-stage" id="gameStage"></div>`,
      footer: `<div id="gameFooter"></div>`,
      onClose: () => modal._cleanup?.(),
    });
    const stage = $("#gameStage", modal);
    const footer = $("#gameFooter", modal);
    modal._cleanup = null;
    haptic("medium");
    if (!ordered.includes(key)) {
      stage.innerHTML = `<div class="task-empty">Игра в разработке</div>`;
      return;
    }
    try {
      if (key === "tap") await runTapGame(key, stage, footer, modal);
      else if (key === "wheel") await runWheelGame(key, stage, footer, modal);
      else if (key === "dice") await runDiceGame(key, stage, footer, modal);
      else if (key === "scratch") await runScratchGame(key, stage, footer, modal);
      else if (key === "chest") await runChestGame(key, stage, footer, modal);
      else if (key === "orbit") await runOrbitGame(key, stage, footer, modal);
    } catch (err) {
      handleGameError(err, stage, footer, key);
    }
  }

  function submitPlay(key, score = 0) {
    return api(`/games/${key}/play`, { method: "POST", body: { score } });
  }

  function applyCooldown(key, result) {
    const seconds = Number(result.cooldown_left ?? result.cooldown_seconds ?? 0);
    const until = Date.now() + seconds * 1000;
    state.cooldowns[key] = until;
    const seen = new Set();
    [...(state.games || []), ...(state.home?.games || [])].forEach((game) => {
      if (game.key !== key || seen.has(game)) return;
      seen.add(game);
      game.cooldown_left = seconds;
      game.ready = seconds <= 0;
      game.plays = Number(game.plays || 0) + 1;
    });
  }

  function handleGameError(err, stage, footer, key) {
    const seconds = Number(err?.data?.cooldown_left || 0);
    if (seconds > 0) state.cooldowns[key] = Date.now() + seconds * 1000;
    stage.innerHTML = `
      <div class="game-status">
        <div style="font-size:40px;margin-bottom:8px">🛰</div>
        <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:5px">${esc(err.message || "Не получилось")}</div>
        ${seconds > 0 ? `<div>Следующая попытка через <b class="gold-text">${fmtCd(seconds)}</b></div>` : ""}
      </div>`;
    footer.innerHTML = `<button class="btn btn--ghost btn--block" data-action="close-modal">Понятно</button>`;
    if (err.code === "daily_limit") refreshAfterEarn();
  }

  function resultFooter(seconds) {
    return `
      <button class="btn btn--primary btn--block" data-action="close-modal">Продолжить</button>
      <div class="game-cooldown" style="margin-top:9px">Следующая попытка через ${fmtCd(seconds)}</div>`;
  }

  function finishGame(key, result, stage, footer, options = {}) {
    const reward = Number(result.reward || 0);
    const nominal = Number(result.nominal ?? reward);
    const seconds = Number(result.cooldown_left ?? result.cooldown_seconds ?? 0);
    applyCooldown(key, result);
    if (reward > 0) { haptic("success"); confetti(reward >= 10 ? 100 : 60); }
    const capped = Boolean(result.capped) || nominal > reward;
    const game = currentGame(key);
    stage.innerHTML = `
      <div class="game-stage">
        <div style="font-size:44px;margin-bottom:6px;filter:drop-shadow(0 0 24px rgba(251,191,36,.45))">${options.emoji || "⭐"}</div>
        <div class="game-reward reward-burst">+${nfmt(reward)}<small> ⭐</small></div>
        <div class="game-status" style="margin-top:10px">
          ${esc(options.message || "Награда зачислена на баланс")}${options.detail ? `<br>${options.detail}` : ""}
        </div>
        ${capped ? `<div class="economy-note" style="max-width:310px;margin-top:14px"><span class="economy-note__icon">🛡</span><div>Дневной лимит: начислено <b>${nfmt(reward)}</b> из <b>${nfmt(nominal)}</b> ⭐.</div></div>` : ""}
        <div class="game-meta-row" style="margin-top:14px">
          <span class="chip chip--violet">${esc(game?.title || "Игра")}</span>
          <span class="chip">${fmtCd(seconds)} до новой попытки</span>
        </div>
      </div>`;
    footer.innerHTML = resultFooter(seconds);
    refreshAfterEarn();
  }

  /* ------------------------------ tap ------------------------------ */
  function runTapGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="tap-stage">
        <div class="tap-wrap">
          <div class="tap-ring"></div>
          <div class="tap-ring tap-ring--2"></div>
          <div class="tap-ring tap-ring--3"></div>
          <div class="tap-orbit"></div>
          <button class="tap-core" id="tapCore" aria-label="Тапнуть по ядру">
            <span class="tap-core__star">✦</span>
          </button>
          <div class="tap-particles" id="tapParticles"></div>
        </div>
        <div class="tap-energy">
          <div class="energy-row"><span>Импульс</span><span id="tapLabel">готов к запуску</span></div>
          <div class="energy-bar"><div id="tapEnergy" style="width:100%"></div></div>
        </div>
        <div class="game-hint">Один тап запускает импульс. Кулдаун — 15 секунд, награда — от 1 до 3 ⭐.</div>
      </div>`;
    footer.innerHTML = "";
    const core = $("#tapCore", stage);
    const particles = $("#tapParticles", stage);
    const label = $("#tapLabel", stage);
    const energy = $("#tapEnergy", stage);
    let busy = false;
    const burst = (event) => {
      const stars = ["✦", "⭐", "✧", "💫"];
      const rect = core.getBoundingClientRect();
      const x = event?.clientX ?? (rect.left + rect.width / 2);
      const y = event?.clientY ?? (rect.top + rect.height / 2);
      for (let i = 0; i < 9; i += 1) {
        const p = document.createElement("span");
        p.className = "tap-particle";
        p.textContent = stars[i % stars.length];
        const angle = Math.random() * Math.PI * 2;
        const dist = 45 + Math.random() * 90;
        p.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
        p.style.setProperty("--y", `${Math.sin(angle) * dist}px`);
        p.style.setProperty("--r", `${(Math.random() - 0.5) * 180}deg`);
        p.style.left = `${x - rect.left}px`;
        p.style.top = `${y - rect.top}px`;
        particles.appendChild(p);
        setTimeout(() => p.remove(), 900);
      }
    };
    core.addEventListener("pointerdown", async (event) => {
      if (busy) return;
      busy = true;
      burst(event);
      haptic("medium");
      core.style.animationPlayState = "paused";
      label.textContent = "заряжаем…";
      energy.style.width = "30%";
      try {
        const result = await submitPlay(key);
        label.textContent = `+${result.reward} ⭐`;
        energy.style.width = "100%";
        setTimeout(() => finishGame(key, result, stage, footer, { emoji: "⚡", message: "Импульс стабилен. Звёзды у тебя!", detail: `Комбо x${result.visual?.combo || 2}` }), 420);
      } catch (err) {
        busy = false;
        core.style.animationPlayState = "";
        energy.style.width = "100%";
        label.textContent = "готов к запуску";
        handleGameError(err, stage, footer, key);
      }
    });
    modal._cleanup = () => { busy = true; };
  }

  /* ------------------------------ wheel ------------------------------ */
  function runWheelGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="wheel-stage">
        <div class="wheel-wrap">
          <div class="wheel-pointer"></div>
          <div class="wheel" id="wheelEl"></div>
          <div class="wheel-hub"></div>
          <div class="wheel-glint"></div>
        </div>
        <div class="game-status" id="wheelStatus">Крути колесо — приз определит сервер.</div>
        <div class="game-meta-row"><span class="chip chip--violet">до 20 ⭐</span><span class="chip">кулдаун 5 мин</span></div>
      </div>`;
    footer.innerHTML = `<button class="btn btn--primary btn--lg btn--block" id="wheelSpin">${icon("wheel")} Крутить колесо</button>`;
    const wheel = $("#wheelEl", stage);
    const status = $("#wheelStatus", stage);
    const button = $("#wheelSpin", footer);
    let busy = false;
    const paint = (items) => {
      const count = Math.max(1, items.length);
      const step = 100 / count;
      wheel.style.background = `conic-gradient(from 0deg, ${items.map((s, i) => {
        const color = TONES[s.tone] || TONES.violet;
        return `${color} ${i * step}% ${(i + 1) * step}%`;
      }).join(", ")})`;
      $$(".wheel-label", wheel).forEach((el) => el.remove());
      requestAnimationFrame(() => {
        const radius = Math.max(72, wheel.clientWidth * 0.335);
        items.forEach((s, i) => {
          const angle = i * (360 / count) + (360 / count) / 2;
          const label = document.createElement("span");
          label.className = "wheel-label";
          label.textContent = `${s.label} ⭐`;
          label.style.left = "50%";
          label.style.top = "50%";
          label.style.transform = `translate(-50%,-50%) rotate(${angle}deg) translateY(-${radius}px) rotate(${-angle}deg)`;
          wheel.appendChild(label);
        });
      });
    };
    paint([{ label: "?", tone: "violet" }, { label: "?", tone: "cyan" }, { label: "?", tone: "pink" }, { label: "?", tone: "amber" }, { label: "?", tone: "lime" }, { label: "?", tone: "blue" }, { label: "?", tone: "gold" }]);
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Крутим…`;
      status.textContent = "Колесо набирает скорость…";
      haptic("medium");
      try {
        const result = await submitPlay(key);
        const segments = result.visual?.segments || [];
        paint(segments);
        const count = Math.max(1, segments.length);
        const winIndex = Number(result.visual?.win_index || 0);
        const center = winIndex * (360 / count) + (360 / count) / 2;
        const turns = 360 * 6 + (360 - center);
        wheel.style.transition = "none";
        wheel.style.transform = "rotate(0deg)";
        void wheel.offsetWidth;
        wheel.style.transition = "transform 4.6s cubic-bezier(.1,.72,.08,1)";
        wheel.style.transform = `rotate(${turns}deg)`;
        status.textContent = "Почти…";
        setTimeout(() => {
          status.textContent = `Выпало ${segments[winIndex]?.label || result.nominal} ⭐`;
          finishGame(key, result, stage, footer, { emoji: "🎡", message: "Колесо созвездий остановилось", detail: `Сектор ${segments[winIndex]?.label || result.nominal} ⭐` });
        }, 4800);
      } catch (err) {
        busy = false;
        button.disabled = false;
        button.innerHTML = `${icon("wheel")} Крутить колесо`;
        handleGameError(err, stage, footer, key);
      }
    });
    modal._cleanup = () => { busy = true; };
  }

  /* ------------------------------ dice ------------------------------ */
  const DICE_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function diceFaceHtml(n, cls) {
    const pips = DICE_PIPS[n] || [];
    return `<div class="dice-face dice-face--${cls}">${Array.from({ length: 9 }, (_, i) =>
      `<span class="pip" style="visibility:${pips.includes(i) ? "visible" : "hidden"}"></span>`).join("")}</div>`;
  }
  const DICE_FINAL = { 1: "rotateX(720deg) rotateY(720deg)", 2: "rotateX(630deg) rotateY(720deg)", 3: "rotateX(720deg) rotateY(630deg)", 4: "rotateX(720deg) rotateY(810deg)", 5: "rotateX(810deg) rotateY(720deg)", 6: "rotateX(720deg) rotateY(900deg)" };
  function runDiceGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="dice-stage">
        <div class="dice-scene">
          <div class="dice-glow"></div>
          <div class="dice-cube" id="diceCube">
            ${diceFaceHtml(1, "front")}${diceFaceHtml(6, "back")}${diceFaceHtml(3, "right")}
            ${diceFaceHtml(4, "left")}${diceFaceHtml(2, "top")}${diceFaceHtml(5, "bottom")}
          </div>
        </div>
        <div class="dice-result" id="diceResult">Брось кубик — удача любит смелых.</div>
        <div class="game-meta-row"><span class="chip chip--amber">до 7 ⭐</span><span class="chip">кулдаун 5 мин</span></div>
      </div>`;
    footer.innerHTML = `<button class="btn btn--primary btn--lg btn--block" id="diceRoll">${icon("dice")} Бросить кубик</button>`;
    const cube = $("#diceCube", stage);
    const resultEl = $("#diceResult", stage);
    const button = $("#diceRoll", footer);
    let busy = false;
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Кубик летит…`;
      cube.classList.add("is-rolling");
      haptic("medium");
      try {
        const result = await submitPlay(key);
        const roll = clamp(Number(result.visual?.roll || 1), 1, 6);
        cube.classList.remove("is-rolling");
        cube.style.transform = "rotateX(0deg) rotateY(0deg)";
        void cube.offsetWidth;
        cube.style.transform = DICE_FINAL[roll] || DICE_FINAL[1];
        resultEl.innerHTML = `Выпало <b class="gold-text">${roll}</b> · награда <b class="gold-text">+${result.reward} ⭐</b>`;
        setTimeout(() => {
          finishGame(key, result, stage, footer, { emoji: "🎲", message: `Выпало ${roll}. Кубик щедрый!`, detail: roll === 6 ? "Максимальный бросок" : "" });
        }, 2550);
      } catch (err) {
        busy = false;
        cube.classList.remove("is-rolling");
        button.disabled = false;
        button.innerHTML = `${icon("dice")} Бросить кубик`;
        handleGameError(err, stage, footer, key);
      }
    });
    modal._cleanup = () => { busy = true; };
  }

  /* ------------------------------ scratch ------------------------------ */
  function runScratchGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="scratch-stage">
        <div class="game-status" id="scratchStatus">Сотри защитный слой. Три одинаковых в ряд — твоя награда.</div>
        <div class="scratch-grid" id="scratchGrid"></div>
        <div class="scratch-hint">Нажми на клетку, чтобы стереть слой</div>
      </div>`;
    footer.innerHTML = `<button class="btn btn--ghost btn--block" id="scratchReveal">Открыть все клетки</button>`;
    const gridEl = $("#scratchGrid", stage);
    const status = $("#scratchStatus", stage);
    const revealBtn = $("#scratchReveal", footer);
    let result = null, revealed = 0, winningRevealed = 0, finished = false, winningRow = -1;
    const check = () => {
      if (finished || !result) return;
      if (winningRevealed >= 3) {
        finished = true;
        status.innerHTML = `Ряд совпал! <b class="gold-text">+${result.reward} ⭐</b> уже на балансе`;
        setTimeout(() => {
          finishGame(key, result, stage, footer, { emoji: "🎟", message: "Три одинаковых — звёздный скретч!", detail: `Совпал ряд ${winningRow + 1}` });
        }, 800);
      } else if (revealed >= 8) {
        status.innerHTML = `Ряд не собрался, но награда уже зачислена: <b class="gold-text">+${result.reward} ⭐</b>`;
      }
    };
    const reveal = (cell, index) => {
      if (!result || cell.classList.contains("is-revealed")) return;
      cell.classList.add("is-revealed");
      const row = Math.floor(index / 3);
      revealed += 1;
      haptic();
      if (row === winningRow) { winningRevealed += 1; cell.classList.add("is-win"); }
      check();
    };
    const revealAll = () => {
      if (!result) return;
      $$(".scratch-cell", gridEl).forEach((cell) => {
        const idx = Number(cell.dataset.index);
        if (!cell.classList.contains("is-revealed")) {
          cell.classList.add("is-revealed");
          revealed += 1;
          if (Math.floor(idx / 3) === winningRow) { winningRevealed += 1; cell.classList.add("is-win"); }
        }
      });
      haptic("medium");
      check();
    };
    revealBtn.addEventListener("click", revealAll);
    (async () => {
      try {
        result = await submitPlay(key);
        const grid = result.visual?.grid || [];
        winningRow = Number(result.visual?.winning_row ?? -1);
        gridEl.innerHTML = grid.map((value, i) => `
          <div class="scratch-cell" data-index="${i}">
            <div class="scratch-cell__value">${value}<small>⭐</small></div>
            <div class="scratch-cell__cover">✦</div>
          </div>`).join("");
        $$(".scratch-cell", gridEl).forEach((cell) => cell.addEventListener("click", () => reveal(cell, Number(cell.dataset.index))));
        status.textContent = "Стирай клетки — награда ждёт.";
      } catch (err) {
        handleGameError(err, stage, footer, key);
      }
    })();
    modal._cleanup = () => { finished = true; };
  }

  /* ------------------------------ chest ------------------------------ */
  function runChestGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="chest-stage">
        <div class="chest-visual">
          <div class="chest-glow"></div>
          <div class="chest-box"><span class="chest-lock">🔒</span></div>
        </div>
        <div class="chest-reel"><div class="chest-track" id="chestTrack"></div></div>
        <div class="chest-result" id="chestResult">В сундуке — случайный приз. Открой и поймай редкий.</div>
      </div>`;
    footer.innerHTML = `<button class="btn btn--gold btn--lg btn--block chest-open" id="chestOpen">${icon("chest")} Открыть сундук</button>`;
    const track = $("#chestTrack", stage);
    const resultEl = $("#chestResult", stage);
    const button = $("#chestOpen", footer);
    let busy = false;
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Сундук открывается…`;
      resultEl.textContent = "Барабан крутится…";
      haptic("medium");
      try {
        const result = await submitPlay(key);
        const reel = result.visual?.reel || [];
        const winIndex = Number(result.visual?.win_index ?? Math.floor(reel.length / 2));
        const prize = result.visual?.prize || { emoji: "⭐", label: "?" };
        track.innerHTML = reel.map((item) => {
          const extra = item.rarity === "legend" ? "is-legend" : (item.rarity === "epic" ? "is-epic" : "");
          return `<div class="chest-item ${extra}">
            <span class="chest-item__emoji">${item.emoji || "✦"}</span>
            <span class="chest-item__label">${esc(item.label || "")}</span>
          </div>`;
        }).join("");
        const itemWidth = 82 + 8;
        const trackWrap = track.parentElement;
        const wrapWidth = trackWrap.clientWidth || 320;
        const target = Math.max(0, winIndex * itemWidth + itemWidth / 2 - wrapWidth / 2);
        track.style.transition = "none";
        track.style.transform = "translateX(0)";
        void track.offsetWidth;
        track.style.transition = "transform 4.4s cubic-bezier(.08,.72,.08,1)";
        track.style.transform = `translateX(-${target}px)`;
        resultEl.textContent = "Почти…";
        setTimeout(() => {
          resultEl.innerHTML = `В сундуке: <b>${esc(prize.label || `${result.nominal} ⭐`)}</b>`;
          finishGame(key, result, stage, footer, { emoji: prize.emoji || "🎁", message: "Лунный сундук открыт", detail: `Редкость: ${prize.rarity || "common"}` });
        }, 4600);
      } catch (err) {
        busy = false;
        button.disabled = false;
        button.innerHTML = `${icon("chest")} Открыть сундук`;
        handleGameError(err, stage, footer, key);
      }
    });
    modal._cleanup = () => { busy = true; };
  }

  /* ------------------------------ orbit rush ------------------------------ */
  function runOrbitGame(key, stage, footer, modal) {
    stage.innerHTML = `
      <div class="orbit-stage">
        <div class="orbit-hud">
          <div><div class="orbit-hud__label">Собрано звёзд</div><div class="orbit-hud__score" id="orbitScore">0</div></div>
          <div class="orbit-hud__time" id="orbitTime">12.0 с</div>
        </div>
        <div class="orbit-canvas-wrap">
          <canvas id="orbitCanvas"></canvas>
          <div class="orbit-overlay" id="orbitIntro">
            <div class="orbit-overlay__icon">🛸</div>
            <h3>Orbit Rush</h3>
            <p>Веди корабль пальцем или мышью. Собирай звёзды 12 секунд. Больше звёзд — больше награда.</p>
            <button class="btn btn--primary" id="orbitStart">${icon("orbit")} Запустить</button>
          </div>
        </div>
      </div>`;
    footer.innerHTML = "";
    const canvas = $("#orbitCanvas", stage);
    const ctx = canvas?.getContext("2d");
    const intro = $("#orbitIntro", stage);
    const scoreEl = $("#orbitScore", stage);
    const timeEl = $("#orbitTime", stage);
    const startBtn = $("#orbitStart", stage);
    if (!canvas || !ctx) return;
    const DURATION = 12;
    let W = 300, H = 330, dpr = 1;
    let running = false, raf = 0, score = 0, elapsed = 0, startAt = 0, last = 0, spawnAt = 0;
    let stars = [], particles = [];
    const player = { x: 150, y: 250, r: 14, targetX: 150, targetY: 250 };
    let finished = false;
    const resize = () => {
      const wrap = canvas.parentElement;
      const rect = wrap.getBoundingClientRect();
      W = Math.max(220, rect.width);
      H = Math.max(260, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    requestAnimationFrame(resize);
    const spawn = () => {
      const radius = 7 + Math.random() * 5;
      stars.push({ x: 20 + Math.random() * Math.max(20, W - 40), y: -12, r: radius, vy: 42 + Math.random() * 68, phase: Math.random() * Math.PI * 2, hue: Math.random() > 0.86 ? "gold" : "cyan" });
    };
    const burst = (x, y, color) => {
      for (let i = 0; i < 7; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const speed = 30 + Math.random() * 90;
        particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.7, max: 0.7, color });
      }
    };
    const drawStar = (x, y, r, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const frame = (ts) => {
      if (!running) return;
      const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
      last = ts;
      elapsed = (ts - startAt) / 1000;
      const left = Math.max(0, DURATION - elapsed);
      timeEl.textContent = `${left.toFixed(1)} с`;
      scoreEl.textContent = String(score);
      if (elapsed >= DURATION) { endGame(); return; }
      spawnAt -= dt;
      if (spawnAt <= 0) { spawn(); spawnAt = 0.32 + Math.random() * 0.22; }
      player.x += (player.targetX - player.x) * Math.min(1, dt * 12);
      player.y += (player.targetY - player.y) * Math.min(1, dt * 12);
      stars = stars.filter((star) => {
        star.y += star.vy * dt;
        star.phase += dt * 4;
        if (star.y - star.r > H + 20) return false;
        const dist = Math.hypot(star.x - player.x, star.y - player.y);
        if (dist < player.r + star.r) {
          score += 1;
          haptic();
          burst(star.x, star.y, star.hue === "gold" ? "#fbbf24" : "#22d3ee");
          return false;
        }
        return true;
      });
      particles = particles.filter((p) => {
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97;
        return p.life > 0;
      });
      ctx.clearRect(0, 0, W, H);
      const grad = ctx.createRadialGradient(W / 2, H * 0.1, 10, W / 2, H * 0.5, H);
      grad.addColorStop(0, "rgba(34,211,238,0.10)");
      grad.addColorStop(0.55, "rgba(139,92,246,0.08)");
      grad.addColorStop(1, "rgba(6,6,18,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,0.045)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 34) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 34) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      stars.forEach((star) => drawStar(star.x, star.y + Math.sin(star.phase) * 2, star.r, star.hue === "gold" ? "#fde68a" : "#7dd3fc"));
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      ctx.save();
      ctx.shadowColor = "rgba(163,230,53,0.85)";
      ctx.shadowBlur = 25;
      const pg = ctx.createRadialGradient(player.x - 4, player.y - 5, 1, player.x, player.y, player.r);
      pg.addColorStop(0, "#f4ffe0");
      pg.addColorStop(0.4, "#bef264");
      pg.addColorStop(1, "#4d7c0f");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(163,230,53,0.32)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 8, 0, Math.PI * 2); ctx.stroke();
      raf = requestAnimationFrame(frame);
    };
    const setTarget = (event) => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const point = event.touches?.[0] || event;
      player.targetX = clamp(point.clientX - rect.left, 18, W - 18);
      player.targetY = clamp(point.clientY - rect.top, 18, H - 18);
    };
    canvas.addEventListener("pointermove", setTarget);
    canvas.addEventListener("pointerdown", setTarget);
    canvas.addEventListener("touchmove", setTarget, { passive: true });
    const endGame = async () => {
      if (finished) return;
      finished = true;
      running = false;
      cancelAnimationFrame(raf);
      intro.classList.remove("hidden");
      intro.innerHTML = `<div class="orbit-overlay__icon">✦</div><h3>Собрано ${score}</h3><p>Считаем награду…</p>`;
      try {
        const result = await submitPlay(key, score);
        const seconds = Number(result.cooldown_left ?? result.cooldown_seconds ?? 0);
        applyCooldown(key, result);
        if (result.reward > 0) { haptic("success"); confetti(80); }
        stage.innerHTML = `
          <div class="orbit-final">
            <div class="orbit-final__label">Твой результат</div>
            <div class="orbit-final__score">${score}</div>
            <div class="orbit-final__label" style="margin-top:14px">Награда</div>
            <div class="game-reward reward-burst">+${nfmt(result.reward)}<small> ⭐</small></div>
            ${result.capped ? `<div class="game-hint" style="margin-top:10px">Начислено ${nfmt(result.reward)} из ${nfmt(result.nominal)} ⭐ из-за дневного лимита.</div>` : ""}
          </div>`;
        footer.innerHTML = `<button class="btn btn--primary btn--block" data-action="close-modal">Продолжить</button><div class="game-cooldown" style="margin-top:9px">Следующая попытка через ${fmtCd(seconds)}</div>`;
        refreshAfterEarn();
      } catch (err) {
        handleGameError(err, stage, footer, key);
      }
    };
    const begin = () => {
      if (running) return;
      resize();
      intro.classList.add("hidden");
      score = 0; stars = []; particles = []; elapsed = 0; finished = false;
      player.x = W / 2; player.y = H * 0.74; player.targetX = player.x; player.targetY = player.y;
      running = true;
      startAt = performance.now();
      last = startAt;
      spawnAt = 0;
      raf = requestAnimationFrame(frame);
      haptic("medium");
    };
    startBtn.addEventListener("click", begin);
    modal._cleanup = () => { running = false; finished = true; cancelAnimationFrame(raf); };
  }

  /* ------------------------------ tasks ------------------------------ */
  async function loadTasks(options = {}) {
    try {
      const data = await api("/tasks", { silent: options.silent });
      state.tasks = data.tasks || [];
      state.user = data.user || state.user;
      state.cached.tasks = true;
      if (state.currentScreen === "tasks") renderTasks();
      if (state.currentScreen === "home") renderHome();
    } catch (err) {
      if (err.code === "access_required" && err.gate) showGate(err.gate);
    }
  }

  function renderTasks() {
    const screen = $("#tasksScreen");
    if (!screen) return;
    const tasks = state.tasks || [];
    const filter = state.taskFilter || "all";
    const filtered = tasks.filter((task) => {
      if (filter === "all") return true;
      if (filter === "available") return task.status === "available" || task.status === "rejected";
      if (filter === "pending") return task.status === "pending";
      if (filter === "done") return task.status === "approved";
      return true;
    });
    const counts = {
      all: tasks.length,
      available: tasks.filter((t) => t.status === "available" || t.status === "rejected").length,
      pending: tasks.filter((t) => t.status === "pending").length,
      done: tasks.filter((t) => t.status === "approved").length,
    };
    screen.innerHTML = `
      <div class="screen-head">
        <div>
          <div class="eyebrow">Заработок</div>
          <h1 class="h1">Задания</h1>
          <p>Выполняй задания и получай звёзды. Автопроверка — мгновенно, ручная — после модерации.</p>
        </div>
      </div>
      <div class="tabs">
        <button class="tab ${filter === "all" ? "is-active" : ""}" data-action="task-filter" data-filter="all">Все ${counts.all ? `<span class="count">${counts.all}</span>` : ""}</button>
        <button class="tab ${filter === "available" ? "is-active" : ""}" data-action="task-filter" data-filter="available">Доступные</button>
        <button class="tab ${filter === "pending" ? "is-active" : ""}" data-action="task-filter" data-filter="pending">В проверке ${counts.pending ? `<span class="count">${counts.pending}</span>` : ""}</button>
        <button class="tab ${filter === "done" ? "is-active" : ""}" data-action="task-filter" data-filter="done">Готово</button>
      </div>
      ${filtered.length ? filtered.map(taskCardHtml).join("") : `
        <div class="task-empty">
          <div class="task-empty__icon">${filter === "done" ? "🏁" : filter === "pending" ? "⏳" : "🧩"}</div>
          ${filter === "done" ? "Пока нет выполненных заданий. Начни с первого!" : filter === "pending" ? "Нет заданий на проверке." : "Сейчас нет доступных заданий. Загляни позже."}
        </div>`}
      <div class="notice">Задания обновляются администратором · награда зачисляется с учётом дневного лимита</div>
    `;
    screen.dataset.rendered = "1";
  }

  function taskCardHtml(task) {
    const status = task.status || "available";
    const cls = status === "approved" ? "is-done" : status === "pending" ? "is-pending" : status === "rejected" ? "is-rejected" : "";
    const reward = status === "approved" ? (task.reward_paid ?? task.reward ?? 0) : (task.reward || 0);
    const subtitle = status === "approved" ? "Награда зачислена"
      : status === "pending" ? "Отправлено на проверку — ждём модератора"
      : status === "rejected" ? "Отклонено — можно попробовать снова"
      : "Доступно к выполнению";
    const action = status === "approved"
      ? `<button class="btn btn--ghost btn--sm" disabled>${icon("check")} Выполнено</button>`
      : status === "pending"
        ? `<button class="btn btn--ghost btn--sm" disabled>${icon("clock")} На проверке</button>`
        : `<button class="btn btn--primary btn--sm" data-action="open-task" data-task="${task.id}">${status === "rejected" ? "Повторить" : "Выполнить"} ${icon("arrow")}</button>`;
    return `
      <article class="task-card ${cls}">
        <div class="task-card__head">
          <span class="task-card__icon">${KIND_EMOJI[task.kind] || "🧩"}</span>
          <div class="task-card__info">
            <div class="task-card__title">${esc(task.title)}</div>
            ${task.description ? `<div class="task-card__desc">${esc(task.description)}</div>` : ""}
            <div class="task-card__meta">
              <span class="chip chip--violet">+${nfmt(reward)} ⭐</span>
              <span class="chip">${KIND_LABEL[task.kind] || "Задание"}</span>
              <span class="chip">${task.verify_mode === "auto" ? "🤖 авто" : "🧑‍⚖️ вручную"}</span>
              ${statusChip(status)}
            </div>
          </div>
        </div>
        <div class="task-card__actions">
          <span class="task-card__desc" style="align-self:center;flex:1">${subtitle}</span>
          ${action}
        </div>
      </article>`;
  }

  function taskLink(task) {
    const link = safeUrl(task.link);
    if (link) return link;
    const ref = String(task.channel_ref || "").trim();
    if (ref) {
      if (ref.startsWith("@")) return `https://t.me/${ref.slice(1)}`;
      if (/^-?\d+$/.test(ref)) return "";
      return `https://t.me/${ref}`;
    }
    return "";
  }

  function openTask(taskId) {
    const task = (state.tasks || []).find((t) => Number(t.id) === Number(taskId));
    if (!task) return;
    const status = task.status || "available";
    const link = taskLink(task);
    const reward = status === "approved" ? (task.reward_paid ?? task.reward ?? 0) : (task.reward || 0);
    const body = `
      <div class="task-card ${status === "approved" ? "is-done" : status === "pending" ? "is-pending" : ""}" style="margin:0">
        <div class="task-card__head">
          <span class="task-card__icon">${KIND_EMOJI[task.kind] || "🧩"}</span>
          <div class="task-card__info">
            <div class="task-card__title">${esc(task.title)}</div>
            <div class="task-card__desc">${esc(task.description || "Описание не указано")}</div>
            <div class="task-card__meta">
              <span class="chip chip--violet">+${nfmt(reward)} ⭐</span>
              <span class="chip">${KIND_LABEL[task.kind] || "Задание"}</span>
              <span class="chip">${task.verify_mode === "auto" ? "🤖 автопроверка" : "🧑‍⚖️ ручная проверка"}</span>
              ${statusChip(status)}
            </div>
          </div>
        </div>
        ${link ? `<button class="btn btn--soft btn--block" style="margin-top:14px" data-link="${esc(link)}">${icon("eye")} Открыть задание</button>` : ""}
        ${task.verify_mode === "auto" ? `<div class="form-hint" style="margin-top:10px">Подпишись на канал, затем вернись и нажми проверку. Бот проверит подписку автоматически.</div>` : `<div class="form-hint" style="margin-top:10px">После выполнения нажми «Отправить на проверку». Администратор проверит и начислит звёзды.</div>`}
      </div>
      ${status === "rejected" ? `<div class="gate__error" style="margin-top:12px">Предыдущая попытка отклонена${task.admin_note ? `: ${esc(task.admin_note)}` : ""}. Можно попробовать снова.</div>` : ""}
      ${status === "pending" ? `<div class="economy-note" style="margin-top:12px"><span class="economy-note__icon">⏳</span><div>Задание уже на проверке. Обычно это занимает немного времени.</div></div>` : ""}`;
    let footer = "";
    if (status === "available" || status === "rejected") {
      footer = `<button class="btn btn--primary btn--block" data-action="task-check" data-task="${task.id}">
        ${task.verify_mode === "auto" ? `${icon("refresh")} Проверить подписку` : `${icon("check")} Отправить на проверку`}
      </button>`;
    } else if (status === "pending") {
      footer = `<button class="btn btn--ghost btn--block" disabled>${icon("clock")} На проверке</button>`;
    } else if (status === "approved") {
      footer = `<button class="btn btn--ghost btn--block" data-action="close-modal">${icon("check")} Выполнено · +${nfmt(reward)} ⭐</button>`;
    }
    openModal({ kicker: "Задание", title: esc(task.title), sub: `${KIND_LABEL[task.kind] || "Задание"} · награда ${nfmt(reward)} ⭐`, body, footer });
  }

  async function checkTask(taskId, button) {
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Проверяем…`;
    }
    try {
      const result = await api(`/tasks/${taskId}/check`, { method: "POST" });
      state.cached.tasks = false;
      closeModal();
      if (result.status === "approved") {
        haptic("success");
        confetti(70);
        rewardModal(result.reward, { kicker: "Задание выполнено", title: "Звёзды зачислены", sub: "Автопроверка прошла успешно", emoji: "✅", nominal: result.nominal, capped: result.capped });
        refreshAfterEarn();
        loadTasks({ silent: true });
      } else {
        toast("Задание отправлено на проверку", "success");
        loadTasks({ silent: true });
        refreshAfterEarn();
      }
    } catch (err) {
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("check")} Повторить`;
      }
      toast(err.message, "error");
    }
  }

  /* ------------------------------ friends ------------------------------ */
  async function loadFriends(options = {}) {
    try {
      const [data, board] = await Promise.all([
        api("/referrals", { silent: options.silent }),
        api("/leaderboard", { silent: true }).catch(() => null),
      ]);
      state.friends = data;
      if (board?.items) state.leaderboard = board.items;
      state.cached.friends = true;
      if (state.currentScreen === "friends") renderFriends();
    } catch (err) {
      if (err.code === "access_required" && err.gate) showGate(err.gate);
    }
  }

  function renderFriends() {
    const screen = $("#friendsScreen");
    if (!screen) return;
    if (!state.friends) {
      screen.innerHTML = `<div class="task-empty" style="margin-top:40px"><div class="task-empty__icon">👥</div>Загружаем рефералов…</div>`;
      screen.dataset.rendered = "1";
      return;
    }
    const data = state.friends;
    const user = state.user || {};
    const cap = user.caps?.referral || state.app.referral_cap || 90;
    const refs = data.referrals || [];
    const board = (state.leaderboard || []).slice(0, 5);
    screen.innerHTML = `
      <div class="screen-head">
        <div>
          <div class="eyebrow">Реферальная программа</div>
          <h1 class="h1">Друзья</h1>
          <p>Приглашай друзей и получай бонусы, когда они осваиваются в LUMENIX.</p>
        </div>
      </div>
      <section class="referral-hero">
        <div class="badge-soft">+${nfmt(data.reward)} ⭐ за друга</div>
        <h2>Приведи друга — забери звёзды</h2>
        <p>Друг заходит по твоей ссылке, зарабатывает <b class="gold-text">${nfmt(data.min_earned)} ⭐</b> и проходит доступ к приложению. После этого бонус приходит тебе.</p>
        <div class="ref-stats">
          <div class="ref-stat"><div class="ref-stat__v">${nfmt(data.total)}</div><div class="ref-stat__l">приглашено</div></div>
          <div class="ref-stat"><div class="ref-stat__v">${nfmt(data.qualified)}</div><div class="ref-stat__l">подтверждено</div></div>
          <div class="ref-stat"><div class="ref-stat__v">${nfmt(data.earned)}</div><div class="ref-stat__l">заработано ⭐</div></div>
        </div>
        <div class="ref-link">
          <span>${esc(data.link)}</span>
          <button data-action="copy-ref">${icon("copy")} Копировать</button>
        </div>
        <div class="ref-actions">
          <button class="btn btn--primary" data-action="share-ref">${icon("share")} Пригласить</button>
          <button class="btn btn--ghost" data-action="copy-ref">${icon("copy")} Ссылка</button>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("spark")} Как получить бонус</div></div>
        <div class="rule-card">
          <div class="rule-line"><span class="rule-line__icon">1</span><div>Отправь другу ссылку из блока выше.</div></div>
          <div class="rule-line"><span class="rule-line__icon">2</span><div>Друг открывает бота и заходит в приложение по ссылке.</div></div>
          <div class="rule-line"><span class="rule-line__icon">3</span><div>Он зарабатывает <b>${nfmt(data.min_earned)} ⭐</b> и проходит обязательные каналы.</div></div>
          <div class="rule-line"><span class="rule-line__icon">4</span><div>Ты получаешь <b>${nfmt(data.reward)} ⭐</b>. Реферальный лимит — <b>${nfmt(cap)} ⭐</b> в день.</div></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("users")} Твои друзья <span class="count">${refs.length}</span></div></div>
        ${refs.length ? `<div class="ref-list">${refs.map((ref) => `
          <div class="ref-person">
            ${avatarHtml({ avatar: ref.avatar || "fox" }, "avatar")}
            <div style="flex:1;min-width:0">
              <div class="ref-person__name">${esc(ref.name)}</div>
              <div class="ref-person__status ${ref.qualified ? "is-active" : ""}">${ref.qualified ? "бонус получен" : `заработал ${nfmt(ref.earned)} ⭐`}</div>
            </div>
            <span class="chip ${ref.qualified ? "chip--green" : ""}">${ref.qualified ? "+" + nfmt(data.reward) + " ⭐" : "в процессе"}</span>
          </div>`).join("")}</div>` : `<div class="task-empty"><div class="task-empty__icon">🛰</div>Пока никого. Стань первым наставником — отправь ссылку другу.</div>`}
      </section>

      <section class="section">
        <div class="section-head">
          <div class="section-title">${icon("trophy")} Топ галактики</div>
          <button class="link-btn" data-action="open-leaderboard">Вся таблица ${icon("chevron")}</button>
        </div>
        ${board.length ? board.map((item) => leaderRowHtml(item, user.id)).join("") : `<div class="task-empty">Рейтинг пока пуст</div>`}
      </section>
    `;
    screen.dataset.rendered = "1";
  }

  /* ------------------------------ profile ------------------------------ */
  async function loadProfile(options = {}) {
    try {
      const data = await api("/profile", { silent: options.silent });
      state.profile = data;
      state.user = data.user || state.user;
      state.leaderboard = data.leaderboard || state.leaderboard;
      state.cached.profile = true;
      if (state.currentScreen === "profile") renderProfile();
    } catch (err) {
      if (err.code === "access_required" && err.gate) showGate(err.gate);
    }
  }

  function renderProfile() {
    const screen = $("#profileScreen");
    if (!screen) return;
    const profile = state.profile;
    const user = profile?.user || state.user;
    if (!user) return;
    const achievements = profile?.achievements || [];
    const config = profile?.config || {};
    const board = (profile?.leaderboard || state.leaderboard || []).slice(0, 5);
    const minWithdraw = config.min_withdraw || state.app.min_withdraw || 50;
    screen.innerHTML = `
      <div class="screen-head">
        <div><div class="eyebrow">Твой профиль</div><h1 class="h1">Профиль</h1></div>
      </div>
      <section class="profile-card">
        ${avatarHtml(user, "avatar avatar--xl")}
        <div class="profile-name">${esc(user.name || "Гость")}</div>
        <div class="profile-handle">${user.username ? "@" + esc(user.username) : "LUMENIX member"} · ID ${esc(String(user.id || ""))}</div>
        <div class="profile-rank">${esc(user.rank?.icon || "✦")} ${esc(user.rank?.title || "Искатель")} · #${nfmt(user.rank?.position || 0)}</div>
        <div class="profile-card__stats">
          <div><div class="profile-stat__v">${nfmt(user.stars)}</div><div class="profile-stat__l">звёзды</div></div>
          <div><div class="profile-stat__v">${nfmt(user.total_earned)}</div><div class="profile-stat__l">заработано</div></div>
          <div><div class="profile-stat__v">${nfmt(user.streak)}</div><div class="profile-stat__l">серия</div></div>
          <div><div class="profile-stat__v">${nfmt(user.stats?.referrals || 0)}</div><div class="profile-stat__l">друзья</div></div>
        </div>
      </section>

      <section class="section">
        <button class="withdraw-callout" style="width:100%;text-align:left" data-action="open-withdraw">
          <span class="withdraw-callout__icon">💸</span>
          <span class="withdraw-callout__body">
            <span class="withdraw-callout__title">Вывести звёзды</span>
            <span class="withdraw-callout__sub">Минимум ${nfmt(minWithdraw)} ⭐ · баланс ${nfmt(user.stars)} ⭐</span>
          </span>
          <span class="setting-row__chev">${icon("chevron")}</span>
        </button>
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("trophy")} Достижения <span class="count">${achievements.filter((a) => a.unlocked).length}/${achievements.length}</span></div></div>
        <div class="achievements-grid">
          ${achievements.map((item) => `
            <div class="achievement ${item.unlocked ? "" : "is-locked"}">
              <span class="achievement__icon">${icon(item.icon || "star")}</span>
              <span style="min-width:0">
                <span class="achievement__name">${esc(item.title)}</span>
                <span class="achievement__progress">${item.unlocked ? "получено" : `${nfmt(item.value)} / ${nfmt(item.goal)}`}</span>
              </span>
            </div>`).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("trophy")} Лидеры</div>
          <button class="link-btn" data-action="open-leaderboard">Все ${icon("chevron")}</button>
        </div>
        ${board.length ? board.map((item) => leaderRowHtml(item, user.id)).join("") : `<div class="task-empty">Рейтинг пока пуст</div>`}
      </section>

      <section class="section">
        <div class="section-head"><div class="section-title">${icon("spark")} Настройки</div></div>
        <div class="setting-list">
          <button class="setting-row" data-action="open-promo">
            <span class="setting-row__icon">${icon("ticket")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Промокод</span><span class="setting-row__sub">Активируй код и получи звёзды</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-action="open-withdraw">
            <span class="setting-row__icon">${icon("wallet")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Вывод звёзд</span><span class="setting-row__sub">${config.withdraw_enabled === false ? "временно закрыт" : `минимум ${nfmt(minWithdraw)} ⭐`}</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-action="open-history">
            <span class="setting-row__icon">${icon("history")}</span>
            <span class="setting-row__body"><span class="setting-row__title">История операций</span><span class="setting-row__sub">начисления и выводы</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-action="open-leaderboard">
            <span class="setting-row__icon">${icon("trophy")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Таблица лидеров</span><span class="setting-row__sub">топ по заработанным звёздам</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-action="open-edit">
            <span class="setting-row__icon">${icon("edit")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Изменить профиль</span><span class="setting-row__sub">ник и аватар</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-action="open-rules">
            <span class="setting-row__icon">${icon("lock")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Правила</span><span class="setting-row__sub">как работает экономика</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
          <button class="setting-row" data-link="${esc(config.support_url || state.app.support_url || "https://t.me/")}">
            <span class="setting-row__icon">${icon("support")}</span>
            <span class="setting-row__body"><span class="setting-row__title">Поддержка</span><span class="setting-row__sub">поможем с доступом и выводом</span></span>
            <span class="setting-row__chev">${icon("chevron")}</span>
          </button>
        </div>
        ${user.is_admin ? `<div class="notice">🛠 Ты администратор. Полная панель — в боте по команде <b>/admin</b>.</div>` : ""}
        <div class="notice">LUMENIX v1.0 · ${esc(state.app.tagline || "Играй. Сияй. Выводи.")}</div>
      </section>
    `;
    screen.dataset.rendered = "1";
  }

  function leaderRowHtml(item, meId) {
    const place = Number(item.place || 0);
    const placeCls = place === 1 ? "lb-place--1" : place === 2 ? "lb-place--2" : place === 3 ? "lb-place--3" : "";
    const medal = place === 1 ? "🥇" : place === 2 ? "🥈" : place === 3 ? "🥉" : place;
    return `
      <div class="lb-row ${Number(item.telegram_id) === Number(meId) ? "is-me" : ""}">
        <span class="lb-place ${placeCls}">${medal}</span>
        ${avatarHtml({ avatar: item.avatar || "fox" }, "avatar")}
        <span class="lb-name">${esc(item.name)}${Number(item.telegram_id) === Number(meId) ? " · ты" : ""}</span>
        <span class="lb-score">${nfmt(item.earned)} ⭐</span>
      </div>`;
  }

  /* ------------------------------ avatars & chips ------------------------------ */
  function avatarHtml(user, cls = "avatar") {
    const key = user?.avatar || "fox";
    return `<span class="${cls}" data-a="${esc(key)}" aria-hidden="true">${AVATAR_EMOJI[key] || "🦊"}</span>`;
  }
  function rankBadge(user) {
    const rank = user?.rank || {};
    return `<span class="rank-badge"><span class="rank-badge__icon">${esc(rank.icon || "✦")}</span>${esc(rank.title || "Искатель")}</span>`;
  }
  function statusChip(status) {
    if (status === "approved") return `<span class="chip chip--green">выполнено</span>`;
    if (status === "pending") return `<span class="chip chip--amber">на проверке</span>`;
    if (status === "rejected") return `<span class="chip chip--red">отклонено</span>`;
    return "";
  }

  /* ------------------------------ modal ------------------------------ */
  let activeModal = null;

  function openModal(options = {}) {
    closeModal();
    const {
      kicker = "LUMENIX", title = "", sub = "", body = "", footer = "",
      className = "", onClose = null, dismissible = true,
    } = options;
    const modal = document.createElement("div");
    modal.className = `modal ${className}`.trim();
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="sheet-handle"></div>
        <div class="modal-head">
          <div class="modal-head__body">
            <div class="modal-kicker">${esc(kicker)}</div>
            <div class="modal-title">${title}</div>
            ${sub ? `<div class="modal-sub">${sub}</div>` : ""}
          </div>
          <button class="modal-close" data-modal-close aria-label="Закрыть">✕</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ""}
      </div>`;
    $("#modalRoot").appendChild(modal);
    activeModal = { el: modal, onClose, dismissible };
    modal.addEventListener("click", (event) => {
      if (event.target === modal && dismissible) closeModal();
      if (event.target.closest("[data-modal-close]")) closeModal();
    });
    try {
      if (tg?.BackButton) {
        tg.BackButton.show();
        tg.BackButton.onClick(() => {
          if (activeModal?.dismissible !== false) closeModal();
        });
      }
    } catch (_) { /* ignore */ }
    return modal;
  }

  function closeModal() {
    if (!activeModal) return;
    const { el, onClose } = activeModal;
    activeModal = null;
    el.remove();
    try { tg?.BackButton?.hide?.(); } catch (_) { /* ignore */ }
    if (typeof onClose === "function") {
      try { onClose(); } catch (_) { /* ignore */ }
    }
  }

  function setModalBody(html) {
    if (!activeModal) return;
    const body = $(".modal-body", activeModal.el);
    if (body) body.innerHTML = html;
  }
  function setModalFooter(html) {
    if (!activeModal) return;
    const card = $(".modal-card", activeModal.el);
    if (!card) return;
    let footer = $(".modal-footer", card);
    if (!footer) {
      footer = document.createElement("div");
      footer.className = "modal-footer";
      card.appendChild(footer);
    }
    footer.innerHTML = html;
    footer.style.display = html ? "" : "none";
  }

  /* ------------------------------ reward & daily ------------------------------ */
  function rewardModal(amount, options = {}) {
    const value = Number(amount || 0);
    const nominal = Number(options.nominal ?? value);
    const capped = Boolean(options.capped) || nominal > value;
    const body = `
      <div class="game-stage" style="min-height:240px">
        <div style="font-size:52px;margin-bottom:8px;filter:drop-shadow(0 0 26px rgba(251,191,36,.5))">${options.emoji || "⭐"}</div>
        <div class="game-reward reward-burst">+${nfmt(value)}<small> ⭐</small></div>
        <div class="game-status" style="margin-top:12px">${esc(options.text || "Звёзды уже на балансе")}</div>
        ${capped ? `<div class="economy-note" style="max-width:310px;margin-top:14px"><span class="economy-note__icon">🛡</span><div>С учётом дневного лимита начислено <b>${nfmt(value)}</b> из <b>${nfmt(nominal)}</b> ⭐.</div></div>` : ""}
      </div>`;
    openModal({
      kicker: options.kicker || "Награда",
      title: esc(options.title || "Звёзды зачислены"),
      sub: esc(options.sub || "Продолжай в том же духе ✨"),
      body,
      footer: `<button class="btn btn--primary btn--block" data-action="close-modal">${icon("star")} Забрать</button>`,
    });
    if (value > 0) confetti(value >= 10 ? 110 : 70);
  }

  function dailyCalendarHtml(user, rewards) {
    const daily = user.daily_bonus || {};
    const claimed = Boolean(daily.claimed);
    const streak = Number(user.streak || 0);
    const next = Number(daily.next_streak || 1);
    return `
      <div class="streak-days" style="grid-template-columns:repeat(4,1fr)">
        ${rewards.map((value, index) => {
          const done = index < (claimed ? streak : Math.max(0, next - 1));
          const today = !claimed && index === Math.max(0, next - 1);
          return `<div class="day-dot ${done ? "is-done" : ""} ${today ? "is-today" : ""}">
            <div class="day-dot__n">День ${index + 1}</div>
            <div class="day-dot__v">+${value} ⭐</div>
          </div>`;
        }).join("")}
      </div>`;
  }

  function openDaily() {
    const user = state.user;
    if (!user) return;
    const daily = user.daily_bonus || {};
    const rewards = daily.rewards || [3, 5, 7, 9, 12, 15, 20];
    const claimed = Boolean(daily.claimed);
    const body = `
      <div class="daily-card" style="padding:16px">
        <div class="daily-card__top">
          <div class="daily-card__title">${icon("gift")} ${claimed ? "Бонус уже получен" : `Сегодня +${nfmt(daily.reward || 0)} ⭐`}</div>
          <span class="streak-pill">серия ${nfmt(user.streak)} дн.</span>
        </div>
        ${dailyCalendarHtml(user, rewards)}
        <div class="daily-card__hint" style="margin-top:14px">
          ${claimed ? `Возвращайся завтра — следующий бонус +${nfmt(nextDailyReward(user))} ⭐.` : "Забери бонус сегодня, чтобы продлить серию. Пропуск дня сбрасывает прогресс."}
        </div>
      </div>
      <div class="economy-note" style="margin-top:14px">
        <span class="economy-note__icon">🛡</span>
        <div>Бонус входит в дневной лимит <b>${nfmt(user.caps?.direct || 60)} ⭐</b>. Если лимит уже достигнут, награда может быть меньше.</div>
      </div>`;
    openModal({
      kicker: "Ежедневный бонус",
      title: claimed ? "Сегодня всё получено" : "Твой бонус дня",
      sub: "Серия увеличивает награду каждый день",
      body,
      footer: claimed
        ? `<button class="btn btn--ghost btn--block" data-action="close-modal">${icon("clock")} Ждать завтра</button>`
        : `<button class="btn btn--gold btn--lg btn--block" data-action="daily-claim">${icon("gift")} Забрать +${nfmt(daily.reward || 0)} ⭐</button>`,
    });
  }

  async function claimDaily(button) {
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Забираем…`;
    }
    try {
      const result = await api("/daily/claim", { method: "POST" });
      haptic("success");
      closeModal();
      rewardModal(result.reward, {
        kicker: "Бонус дня",
        title: `Серия ${result.streak} дн.`,
        sub: "Не пропускай дни — награда растёт",
        emoji: "🎁",
        nominal: result.nominal,
        capped: result.capped,
        text: result.capped ? "Дневной лимит почти достигнут" : "Ежедневный бонус зачислен",
      });
      refreshAfterEarn();
    } catch (err) {
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("gift")} Попробовать снова`;
      }
      toast(err.message, "error");
      if (err.code === "daily_claimed" || err.code === "daily_limit") {
        closeModal();
        refreshAfterEarn();
      }
    }
  }

  /* ------------------------------ promo ------------------------------ */
  function openPromo() {
    openModal({
      kicker: "Промокод",
      title: "Активируй код",
      sub: "Коды дают звёзды и входят в дневной лимит",
      body: `
        <div class="form-group">
          <div class="form-label"><span>Код</span><span>без пробелов</span></div>
          <input class="text-input" id="promoInput" maxlength="32" autocomplete="off" spellcheck="false" placeholder="LUMENIX-XXXXXX" style="text-transform:uppercase">
          <div class="form-hint">Код можно получить в нашем канале, у администратора или в конкурсах.</div>
        </div>
        <div class="gate__error hidden" id="promoError"></div>`,
      footer: `<button class="btn btn--primary btn--lg btn--block" data-action="promo-submit">${icon("ticket")} Активировать</button>`,
    });
    setTimeout(() => { try { $("#promoInput")?.focus(); } catch (_) { /* ignore */ } }, 250);
  }

  async function submitPromo(button) {
    const input = $("#promoInput");
    const error = $("#promoError");
    const code = (input?.value || "").trim().toUpperCase();
    const showError = (text) => {
      if (!error) return;
      error.textContent = text;
      error.classList.remove("hidden");
    };
    error?.classList.add("hidden");
    if (!code) return showError("Введите промокод");
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Проверяем…`;
    }
    try {
      const result = await api("/promo", { method: "POST", body: { code } });
      closeModal();
      haptic("success");
      rewardModal(result.reward, {
        kicker: "Промокод",
        title: "Код активирован",
        sub: code,
        emoji: "🎟",
        nominal: result.nominal,
        capped: result.capped,
        text: result.capped ? "Часть награды ушла в дневной лимит" : "Звёзды зачислены на баланс",
      });
      refreshAfterEarn();
    } catch (err) {
      showError(err.message);
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("ticket")} Активировать`;
      }
    }
  }

  /* ------------------------------ withdraw ------------------------------ */
  function withdrawRowHtml(item) {
    const status = item.status || "pending";
    const statusRu = status === "approved" ? "выплачено" : status === "rejected" ? "отклонено" : "в обработке";
    return `
      <div class="history-row">
        <span class="history-row__icon">${status === "approved" ? "✅" : status === "rejected" ? "✖️" : "⏳"}</span>
        <div class="history-row__body">
          <div class="history-row__title">${esc(item.method || "Вывод")} · #${item.id}</div>
          <div class="history-row__sub">${fmtDate(item.created_at)}${item.admin_comment ? ` · ${esc(item.admin_comment)}` : ""}</div>
        </div>
        <div class="history-row__amount">
          <div class="gold-text">${nfmt(item.amount)} ⭐</div>
          <div class="history-row__status">${statusRu}</div>
        </div>
      </div>`;
  }

  async function openWithdraw() {
    openModal({
      kicker: "Вывод звёзд",
      title: "Заявка на вывод",
      sub: "Заявка проверяется администратором вручную",
      body: `<div class="task-empty"><div class="task-empty__icon">💸</div>Загружаем условия…</div>`,
      footer: "",
    });
    try {
      const data = await api("/withdrawals", { silent: true });
      const methods = data.methods?.length ? data.methods : ["Telegram Stars"];
      state.withdrawMethod = methods[0];
      const pending = (data.items || []).find((item) => item.status === "pending");
      const canWithdraw = data.enabled && !pending && data.balance >= data.min_withdraw;
      const shortfall = Math.max(0, data.min_withdraw - data.balance);
      const locked = pending || !data.enabled || !canWithdraw;
      const body = `
        <div class="withdraw-summary">
          <div><div class="form-label" style="margin:0">Доступно</div><b>${nfmt(data.balance)} ⭐</b></div>
          <div style="text-align:right"><div class="form-label" style="margin:0">Минимум</div><b>${nfmt(data.min_withdraw)} ⭐</b></div>
        </div>
        ${!data.enabled ? `<div class="gate__error">Вывод временно закрыт администратором.</div>` : ""}
        ${data.enabled && !pending && shortfall > 0 ? `<div class="economy-note"><span class="economy-note__icon">⭐</span><div>До минимального вывода не хватает <b>${nfmt(shortfall)} ⭐</b>. Продолжай зарабатывать — звёзды никуда не денутся.</div></div>` : ""}
        ${pending ? `<div class="economy-note"><span class="economy-note__icon">⏳</span><div>У тебя уже есть заявка <b>#${pending.id}</b> на <b>${nfmt(pending.amount)} ⭐</b> в обработке. Дождись решения.</div></div>` : ""}
        <div class="form-group" style="margin-top:14px">
          <div class="form-label"><span>Сумма</span><button class="link-btn" data-action="wd-max" type="button" ${locked ? "disabled" : ""}>весь баланс</button></div>
          <div class="input-wrap">
            <input class="text-input" id="wdAmount" type="number" inputmode="numeric" min="${data.min_withdraw}" max="${Math.max(data.balance, data.min_withdraw)}" value="${pending ? pending.amount : Math.min(data.balance, data.min_withdraw)}" ${locked ? "disabled" : ""}>
            <button class="input-action" data-action="wd-max" type="button" ${locked ? "disabled" : ""}>MAX</button>
          </div>
          <div class="form-hint">${shortfall > 0 && data.enabled ? `Нужно ещё ${nfmt(shortfall)} ⭐ до минимума` : `К выводу: от ${nfmt(data.min_withdraw)} до ${nfmt(data.balance)} ⭐`}</div>
        </div>
        <div class="form-group">
          <div class="form-label"><span>Способ</span><span>выбери один</span></div>
          <div class="method-list" id="wdMethods">
            ${methods.map((method) => `<button class="method-option ${method === methods[0] ? "is-active" : ""}" data-action="wd-method" data-method="${esc(method)}" type="button" ${locked ? "disabled" : ""}><span class="method-option__dot"></span>${esc(method)}</button>`).join("")}
          </div>
        </div>
        <div class="form-group">
          <div class="form-label"><span>Комментарий</span><span>необязательно</span></div>
          <textarea class="text-input text-area" id="wdComment" maxlength="200" placeholder="Реквизиты, ник или пожелание" ${locked ? "disabled" : ""}></textarea>
        </div>
        <div class="gate__error hidden" id="wdError"></div>
        <div class="divider"></div>
        <div class="section-title" style="margin-bottom:6px">${icon("history")} История заявок</div>
        ${(data.items || []).length ? `<div class="history-list">${data.items.map(withdrawRowHtml).join("")}</div>` : `<div class="task-empty" style="padding:18px">Заявок пока не было</div>`}
      `;
      setModalBody(body);
      setModalFooter(canWithdraw
        ? `<button class="btn btn--gold btn--lg btn--block" data-action="wd-submit">${icon("wallet")} Отправить заявку</button>`
        : `<button class="btn btn--ghost btn--block" data-action="close-modal">Понятно</button>`);
    } catch (err) {
      setModalBody(`<div class="gate__error">${esc(err.message)}</div>`);
      setModalFooter(`<button class="btn btn--ghost btn--block" data-action="close-modal">Закрыть</button>`);
    }
  }

  async function submitWithdraw(button) {
    const input = $("#wdAmount");
    const error = $("#wdError");
    const amount = Number(input?.value || 0);
    const method = state.withdrawMethod || "";
    const comment = ($("#wdComment")?.value || "").trim();
    const showError = (text) => {
      if (!error) return;
      error.textContent = text;
      error.classList.remove("hidden");
    };
    error?.classList.add("hidden");
    if (!Number.isFinite(amount) || amount <= 0) return showError("Введи сумму вывода");
    const min = Number(input?.min || 0);
    const max = Number(input?.max || 0);
    if (min && amount < min) return showError(`Минимальная сумма вывода — ${nfmt(min)} ⭐`);
    if (max && amount > max) return showError(`На балансе только ${nfmt(state.user?.stars || max)} ⭐`);
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Отправляем…`;
    }
    try {
      const result = await api("/withdrawals", { method: "POST", body: { amount, method, comment } });
      haptic("success");
      closeModal();
      const wd = result.withdrawal || {};
      openModal({
        kicker: "Заявка создана",
        title: `#${wd.id || ""} на ${nfmt(wd.amount || amount)} ⭐`,
        sub: "Администратор проверит заявку и свяжется при необходимости",
        body: `
          <div class="withdraw-callout">
            <span class="withdraw-callout__icon">⏳</span>
            <span class="withdraw-callout__body">
              <span class="withdraw-callout__title">Заявка в обработке</span>
              <span class="withdraw-callout__sub">${esc(method)} · ${fmtDate(wd.created_at)}</span>
            </span>
          </div>
          <div class="economy-note" style="margin-top:14px">
            <span class="economy-note__icon">🛡</span>
            <div>Звёзды списаны с баланса сразу. Если заявку отклонят — они вернутся автоматически.</div>
          </div>
          <div class="withdraw-summary" style="margin-top:14px">
            <span>Новый баланс</span><b>${nfmt(result.user?.stars ?? ((state.user?.stars || 0) - amount))} ⭐</b>
          </div>`,
        footer: `<button class="btn btn--primary btn--block" data-action="close-modal">Понятно</button>`,
      });
      refreshAfterEarn();
      state.cached.profile = false;
    } catch (err) {
      showError(err.message);
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("wallet")} Отправить заявку`;
      }
    }
  }

  /* ------------------------------ history ------------------------------ */
  async function openHistory() {
    openModal({
      kicker: "История",
      title: "Операции",
      sub: "Начисления, выводы и возвраты",
      body: `<div class="task-empty"><div class="task-empty__icon">🧾</div>Загружаем…</div>`,
    });
    try {
      const data = await api("/history?limit=60", { silent: true });
      const items = data.items || [];
      setModalBody(items.length
        ? `<div class="feed-card">${items.map(feedRowHtml).join("")}</div>`
        : `<div class="task-empty"><div class="task-empty__icon">✦</div>Операций пока нет. Заработай первую звезду!</div>`);
    } catch (err) {
      setModalBody(`<div class="gate__error">${esc(err.message)}</div>`);
    }
  }

  /* ------------------------------ leaderboard ------------------------------ */
  function leaderboardBody(items, meId) {
    if (!items.length) return `<div class="task-empty"><div class="task-empty__icon">🏆</div>Рейтинг пока пуст</div>`;
    const top = items.slice(0, 3);
    const podiumOrder = [top[1], top[0], top[2]].filter(Boolean);
    const podium = `
      <div class="podium">
        ${podiumOrder.map((item) => {
          const place = Number(item.place);
          return `<div class="podium__item podium__item--${place}">
            ${avatarHtml({ avatar: item.avatar || "fox" }, "avatar")}
            <div class="podium__name">${esc(item.name)}</div>
            <div class="podium__score">${nfmt(item.earned)} ⭐</div>
            <div class="podium__base">${place}</div>
          </div>`;
        }).join("")}
      </div>`;
    return `${podium}
      <div class="leaderboard">
        ${items.map((item) => leaderRowHtml(item, meId)).join("")}
      </div>`;
  }

  async function openLeaderboard() {
    const me = state.user?.id;
    openModal({
      kicker: "Рейтинг",
      title: "Таблица лидеров",
      sub: "Топ по заработанным звёздам за всё время",
      body: `<div class="task-empty"><div class="task-empty__icon">🏆</div>Считаем места…</div>`,
    });
    try {
      const data = await api("/leaderboard", { silent: true });
      state.leaderboard = data.items || [];
      const meId = data.user?.id || me;
      setModalBody(leaderboardBody(state.leaderboard, meId));
    } catch (err) {
      setModalBody(`<div class="gate__error">${esc(err.message)}</div>`);
    }
  }

  /* ------------------------------ edit profile ------------------------------ */
  function openEdit() {
    const user = state.user;
    if (!user) return;
    state.editAvatar = user.avatar || "fox";
    const avatars = state.app.avatars?.length ? state.app.avatars : Object.keys(AVATAR_EMOJI);
    openModal({
      kicker: "Профиль",
      title: "Изменить профиль",
      sub: "Ник видят друзья и участники рейтинга",
      body: `
        <div class="form-group">
          <div class="form-label"><span>Ник</span><span id="editCounter">0 / 20</span></div>
          <input class="text-input" id="editName" maxlength="20" autocomplete="off" value="${esc(user.display_name || user.name || "")}">
          <div class="form-hint">2–20 символов: буквы любого языка, цифры, пробел, точка, дефис, _</div>
        </div>
        <div class="form-group">
          <div class="form-label"><span>Аватар</span><span>12 образов</span></div>
          <div class="avatar-picker avatar-picker--modal" id="editAvatars">
            ${avatars.map((key) => `<button class="avatar-choice ${key === state.editAvatar ? "is-selected" : ""}" data-action="edit-avatar" data-avatar="${esc(key)}" type="button">${AVATAR_EMOJI[key] || "✦"}</button>`).join("")}
          </div>
        </div>
        <div class="gate__error hidden" id="editError"></div>`,
      footer: `<button class="btn btn--primary btn--lg btn--block" data-action="edit-save">${icon("check")} Сохранить</button>`,
    });
    const input = $("#editName");
    const counter = $("#editCounter");
    const update = () => { if (counter) counter.textContent = `${(input?.value || "").trim().length} / 20`; };
    update();
    input?.addEventListener("input", () => { update(); $("#editError")?.classList.add("hidden"); });
  }

  function selectEditAvatar(key) {
    state.editAvatar = key;
    $$("#editAvatars .avatar-choice").forEach((btn) => btn.classList.toggle("is-selected", btn.dataset.avatar === key));
    haptic();
  }

  async function saveProfile(button) {
    const input = $("#editName");
    const error = $("#editError");
    const name = (input?.value || "").trim().replace(/\s+/g, " ");
    const showError = (text) => {
      if (!error) return;
      error.textContent = text;
      error.classList.remove("hidden");
    };
    if (name.length < 2) return showError("Ник должен быть от 2 до 20 символов");
    if (!/^[\p{L}\p{N}._\- ]{2,20}$/u.test(name)) return showError("Можно буквы, цифры, пробел, точку, дефис и _");
    if (!/\p{L}/u.test(name)) return showError("В нике должна быть хотя бы одна буква");
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Сохраняем…`;
    }
    try {
      const data = await api("/profile", {
        method: "PATCH",
        body: { display_name: name, avatar: state.editAvatar || "fox" },
      });
      state.user = { ...(state.user || {}), ...(data.user || {}) };
      if (state.home?.user) state.home.user = { ...state.home.user, ...data.user };
      if (state.profile?.user) state.profile.user = { ...state.profile.user, ...data.user };
      updateTopAvatar();
      closeModal();
      toast("Профиль обновлён", "success");
      state.cached.profile = false;
      await loadHome({ silent: true });
      if (state.currentScreen === "profile") loadProfile({ silent: true });
    } catch (err) {
      showError(err.message);
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("check")} Сохранить`;
      }
    }
  }

  /* ------------------------------ rules ------------------------------ */
  function openRules() {
    const caps = state.user?.caps || {};
    openModal({
      kicker: "LUMENIX",
      title: "Правила и экономика",
      sub: "Коротко о том, как всё устроено",
      body: `
        <div class="rule-card">
          <div class="rule-line"><span class="rule-line__icon">⭐</span><div><b>Звёзды.</b> Внутренняя валюта LUMENIX. Их нельзя купить — только заработать в играх, заданиях, бонусах и рефералах.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🎮</span><div><b>Игры и задания.</b> Дают до <b>${nfmt(caps.direct || 60)} ⭐</b> в день.</div></div>
          <div class="rule-line"><span class="rule-line__icon">👥</span><div><b>Рефералы.</b> Дают до <b>${nfmt(caps.referral || 90)} ⭐</b> в день.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🛡</span><div><b>Общий потолок.</b> Не более <b>${nfmt(caps.absolute || 200)} ⭐</b> в день суммарно. Это защита экономики.</div></div>
          <div class="rule-line"><span class="rule-line__icon">💸</span><div><b>Вывод.</b> Заявка списывает звёзды сразу. При отклонении они возвращаются. Минимум указан в профиле.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🚫</span><div><b>Честная игра.</b> Мультиаккаунты, скрипты, накрутка и обман заданий приводят к блокировке без возврата.</div></div>
          <div class="rule-line"><span class="rule-line__icon">🕒</span><div><b>Часовой пояс.</b> Дневные лимиты и бонусы сбрасываются по времени <b>${esc(state.app.timezone || "Europe/Moscow")}</b>.</div></div>
        </div>
        <div class="notice">Нажимая «Играть», ты соглашаешься с правилами. Администрация может изменить лимиты и награды.</div>`,
      footer: `<button class="btn btn--ghost btn--block" data-action="close-modal">Понятно</button>`,
    });
  }

  /* ------------------------------ referral actions ------------------------------ */
  function copyReferral() {
    const link = state.friends?.link;
    if (!link) return toast("Ссылка ещё загружается", "error");
    copyText(link);
    haptic();
  }

  function shareReferral() {
    const link = state.friends?.link;
    if (!link) return toast("Ссылка ещё загружается", "error");
    const text = "Залетай в LUMENIX ✦ Играй, сияй, выводи звёзды. Мой пригласительный:";
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
    haptic();
    try {
      if (tg?.openTelegramLink) tg.openTelegramLink(shareUrl);
      else openLink(shareUrl);
    } catch (_) {
      openLink(shareUrl);
    }
  }

  /* ------------------------------ gate / onboarding actions ------------------------------ */
  async function gateRequest(channelId, button) {
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Отмечаем…`;
    }
    try {
      const data = await api(`/access/request/${channelId}`, { method: "POST" });
      haptic("success");
      state.gate = data.gate;
      if (data.gate?.ok) {
        toast("Доступ открыт!", "success");
        await boot();
      } else {
        showGate(data.gate);
        toast("Заявка отмечена. Проверь остальные каналы", "success");
      }
    } catch (err) {
      toast(err.message, "error");
      if (button) {
        button.disabled = false;
        button.innerHTML = "Я подал(а) заявку";
      }
    }
  }

  async function gateCheck(button) {
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn__spinner"></span> Проверяем каналы…`;
    }
    try {
      const data = await api("/access/check", { silent: true });
      if (data.gate?.ok) {
        toast("Доступ открыт ✦", "success");
        await boot();
      } else {
        showGate(data.gate);
        toast("Пока не все каналы пройдены", "error");
      }
    } catch (err) {
      toast(err.message, "error");
      if (button) {
        button.disabled = false;
        button.innerHTML = `${icon("refresh")} Проверить доступ`;
      }
    }
  }

  /* ------------------------------ events ------------------------------ */
  document.addEventListener("click", (event) => {
    const navTarget = event.target.closest("[data-nav]");
    if (navTarget) {
      event.preventDefault();
      navigate(navTarget.dataset.nav);
      return;
    }

    const linkTarget = event.target.closest("[data-link]");
    if (linkTarget) {
      event.preventDefault();
      openLink(linkTarget.dataset.link);
      return;
    }

    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case "close-modal": closeModal(); break;
      case "nav-games": navigate("games"); break;
      case "nav-tasks": navigate("tasks"); break;
      case "open-daily": openDaily(); break;
      case "daily-claim": claimDaily(target); break;
      case "core-pulse": pulseCore(target); break;
      case "core-claim": claimCore(target.dataset.milestone, target); break;
      case "play-game": openGame(target.dataset.game); break;
      case "task-filter":
        state.taskFilter = target.dataset.filter || "all";
        renderTasks();
        break;
      case "open-task": openTask(target.dataset.task); break;
      case "task-check": checkTask(target.dataset.task, target); break;
      case "copy-ref": copyReferral(); break;
      case "share-ref": shareReferral(); break;
      case "open-promo": openPromo(); break;
      case "promo-submit": submitPromo(target); break;
      case "open-withdraw": openWithdraw(); break;
      case "wd-method":
        state.withdrawMethod = target.dataset.method || "";
        $$("#wdMethods .method-option").forEach((btn) => btn.classList.toggle("is-active", btn === target));
        haptic();
        break;
      case "wd-max": {
        const input = $("#wdAmount");
        if (input && !input.disabled) {
          input.value = String(Math.max(0, Math.floor(state.user?.stars || 0)));
          haptic();
        }
        break;
      }
      case "wd-submit": submitWithdraw(target); break;
      case "open-history": openHistory(); break;
      case "open-leaderboard": openLeaderboard(); break;
      case "open-edit": openEdit(); break;
      case "edit-avatar": selectEditAvatar(target.dataset.avatar); break;
      case "edit-save": saveProfile(target); break;
      case "open-rules": openRules(); break;
      case "gate-request": gateRequest(Number(target.dataset.id), target); break;
      case "gate-check": gateCheck(target); break;
      case "onboarding-submit": submitOnboarding(); break;
      default: break;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  /* ------------------------------ init ------------------------------ */
  function initTelegram() {
    try {
      if (!tg) return;
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.("#06060f");
      tg.setBackgroundColor?.("#06060f");
      tg.setBottomBarColor?.("#080814");
      tg.disableVerticalSwipes?.();
      tg.enableClosingConfirmation?.();
      tg.onEvent?.("themeChanged", () => { /* own theme stays stable */ });
    } catch (_) { /* ignore */ }
  }

  function bindStatic() {
    $("#fatalRetry")?.addEventListener("click", () => {
      hideLaunchScreens();
      $("#bootScreen")?.classList.remove("hidden");
      boot();
    });
    $("#promoButton")?.addEventListener("click", openPromo);
    $("#topAvatar")?.addEventListener("click", () => navigate("profile"));
    $$("[data-icon]").forEach((el) => {
      if (!el.innerHTML.trim()) el.innerHTML = icon(el.dataset.icon);
    });
  }

  initTelegram();
  bindStatic();
  startCooldownTicker();
  boot();

  try {
    window.__LUMENIX__ = { state, boot, openGame };
  } catch (_) { /* ignore */ }
})();
