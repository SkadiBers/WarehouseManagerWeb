const DEFAULT_API_BASE = "https://warehousemanagerapi.onrender.com";
const DEPARTMENT_MARKER = /\[\[wm-department:(?<id>[a-z0-9_-]+)\]\]/i;
const DEPARTMENT_MARKER_GLOBAL = /\[\[wm-department:[a-z0-9_-]+\]\]/gi;
const PRODUCT_NAME_MARKER = /^\[wm:(?<id>[a-z0-9_-]+)\]\s*/i;
const BARCODE_MARKER = /\[\[wm-barcode:(?<value>[A-Za-z0-9._-]{3,128})\]\]/;
const BARCODE_MARKER_GLOBAL = /\[\[wm-barcode:[A-Za-z0-9._-]{3,128}\]\]/g;
const PRICE_MARKER = /\[\[wm-price:(?<value>\d{1,9}(?:\.\d{1,2})?)\]\]/;
const PRICE_MARKER_GLOBAL = /\[\[wm-price:\d{1,9}(?:\.\d{1,2})?\]\]/g;

const departments = [
  { id: "deli", nameRu: "Дели", nameEn: "Deli", icon: "🥪", supportsPizza: true },
  { id: "meat", nameRu: "Мясной", nameEn: "Meat", icon: "🥩" },
  { id: "dairy", nameRu: "Молочный", nameEn: "Dairy", icon: "🥛" },
  { id: "produce", nameRu: "Овощи и фрукты", nameEn: "Produce", icon: "🥦" },
  { id: "bakery", nameRu: "Пекарня", nameEn: "Bakery", icon: "🥖" },
  { id: "frozen", nameRu: "Замороженные продукты", nameEn: "Frozen", icon: "❄️" },
  { id: "seafood", nameRu: "Морепродукты", nameEn: "Seafood", icon: "🐟" },
  { id: "grocery", nameRu: "Бакалея", nameEn: "Grocery", icon: "🛒" },
];

const state = {
  lang: localStorage.getItem("wm-lang") || "ru",
  activeTab: "batches",
  departmentId: normalizeDepartmentId(localStorage.getItem("wm-department")),
  defaultApiBase: normalizeApiUrl(localStorage.getItem("wm-api-default")) || DEFAULT_API_BASE,
  departmentApiUrls: readDepartmentApiUrls(),
  products: [],
  batches: [],
  pizza: [],
  formMode: null,
  editing: null,
  restoringBatch: false,
  isLoading: false,
  loadToken: 0,
  departmentDialogRequired: true,
};

let productPhotoDraft = createEmptyPhotoDraft();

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
    searchProductPicker: "Начните вводить название товара...",
    all: "Все",
    ok: "Нормально",
    week: "Неделя / сегодня",
    addBatch: "+ Партия",
    addProduct: "+ Товар",
    addPizza: "+ Товар",
    edit: "Изменить",
    delete: "Удалить",
    set: "Задать",
    loading: "Синхронизация...",
    empty: "Ничего не найдено",
    noProducts: "В этом отделе пока нет товаров. Сначала добавьте товар во вкладке «Товары».",
    noProductMatches: "Совпадений не найдено",
    statusExpired: "Просрочено",
    statusToday: "Сегодня",
    statusSoon: "На этой неделе",
    statusOk: "Нормально",
    statusConfirmed: "Проверено",
    statusUnavailable: "Сейчас нет",
    daysLeft: "Осталось дней",
    storage: "Где лежит",
    expiry: "Срок годности",
    quantity: "Количество",
    barcode: "Штрихкод",
    price: "Цена ($)",
    note: "Заметка",
    photo: "Фото",
    choosePhoto: "Сделать или выбрать фото",
    removePhoto: "Удалить фото",
    noPhoto: "Фото пока нет",
    photoHint: "На телефоне можно открыть камеру или выбрать снимок. Программа сама уменьшит файл.",
    photoPreparing: "Подготавливаю фото…",
    photoReady: "Фото готово к сохранению",
    photoInvalid: "Выберите изображение размером не более 25 МБ.",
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
    productRequired: "Выберите товар из списка текущего отдела.",
    scanBarcode: "Сканировать штрихкод",
    quickReceive: "Быстрое поступление по штрихкоду",
    quickReceiveButton: "▣ Поступление",
    quickReceiveHint: "Товар найден. Укажите новый срок годности и при необходимости измените цену.",
    newExpiry: "Новый срок годности",
    newPrice: "Новая цена ($)",
    receivedSuccess: "Поступление добавлено. Товар снова в наличии.",
    receiptDatePast: "Срок годности нового поступления не может быть в прошлом.",
    barcodeHint: "Наведите камеру на штрихкод или введите код вручную.",
    barcodeScanning: "Камера включена. Ищу штрихкод…",
    cameraUnavailable: "Автоматическое распознавание недоступно. Введите код вручную или используйте USB/Bluetooth-сканер.",
    barcodeInvalid: "Штрихкод должен содержать от 3 до 128 букв, цифр, точек, дефисов или подчёркиваний.",
    barcodeNotFound: "Товар с таким штрихкодом в этом отделе не найден.",
    barcodeDuplicate: "Этот штрихкод уже назначен другому товару в данном отделе.",
    priceInvalid: "Цена должна быть положительным числом, не более двух знаков после запятой.",
    useBarcode: "Использовать код",
    unavailable: "Сейчас нет",
    checkedProduct: "Проверил товар",
    confirmCheckButton: "Подтвердить",
    checkQuestionWithReplacement: "Подтвердить проверку товара? Найдена более новая активная партия, поэтому эта партия получит статус «Проверено».",
    checkQuestionUnavailable: "Подтвердить проверку товара? Более новая активная партия не найдена, поэтому товар получит статус «Сейчас нет».",
    restoreProduct: "Вернуть товар",
    restoreProductHint: "Выберите новый срок годности поступившего товара.",
    wall: "Wall",
    toGo: "To Go",
    cooler: "Cooler",
    chooseDepartment: "Выберите отдел",
    chooseDepartmentHint: "Будут показаны только товары и сроки выбранного отдела.",
    rememberedDepartment: "Последний выбранный отдел будет выделен.",
    department: "Отдел",
    sharedDb: "общая БД",
    separateDb: "отдельная БД",
    settings: "Настройки подключения",
    defaultApi: "Основной API URL",
    departmentApis: "Отдельные API отделов",
    departmentApisHint: "Оставьте поле пустым, чтобы отдел использовал общую облачную базу с логическим разделением. Отдельный URL подключает отдел к другой базе.",
    invalidApiUrl: "API URL должен использовать HTTPS. HTTP разрешён только для localhost.",
    settingsSaved: "Настройки подключения сохранены.",
    autoSync: "Автосинхронизация каждые 60 секунд",
    openDepartment: "Открыть отдел",
    changeDepartment: "Сменить отдел",
    preparing: "Подготовка рабочего места",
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
    searchProductPicker: "Start typing a product name...",
    all: "All",
    ok: "OK",
    week: "Week / today",
    addBatch: "+ Batch",
    addProduct: "+ Product",
    addPizza: "+ Item",
    edit: "Edit",
    delete: "Delete",
    set: "Set",
    loading: "Syncing...",
    empty: "Nothing found",
    noProducts: "There are no products in this department yet. Add a product in the Products tab first.",
    noProductMatches: "No matches found",
    statusExpired: "Expired",
    statusToday: "Today",
    statusSoon: "This week",
    statusOk: "OK",
    statusConfirmed: "Checked",
    statusUnavailable: "Now unavailable",
    daysLeft: "Days left",
    storage: "Storage",
    expiry: "Expiry date",
    quantity: "Quantity",
    barcode: "Barcode",
    price: "Price ($)",
    note: "Note",
    photo: "Photo",
    choosePhoto: "Take or choose photo",
    removePhoto: "Remove photo",
    noPhoto: "No photo yet",
    photoHint: "On a phone you can open the camera or choose a picture. The app reduces it automatically.",
    photoPreparing: "Preparing photo…",
    photoReady: "Photo is ready to save",
    photoInvalid: "Choose an image no larger than 25 MB.",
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
    productRequired: "Choose a product from the current department list.",
    scanBarcode: "Scan barcode",
    quickReceive: "Quick receipt by barcode",
    quickReceiveButton: "▣ Receipt",
    quickReceiveHint: "Product found. Enter the new expiry date and change the price if needed.",
    newExpiry: "New expiry date",
    newPrice: "New price ($)",
    receivedSuccess: "Receipt added. The product is available again.",
    receiptDatePast: "The expiry date for a new receipt cannot be in the past.",
    barcodeHint: "Point the camera at a barcode or enter the code manually.",
    barcodeScanning: "Camera is active. Looking for a barcode…",
    cameraUnavailable: "Automatic scanning is unavailable. Enter the code manually or use a USB/Bluetooth scanner.",
    barcodeInvalid: "A barcode must contain 3 to 128 letters, digits, dots, hyphens or underscores.",
    barcodeNotFound: "No product with this barcode was found in the current department.",
    barcodeDuplicate: "This barcode is already assigned to another product in this department.",
    priceInvalid: "Price must be a positive number with no more than two decimal places.",
    useBarcode: "Use code",
    unavailable: "Unavailable",
    checkedProduct: "Product checked",
    confirmCheckButton: "Confirm",
    checkQuestionWithReplacement: "Confirm that you checked this product? A newer active batch was found, so this batch will be marked as checked.",
    checkQuestionUnavailable: "Confirm that you checked this product? No newer active batch was found, so the product will be marked as currently unavailable.",
    restoreProduct: "Return product",
    restoreProductHint: "Choose the new expiry date for the received product.",
    wall: "Wall",
    toGo: "To Go",
    cooler: "Cooler",
    chooseDepartment: "Choose department",
    chooseDepartmentHint: "Only products and expiry batches from the selected department will be shown.",
    rememberedDepartment: "The previously used department is highlighted.",
    department: "Department",
    sharedDb: "shared DB",
    separateDb: "separate DB",
    settings: "Connection settings",
    defaultApi: "Default API URL",
    departmentApis: "Separate department APIs",
    departmentApisHint: "Leave a field blank to use the shared cloud database with logical separation. A separate URL connects that department to another database.",
    invalidApiUrl: "The API URL must use HTTPS. HTTP is allowed for localhost only.",
    settingsSaved: "Connection settings saved.",
    autoSync: "Automatic sync every 60 seconds",
    openDepartment: "Open department",
    changeDepartment: "Change department",
    preparing: "Preparing your workspace",
  }
};

