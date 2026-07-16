const API_BASE = "https://warehousemanagerapi.onrender.com";

const state = {
  lang: localStorage.getItem("wm-lang") || "ru",
  activeTab: "batches",
  products: [],
  batches: [],
  pizza: [],
  formMode: null,
  editing: null,
};

const i18n = {
  ru: {
    title: "Менеджер склада",
    subtitle: "Облачный учёт сроков и запасов",
    online: "Онлайн",
    offline: "Оффлайн",
    products: "Товаров",
    batches: "Партий",
    soon: "Скоро",
    expired: "Просрочено",
    batchesTab: "Сроки",
    productsTab: "Товары",
    pizzaTab: "Пицца",
    searchBatch: "Поиск товара или места...",
    searchProduct: "Поиск по товарам...",
    searchPizza: "Поиск по пицце...",
    all: "Все",
    ok: "Нормально",
    week: "Неделя / сегодня",
    addBatch: "+ Партия",
    addProduct: "+ Товар",
    addPizza: "+ Товар",
    edit: "Изменить",
    delete: "Удалить",
    set: "Задать",
    loading: "Загрузка...",
    empty: "Ничего не найдено",
    statusExpired: "Просрочено",
    statusToday: "Сегодня",
    statusSoon: "На этой неделе",
    statusOk: "Нормально",
    daysLeft: "Осталось дней",
    storage: "Где лежит",
    expiry: "Срок годности",
    quantity: "Количество",
    note: "Заметка",
    product: "Товар",
    name: "Название",
    save: "Сохранить",
    cancel: "Отмена",
    confirm: "Подтверждение",
    deleteQuestion: "Удалить выбранную запись?",
    success: "Готово",
    error: "Ошибка",
    apiWake: "Первое подключение к бесплатному Render может занять до минуты.",
    productNameRequired: "Введите название товара.",
    quantityInvalid: "Количество должно быть целым числом от 0.",
    dateRequired: "Выберите срок годности.",
    productRequired: "Выберите товар.",
    wall: "Wall",
    toGo: "To Go",
    cooler: "Cooler",
  },
  en: {
    title: "Warehouse Manager",
    subtitle: "Cloud expiry and inventory tracking",
    online: "Online",
    offline: "Offline",
    products: "Products",
    batches: "Batches",
    soon: "Soon",
    expired: "Expired",
    batchesTab: "Expiry",
    productsTab: "Products",
    pizzaTab: "Pizza",
    searchBatch: "Search product or storage...",
    searchProduct: "Search products...",
    searchPizza: "Search pizza inventory...",
    all: "All",
    ok: "OK",
    week: "Week / today",
    addBatch: "+ Batch",
    addProduct: "+ Product",
    addPizza: "+ Item",
    edit: "Edit",
    delete: "Delete",
    set: "Set",
    loading: "Loading...",
    empty: "Nothing found",
    statusExpired: "Expired",
    statusToday: "Today",
    statusSoon: "This week",
    statusOk: "OK",
    daysLeft: "Days left",
    storage: "Storage",
    expiry: "Expiry date",
    quantity: "Quantity",
    note: "Note",
    product: "Product",
    name: "Name",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirmation",
    deleteQuestion: "Delete the selected record?",
    success: "Done",
    error: "Error",
    apiWake: "The first connection to the free Render service may take up to a minute.",
    productNameRequired: "Enter the product name.",
    quantityInvalid: "Quantity must be a whole number of 0 or more.",
    dateRequired: "Choose an expiry date.",
    productRequired: "Choose a product.",
    wall: "Wall",
    toGo: "To Go",
    cooler: "Cooler",
  }
};

const $ = (id) => document.getElementById(id);
const t = (key) => i18n[state.lang][key] ?? key;

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  applyLanguage();
  registerServiceWorker();
  loadAll();
});

