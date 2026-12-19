import { BASE } from "./config.js";
import { loadCatalog, loadFeatured, loadSettings } from "./data.js";

const [apps, featured, settings] = await Promise.all([loadCatalog(), loadFeatured(), loadSettings()]);
const view = document.querySelector("#view");
const title = document.querySelector("#page-title");
const dateLabel = document.querySelector("#date-label");
const detailDialog = document.querySelector("#detail-dialog");
const installDialog = document.querySelector("#install-dialog");
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const titles = { today: "Сегодня", games: "Игры", apps: "Приложения", search: "Поиск" };
const categories = settings.categories || [];
let listSeq = 0;
const sectionLists = new Map();

dateLabel.textContent = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

function iconContent(app, size = "") {
  return app.icon
    ? `<img loading="lazy" src="${esc(app.icon)}" alt="">`
    : `<span class="fallback-icon ${size}" aria-hidden="true">${esc(app.name?.trim()?.[0] || "L")}</span>`;
}

function row(app) {
  return `<article class="app-row tap" data-app="${esc(app.id)}" tabindex="0" role="button" aria-label="О приложении ${esc(app.name)}"><div class="app-icon">${iconContent(app)}</div><div class="row-copy"><strong>${esc(app.name)}</strong><small>${esc(app.short || app.category || "Веб-приложение")}</small></div><button class="get-button" data-get="${esc(app.id)}">Получить</button></article>`;
}

function section(name, list) {
  const key = `app-list-${++listSeq}`;
  sectionLists.set(key, list);
  const initial = list.slice(0, 30);
  return `<section class="section"><div class="section-heading"><h2>${esc(name)}</h2><small>${list.length} приложений</small></div><div class="app-list" id="${key}" data-shown="${initial.length}">${list.length ? initial.map(row).join("") : '<p class="empty">Пока здесь пусто</p>'}</div>${list.length > 30 ? `<button class="chip" data-more="${key}">Показать ещё</button>` : ""}</section>`;
}

function cards() {
  return `<section class="section"><div class="section-heading"><h2>Подборки</h2><small>Для вас</small></div><div class="feature-row">${featured.map(item => `<article class="feature-card tap" style="--g1:${esc(item.gradient?.[0] || "#1478c8")};--g2:${esc(item.gradient?.[1] || "#5742aa")}"><div><span class="feature-kicker">LUMEN ВЫБИРАЕТ</span><h3>${esc(item.title)}</h3><p>${esc(item.subtitle)}</p></div><div class="feature-kicker">${(item.appIds || []).length} ПРИЛОЖЕНИЯ</div></article>`).join("")}</div></section>`;
}

function chips(list) {
  return `<div class="category-chips">${list.map(category => `<span class="chip">${esc(category.emoji)} ${esc(category.name)}</span>`).join("")}</div>`;
}

function render() {
  listSeq = 0;
  sectionLists.clear();
  const tab = location.hash.slice(1) || "today";
  title.textContent = titles[tab] || titles.today;
  document.querySelectorAll("[data-tab]").forEach(link => link.classList.toggle("active", link.dataset.tab === tab));
  if (tab === "today") view.innerHTML = cards() + section("Популярное", apps.slice(0, 8)) + section("Недавно добавили", apps.slice(-4));
  else if (tab === "games") view.innerHTML = chips(categories.filter(category => category.id === "Игры")) + cards() + section("Игры в каталоге", apps.filter(app => app.category === "Игры"));
  else if (tab === "apps") {
    const groups = categories.map(category => section(category.name, apps.filter(app => app.category === category.id))).join("");
    const repo = `${location.hostname.split(".")[0]}/${BASE.split("/").filter(Boolean)[0] || location.hostname}`;
    view.innerHTML = chips(categories) + cards() + groups + `<section class="section suggest-block"><span class="suggest-glyph">＋</span><div><h2>Не нашли нужное?</h2><p>Предложите приложение для каталога.</p><a class="chip" href="https://github.com/${esc(repo)}/issues/new?template=suggest-app.yml">Предложить приложение</a></div></section>`;
  } else {
    view.innerHTML = `<label class="searchbox"><span>⌕</span><input id="search-input" type="search" placeholder="Приложения и сервисы" autocomplete="off"></label><div id="search-results">${section("Популярное", apps.slice(0, 5))}</div>`;
    document.querySelector("#search-input").addEventListener("input", event => {
      const query = event.target.value.trim().toLocaleLowerCase("ru");
      const matches = apps.filter(app => [app.name, app.description, app.short, app.category, new URL(app.url).hostname].some(value => String(value || "").toLocaleLowerCase("ru").includes(query)));
      listSeq = 0;
      sectionLists.clear();
      document.querySelector("#search-results").innerHTML = section(query ? "Результаты" : "Популярное", query ? matches : apps.slice(0, 5));
    });
  }
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
}