const $ = (id) => document.getElementById(id);
const t = (key) => i18n[state.lang][key] ?? key;

window.addEventListener("DOMContentLoaded", async () => {
  bindEvents();
  applyLanguage();
  registerServiceWorker();
  startAutomaticSync();
  await finishStartupSplash();
  openDepartmentDialog(true);
});

async function finishStartupSplash() {
  const splash = $("startupSplash");
  if (!splash) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  await new Promise((resolve) => setTimeout(resolve, reduceMotion ? 80 : 1080));
  document.body.classList.remove("startup-pending");
  document.body.classList.add("app-ready");
  splash.classList.add("leaving");
  await new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : 360));
  splash.remove();
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  $("refreshButton").addEventListener("click", () => loadAll());
  $("statusButton").addEventListener("click", () => loadAll());
  $("langButton").addEventListener("click", toggleLanguage);
  $("settingsButton").addEventListener("click", openSettingsDialog);
  $("barcodeScanButton").addEventListener("click", scanForProduct);
  $("quickReceiveButton").addEventListener("click", scanForProduct);
  $("departmentButton").addEventListener("click", () => openDepartmentDialog(false));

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
  $("closePhotoButton").addEventListener("click", closePhotoViewer);
  $("photoDialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closePhotoViewer();
  });

  $("departmentDialog").addEventListener("cancel", (event) => {
    if (state.departmentDialogRequired) event.preventDefault();
  });
  $("departmentCancelButton").addEventListener("click", closeDepartmentDialog);

  $("settingsForm").addEventListener("submit", saveSettings);
  $("settingsCancelButton").addEventListener("click", () => $("settingsDialog").close());
  $("closeSettingsButton").addEventListener("click", () => $("settingsDialog").close());

  $("batchesList").addEventListener("click", handleCardAction);
  $("productsList").addEventListener("click", handleCardAction);
  $("pizzaList").addEventListener("click", handleCardAction);

  $("barcodeForm").addEventListener("submit", (event) => {
    event.preventDefault();
    acceptScannedBarcode($("barcodeManualInput").value);
  });
  $("barcodeCancelButton").addEventListener("click", closeBarcodeScanner);
  $("closeBarcodeButton").addEventListener("click", closeBarcodeScanner);
  $("barcodeDialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closeBarcodeScanner();
  });

  window.addEventListener("focus", () => {
    if (!state.departmentDialogRequired && document.visibilityState === "visible") loadAll({ silent: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !state.departmentDialogRequired) loadAll({ silent: true });
  });
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  if ($("startupStatus")) $("startupStatus").textContent = t("preparing");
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
  $("quickReceiveButton").textContent = t("quickReceiveButton");
  $("addProductButton").textContent = t("addProduct");
  $("addPizzaButton").textContent = t("addPizza");
  $("loadingText").textContent = t("loading");
  $("cancelButton").textContent = t("cancel");
  $("saveButton").textContent = t("save");
  $("confirmTitle").textContent = t("confirm");
  $("confirmCancel").textContent = t("cancel");
  $("confirmOk").textContent = t("confirmCheckButton");
  $("langButton").textContent = state.lang === "ru" ? "EN" : "RU";
  $("settingsButton").title = t("settings");
  $("barcodeScanButton").title = t("quickReceive");
  $("barcodeScanButton").setAttribute("aria-label", t("quickReceive"));
  $("refreshButton").title = t("loading");
  $("departmentTitle").textContent = t("chooseDepartment");
  $("departmentHint").textContent = t("chooseDepartmentHint");
  $("departmentRemembered").textContent = t("rememberedDepartment");
  $("departmentCancelButton").textContent = t("cancel");
  $("settingsTitle").textContent = t("settings");
  $("settingsCancelButton").textContent = t("cancel");
  $("settingsSaveButton").textContent = t("save");
  $("barcodeTitle").textContent = t("scanBarcode");
  $("barcodeHint").textContent = t("barcodeHint");
  $("barcodeManualLabel").textContent = t("barcode");
  $("barcodeCancelButton").textContent = t("cancel");
  $("barcodeUseButton").textContent = t("useBarcode");

  const filter = $("batchFilter");
  filter.options[0].textContent = t("all");
  filter.options[1].textContent = t("ok");
  filter.options[2].textContent = t("week");
  filter.options[3].textContent = t("expired");
  filter.options[4].textContent = t("statusConfirmed");
  filter.options[5].textContent = t("unavailable");

  renderDepartmentButton();
  renderDepartmentOptions();
  setConnectionState($("statusButton").classList.contains("online"));
  renderAll();
}

function toggleLanguage() {
  state.lang = state.lang === "ru" ? "en" : "ru";
  localStorage.setItem("wm-lang", state.lang);
  applyLanguage();
}

function getDepartment(id = state.departmentId) {
  return departments.find((department) => department.id === normalizeDepartmentId(id)) || departments[0];
}

function departmentDisplayName(department) {
  return state.lang === "ru" ? department.nameRu : department.nameEn;
}