function bindEvents() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  $("refreshButton").addEventListener("click", loadAll);
  $("statusButton").addEventListener("click", loadAll);
  $("langButton").addEventListener("click", toggleLanguage);

  $("batchSearch").addEventListener("input", renderBatches);
  $("batchFilter").addEventListener("change", renderBatches);
  $("productSearch").addEventListener("input", renderProducts);
  $("pizzaSearch").addEventListener("input", renderPizza);

  $("addBatchButton").addEventListener("click", () => openBatchForm());
  $("addProductButton").addEventListener("click", () => openProductForm());
  $("addPizzaButton").addEventListener("click", () => openPizzaForm());

  $("entityForm").addEventListener("submit", saveForm);
  $("cancelButton").addEventListener("click", closeForm);
  $("closeDialogButton").addEventListener("click", closeForm);
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  $("appTitle").textContent = t("title");
  $("subtitle").textContent = t("subtitle");
  $("productsLabel").textContent = t("products");
  $("batchesLabel").textContent = t("batches");
  $("soonLabel").textContent = t("soon");
  $("expiredLabel").textContent = t("expired");
  $("batchesTab").textContent = t("batchesTab");
  $("productsTab").textContent = t("productsTab");
  $("pizzaTab").textContent = t("pizzaTab");
  $("batchSearch").placeholder = t("searchBatch");
  $("productSearch").placeholder = t("searchProduct");
  $("pizzaSearch").placeholder = t("searchPizza");
  $("addBatchButton").textContent = t("addBatch");
  $("addProductButton").textContent = t("addProduct");
  $("addPizzaButton").textContent = t("addPizza");
  $("loadingText").textContent = t("loading");
  $("cancelButton").textContent = t("cancel");
  $("saveButton").textContent = t("save");
  $("confirmTitle").textContent = t("confirm");
  $("confirmCancel").textContent = t("cancel");
  $("confirmOk").textContent = t("delete");
  $("langButton").textContent = state.lang === "ru" ? "EN" : "RU";

  const filter = $("batchFilter");
  filter.options[0].textContent = t("all");
  filter.options[1].textContent = t("ok");
  filter.options[2].textContent = t("week");
  filter.options[3].textContent = t("expired");

  setConnectionState($("statusButton").classList.contains("online"));
  renderAll();
}

function toggleLanguage() {
  state.lang = state.lang === "ru" ? "en" : "ru";
  localStorage.setItem("wm-lang", state.lang);
  applyLanguage();
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  $(`${tab}View`).classList.add("active");
}

async function loadAll() {
  showLoading(true);
  try {
    const [health, products, batches, pizza] = await Promise.all([
      fetchJson("/api/health", { timeout: 70000, allowEmpty: true }).then(() => true).catch(() => false),
      fetchJson("/api/products", { timeout: 70000 }),
      fetchJson("/api/batches", { timeout: 70000 }),
      fetchJson("/api/pizza", { timeout: 70000 }),
    ]);

    state.products = Array.isArray(products) ? products : [];
    state.batches = Array.isArray(batches) ? batches : [];
    state.pizza = Array.isArray(pizza) ? pizza : [];

    setConnectionState(health);
    renderAll();
  } catch (error) {
    setConnectionState(false);
    showToast(`${t("error")}: ${error.message}. ${t("apiWake")}`, "error", 6500);
  } finally {
    showLoading(false);
  }
}

async function fetchJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout ?? 30000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`${response.status} ${response.statusText}${detail ? ` — ${detail}` : ""}`);
    }
    if (options.allowEmpty) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Request timeout");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function renderAll() {
  renderStats();
  renderBatches();
  renderProducts();
  renderPizza();
}

function renderStats() {
  const expired = state.batches.filter((x) => Number(x.daysLeft) < 0).length;
  const soon = state.batches.filter((x) => Number(x.daysLeft) >= 0 && Number(x.daysLeft) <= 7).length;
  $("productsCount").textContent = state.products.length;
  $("batchesCount").textContent = state.batches.length;
  $("soonCount").textContent = soon;
  $("expiredCount").textContent = expired;
}

function renderBatches() {
  const query = $("batchSearch").value.trim().toLowerCase();
  const filter = $("batchFilter").value;

  const rows = state.batches
    .filter((item) => {
      const matchText = `${item.productName ?? ""} ${item.location ?? ""}`.toLowerCase().includes(query);
      const days = Number(item.daysLeft);
      const matchFilter =
        filter === "all" ||
        (filter === "expired" && days < 0) ||
        (filter === "soon" && days >= 0 && days <= 7) ||
        (filter === "ok" && days > 7);
      return matchText && matchFilter;
    })
    .sort((a, b) => Number(a.daysLeft) - Number(b.daysLeft));

  $("batchesList").innerHTML = rows.length ? rows.map(batchCard).join("") : emptyHtml();
}

function batchCard(item) {
  const status = getBatchStatus(item);
  return `
    <article class="data-card status-${status.key}">
      <div class="card-content">
        <div class="card-main">
          <h3>${escapeHtml(item.productName)}</h3>
          <span class="status-pill ${status.pill}">${status.label}</span>
        </div>
        <div><span class="meta-label">${t("daysLeft")}</span><span class="meta-value">${item.daysLeft}</span></div>
        <div><span class="meta-label">${t("storage")}</span><span class="meta-value">${escapeHtml(item.location || "—")}</span></div>
        <div><span class="meta-label">${t("expiry")}</span><span class="meta-value">${formatDate(item.expiryDate)}</span></div>
      </div>
      <div class="card-actions">
        <button class="card-action" onclick="openBatchForm(${item.id})">${t("edit")}</button>
        <button class="card-action delete" onclick="deleteEntity('batch', ${item.id})">${t("delete")}</button>
      </div>
    </article>`;
}