function openInstall(app) {
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const content = document.querySelector("#install-content");
  content.innerHTML = `<div class="sheet-grabber"></div><button class="close-button" data-close-install aria-label="Закрыть">×</button><div class="install-heading"><div class="app-icon">${iconContent(app)}</div><div><h2>${esc(app.name)}</h2><p>${esc(new URL(app.url).hostname)}</p></div></div><p class="install-intro">Выберите, как добавить приложение на устройство.</p><a class="install-option" href="${BASE}i/${encodeURIComponent(app.id)}/"><span class="option-icon">⌂</span><span><strong>Установить PWA</strong><small>Откроется инструкция для Safari</small></span><b>›</b></a>${ios ? `<a class="install-option" href="${BASE}p/${encodeURIComponent(app.id)}.mobileconfig"><span class="option-icon">＋</span><span><strong>Профиль конфигурации</strong><small>Добавит ярлык на экран «Домой»</small></span><b>›</b></a><p class="install-hint">После загрузки: Настройки → Профиль загружен → Установить.</p><button class="chip download-profile" data-blob="${esc(app.id)}">Не открывается? Скачать профиль</button>` : ""}${app.hasManifest === false ? '<p class="install-hint">У сайта нет веб-манифеста — ярлык будет базовым.</p>' : ""}<a class="open-site" href="${esc(app.url)}" target="_blank" rel="noopener">Открыть сайт</a>`;
  if (!installDialog.open) installDialog.showModal();
}

function detailMarkup(app, detail) {
  const screenshots = detail.screenshots || app.screenshots || [];
  const host = new URL(app.url).hostname;
  const cover = screenshots[0]
    ? `<img class="detail-cover-image" src="${esc(screenshots[0])}" alt="Предварительный просмотр ${esc(app.name)}" loading="lazy">`
    : `<div class="detail-cover-fallback"><div class="cover-orb"></div><div class="cover-app-icon">${iconContent(app)}</div><span class="cover-caption">${esc(app.category || "Веб-приложение")}</span></div>`;
  return `<div class="detail-page"><header class="detail-toolbar"><button class="round-control" data-close-detail aria-label="Назад">‹</button><span class="detail-brand">LUMEN STORE</span><button class="round-control share-app" data-share="${esc(app.id)}" aria-label="Поделиться">↥</button></header><div class="detail-cover">${cover}<div class="cover-shade"></div><div class="cover-title"><span>${esc(app.category || "Веб-приложение")}</span><h2>${esc(app.name)}</h2><p>${esc(app.short || "Откройте веб-приложение в Lumen Store")}</p></div></div><section class="detail-overview"><div class="detail-identity"><div class="app-icon detail-icon">${iconContent(app)}</div><div class="identity-copy"><h1>${esc(app.name)}</h1><a href="${esc(app.url)}" target="_blank" rel="noopener">${esc(detail.developer || host)}</a></div><button class="get-button detail-get" data-get="${esc(app.id)}">Получить</button></div><div class="info-grid"><div><strong>${esc(app.category || "Прочее")}</strong><small>Категория</small></div><div><strong>${detail.hasManifest === false ? "Ярлык" : "PWA"}</strong><small>Формат</small></div><div><strong>${esc(host.replace(/^www\./, ""))}</strong><small>Сайт</small></div></div></section>${screenshots.length ? `<section class="detail-section preview-section"><div class="section-heading"><h2>Скриншоты</h2><small>${screenshots.length} кадра</small></div><div class="screens-carousel">${screenshots.map((src, index) => `<figure class="screen-frame" style="--frame-index:${index}"><img loading="lazy" src="${esc(src)}" alt="Экран ${index + 1} приложения ${esc(app.name)}"><figcaption>Экран ${index + 1}</figcaption></figure>`).join("")}</div></section>` : `<section class="detail-section preview-section"><div class="section-heading"><h2>Предварительный просмотр</h2><small>Скоро</small></div><div class="screens-placeholder"><div class="placeholder-phone"><div class="placeholder-top"></div><div class="placeholder-logo">${iconContent(app)}</div><span></span><span></span><span></span></div><div><strong>Скриншоты появятся позже</strong><p>Пока можно открыть сайт и посмотреть приложение в действии.</p></div></div></section>`}<section class="detail-section"><div class="section-heading"><h2>Об этом приложении</h2><span class="section-arrow">›</span></div><p class="detail-description">${esc(detail.description || app.description || app.short || `Откройте ${app.name} в браузере или добавьте его на экран устройства.`)}</p><a class="website-link" href="${esc(app.url)}" target="_blank" rel="noopener"><span><strong>${esc(detail.developer || host)}</strong><small>Разработчик · веб-сайт</small></span><b>↗</b></a></section><section class="detail-section install-promo"><span class="promo-icon">✦</span><div><strong>Всегда под рукой</strong><p>Добавьте ярлык на главный экран и открывайте в один тап.</p></div><button class="get-button" data-get="${esc(app.id)}">Добавить</button></section><footer class="detail-footer">Информация загружена из открытых данных сайта · <a href="${esc(app.url)}" target="_blank" rel="noopener">Перейти на сайт</a></footer></div>`;
}