function normalizeDepartmentId(id) {
  return departments.some((department) => department.id === String(id || "").toLowerCase())
    ? String(id).toLowerCase()
    : "deli";
}

function openDepartmentDialog(required) {
  state.departmentDialogRequired = required;
  $("departmentCancelButton").classList.toggle("hidden", required);
  renderDepartmentOptions();
  if (!$("departmentDialog").open) $("departmentDialog").showModal();
}

function closeDepartmentDialog() {
  if (state.departmentDialogRequired) return;
  $("departmentDialog").close();
}

function renderDepartmentOptions() {
  const container = $("departmentGrid");
  if (!container) return;

  container.innerHTML = departments.map((department) => {
    const selected = department.id === state.departmentId;
    const mode = hasDedicatedDepartmentApi(department.id) ? t("separateDb") : t("sharedDb");
    return `
      <button class="department-card ${selected ? "selected" : ""}" type="button" data-department-id="${department.id}">
        <span class="department-icon" aria-hidden="true">${department.icon}</span>
        <span class="department-name">${escapeHtml(departmentDisplayName(department))}</span>
        <span class="department-mode">${escapeHtml(mode)}</span>
      </button>`;
  }).join("");

  container.querySelectorAll(".department-card").forEach((button) => {
    button.addEventListener("click", () => selectDepartment(button.dataset.departmentId));
  });
}

async function selectDepartment(id) {
  state.departmentId = normalizeDepartmentId(id);
  localStorage.setItem("wm-department", state.departmentId);
  state.departmentDialogRequired = false;
  $("departmentDialog").close();
  clearSearches();
  applyDepartmentUi();
  await loadAll();
}

function clearSearches() {
  $("batchSearch").value = "";
  $("productSearch").value = "";
  $("pizzaSearch").value = "";
  $("batchFilter").value = "all";
}

function applyDepartmentUi() {
  const department = getDepartment();
  const supportsPizza = Boolean(department.supportsPizza);
  $("pizzaTab").classList.toggle("hidden", !supportsPizza);
  $("tabs").classList.toggle("two-tabs", !supportsPizza);
  if (!supportsPizza && state.activeTab === "pizza") switchTab("batches");
  renderDepartmentButton();
  document.title = `Warehouse Manager Web 1.0.0 — ${department.nameEn}`;
}

function renderDepartmentButton() {
  const department = getDepartment();
  const mode = hasDedicatedDepartmentApi(department.id) ? t("separateDb") : t("sharedDb");
  $("departmentButton").innerHTML = `
    <span aria-hidden="true">${department.icon}</span>
    <span>${escapeHtml(departmentDisplayName(department))}</span>
    <small>${escapeHtml(mode)}</small>`;
  $("departmentButton").title = t("changeDepartment");
}

function switchTab(tab) {
  if (tab === "pizza" && !getDepartment().supportsPizza) tab = "batches";
  state.activeTab = tab;
  document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === tab));
  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  $(`${tab}View`).classList.add("active");
}

async function loadAll(options = {}) {
  if (state.departmentDialogRequired) return;

  const requestToken = ++state.loadToken;
  const requestedDepartmentId = state.departmentId;
  const requestedDepartment = getDepartment(requestedDepartmentId);
  const requestedApiBase = getApiBase(requestedDepartmentId);
  const usesDedicatedApi = hasDedicatedDepartmentApi(requestedDepartmentId);

  state.isLoading = true;
  if (!options.silent) showLoading(true);

  try {
    const pizzaPromise = requestedDepartment.supportsPizza
      ? fetchJson("/api/pizza", { timeout: 70000, baseUrl: requestedApiBase }).catch(() => [])
      : Promise.resolve([]);

    const [health, rawProducts, rawBatches, rawPizza] = await Promise.all([
      fetchJson("/api/health", { timeout: 70000, allowEmpty: true, baseUrl: requestedApiBase }).then(() => true).catch(() => false),
      fetchJson("/api/products", { timeout: 70000, baseUrl: requestedApiBase }),
      fetchJson("/api/batches", { timeout: 70000, baseUrl: requestedApiBase }),
      pizzaPromise,
    ]);

    // Ignore a response from an old department/API after the user has switched.
    if (requestToken !== state.loadToken || requestedDepartmentId !== state.departmentId) return;

    const allProducts = (Array.isArray(rawProducts) ? rawProducts : []).map(normalizeProduct);
    const allBatches = (Array.isArray(rawBatches) ? rawBatches : []).map(normalizeBatch);

    if (usesDedicatedApi) {
      state.products = allProducts;
      state.batches = allBatches;
    } else {
      state.products = allProducts.filter((product) => product.departmentId === requestedDepartmentId);
      const productIds = new Set(state.products.map((product) => Number(product.id)));
      state.batches = allBatches.filter((batch) => productIds.has(Number(batch.productId)));
    }

    state.pizza = requestedDepartment.supportsPizza
      ? (Array.isArray(rawPizza) ? rawPizza : []).map(normalizePizza)
      : [];

    setConnectionState(health);
    renderAll();
  } catch (error) {
    if (requestToken !== state.loadToken || requestedDepartmentId !== state.departmentId) return;
    setConnectionState(false);
    if (!options.silent) showToast(`${t("error")}: ${error.message}. ${t("apiWake")}`, "error", 6500);
  } finally {
    if (requestToken === state.loadToken) {
      state.isLoading = false;
      showLoading(false);
    }
  }
}

async function fetchJson(path, options = {}) {
  const { timeout: timeoutMs = 30000, allowEmpty = false, baseUrl = getApiBase(), headers = {}, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const requestHeaders = { ...headers };
  if (fetchOptions.body && !(fetchOptions.body instanceof FormData) && !requestHeaders["Content-Type"])
    requestHeaders["Content-Type"] = "application/json";

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...fetchOptions,
      headers: requestHeaders,
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`${response.status} ${response.statusText}${detail ? ` — ${detail}` : ""}`);
    }

    if (allowEmpty) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Request timeout");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeProduct(product) {
  const storedName = String(product?.name ?? "");
  const storedNote = String(product?.note ?? "");
  return {
    ...product,
    id: Number(product?.id),
    name: removeProductNameMarker(storedName),
    location: String(product?.location ?? ""),
    note: removeProductMetadata(storedNote),
    barcode: extractBarcode(storedNote),
    price: extractPrice(storedNote),
    departmentId: extractDepartmentId(storedNote, storedName),
    hasPhoto: Boolean(product?.hasPhoto),
    photoUpdatedAt: product?.photoUpdatedAt || null,
  };
}

function normalizeBatch(batch) {
  return {
    ...batch,
    id: Number(batch?.id),
    productId: Number(batch?.productId),
    productName: removeProductNameMarker(String(batch?.productName ?? "")),
    location: String(batch?.location ?? ""),
    quantity: Math.max(0, Number(batch?.quantity) || 0),
    daysLeft: Number(batch?.daysLeft) || 0,
    expiryDate: String(batch?.expiryDate ?? ""),
  };
}

function normalizePizza(item) {
  const storedName = String(item?.name ?? "");
  return {
    ...item,
    id: Number(item?.id),
    // Hide metadata accidentally written by the short-lived 0.7.0 pizza UI.
    name: removeProductMetadata(storedName),
    quantity: Math.max(0, Number(item?.quantity) || 0),
  };
}

function extractDepartmentId(storedNote, storedName) {
  const noteMatch = String(storedNote || "").match(DEPARTMENT_MARKER);
  const nameMatch = String(storedName || "").match(PRODUCT_NAME_MARKER);
  return normalizeDepartmentId(noteMatch?.groups?.id || nameMatch?.groups?.id || "deli");
}

function removeDepartmentMarker(value) {
  return String(value || "").replace(DEPARTMENT_MARKER_GLOBAL, "").trim();
}

function extractBarcode(storedNote) {
  return String(storedNote || "").match(BARCODE_MARKER)?.groups?.value || "";
}