function renderProducts() {
  const query = $("productSearch").value.trim().toLowerCase();
  const rows = state.products
    .filter((item) => `${item.name ?? ""} ${item.location ?? ""} ${item.note ?? ""}`.toLowerCase().includes(query))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  $("productsList").innerHTML = rows.length ? rows.map(productCard).join("") : emptyHtml();
}

function productCard(item) {
  return `
    <article class="data-card">
      <div class="card-content">
        <div class="card-main">
          <h3>${escapeHtml(item.name)}</h3>
          <p>${escapeHtml(item.note || "—")}</p>
        </div>
        <div><span class="meta-label">${t("storage")}</span><span class="meta-value">${escapeHtml(item.location || "—")}</span></div>
      </div>
      <div class="card-actions">
        <button class="card-action" onclick="openProductForm(${item.id})">${t("edit")}</button>
        <button class="card-action delete" onclick="deleteEntity('product', ${item.id})">${t("delete")}</button>
      </div>
    </article>`;
}

function renderPizza() {
  const query = $("pizzaSearch").value.trim().toLowerCase();
  const rows = state.pizza
    .filter((item) => (item.name || "").toLowerCase().includes(query))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  $("pizzaList").innerHTML = rows.length ? rows.map(pizzaCard).join("") : emptyHtml();
}

function pizzaCard(item) {
  return `
    <article class="data-card">
      <div class="card-content">
        <div class="card-main"><h3>${escapeHtml(item.name)}</h3></div>
        <div><span class="meta-label">${t("quantity")}</span><span class="meta-value quantity-badge">${item.quantity}</span></div>
      </div>
      <div class="card-actions">
        <button class="card-action quantity" onclick="changePizza(${item.id}, -1)">−</button>
        <button class="card-action quantity" onclick="changePizza(${item.id}, 1)">+</button>
        <button class="card-action" onclick="openPizzaForm(${item.id})">${t("set")}</button>
        <button class="card-action delete" onclick="deleteEntity('pizza', ${item.id})">${t("delete")}</button>
      </div>
    </article>`;
}

function getBatchStatus(item) {
  const days = Number(item.daysLeft);
  if (days < 0) return { key: "expired", pill: "expired", label: t("statusExpired") };
  if (days === 0) return { key: "today", pill: "today", label: t("statusToday") };
  if (days <= 7) return { key: "soon", pill: "soon", label: t("statusSoon") };
  return { key: "ok", pill: "ok", label: t("statusOk") };
}

function openProductForm(id = null) {
  const item = id ? state.products.find((x) => x.id === id) : null;
  state.formMode = "product";
  state.editing = item || null;
  $("dialogTitle").textContent = item ? t("edit") : t("addProduct");
  $("formFields").innerHTML = `
    ${field("name", t("name"), "text", item?.name || "", true)}
    ${selectField("location", t("storage"), ["Wall", "To Go", "Cooler"], item?.location || "Wall")}
    ${textareaField("note", t("note"), item?.note || "")}
  `;
  $("formDialog").showModal();
}

function openBatchForm(id = null) {
  const item = id ? state.batches.find((x) => x.id === id) : null;
  state.formMode = "batch";
  state.editing = item || null;
  $("dialogTitle").textContent = item ? t("edit") : t("addBatch");
  const options = state.products.map((p) => ({ value: p.id, label: p.name }));
  $("formFields").innerHTML = `
    ${selectObjectField("productId", t("product"), options, item?.productId || "", true)}
    ${field("quantity", t("quantity"), "number", item?.quantity ?? 1, true, 'min="0" step="1"')}
    ${field("expiryDate", t("expiry"), "date", toDateInput(item?.expiryDate), true)}
  `;
  $("formDialog").showModal();
}

function openPizzaForm(id = null) {
  const item = id ? state.pizza.find((x) => x.id === id) : null;
  state.formMode = "pizza";
  state.editing = item || null;
  $("dialogTitle").textContent = item ? t("edit") : t("addPizza");
  $("formFields").innerHTML = `
    ${field("name", t("name"), "text", item?.name || "", true)}
    ${field("quantity", t("quantity"), "number", item?.quantity ?? 0, true, 'min="0" step="1"')}
  `;
  $("formDialog").showModal();
}

function closeForm() {
  $("formDialog").close();
  state.formMode = null;
  state.editing = null;
}

async function saveForm(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData($("entityForm")));
  showLoading(true);
  try {
    if (state.formMode === "product") await saveProduct(data);
    if (state.formMode === "batch") await saveBatch(data);
    if (state.formMode === "pizza") await savePizza(data);
    closeForm();
    await loadAll();
    showToast(t("success"), "success");
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error", 6000);
  } finally {
    showLoading(false);
  }
}