async function openApp(id) {
  const app = apps.find(item => item.id === id);
  if (!app) return;
  let detail = app;
  try {
    const response = await fetch(`${BASE}data/apps/${encodeURIComponent(id)}.json`);
    if (response.ok) detail = await response.json();
  } catch { /* The lightweight catalog still contains enough data to render the page. */ }
  document.querySelector("#detail-content").innerHTML = detailMarkup(app, detail);
  if (!detailDialog.open) detailDialog.showModal();
}

document.addEventListener("click", async event => {
  const more = event.target.closest("[data-more]");
  if (more) {
    const key = more.dataset.more;
    const list = sectionLists.get(key) || [];
    const box = document.getElementById(key);
    const shown = Number(box?.dataset.shown || 0);
    const next = list.slice(shown, shown + 30);
    if (box) { box.insertAdjacentHTML("beforeend", next.map(row).join("")); box.dataset.shown = String(shown + next.length); }
    if (shown + next.length >= list.length) more.remove();
    return;
  }
  const get = event.target.closest("[data-get]");
  if (get) { event.stopPropagation(); openInstall(apps.find(app => app.id === get.dataset.get)); return; }
  if (event.target.closest("[data-close-detail]")) { closeDialog(detailDialog); return; }
  if (event.target.closest("[data-close-install]")) { closeDialog(installDialog); return; }
  if (event.target.closest("[data-blob]")) {
    const app = apps.find(item => item.id === event.target.closest("[data-blob]").dataset.blob);
    try {
      const response = await fetch(`${BASE}p/${encodeURIComponent(app.id)}.mobileconfig`);
      const blob = new Blob([await response.text()], { type: "application/x-apple-aspen-config" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = `${app.id}.mobileconfig`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch { /* The regular profile link remains available in the sheet. */ }
    return;
  }
  if (event.target.closest("[data-share]")) {
    const app = apps.find(item => item.id === event.target.closest("[data-share]").dataset.share);
    if (navigator.share) navigator.share({ title: app.name, url: app.url }).catch(() => {});
    else { await navigator.clipboard?.writeText(app.url); }
    return;
  }
  const item = event.target.closest("[data-app]");
  if (item) openApp(item.dataset.app);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") { closeDialog(installDialog); closeDialog(detailDialog); }
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-app]")) openApp(event.target.dataset.app);
});
window.addEventListener("hashchange", render);
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE }).catch(() => {});