function extractPrice(storedNote) {
  const value = String(storedNote || "").match(PRICE_MARKER)?.groups?.value;
  return value === undefined ? null : Number(value);
}

function normalizeBarcode(value) {
  const candidate = String(value || "").trim().replace(/\s+/g, "");
  return /^[A-Za-z0-9._-]{3,128}$/.test(candidate) ? candidate : "";
}

function removeProductMetadata(value) {
  return removeDepartmentMarker(String(value || "")
    .replace(BARCODE_MARKER_GLOBAL, "")
    .replace(PRICE_MARKER_GLOBAL, "")).trim();
}

function removeProductNameMarker(value) {
  return String(value || "").replace(PRODUCT_NAME_MARKER, "").trim();
}

function encodeProductName(departmentId, visibleName) {
  const cleanName = removeProductNameMarker(visibleName);
  return departmentId === "deli" ? cleanName : `[wm:${departmentId}] ${cleanName}`;
}

function encodeProductNote(departmentId, visibleNote, barcode, price, includeDepartmentMarker) {
  const lines = [];
  const cleanNote = removeProductMetadata(visibleNote);
  const normalizedBarcode = normalizeBarcode(barcode);
  if (cleanNote) lines.push(cleanNote);
  if (normalizedBarcode) lines.push(`[[wm-barcode:${normalizedBarcode}]]`);
  if (price !== null) lines.push(`[[wm-price:${Number(price).toFixed(2)}]]`);
  if (includeDepartmentMarker) lines.push(`[[wm-department:${departmentId}]]`);
  return lines.join("\n");
}

function renderAll() {
  applyDepartmentUi();
  renderStats();
  renderBatches();
  renderProducts();
  renderPizza();
}

function renderStats() {
  const activeBatches = state.batches.filter((item) => Number(item.quantity) > 0);
  const expired = activeBatches.filter((item) => Number(item.daysLeft) < 0).length;
  const soon = activeBatches.filter((item) => Number(item.daysLeft) >= 0 && Number(item.daysLeft) <= 7).length;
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
      const product = state.products.find((candidate) => Number(candidate.id) === Number(item.productId));
      const matchText = `${item.productName ?? ""} ${item.location ?? ""} ${product?.barcode || ""} ${product?.price ?? ""}`.toLowerCase().includes(query);
      const status = getBatchStatus(item);
      const matchFilter =
        filter === "all" ||
        (filter === "expired" && status.key === "expired") ||
        (filter === "soon" && (status.key === "today" || status.key === "soon")) ||
        (filter === "ok" && status.key === "ok") ||
        (filter === "confirmed" && status.key === "confirmed") ||
        (filter === "unavailable" && status.key === "unavailable");
      return matchText && matchFilter;
    })
    .sort((a, b) => Number(a.quantity <= 0) - Number(b.quantity <= 0)
      || Number(getBatchStatus(a).key === "unavailable") - Number(getBatchStatus(b).key === "unavailable")
      || Number(a.daysLeft) - Number(b.daysLeft));

  $("batchesList").innerHTML = rows.length ? rows.map(batchCard).join("") : emptyHtml();
}

function batchCard(item) {
  const status = getBatchStatus(item);
  const product = state.products.find((candidate) => Number(candidate.id) === Number(item.productId));
  const canConfirm = Number(item.quantity) > 0 && Number(item.daysLeft) <= 0;
  const isConfirmed = Number(item.quantity) <= 0;
  return `
    <article class="data-card status-${status.key}">
      <div class="card-content">
        <div class="card-main">
          <h3>${escapeHtml(item.productName)}</h3>
          <span class="status-pill ${status.pill}">${status.label}</span>
        </div>
        <div><span class="meta-label">${t("daysLeft")}</span><span class="meta-value">${item.daysLeft}</span></div>
        <div><span class="meta-label">${t("barcode")}</span><span class="meta-value">${escapeHtml(product?.barcode || "—")}</span></div>
        <div><span class="meta-label">${t("price")}</span><span class="meta-value">${formatPrice(product?.price)}</span></div>
        <div><span class="meta-label">${t("storage")}</span><span class="meta-value">${escapeHtml(item.location || "—")}</span></div>
        <div><span class="meta-label">${t("expiry")}</span><span class="meta-value">${formatDate(item.expiryDate)}</span></div>
      </div>
      <div class="card-actions">
        <button class="card-action" data-action="open-batch" data-id="${item.id}">${t("edit")}</button>
        ${canConfirm || isConfirmed ? `
          <label class="batch-check ${isConfirmed ? "is-confirmed" : ""}">
            <input type="checkbox" data-action="confirm-batch" data-id="${item.id}" ${isConfirmed ? "checked" : ""} />
            <span>${t("checkedProduct")}</span>
          </label>` : ""}
        <button class="card-action delete" data-action="delete-batch" data-id="${item.id}">${t("delete")}</button>
      </div>
    </article>`;
}

function renderProducts() {
  const query = $("productSearch").value.trim().toLowerCase();
  const rows = state.products
    .filter((item) => `${item.name ?? ""} ${item.location ?? ""} ${item.note ?? ""} ${item.barcode ?? ""} ${item.price ?? ""}`.toLowerCase().includes(query))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  $("productsList").innerHTML = rows.length ? rows.map(productCard).join("") : emptyHtml();
}

function productCard(item) {
  const photo = item.hasPhoto
    ? `<button class="product-photo-button" type="button" data-action="view-product-photo" data-id="${item.id}" aria-label="${escapeAttr(t("photo"))}">
         <img src="${escapeAttr(productPhotoUrl(item, true))}" alt="" loading="lazy" decoding="async" />
       </button>`
    : `<div class="product-photo-placeholder" aria-hidden="true"><span>▧</span><small>${escapeHtml(t("noPhoto"))}</small></div>`;
  return `
    <article class="data-card product-card">
      <div class="card-content product-card-content">
        <div class="product-photo-cell">${photo}</div>
        <div class="card-main">
          <h3>${escapeHtml(item.name)}</h3>
          <p>${escapeHtml(item.note || "—")}</p>
        </div>
        <div><span class="meta-label">${t("barcode")}</span><span class="meta-value">${escapeHtml(item.barcode || "—")}</span></div>
        <div><span class="meta-label">${t("price")}</span><span class="meta-value">${formatPrice(item.price)}</span></div>
        <div><span class="meta-label">${t("storage")}</span><span class="meta-value">${escapeHtml(item.location || "—")}</span></div>
      </div>
      <div class="card-actions">
        <button class="card-action" data-action="open-product" data-id="${item.id}">${t("edit")}</button>
        <button class="card-action delete" data-action="delete-product" data-id="${item.id}">${t("delete")}</button>
      </div>
    </article>`;
}