async function saveProduct(data) {
  if (!data.name.trim()) throw new Error(t("productNameRequired"));
  const method = state.editing ? "PUT" : "POST";
  const path = state.editing ? `/api/products/${state.editing.id}` : "/api/products";
  await fetchJson(path, {
    method,
    body: JSON.stringify({ name: data.name.trim(), location: data.location, note: data.note.trim() }),
    allowEmpty: true,
  });
}

async function saveBatch(data) {
  const quantity = Number(data.quantity);
  if (!data.productId) throw new Error(t("productRequired"));
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error(t("quantityInvalid"));
  if (!data.expiryDate) throw new Error(t("dateRequired"));

  const method = state.editing ? "PUT" : "POST";
  const path = state.editing ? `/api/batches/${state.editing.id}` : "/api/batches";
  await fetchJson(path, {
    method,
    body: JSON.stringify({
      productId: Number(data.productId),
      quantity,
      expiryDate: data.expiryDate,
    }),
    allowEmpty: true,
  });
}

async function savePizza(data) {
  const quantity = Number(data.quantity);
  if (!data.name.trim()) throw new Error(t("productNameRequired"));
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error(t("quantityInvalid"));

  const method = state.editing ? "PUT" : "POST";
  const path = state.editing ? `/api/pizza/${state.editing.id}` : "/api/pizza";
  await fetchJson(path, {
    method,
    body: JSON.stringify({ name: data.name.trim(), quantity }),
    allowEmpty: true,
  });
}

async function changePizza(id, delta) {
  showLoading(true);
  try {
    await fetchJson(`/api/pizza/${id}/quantity/delta`, {
      method: "PATCH",
      body: JSON.stringify({ delta }),
      allowEmpty: true,
    });
    await loadAll();
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

async function deleteEntity(type, id) {
  const accepted = await confirmAction(t("deleteQuestion"));
  if (!accepted) return;

  const paths = {
    product: `/api/products/${id}`,
    batch: `/api/batches/${id}`,
    pizza: `/api/pizza/${id}`,
  };

  showLoading(true);
  try {
    await fetchJson(paths[type], { method: "DELETE", allowEmpty: true });
    await loadAll();
    showToast(t("success"), "success");
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

function confirmAction(text) {
  $("confirmText").textContent = text;
  $("confirmDialog").showModal();
  return new Promise((resolve) => {
    const handler = () => {
      $("confirmDialog").removeEventListener("close", handler);
      resolve($("confirmDialog").returnValue === "ok");
    };
    $("confirmDialog").addEventListener("close", handler);
  });
}

function field(name, label, type, value, required = false, extra = "") {
  return `<label class="field-label">${escapeHtml(label)}
    <input class="field-input" name="${name}" type="${type}" value="${escapeAttr(String(value))}" ${required ? "required" : ""} ${extra} />
  </label>`;
}

function textareaField(name, label, value) {
  return `<label class="field-label">${escapeHtml(label)}
    <textarea class="field-textarea" name="${name}">${escapeHtml(value)}</textarea>
  </label>`;
}

function selectField(name, label, values, selected) {
  return `<label class="field-label">${escapeHtml(label)}
    <select class="field-select" name="${name}">
      ${values.map((v) => `<option value="${escapeAttr(v)}" ${v === selected ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
    </select>
  </label>`;
}

function selectObjectField(name, label, values, selected, required = false) {
  return `<label class="field-label">${escapeHtml(label)}
    <select class="field-select" name="${name}" ${required ? "required" : ""}>
      <option value="">—</option>
      ${values.map((v) => `<option value="${v.value}" ${Number(v.value) === Number(selected) ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
    </select>
  </label>`;
}

function setConnectionState(online) {
  $("statusButton").classList.toggle("online", online);
  $("statusButton").classList.toggle("offline", !online);
  $("statusText").textContent = online ? t("online") : t("offline");
}

function showLoading(show) { $("loading").classList.toggle("hidden", !show); }

let toastTimer;
function showToast(message, type = "", duration = 3200) {
  clearTimeout(toastTimer);
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toastTimer = setTimeout(() => toast.classList.add("hidden"), duration);
}

function emptyHtml() { return `<div class="empty">${t("empty")}</div>`; }

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }).format(date);
}

function toDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}
function escapeAttr(value = "") { return escapeHtml(value); }

async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("./sw.js"); } catch { /* non-fatal */ }
  }
}

window.openProductForm = openProductForm;
window.openBatchForm = openBatchForm;
window.openPizzaForm = openPizzaForm;
window.deleteEntity = deleteEntity;
window.changePizza = changePizza;