function renderPizza() {
  if (!getDepartment().supportsPizza) {
    $("pizzaList").innerHTML = "";
    return;
  }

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
        <button class="card-action quantity" data-action="pizza-minus" data-id="${item.id}">−</button>
        <button class="card-action quantity" data-action="pizza-plus" data-id="${item.id}">+</button>
        <button class="card-action" data-action="open-pizza" data-id="${item.id}">${t("set")}</button>
        <button class="card-action delete" data-action="delete-pizza" data-id="${item.id}">${t("delete")}</button>
      </div>
    </article>`;
}

function getBatchStatus(item) {
  const days = Number(item.daysLeft);
  if (Number(item.quantity) <= 0 && hasNewerActiveBatch(item)) return { key: "confirmed", pill: "confirmed", label: t("statusConfirmed") };
  if (Number(item.quantity) <= 0) return { key: "unavailable", pill: "unavailable", label: t("statusUnavailable") };
  if (days < 0) return { key: "expired", pill: "expired", label: t("statusExpired") };
  if (days === 0) return { key: "today", pill: "today", label: t("statusToday") };
  if (days <= 7) return { key: "soon", pill: "soon", label: t("statusSoon") };
  return { key: "ok", pill: "ok", label: t("statusOk") };
}

function hasNewerActiveBatch(item) {
  const expiryDate = parseExpiryDate(item.expiryDate);
  if (!expiryDate) return false;

  return state.batches.some((candidate) =>
    Number(candidate.id) !== Number(item.id) &&
    Number(candidate.productId) === Number(item.productId) &&
    Number(candidate.quantity) > 0 &&
    (parseExpiryDate(candidate.expiryDate)?.getTime() ?? 0) >= expiryDate.getTime());
}

function handleCardAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);

  const actions = {
    "open-batch": () => openBatchForm(id),
    "confirm-batch": () => confirmBatchCheck(id),
    "delete-batch": () => deleteEntity("batch", id),
    "open-product": () => openProductForm(id),
    "view-product-photo": () => openProductPhoto(id),
    "delete-product": () => deleteEntity("product", id),
    "pizza-minus": () => changePizza(id, -1),
    "pizza-plus": () => changePizza(id, 1),
    "open-pizza": () => openPizzaForm(id),
    "delete-pizza": () => deleteEntity("pizza", id),
  };

  actions[button.dataset.action]?.();
}

function openProductForm(id = null) {
  const item = id ? state.products.find((product) => Number(product.id) === Number(id)) : null;
  resetProductPhotoDraft(Boolean(item?.hasPhoto));
  state.formMode = "product";
  state.editing = item || null;
  $("dialogTitle").textContent = item ? t("edit") : t("addProduct");
  $("formFields").innerHTML = `
    ${field("name", t("name"), "text", item?.name || "", true)}
    <div class="field-with-action">
      ${field("barcode", t("barcode"), "text", item?.barcode || "", false, 'inputmode="numeric" autocomplete="off"')}
      <button id="scanProductBarcode" class="secondary-button compact-button" type="button">${escapeHtml(t("scanBarcode"))}</button>
    </div>
    ${field("price", t("price"), "number", item?.price ?? "", false, 'min="0" max="999999999.99" step="0.01" inputmode="decimal"')}
    ${selectField("location", t("storage"), ["Wall", "To Go", "Cooler"], item?.location || "Wall")}
    ${productPhotoEditor(item)}
    ${textareaField("note", t("note"), item?.note || "")}
  `;
  $("scanProductBarcode").addEventListener("click", () => startBarcodeScanner((barcode) => {
    const input = $("entityForm").elements.namedItem("barcode");
    if (input) input.value = barcode;
  }));
  bindProductPhotoEditor(item);
  $("formDialog").showModal();
}

function createEmptyPhotoDraft(hadPhoto = false) {
  return { photo: null, thumbnail: null, objectUrl: "", remove: false, hadPhoto };
}

function resetProductPhotoDraft(hadPhoto = false) {
  if (productPhotoDraft.objectUrl) URL.revokeObjectURL(productPhotoDraft.objectUrl);
  productPhotoDraft = createEmptyPhotoDraft(hadPhoto);
}

function productPhotoUrl(product, thumbnail = false) {
  const version = encodeURIComponent(product?.photoUpdatedAt || "0");
  const size = thumbnail ? "thumbnail=true&" : "";
  return `${getApiBase()}/api/products/${Number(product.id)}/photo?${size}v=${version}`;
}

function productPhotoEditor(item) {
  const hasPhoto = Boolean(item?.hasPhoto);
  return `
    <div class="product-photo-editor">
      <div class="product-photo-preview-wrap">
        <span id="productPhotoPlaceholder" class="${hasPhoto ? "hidden" : ""}">${escapeHtml(t("noPhoto"))}</span>
        <img id="productPhotoPreview" class="${hasPhoto ? "" : "hidden"}"
             ${hasPhoto ? `src="${escapeAttr(productPhotoUrl(item))}"` : ""} alt="" />
      </div>
      <div class="product-photo-controls">
        <input id="productPhotoInput" class="hidden" type="file" accept="image/*" />
        <button id="chooseProductPhoto" class="secondary-button compact-button" type="button">${escapeHtml(t("choosePhoto"))}</button>
        <button id="removeProductPhoto" class="danger-button compact-button" type="button" ${hasPhoto ? "" : "disabled"}>${escapeHtml(t("removePhoto"))}</button>
        <p id="productPhotoStatus">${escapeHtml(t("photoHint"))}</p>
      </div>
    </div>`;
}

function bindProductPhotoEditor(item) {
  const input = $("productPhotoInput");
  const choose = $("chooseProductPhoto");
  const remove = $("removeProductPhoto");
  const preview = $("productPhotoPreview");
  const placeholder = $("productPhotoPlaceholder");
  const status = $("productPhotoStatus");
  if (!input || !choose || !remove || !preview || !placeholder || !status) return;

  const showEmpty = () => {
    preview.classList.add("hidden");
    preview.removeAttribute("src");
    placeholder.classList.remove("hidden");
  };

  preview.addEventListener("error", showEmpty);
  choose.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    choose.disabled = true;
    remove.disabled = true;
    status.textContent = t("photoPreparing");

    try {
      const prepared = await prepareProductPhoto(file);
      if (productPhotoDraft.objectUrl) URL.revokeObjectURL(productPhotoDraft.objectUrl);
      productPhotoDraft.photo = prepared.photo;
      productPhotoDraft.thumbnail = prepared.thumbnail;
      productPhotoDraft.objectUrl = URL.createObjectURL(prepared.photo);
      productPhotoDraft.remove = false;
      preview.src = productPhotoDraft.objectUrl;
      preview.classList.remove("hidden");
      placeholder.classList.add("hidden");
      remove.disabled = false;
      status.textContent = t("photoReady");
    } catch (error) {
      showToast(`${t("error")}: ${error.message || t("photoInvalid")}`, "error", 6000);
      status.textContent = t("photoHint");
      remove.disabled = !(item?.hasPhoto);
    } finally {
      choose.disabled = false;
      input.value = "";
    }
  });

  remove.addEventListener("click", () => {
    if (productPhotoDraft.objectUrl) URL.revokeObjectURL(productPhotoDraft.objectUrl);
    productPhotoDraft.photo = null;
    productPhotoDraft.thumbnail = null;
    productPhotoDraft.objectUrl = "";
    productPhotoDraft.remove = Boolean(productPhotoDraft.hadPhoto);
    showEmpty();
    remove.disabled = true;
    status.textContent = t("photoHint");
  });
}

async function prepareProductPhoto(file) {
  if (!file.type.startsWith("image/") || file.size <= 0 || file.size > 25_000_000)
    throw new Error(t("photoInvalid"));

  const image = await decodeProductImage(file);
  try {
    let photo = await drawProductImage(image.source, image.width, image.height, 1600, .84);
    if (photo.size > 2_000_000)
      photo = await drawProductImage(image.source, image.width, image.height, 1280, .76);
    const thumbnail = await drawProductImage(image.source, image.width, image.height, 320, .76);
    if (photo.size > 2_000_000 || thumbnail.size > 250_000)
      throw new Error(t("photoInvalid"));
    return { photo, thumbnail };
  } finally {
    image.close?.();
  }
}

async function decodeProductImage(file) {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch { /* use the image element fallback */ }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawProductImage(source, width, height, maxDimension, quality) {
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error(t("photoInvalid"))),
    "image/jpeg",
    quality));
}

function openProductPhoto(id) {
  const product = state.products.find((item) => Number(item.id) === Number(id));
  if (!product?.hasPhoto) return;
  $("photoDialogTitle").textContent = product.name;
  $("fullProductPhoto").src = productPhotoUrl(product);
  $("photoDialog").showModal();
}

function closePhotoViewer() {
  $("fullProductPhoto").removeAttribute("src");
  if ($("photoDialog").open) $("photoDialog").close();
}

function openBatchForm(id = null, restore = false) {
  if (!state.products.length) {
    showToast(t("noProducts"), "error", 5200);
    switchTab("products");
    return;
  }

  const item = id ? state.batches.find((batch) => Number(batch.id) === Number(id)) : null;
  state.formMode = "batch";
  state.editing = item || null;
  state.restoringBatch = Boolean(restore && item);
  $("dialogTitle").textContent = state.restoringBatch ? t("restoreProduct") : item ? t("edit") : t("addBatch");
  $("formFields").innerHTML = `
    ${state.restoringBatch ? `<p class="form-hint">${escapeHtml(t("restoreProductHint"))}</p>` : ""}
    ${productPickerField(item)}
    ${field("expiryDate", t("expiry"), "date", state.restoringBatch ? "" : toDateInput(item?.expiryDate), true)}
  `;
  bindProductPicker(item);
  $("scanBatchBarcode").addEventListener("click", () => startBarcodeScanner(selectProductByBarcode));
  if (state.restoringBatch) {
    $("productPicker").readOnly = true;
    $("scanBatchBarcode").disabled = true;
  }
  $("formDialog").showModal();
  setTimeout(() => state.restoringBatch
    ? $("entityForm").elements.namedItem("expiryDate")?.focus()
    : $("productPicker")?.focus(), 50);
}

function openQuickReceiveForm(product) {
  if (!product) return;
  state.formMode = "quickReceive";
  state.editing = product;
  state.restoringBatch = false;
  $("dialogTitle").textContent = t("quickReceive");
  $("formFields").innerHTML = `
    <div class="receipt-product-summary">
      <strong>${escapeHtml(product.name)}</strong>
      <span>${escapeHtml(product.barcode || "—")} · ${escapeHtml(product.location || "—")}</span>
    </div>
    <p class="form-hint">${escapeHtml(t("quickReceiveHint"))}</p>
    ${field("expiryDate", t("newExpiry"), "date", "", true)}
    ${field("price", t("newPrice"), "number", product.price ?? "", false, 'min="0" max="999999999.99" step="0.01" inputmode="decimal"')}
  `;
  $("formDialog").showModal();
  setTimeout(() => $("entityForm").elements.namedItem("expiryDate")?.focus(), 50);
}

function productPickerField(item) {
  return `<label class="field-label product-picker-label">${escapeHtml(t("product"))}
    <input id="productPicker" class="field-input" type="search" autocomplete="off"
      placeholder="${escapeAttr(t("searchProductPicker"))}" value="${escapeAttr(item?.productName || "")}" required />
    <input id="productId" name="productId" type="hidden" value="${escapeAttr(item?.productId || "")}" />
    <div id="productSuggestions" class="product-suggestions hidden"></div>
  </label>
  <button id="scanBatchBarcode" class="secondary-button compact-button" type="button">${escapeHtml(t("scanBarcode"))}</button>`;
}

function bindProductPicker(item) {
  const input = $("productPicker");
  const hidden = $("productId");
  const suggestions = $("productSuggestions");

  const renderSuggestions = () => {
    const query = input.value.trim().toLowerCase();
    const matches = state.products
      .filter((product) => !query || `${product.name || ""} ${product.barcode || ""}`.toLowerCase().includes(query))
      .sort((a, b) => {
        const aName = String(a.name || "").toLowerCase();
        const bName = String(b.name || "").toLowerCase();
        const aStarts = query && aName.startsWith(query) ? 0 : 1;
        const bStarts = query && bName.startsWith(query) ? 0 : 1;
        return aStarts - bStarts || aName.localeCompare(bName);
      })
      .slice(0, 10);

    suggestions.innerHTML = matches.length
      ? matches.map((product) => `
          <button type="button" class="product-suggestion" data-id="${product.id}" data-name="${escapeAttr(product.name)}">
            <strong>${escapeHtml(product.name)}</strong>
            <span>${escapeHtml(product.barcode || product.location || "—")}</span>
          </button>`).join("")
      : `<div class="product-suggestion-empty">${escapeHtml(t("noProductMatches"))}</div>`;

    suggestions.classList.remove("hidden");
    suggestions.querySelectorAll(".product-suggestion").forEach((button) => {
      button.addEventListener("click", () => {
        input.value = button.dataset.name;
        hidden.value = button.dataset.id;
        suggestions.classList.add("hidden");
      });
    });
  };

  input.addEventListener("input", () => {
    const value = input.value.trim().toLowerCase();
    const exact = state.products.find((product) =>
      String(product.name || "").toLowerCase() === value ||
      String(product.barcode || "").toLowerCase() === value);
    hidden.value = exact ? exact.id : "";
    if (exact && String(exact.barcode || "").toLowerCase() === value) input.value = exact.name;
    renderSuggestions();
  });
  input.addEventListener("focus", renderSuggestions);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") suggestions.classList.add("hidden");
    if (event.key === "Enter") {
      const first = suggestions.querySelector(".product-suggestion");
      if (first && !hidden.value) {
        event.preventDefault();
        first.click();
      }
    }
  });
  input.addEventListener("blur", () => setTimeout(() => suggestions.classList.add("hidden"), 160));

  if (item?.productId) hidden.value = item.productId;
}

function openPizzaForm(id = null) {
  if (!getDepartment().supportsPizza) return;
  const item = id ? state.pizza.find((pizza) => Number(pizza.id) === Number(id)) : null;
  state.formMode = "pizza";
  state.editing = item || null;
  $("dialogTitle").textContent = item ? t("edit") : t("addPizza");
  $("formFields").innerHTML = `
    ${field("name", t("name"), "text", item?.name || "", true)}
    ${field("quantity", t("quantity"), "number", item?.quantity ?? 0, true, 'min="0" step="1" inputmode="numeric"')}
  `;
  $("formDialog").showModal();
}

function closeForm() {
  const wasRestoring = state.restoringBatch;
  if ($("formDialog").open) $("formDialog").close();
  state.formMode = null;
  state.editing = null;
  state.restoringBatch = false;
  resetProductPhotoDraft();
  if (wasRestoring) renderBatches();
}

async function saveForm(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData($("entityForm")));
  const completedMode = state.formMode;
  const completedItem = state.editing;
  showLoading(true);

  try {
    if (state.formMode === "product") await saveProduct(data);
    if (state.formMode === "batch") await saveBatch(data);
    if (state.formMode === "pizza") await savePizza(data);
    if (state.formMode === "quickReceive") await saveQuickReceive(data);
    closeForm();
    await loadAll({ silent: true });
    if (completedMode === "quickReceive" && completedItem) {
      switchTab("batches");
      $("batchSearch").value = completedItem.barcode || completedItem.name || "";
      $("batchFilter").value = "all";
      renderBatches();
      showToast(t("receivedSuccess"), "success", 4200);
    } else {
      showToast(t("success"), "success");
    }
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error", 6000);
  } finally {
    showLoading(false);
  }
}

async function saveProduct(data) {
  if (!data.name.trim()) throw new Error(t("productNameRequired"));
  const rawBarcode = String(data.barcode || "").trim();
  const barcode = normalizeBarcode(rawBarcode);
  if (rawBarcode && !barcode) throw new Error(t("barcodeInvalid"));
  const price = parsePriceInput(data.price);
  const duplicate = state.products.find((product) =>
    barcode &&
    Number(product.id) !== Number(state.editing?.id) &&
    String(product.barcode || "").toLowerCase() === barcode.toLowerCase());
  if (duplicate) throw new Error(t("barcodeDuplicate"));
  const method = state.editing ? "PUT" : "POST";
  const path = state.editing ? `/api/products/${state.editing.id}` : "/api/products";
  const useMarkers = !hasDedicatedDepartmentApi();

  const saved = await fetchJson(path, {
    method,
    body: JSON.stringify({
      name: useMarkers ? encodeProductName(state.departmentId, data.name.trim()) : data.name.trim(),
      location: data.location,
      note: encodeProductNote(state.departmentId, data.note.trim(), barcode, price, useMarkers),
    }),
    allowEmpty: Boolean(state.editing),
  });

  const productId = Number(state.editing?.id || saved?.id);
  if (!productId) throw new Error("The API did not return the product ID.");

  if (productPhotoDraft.photo && productPhotoDraft.thumbnail) {
    const form = new FormData();
    form.append("photo", productPhotoDraft.photo, "product-photo.jpg");
    form.append("thumbnail", productPhotoDraft.thumbnail, "product-thumbnail.jpg");
    await fetchJson(`/api/products/${productId}/photo`, {
      method: "PUT",
      body: form,
    });
  } else if (productPhotoDraft.remove && productPhotoDraft.hadPhoto) {
    await fetchJson(`/api/products/${productId}/photo`, {
      method: "DELETE",
      allowEmpty: true,
    });
  }
}

async function saveQuickReceive(data) {
  const product = state.editing;
  if (!product || !state.products.some((candidate) => Number(candidate.id) === Number(product.id))) {
    throw new Error(t("productRequired"));
  }
  if (!data.expiryDate) throw new Error(t("dateRequired"));

  const receiptDate = parseExpiryDate(data.expiryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (!receiptDate || receiptDate.getTime() < today.getTime()) {
    throw new Error(t("receiptDatePast"));
  }

  const price = parsePriceInput(data.price);
  const currentPrice = product.price === null || product.price === undefined || product.price === ""
    ? null
    : Number(product.price);
  const priceChanged = price === null
    ? currentPrice !== null
    : currentPrice === null || Math.abs(price - currentPrice) >= 0.005;

  if (priceChanged) {
    const useMarkers = !hasDedicatedDepartmentApi();
    await fetchJson(`/api/products/${product.id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: useMarkers ? encodeProductName(state.departmentId, product.name.trim()) : product.name.trim(),
        location: product.location,
        note: encodeProductNote(state.departmentId, product.note.trim(), product.barcode, price, useMarkers),
      }),
      allowEmpty: true,
    });
  }

  await fetchJson("/api/batches", {
    method: "POST",
    body: JSON.stringify({ productId: Number(product.id), quantity: 1, expiryDate: data.expiryDate }),
    allowEmpty: true,
  });
}

function parsePriceInput(value) {
  const rawPrice = String(value || "").trim().replace(",", ".");
  const price = rawPrice === "" ? null : Number(rawPrice);
  if (rawPrice && (!/^\d{1,9}(?:\.\d{1,2})?$/.test(rawPrice) || !Number.isFinite(price))) {
    throw new Error(t("priceInvalid"));
  }
  return price;
}

async function saveBatch(data) {
  const chosenProduct = state.products.find((product) => Number(product.id) === Number(data.productId));
  if (!chosenProduct) throw new Error(t("productRequired"));
  if (!data.expiryDate) throw new Error(t("dateRequired"));

  const quantity = state.restoringBatch
    ? 1
    : state.editing
      ? Math.max(0, Number(state.editing.quantity) || 0)
      : 1;

  const method = state.editing ? "PUT" : "POST";
  const path = state.editing ? `/api/batches/${state.editing.id}` : "/api/batches";
  await fetchJson(path, {
    method,
    body: JSON.stringify({ productId: Number(chosenProduct.id), quantity, expiryDate: data.expiryDate }),
    allowEmpty: true,
  });
}

async function savePizza(data) {
  if (!getDepartment().supportsPizza) return;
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
  if (!getDepartment().supportsPizza) return;
  const item = state.pizza.find((pizza) => Number(pizza.id) === Number(id));
  if (item && item.quantity + delta < 0) return;

  showLoading(true);
  try {
    await fetchJson(`/api/pizza/${id}/quantity/delta`, {
      method: "PATCH",
      body: JSON.stringify({ delta }),
      allowEmpty: true,
    });
    await loadAll({ silent: true });
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

async function confirmBatchCheck(id) {
  const item = state.batches.find((batch) => Number(batch.id) === Number(id));
  if (!item) {
    renderBatches();
    return;
  }

  if (Number(item.quantity) <= 0) {
    openBatchForm(id, true);
    return;
  }

  if (Number(item.daysLeft) > 0) {
    renderBatches();
    return;
  }

  const message = hasNewerActiveBatch(item)
    ? t("checkQuestionWithReplacement")
    : t("checkQuestionUnavailable");
  const accepted = await confirmAction(message, t("confirmCheckButton"));
  if (!accepted) {
    renderBatches();
    return;
  }

  showLoading(true);
  try {
    await fetchJson(`/api/batches/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        productId: Number(item.productId),
        quantity: 0,
        expiryDate: toDateInput(item.expiryDate),
      }),
      allowEmpty: true,
    });
    await loadAll({ silent: true });
    showToast(t("success"), "success");
  } catch (error) {
    renderBatches();
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

async function deleteEntity(type, id) {
  if (type === "pizza" && !getDepartment().supportsPizza) return;
  const accepted = await confirmAction(t("deleteQuestion"), t("delete"));
  if (!accepted) return;

  const paths = {
    product: `/api/products/${id}`,
    batch: `/api/batches/${id}`,
    pizza: `/api/pizza/${id}`,
  };

  showLoading(true);
  try {
    await fetchJson(paths[type], { method: "DELETE", allowEmpty: true });
    await loadAll({ silent: true });
    showToast(t("success"), "success");
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

function confirmAction(text, confirmButtonText) {
  $("confirmText").textContent = text;
  $("confirmOk").textContent = confirmButtonText || t("confirmCheckButton");
  $("confirmDialog").showModal();
  return new Promise((resolve) => {
    const handler = () => {
      $("confirmDialog").removeEventListener("close", handler);
      resolve($("confirmDialog").returnValue === "ok");
    };
    $("confirmDialog").addEventListener("close", handler);
  });
}

function openSettingsDialog() {
  $("settingsFields").innerHTML = `
    ${field("defaultApi", t("defaultApi"), "url", state.defaultApiBase, true, 'inputmode="url" autocapitalize="none"')}
    <div class="settings-section">
      <h3>${escapeHtml(t("departmentApis"))}</h3>
      <p>${escapeHtml(t("departmentApisHint"))}</p>
      ${departments.map((department) => field(
        `api_${department.id}`,
        `${department.icon} ${departmentDisplayName(department)}`,
        "url",
        state.departmentApiUrls[department.id] || "",
        false,
        'inputmode="url" autocapitalize="none" placeholder="https://..."'
      )).join("")}
    </div>
    <p class="settings-sync-note">${escapeHtml(t("autoSync"))}</p>`;
  $("settingsDialog").showModal();
}

async function saveSettings(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData($("settingsForm")));
  const defaultApi = normalizeApiUrl(data.defaultApi);
  if (!defaultApi) {
    showToast(t("invalidApiUrl"), "error", 5000);
    return;
  }

  const overrides = {};
  for (const department of departments) {
    const raw = String(data[`api_${department.id}`] || "").trim();
    if (!raw) continue;
    const normalized = normalizeApiUrl(raw);
    if (!normalized) {
      showToast(`${departmentDisplayName(department)}: ${t("invalidApiUrl")}`, "error", 5000);
      return;
    }
    if (normalized !== defaultApi) overrides[department.id] = normalized;
  }

  state.defaultApiBase = defaultApi;
  state.departmentApiUrls = overrides;
  localStorage.setItem("wm-api-default", defaultApi);
  localStorage.setItem("wm-department-api-urls", JSON.stringify(overrides));
  $("settingsDialog").close();
  renderDepartmentButton();
  renderDepartmentOptions();
  showToast(t("settingsSaved"), "success");
  await loadAll();
}

function readDepartmentApiUrls() {
  try {
    const parsed = JSON.parse(localStorage.getItem("wm-department-api-urls") || "{}");
    const result = {};
    for (const department of departments) {
      const normalized = normalizeApiUrl(parsed?.[department.id]);
      if (normalized) result[department.id] = normalized;
    }
    return result;
  } catch {
    return {};
  }
}

function normalizeApiUrl(value) {
  const candidate = String(value || "").trim().replace(/\/+$/, "");
  if (!candidate) return "";
  try {
    const url = new URL(candidate);
    const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
    const validProtocol = url.protocol === "https:" || (url.protocol === "http:" && loopbackHosts.has(url.hostname));
    if (!validProtocol || !url.hostname || url.username || url.password) return "";
    return url.origin;
  } catch {
    return "";
  }
}

function getApiBase(departmentId = state.departmentId) {
  return state.departmentApiUrls[departmentId] || state.defaultApiBase;
}

function hasDedicatedDepartmentApi(departmentId = state.departmentId) {
  return Boolean(state.departmentApiUrls[departmentId]);
}

function findProductByBarcode(barcode) {
  const normalized = normalizeBarcode(barcode);
  if (!normalized) return null;
  return state.products.find((product) =>
    String(product.barcode || "").toLowerCase() === normalized.toLowerCase()) || null;
}

function selectProductByBarcode(barcode) {
  const product = findProductByBarcode(barcode);
  if (!product) {
    showToast(t("barcodeNotFound"), "error", 5200);
    return;
  }

  const input = $("productPicker");
  const hidden = $("productId");
  if (input && hidden) {
    input.value = product.name;
    hidden.value = product.id;
    $("productSuggestions")?.classList.add("hidden");
  }
}

function scanForProduct() {
  if (!state.products.length) {
    showToast(t("noProducts"), "error", 5200);
    switchTab("products");
    return;
  }

  startBarcodeScanner((barcode) => {
    const product = findProductByBarcode(barcode);
    if (!product) {
      showToast(t("barcodeNotFound"), "error", 5200);
      return;
    }
    openQuickReceiveForm(product);
  });
}

let barcodeResultHandler = null;
let barcodeStream = null;
let barcodeAnimationFrame = 0;
let barcodeDetector = null;
let barcodeScanGeneration = 0;

async function startBarcodeScanner(resultHandler) {
  closeBarcodeScanner();
  const generation = ++barcodeScanGeneration;
  barcodeResultHandler = resultHandler;
  $("barcodeManualInput").value = "";
  $("barcodeStatus").textContent = t("cameraUnavailable");
  $("barcodeDialog").showModal();
  setTimeout(() => $("barcodeManualInput").focus(), 50);

  if (!navigator.mediaDevices?.getUserMedia || !("BarcodeDetector" in window)) return;

  try {
    const requestedStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (generation !== barcodeScanGeneration || !$("barcodeDialog").open) {
      requestedStream.getTracks().forEach((track) => track.stop());
      return;
    }
    barcodeStream = requestedStream;
    const video = $("barcodeVideo");
    video.srcObject = barcodeStream;
    await video.play();

    const preferredFormats = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "codabar", "itf"];
    const supportedFormats = typeof BarcodeDetector.getSupportedFormats === "function"
      ? await BarcodeDetector.getSupportedFormats()
      : preferredFormats;
    const formats = preferredFormats.filter((format) => supportedFormats.includes(format));
    barcodeDetector = formats.length ? new BarcodeDetector({ formats }) : new BarcodeDetector();
    $("barcodeStatus").textContent = t("barcodeScanning");
    barcodeAnimationFrame = requestAnimationFrame(detectBarcodeFrame);
  } catch {
    if (generation !== barcodeScanGeneration) return;
    $("barcodeStatus").textContent = t("cameraUnavailable");
    stopBarcodeCamera();
  }
}

async function detectBarcodeFrame() {
  if (!barcodeDetector || !$("barcodeDialog").open) return;

  try {
    const results = await barcodeDetector.detect($("barcodeVideo"));
    const rawValue = results.find((result) => normalizeBarcode(result.rawValue))?.rawValue;
    if (rawValue) {
      acceptScannedBarcode(rawValue);
      return;
    }
  } catch {
    $("barcodeStatus").textContent = t("cameraUnavailable");
    stopBarcodeCamera();
    return;
  }

  barcodeAnimationFrame = requestAnimationFrame(detectBarcodeFrame);
}

function acceptScannedBarcode(rawValue) {
  const barcode = normalizeBarcode(rawValue);
  if (!barcode) {
    showToast(t("barcodeInvalid"), "error", 5200);
    $("barcodeManualInput").focus();
    $("barcodeManualInput").select();
    return;
  }

  const handler = barcodeResultHandler;
  closeBarcodeScanner();
  handler?.(barcode);
}

function stopBarcodeCamera() {
  if (barcodeAnimationFrame) cancelAnimationFrame(barcodeAnimationFrame);
  barcodeAnimationFrame = 0;
  barcodeDetector = null;
  barcodeStream?.getTracks().forEach((track) => track.stop());
  barcodeStream = null;
  const video = $("barcodeVideo");
  if (video) video.srcObject = null;
}

function closeBarcodeScanner() {
  barcodeScanGeneration++;
  stopBarcodeCamera();
  barcodeResultHandler = null;
  if ($("barcodeDialog")?.open) $("barcodeDialog").close();
}

function startAutomaticSync() {
  setInterval(() => {
    if (!document.hidden && !state.departmentDialogRequired) loadAll({ silent: true });
  }, 60000);
}

function field(name, label, type, value, required = false, extra = "") {
  return `<label class="field-label">${escapeHtml(label)}
    <input class="field-input" name="${name}" type="${type}" value="${escapeAttr(String(value ?? ""))}" ${required ? "required" : ""} ${extra} />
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
      ${values.map((value) => `<option value="${escapeAttr(value)}" ${value === selected ? "selected" : ""}>${escapeHtml(value)}</option>`).join("")}
    </select>
  </label>`;
}

function setConnectionState(online) {
  $("statusButton").classList.toggle("online", online);
  $("statusButton").classList.toggle("offline", !online);
  $("statusText").textContent = online ? t("online") : t("offline");
}

function showLoading(show) {
  $("loading").classList.toggle("hidden", !show);
}

let toastTimer;
function showToast(message, type = "", duration = 3200) {
  clearTimeout(toastTimer);
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toastTimer = setTimeout(() => toast.classList.add("hidden"), duration);
}

function emptyHtml() {
  return `<div class="empty">${t("empty")}</div>`;
}

function formatDate(value) {
  const date = parseExpiryDate(value);
  if (!date) return value || "—";
  return new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }).format(date);
}

function formatPrice(value) {
  return value === null || value === undefined || value === ""
    ? "—"
    : `$${Number(value).toFixed(2)}`;
}

function toDateInput(value) {
  const date = parseExpiryDate(value);
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseExpiryDate(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;

  const shortMatch = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2}|\d{4})$/);
  if (shortMatch) {
    const month = Number(shortMatch[1]);
    const day = Number(shortMatch[2]);
    const shortYear = Number(shortMatch[3]);
    const year = shortMatch[3].length === 2 ? 2000 + shortYear : shortYear;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day)
      return date;
    return null;
  }

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day)
      return date;
  }

  return null;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}

async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("./sw.js"); } catch { /* non-fatal */ }
  }
}

window.openProductForm = openProductForm;
window.openBatchForm = openBatchForm;
window.openQuickReceiveForm = openQuickReceiveForm;
window.openPizzaForm = openPizzaForm;
window.deleteEntity = deleteEntity;
window.changePizza = changePizza;
