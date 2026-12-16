const DEFAULT_API_BASE = "https://warehousemanagerapi.onrender.com";
const DELI = { id: "deli", nameRu: "Дели", nameEn: "Deli" };
const LIST_PAGE_SIZE = 60;
const displayFormats = {
  date: {
    ru: new Intl.DateTimeFormat("ru-RU", { weekday: "long", month: "long", day: "numeric" }),
    en: new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }),
  },
  expiry: new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }),
};
const DEPARTMENT_MARKER = /\[\[wm-department:(?<id>[a-z0-9_-]+)\]\]/i;
const DEPARTMENT_MARKER_GLOBAL = /\[\[wm-department:[a-z0-9_-]+\]\]/gi;
const PRODUCT_NAME_MARKER = /^\[wm:(?<id>[a-z0-9_-]+)\]\s*/i;
const BARCODE_MARKER = /\[\[wm-barcode:(?<value>[A-Za-z0-9._-]{3,128})\]\]/;
const BARCODE_MARKER_GLOBAL = /\[\[wm-barcode:[A-Za-z0-9._-]{3,128}\]\]/g;
const PRICE_MARKER = /\[\[wm-price:(?<value>\d{1,9}(?:\.\d{1,2})?)\]\]/;
const PRICE_MARKER_GLOBAL = /\[\[wm-price:\d{1,9}(?:\.\d{1,2})?\]\]/g;

const state = {
  lang: localStorage.getItem("wm-lang") === "en" ? "en" : "ru",
  activeTab: "batches",
  departmentId: DELI.id,
  defaultApiBase: normalizeApiUrl(localStorage.getItem("wm-api-default")) || DEFAULT_API_BASE,
  apiKey: localStorage.getItem("wm-api-key") || "",
  deliApiBase: normalizeApiUrl(readDepartmentApiUrls().deli),
  products: [],
  batches: [],
  pizza: [],
  inventories: [],
  inventoryApiAvailable: true,
  inventoryApiError: "",
  activeInventory: null,
  inventorySearch: "",
  inventoryFilter: "all",
  inventorySaveState: "saved",
  formMode: null,
  editing: null,
  restoringBatch: false,
  savingForm: false,
  isLoading: false,
  loadToken: 0,
  connection: "connecting",
  hasData: false,
  storeDate: "",
  batchLimit: LIST_PAGE_SIZE,
  productLimit: LIST_PAGE_SIZE,
  sortedBatches: [],
  sortedProducts: [],
  productById: new Map(),
  activeBatchProductIds: new Set(),
  newestActiveBatchByProduct: new Map(),
};

let productPhotoDraft = createEmptyPhotoDraft();
const inventorySaveTimers = new Map();
const inventoryDirtyLines = new Set();
const inventorySavePromises = new Map();
let currentLoad = null;
const lastSuccessfulLoad = new Map();

const i18n = {
  ru: {
    title: "Deli",
    subtitle: "Учёт сроков и запасов",
    expiryHeading: "Контроль сроков",
    expiryHint: "Проверьте срочные партии и отметьте результат.",
    productsHint: "Штрихкоды, цены и фотографии товаров Deli.",
    dueToday: "Истекает сегодня",
    upcoming: "В ближайшие 7 дней",
    allLocations: "Все места",
    allStatuses: "Все статусы",
    batchList: "Партии",
    actions: "Действия",
    status: "Статус",
    refresh: "Обновить",
    connecting: "Подключение",
    loadingList: "Загружаем данные Deli…",
    unavailableList: "Не удалось загрузить данные. Нажмите «Обновить», чтобы повторить.",
    results: "Показано {shown} из {total}",
    loadMore: "Показать ещё",
    scanAction: "Сканировать",
    restoreAction: "Вернуть",
    batchFilterLabel: "Фильтр по статусу",
    locationFilterLabel: "Фильтр по месту",
    deliApi: "Отдельный API для Deli",
    deliApiHint: "Оставьте пустым, чтобы подключаться к основному API.",
    online: "Онлайн",
    offline: "Оффлайн",
    products: "Товаров",
    batches: "Партий",
    soon: "Скоро",
    expired: "Просрочено",
    batchesTab: "Сроки",
    productsTab: "Товары",
    pizzaTab: "Пицца",
    pizzaHint: "Нажмите на количество, чтобы ввести точный остаток.",
    pizzaEmpty: "Нет в наличии",
    pizzaMinus: "Уменьшить",
    pizzaPlus: "Увеличить",
    holiday: "Праздничное оформление",
    holidayAuto: "Авто · 1 дек. – 6 янв.",
    holidayOn: "Всегда включено",
    holidayOff: "Выключено",
    christmas: "С Рождеством!",
    newYear: "С Новым годом!",
    toChristmas: "до Рождества",
    toNewYear: "до Нового года",
    winter: "С праздниками!",
    inventoryTab: "Инвентаризация",
    inventoryHeading: "Инвентаризация",
    inventoryHint: "Посчитайте все товары отдела в штуках или укажите вес в паундах.",
    startInventory: "+ Начать инвентаризацию",
    inventoryHistory: "История инвентаризаций",
    inventoryEmptyHistory: "В этом отделе ещё не проводилась инвентаризация.",
    inventoryApiUnavailable: "Инвентаризация пока недоступна",
    inventoryApiHint: "Сначала обновите Warehouse Manager API до версии 1.2.",
    inventoryDraft: "Черновик",
    inventoryCompleted: "Завершена",
    inventoryOpen: "Открыть",
    inventoryResume: "Продолжить",
    inventoryProgress: "Посчитано",
    inventorySearch: "Поиск товара, штрихкода или места...",
    inventoryAll: "Все",
    inventoryPending: "Не посчитано",
    inventoryCounted: "Посчитано",
    inventoryUnit: "Единица",
    inventoryAmount: "Количество / вес",
    inventoryAmountInvalid: "Для штук укажите целое число, для веса — положительное число.",
    inventoryEach: "шт.",
    inventoryPounds: "lb",
    inventoryNote: "Заметка",
    inventoryLineTotal: "Сумма",
    inventoryPieceTotal: "Всего штук",
    inventoryWeightTotal: "Общий вес",
    inventoryTotalValue: "Стоимость",
    inventorySaving: "Сохраняю…",
    inventorySaved: "Сохранено в облаке",
    inventorySaveError: "Нет связи — изменения сохранены на этом устройстве",
    inventoryBack: "К истории",
    inventoryFinish: "Завершить",
    inventoryPrint: "Печать / PDF",
    inventoryStartQuestion: "Создать инвентаризацию со всеми товарами текущего отдела?",
    inventoryFinishQuestion: "Завершить инвентаризацию? После этого документ станет доступен только для чтения.",
    inventoryMissing: "Сначала укажите количество или вес для всех товаров.",
    inventoryStarted: "Инвентаризация создана.",
    inventoryFinished: "Инвентаризация завершена и готова к печати.",
    inventoryNoProducts: "В отделе нет товаров для инвентаризации.",
    inventoryUnavailableProduct: "Сейчас нет — установлено 0",
    inventoryReadOnly: "Завершённый документ доступен только для просмотра.",
    inventoryCreatedAt: "Создана",
    inventoryCompletedAt: "Завершена",
    inventoryPrintTitle: "Инвентаризационная ведомость",
    inventorySignature: "Подпись ответственного",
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
    barcodeConfirming: "Проверяю стабильность кода",
    barcodeMoveCloser: "Поднесите штрихкод ближе и держите его внутри рамки.",
    torchOn: "Включить фонарик",
    torchOff: "Выключить фонарик",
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
    settings: "Настройки",
    connectionSettings: "Подключение к серверу",
    themeTitle: "Тема",
    themeSystem: "Системная",
    themeLight: "Светлая",
    themeDark: "Тёмная",
    enableDark: "Включить ночной режим",
    enableLight: "Включить светлую тему",
    whatsNew: "Что нового",
    close: "Закрыть",
    release22: "Ночной режим",
    summary22: "Луна и солнце переключают тему. В настройках выберите «Системная», чтобы тема менялась вместе с настройками телефона или компьютера.",
    release21: "Пицца и праздники",
    summary21: "Меняйте остатки кнопками − и + или нажмите на число. «Нет в наличии» покажет нулевые остатки. Зимняя тема действует с 1 декабря по 6 января.",
    release20: "Новый интерфейс Deli",
    summary20: "Сразу видны сроки Deli и срочные партии. Фильтруйте по статусу и месту, ищите по всему списку. На телефоне меню теперь внизу.",
    workflow20: "После проверки партия без замены получает отметку «Сейчас нет». Для возврата укажите новую дату или отсканируйте штрихкод при поступлении.",
    releaseApi: "Сервер 1.3",
    summaryApi: "Данные отдела приходят одним запросом. Цена сохраняется вместе с партией. При инвентаризации сервер защищает строки от одновременных правок.",
    defaultApi: "Основной API URL",
    apiKey: "Ключ доступа API",
    apiKeyHint: "Оставьте пустым, пока WAREHOUSE_API_KEY не включён на сервере.",
    departmentApis: "Отдельные API отделов",
    departmentApisHint: "Оставьте поле пустым, чтобы отдел использовал общую облачную базу с логическим разделением. Отдельный URL подключает отдел к другой базе.",
    invalidApiUrl: "API URL должен использовать HTTPS. HTTP разрешён только для localhost.",
    settingsSaved: "Настройки сохранены.",
    autoSync: "Автосинхронизация каждые 60 секунд",
    openDepartment: "Открыть отдел",
    changeDepartment: "Сменить отдел",
    preparing: "Подготовка рабочего места",
  },
  en: {
    title: "Deli",
    subtitle: "Expiry & inventory",
    expiryHeading: "Expiry checks",
    expiryHint: "Review urgent batches and mark what you’ve checked.",
    productsHint: "Barcodes, prices, and photos for Deli products.",
    dueToday: "Expires today",
    upcoming: "Next 7 days",
    allLocations: "All locations",
    allStatuses: "All statuses",
    batchList: "Batches",
    actions: "Actions",
    status: "Status",
    refresh: "Refresh",
    connecting: "Connecting",
    loadingList: "Loading Deli data…",
    unavailableList: "Couldn’t load data. Select Refresh to try again.",
    results: "Showing {shown} of {total}",
    loadMore: "Show more",
    scanAction: "Scan barcode",
    restoreAction: "Restore",
    batchFilterLabel: "Filter by status",
    locationFilterLabel: "Filter by location",
    deliApi: "Dedicated Deli API",
    deliApiHint: "Leave blank to use the main API.",
    online: "Online",
    offline: "Offline",
    products: "Products",
    batches: "Batches",
    soon: "Soon",
    expired: "Expired",
    batchesTab: "Expiry",
    productsTab: "Products",
    pizzaTab: "Pizza",
    pizzaHint: "Tap a quantity to enter the exact count.",
    pizzaEmpty: "Out of stock",
    pizzaMinus: "Decrease",
    pizzaPlus: "Increase",
    holiday: "Holiday theme",
    holidayAuto: "Auto · Dec 1 – Jan 6",
    holidayOn: "Always on",
    holidayOff: "Off",
    christmas: "Merry Christmas!",
    newYear: "Happy New Year!",
    toChristmas: "until Christmas",
    toNewYear: "until New Year",
    winter: "Happy holidays!",
    inventoryTab: "Inventory",
    inventoryHeading: "Inventory",
    inventoryHint: "Count every department product by pieces or enter its weight in pounds.",
    startInventory: "+ Start inventory",
    inventoryHistory: "Inventory history",
    inventoryEmptyHistory: "No inventory has been completed in this department yet.",
    inventoryApiUnavailable: "Inventory is not available yet",
    inventoryApiHint: "Update Warehouse Manager API to version 1.2 first.",
    inventoryDraft: "Draft",
    inventoryCompleted: "Completed",
    inventoryOpen: "Open",
    inventoryResume: "Continue",
    inventoryProgress: "Counted",
    inventorySearch: "Search product, barcode or storage...",
    inventoryAll: "All",
    inventoryPending: "Not counted",
    inventoryCounted: "Counted",
    inventoryUnit: "Unit",
    inventoryAmount: "Count / weight",
    inventoryAmountInvalid: "Use a whole number for pieces or a positive number for weight.",
    inventoryEach: "ea.",
    inventoryPounds: "lb",
    inventoryNote: "Note",
    inventoryLineTotal: "Total",
    inventoryPieceTotal: "Total pieces",
    inventoryWeightTotal: "Total weight",
    inventoryTotalValue: "Value",
    inventorySaving: "Saving…",
    inventorySaved: "Saved to cloud",
    inventorySaveError: "Offline — changes are saved on this device",
    inventoryBack: "Back to history",
    inventoryFinish: "Complete",
    inventoryPrint: "Print / PDF",
    inventoryStartQuestion: "Create an inventory containing every product in this department?",
    inventoryFinishQuestion: "Complete this inventory? The document will become read-only.",
    inventoryMissing: "Enter a count or weight for every product first.",
    inventoryStarted: "Inventory created.",
    inventoryFinished: "Inventory completed and ready to print.",
    inventoryNoProducts: "There are no products to inventory in this department.",
    inventoryUnavailableProduct: "Currently unavailable — set to 0",
    inventoryReadOnly: "This completed document is read-only.",
    inventoryCreatedAt: "Created",
    inventoryCompletedAt: "Completed",
    inventoryPrintTitle: "Inventory count sheet",
    inventorySignature: "Responsible person signature",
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
    barcodeConfirming: "Checking barcode stability",
    barcodeMoveCloser: "Move the barcode closer and keep it inside the frame.",
    torchOn: "Turn flashlight on",
    torchOff: "Turn flashlight off",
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
    settings: "Settings",
    connectionSettings: "Server connection",
    themeTitle: "Theme",
    themeSystem: "System",
    themeLight: "Light",
    themeDark: "Dark",
    enableDark: "Switch to dark mode",
    enableLight: "Switch to light mode",
    whatsNew: "What’s new",
    close: "Close",
    release22: "Dark mode",
    summary22: "Tap the moon or sun at the top to switch themes. Choose System in Settings to follow your device’s appearance.",
    release21: "Pizza and holidays",
    summary21: "Use − and + to adjust stock or tap a count to enter an exact value. Out of stock shows items with zero left. Holiday decorations run from December 1 through January 6.",
    release20: "A new look for Deli",
    summary20: "Deli opens to urgent expiry checks. Filter by status and location or search the whole list. On phones the menu is at the bottom.",
    workflow20: "Checked batches with no replacement move to the bottom as out of stock. Enter a new date or scan a barcode when stock arrives.",
    releaseApi: "Server 1.3",
    summaryApi: "The server loads department data in one request and saves the price together with a new batch. It flags conflicting edits when two people count the same item.",
    defaultApi: "Default API URL",
    apiKey: "API access key",
    apiKeyHint: "Leave blank until WAREHOUSE_API_KEY is enabled on the server.",
    departmentApis: "Separate department APIs",
    departmentApisHint: "Leave a field blank to use the shared cloud database with logical separation. A separate URL connects that department to another database.",
    invalidApiUrl: "The API URL must use HTTPS. HTTP is allowed for localhost only.",
    settingsSaved: "Settings saved.",
    autoSync: "Automatic sync every 60 seconds",
    openDepartment: "Open department",
    changeDepartment: "Change department",
    preparing: "Preparing your workspace",
  }
};

const $ = (id) => document.getElementById(id);
const t = (key) => i18n[state.lang][key] ?? key;
const debounce = (callback, delay = 120) => {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  };
};

window.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  applyLanguage();
  registerServiceWorker();
  startAutomaticSync();
  loadAll();
});

function bindEvents() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  $("refreshButton").addEventListener("click", () => loadAll());
  $("statusButton").addEventListener("click", () => loadAll());
  $("langButton").addEventListener("click", toggleLanguage);
  $("settingsButton").addEventListener("click", openSettingsDialog);
  $("themeButton").addEventListener("click", () => {
    deliTheme.save(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
  document.addEventListener("deli-theme-change", updateThemeButton);
  $("settingsForm").addEventListener("change", event => {
    if (event.target.name === "themeMode") deliTheme.apply(event.target.value);
  });
  $("settingsDialog").addEventListener("close", () => deliTheme.apply(deliTheme.saved()));
  $("settingsForm").addEventListener("invalid", event => {
    const section = event.target.closest("details");
    if (section) section.open = true;
  }, true);
  $("sidebarNotes").addEventListener("click", openReleaseNotes);
  $("settingsNotes").addEventListener("click", openReleaseNotes);
  $("closeNotes").addEventListener("click", () => $("releaseDialog").close());
  $("quickReceiveButton").addEventListener("click", scanForProduct);

  $("batchSearch").addEventListener("input", debounce(resetBatchResults));
  $("batchFilter").addEventListener("change", resetBatchResults);
  $("batchLocation").addEventListener("change", resetBatchResults);
  $("stats").addEventListener("click", (event) => {
    const filter = event.target.closest("[data-filter]")?.dataset.filter;
    if (!filter) return;
    $("batchFilter").value = $("batchFilter").value === filter ? "all" : filter;
    resetBatchResults();
  });
  $("productSearch").addEventListener("input", debounce(() => {
    state.productLimit = LIST_PAGE_SIZE;
    renderProducts();
  }));
  $("pizzaEmpty").addEventListener("click", () => {
    const button = $("pizzaEmpty");
    button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
    renderPizza();
  });
  $("pizzaSearch").addEventListener("input", debounce(renderPizza));

  $("addBatchButton").addEventListener("click", () => openBatchForm());
  $("addProductButton").addEventListener("click", () => openProductForm());
  $("addPizzaButton").addEventListener("click", () => openPizzaForm());

  $("entityForm").addEventListener("submit", saveForm);
  $("formDialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closeForm();
  });
  $("cancelButton").addEventListener("click", closeForm);
  $("closeDialogButton").addEventListener("click", closeForm);
  $("closePhotoButton").addEventListener("click", closePhotoViewer);
  $("photoDialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closePhotoViewer();
  });

  $("settingsForm").addEventListener("submit", saveSettings);
  $("settingsCancelButton").addEventListener("click", () => $("settingsDialog").close());
  $("closeSettingsButton").addEventListener("click", () => $("settingsDialog").close());

  $("batchesList").addEventListener("click", handleCardAction);
  $("productsList").addEventListener("click", handleCardAction);
  document.addEventListener("click", (event) => {
    for (const menu of document.querySelectorAll(".row-menu[open]")) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });
  document.addEventListener("keydown", (event) => {
    const menu = event.target.closest?.(".row-menu[open]");
    if (event.key === "Escape" && menu) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  });
  $("pizzaList").addEventListener("click", handleCardAction);
  $("inventoryView").addEventListener("click", handleInventoryClick);
  $("inventoryView").addEventListener("input", handleInventoryInput);
  $("inventoryView").addEventListener("change", handleInventoryChange);

  $("barcodeForm").addEventListener("submit", (event) => {
    event.preventDefault();
    acceptScannedBarcode($("barcodeManualInput").value);
  });
  $("barcodeCancelButton").addEventListener("click", closeBarcodeScanner);
  $("closeBarcodeButton").addEventListener("click", closeBarcodeScanner);
  $("barcodeTorchButton").addEventListener("click", toggleBarcodeTorch);
  $("barcodeDialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closeBarcodeScanner();
  });

  window.addEventListener("focus", () => {
    if (document.visibilityState === "visible") loadAll({ silent: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadAll({ silent: true });
  });
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  $("appTitle").textContent = t("title");
  $("subtitle").textContent = t("subtitle");
  $("expiryHeading").textContent = t("expiryHeading");
  $("expiryHint").textContent = t("expiryHint");
  $("productsHeading").textContent = t("productsTab");
  $("productsHint").textContent = t("productsHint");
  $("batchListHeading").textContent = t("batchList");
  $("todayLabel").textContent = t("dueToday");
  $("soonLabel").textContent = t("upcoming");
  $("expiredLabel").textContent = t("expired");
  $("unavailableLabel").textContent = t("statusUnavailable");
  $("columnProduct").textContent = t("product");
  $("columnStorage").textContent = t("storage");
  $("columnExpiry").textContent = t("expiry");
  $("columnStatus").textContent = t("status");
  $("columnAction").textContent = t("actions");
  $("batchesTab").textContent = t("batchesTab");
  $("productsTab").textContent = t("productsTab");
  $("pizzaTab").textContent = t("pizzaTab");
  $("pizzaHeading").textContent = t("pizzaTab");
  $("pizzaHint").textContent = t("pizzaHint");
  $("pizzaSearch").setAttribute("aria-label", t("searchPizza"));
  $("inventoryTab").textContent = t("inventoryTab");
  $("batchSearch").placeholder = t("searchBatch");
  $("productSearch").placeholder = t("searchProduct");
  $("pizzaSearch").placeholder = t("searchPizza");
  $("addBatchButton").textContent = t("addBatch");
  $("quickReceiveLabel").textContent = t("scanAction");
  $("addProductButton").textContent = t("addProduct");
  $("addPizzaButton").textContent = t("addPizza");
  $("loadingText").textContent = t("loading");
  $("cancelButton").textContent = t("cancel");
  $("saveButton").textContent = t("save");
  $("confirmTitle").textContent = t("confirm");
  $("confirmCancel").textContent = t("cancel");
  $("confirmOk").textContent = t("confirmCheckButton");
  $("langButton").textContent = state.lang === "ru" ? "EN" : "RU";
  for (const [id, label] of [["settingsButton", "settings"], ["refreshButton", "refresh"]]) {
    $(id).title = t(label);
    $(id).setAttribute("aria-label", t(label));
  }
  $("batchSearch").setAttribute("aria-label", t("searchBatch"));
  $("productSearch").setAttribute("aria-label", t("searchProduct"));
  $("batchFilter").setAttribute("aria-label", t("batchFilterLabel"));
  $("batchLocation").setAttribute("aria-label", t("locationFilterLabel"));
  updateThemeButton();
  for (const id of ["themeTitle", "themeSystem", "themeLight", "themeDark"]) $(id).textContent = t(id);
  for (const id of ["sidebarNotesLabel", "settingsNotesLabel", "notesTitle"]) $(id).textContent = t("whatsNew");
  for (const id of ["closeNotes", "closeSettingsButton"]) $(id).setAttribute("aria-label", t("close"));
  $("settingsTitle").textContent = t("settings");
  $("settingsCancelButton").textContent = t("cancel");
  $("settingsSaveButton").textContent = t("save");
  $("barcodeTitle").textContent = t("scanBarcode");
  $("barcodeHint").textContent = t("barcodeHint");
  $("barcodeManualLabel").textContent = t("barcode");
  $("barcodeCancelButton").textContent = t("cancel");
  $("barcodeUseButton").textContent = t("useBarcode");
  updateBarcodeTorchButton();

  const labels = { all: "allStatuses", expired: "expired", today: "dueToday", soon: "upcoming",
    ok: "ok", confirmed: "statusConfirmed", unavailable: "statusUnavailable" };
  for (const option of $("batchFilter").options) option.textContent = t(labels[option.value]);
  updateLocationOptions();
  setConnectionState(state.connection);
  renderAll();
  if (state.activeTab === "inventory" && state.activeInventory) renderInventory();
}

function toggleLanguage() {
  state.lang = state.lang === "ru" ? "en" : "ru";
  localStorage.setItem("wm-lang", state.lang);
  applyLanguage();
}

function departmentDisplayName() {
  return state.lang === "ru" ? DELI.nameRu : DELI.nameEn;
}

function normalizeDepartmentId(id) {
  return String(id ?? "").trim().toLowerCase() || DELI.id;
}

function switchTab(tab) {
  if (state.activeTab === tab) return;
  state.activeTab = tab;
  document.querySelectorAll(".tab").forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  $(`${tab}View`).classList.add("active");
  window.scrollTo(0, 0);
  if (tab === "batches") renderBatches();
  if (tab === "products") renderProducts();
  if (tab === "pizza") renderPizza();
  if (tab === "inventory") renderInventory();
}

async function loadAll(options = {}) {
  const loadKey = getApiBase();
  if (!options.force && options.silent && Date.now() - (lastSuccessfulLoad.get(loadKey) || 0) < 5000) return;
  if (!options.force && currentLoad?.key === loadKey) return currentLoad.promise;

  const promise = loadAllCore(options, loadKey);
  currentLoad = { key: loadKey, promise };
  try {
    return await promise;
  } finally {
    if (currentLoad?.promise === promise) currentLoad = null;
  }
}

async function loadAllCore(options = {}, loadKey = "") {
  const requestToken = ++state.loadToken;
  const requestedDepartmentId = state.departmentId;
  const requestedApiBase = getApiBase();

  state.isLoading = true;
  if (!options.silent) showLoading(true);

  try {
    try {
      const bootstrap = await fetchJson(
        `/api/bootstrap?departmentId=${encodeURIComponent(requestedDepartmentId)}`
          + "&includePizza=true&filterProducts=true",
        { timeout: 70000, baseUrl: requestedApiBase },
      );
      if (requestToken !== state.loadToken || requestedDepartmentId !== state.departmentId) return;

      setDeliData(bootstrap?.products, bootstrap?.batches);
      state.pizza = (Array.isArray(bootstrap?.pizza) ? bootstrap.pizza : []).map(normalizePizza);
      state.storeDate = String(bootstrap?.storeDate || "");
      state.hasData = true;
      state.inventories = (Array.isArray(bootstrap?.inventories) ? bootstrap.inventories : []).map(normalizeInventorySummary);
      state.inventoryApiAvailable = true;
      state.inventoryApiError = "";
      rebuildDataIndexes();
      setConnectionState("online");
      renderAll();
      lastSuccessfulLoad.set(loadKey, Date.now());
      return;
    } catch (bootstrapError) {
      if (bootstrapError.status !== 404) throw bootstrapError;
    }

    const pizzaPromise = fetchJson("/api/pizza", { timeout: 70000, baseUrl: requestedApiBase }).catch(() => []);
    const inventoryPromise = fetchJson(
      `/api/inventories?departmentId=${encodeURIComponent(requestedDepartmentId)}`,
      { timeout: 70000, baseUrl: requestedApiBase },
    )
      .then((items) => ({ available: true, items: Array.isArray(items) ? items : [], error: "" }))
      .catch((error) => ({ available: false, items: [], error: error.message || String(error) }));

    const [health, rawProducts, rawBatches, rawPizza, inventoryResult] = await Promise.all([
      fetchJson("/api/health", { timeout: 70000, baseUrl: requestedApiBase }).catch(() => null),
      fetchJson("/api/products", { timeout: 70000, baseUrl: requestedApiBase }),
      fetchJson("/api/batches", { timeout: 70000, baseUrl: requestedApiBase }),
      pizzaPromise,
      inventoryPromise,
    ]);

    // Ignore a response from an old department/API after the user has switched.
    if (requestToken !== state.loadToken || requestedDepartmentId !== state.departmentId) return;

    setDeliData(rawProducts, rawBatches);

    state.pizza = (Array.isArray(rawPizza) ? rawPizza : []).map(normalizePizza);
    state.storeDate = String(health?.storeDate || "");
    state.hasData = true;
    state.inventoryApiAvailable = inventoryResult.available || Boolean(state.activeInventory);
    state.inventoryApiError = inventoryResult.error;
    if (inventoryResult.available)
      state.inventories = inventoryResult.items.map(normalizeInventorySummary);

    rebuildDataIndexes();
    setConnectionState(health ? "online" : "offline");
    renderAll();
    lastSuccessfulLoad.set(loadKey, Date.now());
  } catch (error) {
    if (requestToken !== state.loadToken || requestedDepartmentId !== state.departmentId) return;
    setConnectionState("offline");
    if (!state.hasData) renderAll();
    if (!options.silent) showToast(`${t("error")}: ${error.message}. ${t("apiWake")}`, "error", 6500);
  } finally {
    if (requestToken === state.loadToken) {
      state.isLoading = false;
      showLoading(false);
    }
  }
}

function setDeliData(products, batches) {
  state.products = (Array.isArray(products) ? products : []).map(normalizeProduct)
    .filter((product) => product.departmentId === DELI.id);
  const deliProductIds = new Set(state.products.map((product) => product.id));
  state.batches = (Array.isArray(batches) ? batches : []).map(normalizeBatch)
    .filter((batch) => deliProductIds.has(batch.productId));
}

async function fetchJson(path, options = {}) {
  const { timeout: timeoutMs = 30000, allowEmpty = false, baseUrl = getApiBase(), headers = {}, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const requestHeaders = { ...headers };
  if (state.apiKey && !requestHeaders["X-Warehouse-Key"])
    requestHeaders["X-Warehouse-Key"] = state.apiKey;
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
      const requestError = new Error(`${response.status} ${response.statusText}${detail ? ` — ${detail}` : ""}`);
      requestError.status = response.status;
      throw requestError;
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
  const nativeDepartment = normalizeDepartmentId(product?.departmentId);
  const nativeBarcode = normalizeBarcode(product?.barcode);
  const nativePrice = product?.price === null || product?.price === undefined ? null : Number(product.price);
  return {
    ...product,
    id: Number(product?.id),
    name: removeProductNameMarker(storedName),
    location: String(product?.location ?? ""),
    note: removeProductMetadata(storedNote),
    barcode: nativeBarcode || extractBarcode(storedNote),
    price: Number.isFinite(nativePrice) ? nativePrice : extractPrice(storedNote),
    departmentId: product?.departmentId ? nativeDepartment : extractDepartmentId(storedNote, storedName),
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

function normalizeInventorySummary(item) {
  return {
    ...item,
    id: Number(item?.id),
    departmentId: String(item?.departmentId || "deli"),
    title: String(item?.title || ""),
    status: item?.status === "completed" ? "completed" : "draft",
    createdAt: String(item?.createdAt || ""),
    updatedAt: String(item?.updatedAt || ""),
    completedAt: item?.completedAt ? String(item.completedAt) : null,
    totalLines: Math.max(0, Number(item?.totalLines) || 0),
    countedLines: Math.max(0, Number(item?.countedLines) || 0),
  };
}

function normalizeInventory(item) {
  const summary = normalizeInventorySummary(item);
  const lines = (Array.isArray(item?.lines) ? item.lines : []).map((line) => ({
    ...line,
    id: Number(line?.id),
    productId: Number(line?.productId),
    productName: String(line?.productName || ""),
    barcode: String(line?.barcode || ""),
    location: String(line?.location || ""),
    price: line?.price === null || line?.price === undefined ? null : Number(line.price),
    unit: line?.unit === "lb" ? "lb" : "each",
    amount: line?.amount === null || line?.amount === undefined ? null : Number(line.amount),
    note: String(line?.note || ""),
    sortOrder: Number(line?.sortOrder) || 0,
    wasUnavailable: Boolean(line?.wasUnavailable),
    revision: Math.max(0, Number(line?.revision) || 0),
    editRevision: 0,
  }));
  return { ...summary, lines, totalLines: lines.length, countedLines: lines.filter((line) => line.amount !== null).length };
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

function rebuildDataIndexes() {
  state.productById = new Map(state.products.map((product) => [Number(product.id), product]));
  for (const product of state.products) {
    product.searchText = [product.name, product.location, product.note, product.barcode, product.price].join(" ").toLowerCase();
  }
  state.activeBatchProductIds = new Set();
  state.newestActiveBatchByProduct = new Map();
  for (const batch of state.batches) {
    if (Number(batch.quantity) <= 0) continue;
    const productId = Number(batch.productId);
    state.activeBatchProductIds.add(productId);
    const expiry = parseExpiryDate(batch.expiryDate)?.getTime();
    if (expiry === undefined) continue;
    const candidates = state.newestActiveBatchByProduct.get(productId) ?? [];
    candidates.push({ id: batch.id, expiry });
    candidates.sort((a, b) => b.expiry - a.expiry || b.id - a.id);
    if (candidates.length > 2) candidates.pop();
    state.newestActiveBatchByProduct.set(productId, candidates);
  }
  for (const batch of state.batches) {
    const product = state.productById.get(batch.productId);
    batch.uiStatus = getBatchStatus(batch).key;
    batch.searchText = [batch.productName, batch.location, product?.barcode, product?.price].join(" ").toLowerCase();
  }
  state.sortedBatches = [...state.batches].sort((a, b) =>
    Number(a.quantity <= 0) - Number(b.quantity <= 0)
    || Number(a.uiStatus === "unavailable") - Number(b.uiStatus === "unavailable")
    || a.daysLeft - b.daysLeft);
  state.sortedProducts = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
  updateLocationOptions();
}


function holidayMode() {
  const value = localStorage.getItem("wm-holiday");
  return ["on", "off"].includes(value) ? value : "auto";
}

// The store calendar is authoritative. Before sync, use the store's default time zone.
const easternDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" });
function holidayPeriod(date, mode) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const season = month === 12 || (month === 1 && day < 7);
  if (mode === "off" || (mode !== "on" && !season)) return null;
  if (!season) return { caption: "winter" };
  if (month === 1) return { caption: "newYear" };
  if (day === 25) return { caption: "christmas" };
  if (day < 25) return { caption: "toChristmas", days: 25 - day };
  return { caption: "toNewYear", days: 32 - day };
}

function renderHoliday() {
  const date = parseExpiryDate(state.storeDate || easternDate.format(new Date())) || new Date();
  const period = holidayPeriod(date, holidayMode());
  document.body.classList.toggle("holiday", !!period);
  if (!period) return;
  const days = period.days;
  const unit = state.lang === "ru"
    ? ({ one: "день", few: "дня", many: "дней" })[new Intl.PluralRules("ru").select(days || 0)]
    : days === 1 ? "day" : "days";
  const count = days ? `${days} ${unit}` : "";
  $("winterNumber").textContent = count;
  $("winterCaption").textContent = t(period.caption);
  $("mobileSeason").textContent = [count, t(period.caption)].filter(Boolean).join(" ");
  if (period.caption === "christmas" && !document.hidden && localStorage.getItem("wm-greeting") !== String(date.getFullYear())) {
    showToast(t("christmas") + " 🎄", "success", 5500);
    localStorage.setItem("wm-greeting", String(date.getFullYear()));
  }
}

function renderAll() {
  renderHoliday();
  renderStats();
  if (state.activeTab === "batches") renderBatches();
  if (state.activeTab === "products") renderProducts();
  if (state.activeTab === "pizza") renderPizza();
  if (state.activeTab === "inventory" && !state.activeInventory) renderInventory();
}

function renderStats() {
  const counts = { expired: 0, today: 0, soon: 0, unavailable: 0 };
  for (const item of state.batches) {
    if (Object.hasOwn(counts, item.uiStatus)) counts[item.uiStatus]++;
  }
  for (const [key, count] of Object.entries(counts)) {
    $(key + "Count").textContent = state.hasData ? count : "—";
  }
  const storeDate = parseExpiryDate(state.storeDate);
  const dateLabel = storeDate ? displayFormats.date[state.lang].format(storeDate) : "";
  $("storeDate").textContent = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);
}

function updateLocationOptions() {
  const select = $("batchLocation");
  const current = select.value;
  const locations = [...new Set(state.batches.map((item) => item.location.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  select.replaceChildren(new Option(t("allLocations"), ""), ...locations.map((name) => new Option(name, name)));
  select.value = locations.includes(current) ? current : "";
}

function resetBatchResults() {
  state.batchLimit = LIST_PAGE_SIZE;
  renderBatches();
}

function renderBatches() {
  const query = $("batchSearch").value.trim().toLowerCase();
  const filter = $("batchFilter").value;
  const location = $("batchLocation").value;
  for (const chip of $("stats").querySelectorAll("[data-filter]")) {
    chip.setAttribute("aria-pressed", String(chip.dataset.filter === filter));
  }
  const rows = state.sortedBatches.filter((item) => {
    const statusMatches = filter === "all" || filter === item.uiStatus;
    const locationMatches = !location || item.location.trim() === location;
    return statusMatches && locationMatches && item.searchText.includes(query);
  });
  renderWorkList("batchesList", "batchResultCount", rows, state.batchLimit, batchCard, "more-batches");
}

function batchCard(item) {
  const status = getBatchStatus(item);
  const product = state.productById.get(item.productId);
  const canConfirm = item.quantity > 0 && item.daysLeft <= 0;
  const isConfirmed = item.quantity <= 0;
  return `
    <article class="batch-row status-${status.key}" data-row-id="${item.id}">
      <div class="row-title">
        <h3>${escapeHtml(item.productName)}</h3>
        <span class="row-subtitle">${escapeHtml([product?.barcode, product?.price == null ? "" : formatPrice(product.price)].filter(Boolean).join(" · "))}</span>
      </div>
      <div class="batch-location"><span class="mobile-field-label">${t("storage")}</span>${escapeHtml(item.location || "—")}</div>
      <div class="batch-expiry"><span class="mobile-field-label">${t("expiry")}</span><time datetime="${toDateInput(item.expiryDate)}">${escapeHtml(formatDate(item.expiryDate))}</time></div>
      <div class="batch-status"><span class="status-pill ${status.key}">${status.label}</span></div>
      <div class="row-actions">
        ${canConfirm || isConfirmed ? `<button class="check-action ${isConfirmed ? "restore-action" : ""}" type="button" data-action="confirm-batch" data-id="${item.id}">${isConfirmed ? t("restoreAction") : "✓ " + t("checkedProduct")}</button>` : ""}
        ${rowMenu("batch", item.id)}
      </div>
    </article>`;
}

function renderProducts() {
  const query = $("productSearch").value.trim().toLowerCase();
  const rows = state.sortedProducts.filter((item) => item.searchText.includes(query));
  renderWorkList("productsList", "productResultCount", rows, state.productLimit, productCard, "more-products");
}

function productCard(item) {
  const photo = item.hasPhoto
    ? `<button class="product-photo-button" type="button" data-action="view-product-photo" data-id="${item.id}" aria-label="${escapeAttr(t("photo"))}">
         <img src="${escapeAttr(productPhotoUrl(item, true))}" alt="" width="48" height="48" loading="lazy" decoding="async" />
       </button>`
    : `<div class="product-photo-placeholder" aria-hidden="true">${escapeHtml(item.name.slice(0, 1).toUpperCase() || "·")}</div>`;
  return `
    <article class="product-row" data-row-id="${item.id}">
      <div class="product-photo-cell">${photo}</div>
      <div class="row-title">
        <h3>${escapeHtml(item.name)}</h3>
        <span class="row-subtitle">${escapeHtml([item.barcode, item.note].filter(Boolean).join(" · "))}</span>
      </div>
      <div class="product-location"><span class="mobile-field-label">${t("storage")}</span>${escapeHtml(item.location || "—")}</div>
      <div class="product-price"><span class="mobile-field-label">${t("price")}</span>${formatPrice(item.price)}</div>
      <div class="row-actions">${rowMenu("product", item.id)}</div>
    </article>`;
}

function rowMenu(type, id) {
  return `<details class="row-menu">
    <summary aria-label="${t("actions")}">···</summary>
    <div class="row-menu-items">
      <button type="button" data-action="open-${type}" data-id="${id}">${t("edit")}</button>
      <button type="button" class="row-delete" data-action="delete-${type}" data-id="${id}">${t("delete")}</button>
    </div>
  </details>`;
}

function renderWorkList(listId, countId, rows, limit, renderCard, moreAction) {
  const shown = Math.min(limit, rows.length);
  $(countId).textContent = state.hasData
    ? t("results").replace("{shown}", shown).replace("{total}", rows.length)
    : "";
  if (!rows.length) {
    const message = state.hasData ? "empty" : state.connection === "offline" ? "unavailableList" : "loadingList";
    $(listId).innerHTML = `<div class="empty" role="status">${t(message)}</div>`;
    return;
  }
  $(listId).innerHTML = rows.slice(0, shown).map(renderCard).join("") + (shown < rows.length
    ? `<div class="list-more"><button class="secondary-button" type="button" data-action="${moreAction}">${t("loadMore")}</button></div>`
    : "");
}

const pizzaPending = new Set();

function updatePizzaFilter() {
  $("pizzaEmpty").textContent = t("pizzaEmpty") + " · " + state.pizza.filter(item => !item.quantity).length;
}

function renderPizza() {
  const query = $("pizzaSearch").value.trim().toLowerCase();
  const filter = $("pizzaEmpty");
  const onlyEmpty = filter.getAttribute("aria-pressed") === "true";
  const rows = state.pizza
    .filter(item => (!onlyEmpty || !item.quantity) && item.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, state.lang, { numeric: true }));
  updatePizzaFilter();
  const message = state.hasData ? "empty" : state.connection === "offline" ? "unavailableList" : "loadingList";
  $("pizzaList").innerHTML = rows.length ? rows.map(pizzaCard).join("") :
    `<div class="empty" role="status">${t(message)}</div>`;
}

function pizzaCard(item) {
  const { id, quantity } = item;
  const name = escapeAttr(item.name);
  const busy = pizzaPending.has(id);
  return `
    <article class="pizza-row" data-row-id="${id}" aria-busy="${busy}">
      <div class="row-title"><h3>${escapeHtml(item.name)}</h3>
        ${quantity ? "" : `<span class="row-subtitle">${t("pizzaEmpty")}</span>`}
      </div>
      <div class="stepper">
        <button type="button" data-action="pizza-minus" data-id="${id}" aria-label="${t("pizzaMinus")} · ${name}" ${busy || !quantity ? "disabled" : ""}>−</button>
        <button type="button" data-action="open-pizza" data-id="${id}" aria-label="${t("quantity")} · ${name} · ${quantity}" ${busy ? "disabled" : ""}>${quantity}</button>
        <button type="button" data-action="pizza-plus" data-id="${id}" aria-label="${t("pizzaPlus")} · ${name}" ${busy ? "disabled" : ""}>+</button>
      </div>
      <div class="row-actions">${busy ? '<span class="spinner"></span>' : rowMenu("pizza", id)}</div>
    </article>`;
}

function renderInventory() {
  const container = $("inventoryContent");
  if (!container) return;

  if (!state.inventoryApiAvailable) {
    container.innerHTML = `
      <div class="inventory-empty-state">
        <span class="inventory-empty-icon" aria-hidden="true">▤</span>
        <h2>${escapeHtml(t("inventoryApiUnavailable"))}</h2>
        <p>${escapeHtml(t("inventoryApiHint"))}</p>
      </div>`;
    return;
  }

  if (state.activeInventory) {
    renderInventoryEditor();
    return;
  }

  const history = [...state.inventories].sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  container.innerHTML = `
    <div class="inventory-page-header">
      <div>
        <h2>${escapeHtml(t("inventoryHeading"))}</h2>
        <p>${escapeHtml(t("inventoryHint"))}</p>
      </div>
      <button class="primary-button inventory-start-button" type="button" data-inventory-action="start" ${state.products.length ? "" : "disabled"}>
        ${escapeHtml(t("startInventory"))}
      </button>
    </div>
    ${state.products.length ? "" : `<p class="inventory-warning">${escapeHtml(t("inventoryNoProducts"))}</p>`}
    <section class="inventory-history-section">
      <h3>${escapeHtml(t("inventoryHistory"))}</h3>
      <div class="inventory-history-list">
        ${history.length ? history.map(inventoryHistoryCard).join("") : `<div class="empty">${escapeHtml(t("inventoryEmptyHistory"))}</div>`}
      </div>
    </section>`;
}

function inventoryHistoryCard(item) {
  const completed = item.status === "completed";
  const total = Math.max(0, Number(item.totalLines) || 0);
  const counted = Math.min(total, Math.max(0, Number(item.countedLines) || 0));
  const percent = total ? Math.round(counted / total * 100) : 0;
  return `
    <article class="inventory-history-card">
      <div class="inventory-history-main">
        <div>
          <span class="inventory-status ${completed ? "completed" : "draft"}">${escapeHtml(t(completed ? "inventoryCompleted" : "inventoryDraft"))}</span>
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(t("inventoryCreatedAt"))}: ${escapeHtml(formatInventoryDate(item.createdAt))}</p>
        </div>
        <div class="inventory-history-progress">
          <strong>${counted}/${total}</strong>
          <span>${escapeHtml(t("inventoryProgress"))}</span>
        </div>
      </div>
      <div class="inventory-progress-track" aria-label="${escapeAttr(t("inventoryProgress"))}: ${percent}%">
        <span style="width:${percent}%"></span>
      </div>
      <button class="secondary-button" type="button" data-inventory-action="open" data-id="${item.id}">
        ${escapeHtml(t(completed ? "inventoryOpen" : "inventoryResume"))}
      </button>
    </article>`;
}

function renderInventoryEditor() {
  const inventory = state.activeInventory;
  if (!inventory) return;
  const readOnly = inventory.status === "completed";
  const metrics = calculateInventoryMetrics(inventory);

  $("inventoryContent").innerHTML = `
    <div class="inventory-editor">
      <div class="inventory-editor-header">
        <button class="secondary-button inventory-back-button" type="button" data-inventory-action="back">← ${escapeHtml(t("inventoryBack"))}</button>
        <div class="inventory-editor-title">
          <span class="inventory-status ${readOnly ? "completed" : "draft"}">${escapeHtml(t(readOnly ? "inventoryCompleted" : "inventoryDraft"))}</span>
          <h2>${escapeHtml(inventory.title)}</h2>
          <p>${escapeHtml(t("inventoryCreatedAt"))}: ${escapeHtml(formatInventoryDate(inventory.createdAt))}</p>
        </div>
        <div class="inventory-editor-actions">
          <button class="secondary-button" type="button" data-inventory-action="print">${escapeHtml(t("inventoryPrint"))}</button>
          ${readOnly ? "" : `<button class="primary-button" type="button" data-inventory-action="finish">${escapeHtml(t("inventoryFinish"))}</button>`}
        </div>
      </div>

      ${readOnly ? `<p class="inventory-readonly-note">${escapeHtml(t("inventoryReadOnly"))}</p>` : `
        <div id="inventorySaveStatus" class="inventory-save-status ${escapeAttr(state.inventorySaveState)}">
          ${escapeHtml(inventorySaveStatusText())}
        </div>`}

      <div class="inventory-metrics" id="inventoryMetrics">
        ${inventoryMetricsHtml(metrics)}
      </div>

      <div class="inventory-toolbar">
        <input id="inventorySearch" class="search" type="search" value="${escapeAttr(state.inventorySearch)}" placeholder="${escapeAttr(t("inventorySearch"))}" />
        <select id="inventoryFilter" class="select">
          <option value="all" ${state.inventoryFilter === "all" ? "selected" : ""}>${escapeHtml(t("inventoryAll"))}</option>
          <option value="pending" ${state.inventoryFilter === "pending" ? "selected" : ""}>${escapeHtml(t("inventoryPending"))}</option>
          <option value="counted" ${state.inventoryFilter === "counted" ? "selected" : ""}>${escapeHtml(t("inventoryCounted"))}</option>
        </select>
      </div>
      <div id="inventoryLines" class="inventory-lines"></div>
    </div>`;

  renderInventoryLines();
}

function renderInventoryLines() {
  const inventory = state.activeInventory;
  const container = $("inventoryLines");
  if (!inventory || !container) return;

  const query = state.inventorySearch.trim().toLowerCase();
  const lines = inventory.lines
    .filter((line) => {
      const matchesQuery = `${line.productName} ${line.barcode} ${line.location} ${line.note}`.toLowerCase().includes(query);
      const matchesFilter = state.inventoryFilter === "all"
        || (state.inventoryFilter === "pending" && line.amount === null)
        || (state.inventoryFilter === "counted" && line.amount !== null);
      return matchesQuery && matchesFilter;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.productName.localeCompare(b.productName));

  container.innerHTML = lines.length ? lines.map(inventoryLineCard).join("") : emptyHtml();
}

function inventoryLineCard(line) {
  const readOnly = state.activeInventory?.status === "completed";
  const counted = line.amount !== null;
  const amount = counted ? formatInventoryInputAmount(line.amount, line.unit) : "";
  const total = counted && line.price !== null ? line.amount * line.price : null;
  const disabled = readOnly ? "disabled" : "";
  return `
    <article class="inventory-line ${counted ? "counted" : "pending"} ${line.wasUnavailable ? "unavailable" : ""}" data-inventory-line-id="${line.id}">
      <div class="inventory-line-product">
        <h3>${escapeHtml(line.productName)}</h3>
        <div class="inventory-line-meta">
          <span>${escapeHtml(line.barcode || "-")}</span>
          <span>${escapeHtml(line.location || "-")}</span>
          <span>${formatPrice(line.price)}</span>
        </div>
        ${line.wasUnavailable ? `<small>${escapeHtml(t("inventoryUnavailableProduct"))}</small>` : ""}
      </div>
      <label class="inventory-line-field inventory-unit-field">
        <span>${escapeHtml(t("inventoryUnit"))}</span>
        <select class="field-select" data-inventory-field="unit" ${disabled}>
          <option value="each" ${line.unit === "each" ? "selected" : ""}>${escapeHtml(t("inventoryEach"))}</option>
          <option value="lb" ${line.unit === "lb" ? "selected" : ""}>${escapeHtml(t("inventoryPounds"))}</option>
        </select>
      </label>
      <label class="inventory-line-field inventory-amount-field">
        <span>${escapeHtml(t("inventoryAmount"))}</span>
        <input class="field-input" data-inventory-field="amount" type="number" min="0" max="999999999" step="${line.unit === "lb" ? "0.01" : "1"}" inputmode="decimal" value="${escapeAttr(amount)}" ${disabled} />
      </label>
      <label class="inventory-line-field inventory-note-field">
        <span>${escapeHtml(t("inventoryNote"))}</span>
        <input class="field-input" data-inventory-field="note" type="text" maxlength="500" value="${escapeAttr(line.note)}" ${disabled} />
      </label>
      <div class="inventory-line-total">
        <span>${escapeHtml(t("inventoryLineTotal"))}</span>
        <strong data-inventory-line-total>${total === null ? "-" : formatPrice(total)}</strong>
      </div>
    </article>`;
}

function calculateInventoryMetrics(inventory) {
  const result = { counted: 0, total: inventory?.lines?.length || 0, pieces: 0, pounds: 0, value: 0 };
  for (const line of inventory?.lines || []) {
    if (line.amount === null) continue;
    result.counted++;
    if (line.unit === "lb") result.pounds += Number(line.amount) || 0;
    else result.pieces += Number(line.amount) || 0;
    if (line.price !== null && Number.isFinite(Number(line.price)))
      result.value += (Number(line.amount) || 0) * Number(line.price);
  }
  return result;
}

function inventoryMetricsHtml(metrics) {
  return `
    <div><span>${escapeHtml(t("inventoryProgress"))}</span><strong>${metrics.counted}/${metrics.total}</strong></div>
    <div><span>${escapeHtml(t("inventoryPieceTotal"))}</span><strong>${formatInventoryNumber(metrics.pieces, 0)}</strong></div>
    <div><span>${escapeHtml(t("inventoryWeightTotal"))}</span><strong>${formatInventoryNumber(metrics.pounds, 2)} lb</strong></div>
    <div><span>${escapeHtml(t("inventoryTotalValue"))}</span><strong>${formatPrice(metrics.value)}</strong></div>`;
}

function refreshInventoryMetrics() {
  if (!state.activeInventory) return;
  const metrics = calculateInventoryMetrics(state.activeInventory);
  state.activeInventory.totalLines = metrics.total;
  state.activeInventory.countedLines = metrics.counted;
  if ($("inventoryMetrics")) $("inventoryMetrics").innerHTML = inventoryMetricsHtml(metrics);
}

function refreshInventoryLinePresentation(line) {
  const card = document.querySelector(`[data-inventory-line-id="${line.id}"]`);
  if (!card) return;
  card.classList.toggle("counted", line.amount !== null);
  card.classList.toggle("pending", line.amount === null);
  const total = line.amount !== null && line.price !== null ? line.amount * line.price : null;
  const totalElement = card.querySelector("[data-inventory-line-total]");
  if (totalElement) totalElement.textContent = total === null ? "-" : formatPrice(total);
}

async function handleInventoryClick(event) {
  const button = event.target.closest("[data-inventory-action]");
  if (!button) return;
  const action = button.dataset.inventoryAction;
  const id = Number(button.dataset.id);

  if (action === "start") await createInventory();
  if (action === "open") await openInventory(id);
  if (action === "back") {
    await leaveActiveInventory();
    renderInventory();
  }
  if (action === "finish") await finishInventory();
  if (action === "print") await printActiveInventory();
}

function handleInventoryInput(event) {
  if (event.target.id === "inventorySearch") {
    state.inventorySearch = event.target.value;
    renderInventoryLines();
    return;
  }

  const field = event.target.dataset.inventoryField;
  if (!field || !state.activeInventory || state.activeInventory.status !== "draft") return;
  const card = event.target.closest("[data-inventory-line-id]");
  const line = state.activeInventory.lines.find((item) => Number(item.id) === Number(card?.dataset.inventoryLineId));
  if (!line) return;

  if (field === "amount") {
    const raw = event.target.value.trim();
    const amount = raw === "" ? null : Number(raw);
    const valid = amount === null || (Number.isFinite(amount) && amount >= 0 && (line.unit === "lb" || Number.isInteger(amount)));
    event.target.setCustomValidity(valid ? "" : t("inventoryAmountInvalid"));
    if (!valid) return;
    line.amount = amount;
    refreshInventoryLinePresentation(line);
    refreshInventoryMetrics();
  }

  if (field === "note") line.note = event.target.value.slice(0, 500);
  scheduleInventoryLineSave(line);
}

function handleInventoryChange(event) {
  if (event.target.id === "inventoryFilter") {
    state.inventoryFilter = event.target.value;
    renderInventoryLines();
    return;
  }

  if (event.target.dataset.inventoryField !== "unit" || !state.activeInventory || state.activeInventory.status !== "draft") return;
  const card = event.target.closest("[data-inventory-line-id]");
  const line = state.activeInventory.lines.find((item) => Number(item.id) === Number(card?.dataset.inventoryLineId));
  if (!line) return;

  line.unit = event.target.value === "lb" ? "lb" : "each";
  const amountInput = card.querySelector('[data-inventory-field="amount"]');
  if (amountInput) {
    amountInput.step = line.unit === "lb" ? "0.01" : "1";
    if (line.unit === "each" && line.amount !== null && !Number.isInteger(line.amount)) {
      line.amount = null;
      amountInput.value = "";
    }
    amountInput.setCustomValidity("");
  }
  refreshInventoryLinePresentation(line);
  refreshInventoryMetrics();
  scheduleInventoryLineSave(line);
}

async function createInventory() {
  if (!state.products.length) {
    showToast(t("inventoryNoProducts"), "error", 5000);
    return;
  }
  const accepted = await confirmAction(t("inventoryStartQuestion"), t("startInventory"));
  if (!accepted) return;

  const sortedProducts = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
  const now = new Date();
  const title = `${t("inventoryHeading")} - ${departmentDisplayName()} - ${new Intl.DateTimeFormat(state.lang === "ru" ? "ru-RU" : "en-US").format(now)}`;
  const lines = sortedProducts.map((product, index) => {
    const unavailable = !state.activeBatchProductIds.has(Number(product.id));
    return {
      productId: Number(product.id),
      productName: product.name,
      barcode: product.barcode || "",
      location: product.location || "",
      price: product.price === null || product.price === undefined ? null : Number(product.price),
      unit: "each",
      amount: unavailable ? 0 : null,
      note: "",
      sortOrder: index,
      wasUnavailable: unavailable,
    };
  });

  showLoading(true);
  try {
    const created = await fetchJson("/api/inventories", {
      method: "POST",
      body: JSON.stringify({ departmentId: state.departmentId, title, lines }),
    });
    state.activeInventory = normalizeInventory(created);
    state.inventorySearch = "";
    state.inventoryFilter = "all";
    state.inventorySaveState = "saved";
    upsertInventorySummary(state.activeInventory);
    renderInventory();
    showToast(t("inventoryStarted"), "success", 4200);
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error", 6500);
  } finally {
    showLoading(false);
  }
}

async function openInventory(id) {
  if (!id) return;
  showLoading(true);
  try {
    const item = normalizeInventory(await fetchJson(`/api/inventories/${id}`));
    if (item.departmentId !== state.departmentId) throw new Error(t("productRequired"));
    state.activeInventory = item;
    state.inventorySearch = "";
    state.inventoryFilter = "all";
    state.inventorySaveState = "saved";
    const restoredLines = restoreInventoryLocalDraft(item);
    renderInventory();
    for (const lineId of restoredLines) {
      const line = item.lines.find((candidate) => Number(candidate.id) === Number(lineId));
      if (line) scheduleInventoryLineSave(line, 1200);
    }
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error", 6500);
  } finally {
    showLoading(false);
  }
}

async function leaveActiveInventory() {
  if (!state.activeInventory) return;
  if (state.activeInventory.status === "draft" && inventoryDirtyLines.size) {
    try { await flushInventorySaves(); }
    catch { saveInventoryLocalDraft(); }
  }
  clearInventorySaveTimers();
  inventoryDirtyLines.clear();
  state.activeInventory = null;
  state.inventorySearch = "";
  state.inventoryFilter = "all";
  state.inventorySaveState = "saved";
}

function scheduleInventoryLineSave(line, delay = 700) {
  if (!state.activeInventory || state.activeInventory.status !== "draft" || !line?.id) return;
  line.editRevision = (Number(line.editRevision) || 0) + 1;
  inventoryDirtyLines.add(Number(line.id));
  state.inventorySaveState = "saving";
  updateInventorySaveStatus();
  saveInventoryLocalDraft();

  const existing = inventorySaveTimers.get(Number(line.id));
  if (existing) clearTimeout(existing);
  inventorySaveTimers.set(Number(line.id), setTimeout(() => {
    inventorySaveTimers.delete(Number(line.id));
    saveInventoryLine(Number(line.id)).catch(() => {});
  }, delay));
}

async function saveInventoryLine(lineId) {
  const pendingSave = inventorySavePromises.get(Number(lineId));
  if (pendingSave) {
    await pendingSave;
    if (inventoryDirtyLines.has(Number(lineId))) return saveInventoryLine(lineId);
    return;
  }

  const inventory = state.activeInventory;
  const line = inventory?.lines.find((item) => Number(item.id) === Number(lineId));
  if (!inventory || inventory.status !== "draft" || !line || !inventoryDirtyLines.has(Number(lineId))) return;
  const editRevision = line.editRevision;

  const savePromise = fetchJson(`/api/inventories/${inventory.id}/lines/${line.id}`, {
      method: "PATCH",
      body: JSON.stringify({ unit: line.unit, amount: line.amount, note: line.note, revision: line.revision }),
    });
  inventorySavePromises.set(Number(lineId), savePromise);

  try {
    const saved = await savePromise;
    if (state.activeInventory?.id !== inventory.id) return;
    line.revision = Math.max(0, Number(saved?.revision) || 0);
    if (line.editRevision === editRevision) inventoryDirtyLines.delete(Number(line.id));
    state.inventorySaveState = inventoryDirtyLines.size ? "saving" : "saved";
    saveInventoryLocalDraft();
    updateInventorySaveStatus();
  } catch (error) {
    state.inventorySaveState = "error";
    saveInventoryLocalDraft();
    updateInventorySaveStatus();
    throw error;
  } finally {
    if (inventorySavePromises.get(Number(lineId)) === savePromise)
      inventorySavePromises.delete(Number(lineId));
  }
}

async function flushInventorySaves() {
  clearInventorySaveTimers();
  const lineIds = [...inventoryDirtyLines];
  await Promise.all(lineIds.map((lineId) => saveInventoryLine(lineId)));
  if (inventoryDirtyLines.size) throw new Error(t("inventorySaveError"));
}

function clearInventorySaveTimers() {
  for (const timer of inventorySaveTimers.values()) clearTimeout(timer);
  inventorySaveTimers.clear();
}

function inventorySaveStatusText() {
  if (state.inventorySaveState === "saving") return t("inventorySaving");
  if (state.inventorySaveState === "error") return t("inventorySaveError");
  return t("inventorySaved");
}

function updateInventorySaveStatus() {
  const element = $("inventorySaveStatus");
  if (!element) return;
  element.className = `inventory-save-status ${state.inventorySaveState}`;
  element.textContent = inventorySaveStatusText();
}

function inventoryDraftKey(inventory = state.activeInventory) {
  return inventory ? `wm-inventory-draft:${getApiBase(inventory.departmentId)}:${inventory.departmentId}:${inventory.id}` : "";
}

function saveInventoryLocalDraft() {
  const inventory = state.activeInventory;
  if (!inventory || inventory.status !== "draft") return;
  const key = inventoryDraftKey(inventory);
  try {
    if (!inventoryDirtyLines.size) {
      localStorage.removeItem(key);
      return;
    }
    const lines = inventory.lines
      .filter((line) => inventoryDirtyLines.has(Number(line.id)))
      .map((line) => ({ id: line.id, unit: line.unit, amount: line.amount, note: line.note }));
    localStorage.setItem(key, JSON.stringify({ inventoryId: inventory.id, savedAt: new Date().toISOString(), lines }));
  } catch { /* cloud save remains the primary copy */ }
}

function restoreInventoryLocalDraft(inventory) {
  if (!inventory || inventory.status !== "draft") return [];
  try {
    const draft = JSON.parse(localStorage.getItem(inventoryDraftKey(inventory)) || "null");
    if (!draft || Number(draft.inventoryId) !== Number(inventory.id) || !Array.isArray(draft.lines)) return [];
    const restored = [];
    for (const saved of draft.lines) {
      const line = inventory.lines.find((candidate) => Number(candidate.id) === Number(saved.id));
      if (!line) continue;
      line.unit = saved.unit === "lb" ? "lb" : "each";
      line.amount = saved.amount === null || saved.amount === undefined ? null : Number(saved.amount);
      line.note = String(saved.note || "").slice(0, 500);
      inventoryDirtyLines.add(Number(line.id));
      restored.push(Number(line.id));
    }
    if (restored.length) state.inventorySaveState = "error";
    return restored;
  } catch {
    return [];
  }
}

function clearInventoryLocalDraft(inventory = state.activeInventory) {
  try { localStorage.removeItem(inventoryDraftKey(inventory)); } catch { /* non-fatal */ }
}

async function finishInventory() {
  const inventory = state.activeInventory;
  if (!inventory || inventory.status !== "draft") return;
  const missing = inventory.lines.filter((line) => line.amount === null);
  if (missing.length) {
    state.inventoryFilter = "pending";
    renderInventoryLines();
    $("inventoryFilter").value = "pending";
    showToast(`${t("inventoryMissing")} (${missing.length})`, "error", 6000);
    requestAnimationFrame(() => document.querySelector('[data-inventory-field="amount"]')?.focus());
    return;
  }

  const accepted = await confirmAction(t("inventoryFinishQuestion"), t("inventoryFinish"));
  if (!accepted) return;
  showLoading(true);
  try {
    await flushInventorySaves();
    state.activeInventory = normalizeInventory(await fetchJson(`/api/inventories/${inventory.id}/complete`, {
      method: "POST",
    }));
    state.inventorySearch = "";
    state.inventoryFilter = "all";
    clearInventoryLocalDraft(inventory);
    inventoryDirtyLines.clear();
    state.inventorySaveState = "saved";
    upsertInventorySummary(state.activeInventory);
    renderInventory();
    showToast(t("inventoryFinished"), "success", 5000);
  } catch (error) {
    state.inventorySaveState = "error";
    updateInventorySaveStatus();
    showToast(`${t("error")}: ${error.message}`, "error", 6500);
  } finally {
    showLoading(false);
  }
}

function upsertInventorySummary(inventory) {
  const summary = normalizeInventorySummary(inventory);
  const index = state.inventories.findIndex((item) => Number(item.id) === Number(summary.id));
  if (index >= 0) state.inventories[index] = summary;
  else state.inventories.unshift(summary);
}

async function printActiveInventory() {
  const inventory = state.activeInventory;
  if (!inventory) return;
  if (inventory.status === "draft" && inventoryDirtyLines.size) {
    try { await flushInventorySaves(); }
    catch { /* print the local values and keep the offline warning visible */ }
  }

  const metrics = calculateInventoryMetrics(inventory);
  const printRoot = $("inventoryPrintRoot");
  printRoot.replaceChildren(...buildInventoryPrintCanvases(inventory, metrics));

  const previousTitle = document.title;
  document.title = `${inventory.title.replace(/[\\/:*?"<>|]+/g, "-")} - ${t("inventoryHeading")}`;
  document.body.classList.add("inventory-printing");
  const restoreTitle = () => {
    document.title = previousTitle;
    document.body.classList.remove("inventory-printing");
  };
  window.addEventListener("afterprint", restoreTitle, { once: true });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.print();
  setTimeout(restoreTitle, 60000);
}

function buildInventoryPrintCanvases(inventory, metrics) {
  const lines = [...inventory.lines]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.productName.localeCompare(b.productName));
  const pages = [];
  let cursor = 0;
  pages.push(lines.slice(cursor, cursor + 17));
  cursor += 17;
  while (cursor < lines.length) {
    pages.push(lines.slice(cursor, cursor + 22));
    cursor += 22;
  }

  return pages.map((pageLines, pageIndex) => {
    const canvas = document.createElement("canvas");
    canvas.className = "inventory-print-canvas";
    canvas.width = 1463;
    canvas.height = 1103;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${t("inventoryPrintTitle")}, ${pageIndex + 1}/${pages.length}`);
    drawInventoryPrintPage(canvas, inventory, metrics, pageLines, pageIndex, pages.length, pageIndex === 0 ? 0 : 17);
    return canvas;
  });
}

function drawInventoryPrintPage(canvas, inventory, metrics, lines, pageIndex, pageCount, fallbackOffset) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.textBaseline = "alphabetic";
  context.lineWidth = 1;

  let tableY = 22;
  if (pageIndex === 0) {
    context.fillStyle = "#1d4ed8";
    context.font = "700 15px Arial, sans-serif";
    context.fillText("DUTCH-WAY", 0, 19);
    context.fillStyle = "#111827";
    context.font = "700 35px Arial, sans-serif";
    context.fillText(t("inventoryPrintTitle"), 0, 57);
    context.font = "700 22px Arial, sans-serif";
    drawCanvasText(context, departmentDisplayName(), width, width - 2, 57, "right");
    context.strokeStyle = "#1d4ed8";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, 76);
    context.lineTo(width, 76);
    context.stroke();

    drawInventoryInfoBoxes(context, 0, 94, width, 67, [
      [t("name"), inventory.title, 0.40],
      [t("inventoryCreatedAt"), formatInventoryDate(inventory.createdAt), 0.20],
      [t("inventoryCompletedAt"), inventory.completedAt ? formatInventoryDate(inventory.completedAt) : t("inventoryDraft"), 0.20],
      [t("inventoryProgress"), `${metrics.counted}/${metrics.total}`, 0.20],
    ]);
    drawInventoryInfoBoxes(context, 0, 176, width, 62, [
      [t("inventoryPieceTotal"), formatInventoryNumber(metrics.pieces, 0), 1 / 3],
      [t("inventoryWeightTotal"), `${formatInventoryNumber(metrics.pounds, 2)} lb`, 1 / 3],
      [t("inventoryTotalValue"), formatPrice(metrics.value), 1 / 3],
    ]);
    tableY = 254;
  }

  const ratios = [3, 24, 13, 10, 12, 8, 8, 14];
  const ratioTotal = ratios.reduce((total, value) => total + value, 0);
  const columnWidths = ratios.map((value) => width * value / ratioTotal);
  const xPositions = [0];
  for (const columnWidth of columnWidths) xPositions.push(xPositions.at(-1) + columnWidth);
  const headerHeight = 35;
  const rowHeight = 42;
  const headers = ["#", t("product"), t("barcode"), t("storage"), t("inventoryAmount"), t("price"), t("inventoryLineTotal"), t("inventoryNote")];

  context.fillStyle = "#1e3a5f";
  context.fillRect(0, tableY, width, headerHeight);
  context.font = "700 13px Arial, sans-serif";
  context.fillStyle = "#ffffff";
  headers.forEach((header, index) => drawCanvasText(context, header, columnWidths[index] - 12, xPositions[index] + 6, tableY + 23));
  drawInventoryGridLines(context, xPositions, tableY, headerHeight, "#94a3b8");

  lines.forEach((line, lineIndex) => {
    const y = tableY + headerHeight + lineIndex * rowHeight;
    context.fillStyle = lineIndex % 2 ? "#ffffff" : "#f8fafc";
    context.fillRect(0, y, width, rowHeight);
    drawInventoryGridLines(context, xPositions, y, rowHeight, "#94a3b8");
    const number = Number(line.sortOrder);
    const displayNumber = Number.isFinite(number) ? number + 1 : fallbackOffset + lineIndex + 1;
    const amount = line.amount === null
      ? "-"
      : `${formatInventoryNumber(line.amount, line.unit === "lb" ? 2 : 0)} ${t(line.unit === "lb" ? "inventoryPounds" : "inventoryEach")}`;
    const total = line.amount !== null && line.price !== null ? formatPrice(line.amount * line.price) : "-";
    const values = [
      String(displayNumber),
      line.productName,
      line.barcode || "-",
      line.location || "-",
      amount,
      line.price === null ? "-" : formatPrice(line.price),
      total,
      line.note || "",
    ];

    context.fillStyle = "#111827";
    values.forEach((value, index) => {
      const isProduct = index === 1;
      context.font = `${isProduct ? "700 " : ""}14px Arial, sans-serif`;
      drawCanvasText(context, String(value), columnWidths[index] - 12, xPositions[index] + 6, y + (isProduct && line.wasUnavailable ? 18 : 26));
    });
    if (line.wasUnavailable) {
      context.fillStyle = "#6b7280";
      context.font = "11px Arial, sans-serif";
      drawCanvasText(context, t("statusUnavailable"), columnWidths[1] - 12, xPositions[1] + 6, y + 34);
    }
  });

  const tableBottom = tableY + headerHeight + lines.length * rowHeight;
  if (pageIndex === pageCount - 1) {
    const signatureY = Math.min(height - 55, tableBottom + 45);
    context.fillStyle = "#111827";
    context.font = "14px Arial, sans-serif";
    context.fillText(`${t("inventorySignature")}:`, 0, signatureY);
    context.strokeStyle = "#111827";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(100, signatureY + 2);
    context.lineTo(430, signatureY + 2);
    context.stroke();
  }
  context.fillStyle = "#6b7280";
  context.font = "11px Arial, sans-serif";
  drawCanvasText(context, `${pageIndex + 1}/${pageCount}`, 80, width - 2, height - 10, "right");
}

function drawInventoryInfoBoxes(context, x, y, totalWidth, height, items) {
  const gap = 9;
  const usableWidth = totalWidth - gap * (items.length - 1);
  let cursor = x;
  items.forEach(([label, value, ratio]) => {
    const boxWidth = usableWidth * ratio;
    context.strokeStyle = "#b8c1cc";
    context.lineWidth = 1;
    context.strokeRect(cursor, y, boxWidth, height);
    context.fillStyle = "#4b5563";
    context.font = "12px Arial, sans-serif";
    drawCanvasText(context, String(label), boxWidth - 18, cursor + 9, y + 20);
    context.fillStyle = "#111827";
    context.font = "700 15px Arial, sans-serif";
    drawCanvasText(context, String(value), boxWidth - 18, cursor + 9, y + 46);
    cursor += boxWidth + gap;
  });
}

function drawInventoryGridLines(context, xPositions, y, height, color) {
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, y);
  context.lineTo(xPositions.at(-1), y);
  context.moveTo(0, y + height);
  context.lineTo(xPositions.at(-1), y + height);
  xPositions.forEach((x) => {
    context.moveTo(x, y);
    context.lineTo(x, y + height);
  });
  context.stroke();
}

function drawCanvasText(context, text, maxWidth, x, y, align = "left") {
  const value = String(text ?? "");
  let rendered = value;
  if (context.measureText(rendered).width > maxWidth) {
    while (rendered.length > 1 && context.measureText(`${rendered}…`).width > maxWidth) rendered = rendered.slice(0, -1);
    rendered = `${rendered}…`;
  }
  context.textAlign = align;
  context.fillText(rendered, x, y);
  context.textAlign = "left";
}

function formatInventoryDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(state.lang === "ru" ? "ru-RU" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatInventoryNumber(value, maximumFractionDigits) {
  return new Intl.NumberFormat(state.lang === "ru" ? "ru-RU" : "en-US", {
    minimumFractionDigits: maximumFractionDigits,
    maximumFractionDigits,
  }).format(Number(value) || 0);
}

function formatInventoryInputAmount(value, unit) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "";
  return unit === "lb" ? Number(value).toFixed(2).replace(/\.00$/, "") : String(Math.trunc(Number(value)));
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
  return state.newestActiveBatchByProduct.get(Number(item.productId))
    ?.some((candidate) => candidate.id !== item.id && candidate.expiry >= expiryDate.getTime()) ?? false;
}

function handleCardAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "more-batches" || action === "more-products") {
    const isBatch = action === "more-batches";
    const limitKey = isBatch ? "batchLimit" : "productLimit";
    const list = $(isBatch ? "batchesList" : "productsList");
    const previousLimit = state[limitKey];
    state[limitKey] += LIST_PAGE_SIZE;
    if (isBatch) renderBatches();
    else renderProducts();
    const firstAdded = list.querySelectorAll("[data-row-id]")[previousLimit];
    firstAdded?.querySelector("button, summary")?.focus();
    return;
  }
  const menu = button.closest("details");
  if (menu) menu.open = false;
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
  $("scanBatchBarcode").addEventListener("click", () => startBarcodeScanner(
    selectProductByBarcode,
    (barcode) => Boolean(findProductByBarcode(barcode)),
  ));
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
  if (state.savingForm) return;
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
  if (state.savingForm) return;
  const data = Object.fromEntries(new FormData($("entityForm")));
  const completedMode = state.formMode;
  const completedItem = state.editing;
  state.savingForm = true;
  $("saveButton").disabled = true;
  showLoading(true);

  try {
    if (state.formMode === "product") await saveProduct(data);
    if (state.formMode === "batch") await saveBatch(data);
    if (state.formMode === "pizza") await savePizza(data);
    const receipt = state.formMode === "quickReceive" ? await saveQuickReceive(data) : null;
    state.savingForm = false;
    closeForm();
    if (completedMode === "quickReceive" && completedItem) {
      switchTab("batches");
      $("batchSearch").value = completedItem.barcode || completedItem.name || "";
      $("batchFilter").value = "all";
      $("batchLocation").value = "";
      resetBatchResults();
      showToast(t("receivedSuccess"), "success", 4200);
      if (receipt?.batchId) void loadAll({ silent: true, force: true });
      else await loadAll({ silent: true, force: true });
    } else {
      await loadAll({ silent: true, force: true });
      showToast(t("success"), "success");
    }
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error", 6000);
  } finally {
    state.savingForm = false;
    $("saveButton").disabled = false;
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
      departmentId: state.departmentId,
      barcode: barcode || null,
      price,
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
  const today = parseExpiryDate(state.storeDate) || new Date();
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

  const useMarkers = !hasDedicatedDepartmentApi();
  const productUpdate = priceChanged ? {
    name: useMarkers ? encodeProductName(state.departmentId, product.name.trim()) : product.name.trim(),
    location: product.location,
    note: encodeProductNote(state.departmentId, product.note.trim(), product.barcode, price, useMarkers),
    departmentId: state.departmentId,
    barcode: product.barcode || null,
    price,
  } : null;

  try {
    const received = await fetchJson("/api/receipts", {
      method: "POST",
      body: JSON.stringify({
        productId: Number(product.id),
        quantity: 1,
        expiryDate: data.expiryDate,
        productUpdate,
      }),
    });
    if (received?.batchId) {
      const savedProduct = received.product && normalizeProduct(received.product);
      if (savedProduct?.id === product.id) Object.assign(product, savedProduct);
      const confirmedDate = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
      const expiryTime = Date.UTC(receiptDate.getFullYear(), receiptDate.getMonth(), receiptDate.getDate());
      state.batches.push(normalizeBatch({
        id: received.batchId,
        productId: product.id,
        productName: product.name,
        location: product.location,
        quantity: 1,
        expiryDate: data.expiryDate,
        daysLeft: Math.round((expiryTime - confirmedDate) / 86400000),
      }));
      rebuildDataIndexes();
      renderStats();
    }
    return received;
  } catch (error) {
    if (error.status !== 404) throw error;
    if (productUpdate) {
      await fetchJson(`/api/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify(productUpdate),
        allowEmpty: true,
      });
    }
    await fetchJson("/api/batches", {
      method: "POST",
      body: JSON.stringify({ productId: Number(product.id), quantity: 1, expiryDate: data.expiryDate }),
      allowEmpty: true,
    });
  }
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
  const item = state.pizza.find(pizza => pizza.id === id);
  if (!item || pizzaPending.has(id) || item.quantity + delta < 0) return;
  const base = getApiBase();
  pizzaPending.add(id);
  const row = $("pizzaList").querySelector(`[data-row-id="${id}"]`);
  if (row) row.outerHTML = pizzaCard(item);
  try {
    const saved = await fetchJson(`/api/pizza/${id}/quantity/delta`, {
      method: "PATCH",
      body: JSON.stringify({ delta }),
    });
    if (getApiBase() !== base) return;
    const current = state.pizza.find(pizza => pizza.id === id);
    if (current && Number(saved?.id) === id && Number.isInteger(saved.quantity)) {
      current.quantity = saved.quantity;
      // An older in-flight snapshot might overwrite the new count.
      if (currentLoad) void loadAll({ silent: true, force: true });
    } else {
      await loadAll({ silent: true, force: true });
    }
  } catch (error) {
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    pizzaPending.delete(id);
    if (state.activeTab === "pizza") {
      const savedItem = state.pizza.find(pizza => pizza.id === id);
      const activeRow = $("pizzaList").querySelector(`[data-row-id="${id}"]`);
      if (activeRow && savedItem && $("pizzaEmpty").getAttribute("aria-pressed") === "false") {
        activeRow.outerHTML = pizzaCard(savedItem);
        updatePizzaFilter();
      } else renderPizza();
    }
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
    item.quantity = 0;
    rebuildDataIndexes();
    renderAll();
    void loadAll({ silent: true, force: true });
    showToast(t("success"), "success");
  } catch (error) {
    renderBatches();
    showToast(`${t("error")}: ${error.message}`, "error");
  } finally {
    showLoading(false);
  }
}

async function deleteEntity(type, id) {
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
    await loadAll({ silent: true, force: true });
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
  $("confirmDialog").returnValue = "";
  $("confirmDialog").showModal();
  return new Promise((resolve) => {
    const handler = () => {
      $("confirmDialog").removeEventListener("close", handler);
      resolve($("confirmDialog").returnValue === "ok");
    };
    $("confirmDialog").addEventListener("close", handler);
  });
}


function updateThemeButton() {
  const label = t(document.documentElement.dataset.theme === "dark" ? "enableLight" : "enableDark");
  $("themeButton").title = label;
  $("themeButton").setAttribute("aria-label", label);
}

function openReleaseNotes() {
  const releases = [
    ["2.2.0", "release22", "summary22"],
    ["2.1.0", "release21", "summary21"],
    ["2.0.0", "release20", "summary20", "workflow20"],
    ["API", "releaseApi", "summaryApi"],
  ];
  $("releaseList").innerHTML = releases.map(([version, title, ...paragraphs]) => `
    <section class="release">
      <h3><span>${version}</span>${t(title)}</h3>
      ${paragraphs.map(key => `<p>${t(key)}</p>`).join("")}
    </section>`).join("");
  $("releaseDialog").showModal();
  $("releaseDialog").scrollTop = 0;
}

function openSettingsDialog() {
  $("settingsForm").elements.themeMode.value = deliTheme.saved();
  $("settingsFields").innerHTML = `
    <label class="field-label">${t("holiday")}
      <select name="holidayMode" class="field-select">
        <option value="auto">${t("holidayAuto")}</option>
        <option value="on">${t("holidayOn")}</option>
        <option value="off">${t("holidayOff")}</option>
      </select>
    </label>
    <details class="connection-section">
      <summary>${t("connectionSettings")}</summary>
      <div class="form-fields">
        ${field("defaultApi", t("defaultApi"), "url", state.defaultApiBase, true, 'inputmode="url" autocapitalize="none"')}
        ${field("deliApi", t("deliApi"), "url", state.deliApiBase, false, 'inputmode="url" autocapitalize="none"')}
        <p class="settings-sync-note">${escapeHtml(t("deliApiHint"))}</p>
        ${field("apiKey", t("apiKey"), "password", state.apiKey, false, 'autocomplete="off" maxlength="256"')}
        <p class="settings-sync-note">${escapeHtml(t("apiKeyHint"))}</p>
      </div>
    </details>`;
  $("settingsForm").elements.holidayMode.value = holidayMode();
  $("settingsDialog").showModal();
}

async function saveSettings(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData($("settingsForm")));
  const defaultApi = normalizeApiUrl(data.defaultApi);
  const deliApi = normalizeApiUrl(data.deliApi);
  if (!defaultApi || (data.deliApi.trim() && !deliApi)) {
    const input = $("settingsForm").elements[!defaultApi ? "defaultApi" : "deliApi"];
    input.closest("details").open = true;
    input.setCustomValidity(t("invalidApiUrl"));
    input.reportValidity();
    input.setCustomValidity("");
    return;
  }

  const apiKey = String(data.apiKey || "").trim();
  const changed = defaultApi !== state.defaultApiBase || deliApi !== state.deliApiBase || apiKey !== state.apiKey;
  if (changed) await leaveActiveInventory();
  state.defaultApiBase = defaultApi;
  state.deliApiBase = deliApi;
  state.apiKey = apiKey;
  localStorage.setItem("wm-api-default", defaultApi);
  if (state.apiKey) localStorage.setItem("wm-api-key", state.apiKey);
  else localStorage.removeItem("wm-api-key");
  const overrides = readDepartmentApiUrls();
  if (deliApi) overrides.deli = deliApi;
  else delete overrides.deli;
  localStorage.setItem("wm-department-api-urls", JSON.stringify(overrides));
  deliTheme.save(data.themeMode);
  $("settingsDialog").close();
  showToast(t("settingsSaved"), "success");
  localStorage.setItem("wm-holiday", data.holidayMode);
  renderHoliday();
  if (changed) {
    Object.assign(state, { hasData: false, products: [], batches: [], pizza: [], inventories: [], storeDate: "", inventoryApiError: "" });
    lastSuccessfulLoad.clear();
    rebuildDataIndexes();
    setConnectionState("connecting");
    renderAll();
  }
  if (changed) await loadAll({ force: true });
}

function readDepartmentApiUrls() {
  try {
    const data = JSON.parse(localStorage.getItem("wm-department-api-urls") || "{}");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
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

function getApiBase() {
  return state.deliApiBase || state.defaultApiBase;
}

function hasDedicatedDepartmentApi() {
  return Boolean(state.deliApiBase);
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
  if (!state.hasData) {
    showToast(t(state.connection === "offline" ? "unavailableList" : "loadingList"));
    return;
  }
  if (!state.products.length) {
    showToast(t("noProducts"), "error", 5200);
    switchTab("products");
    return;
  }

  startBarcodeScanner(
    (barcode) => openQuickReceiveForm(findProductByBarcode(barcode)),
    (barcode) => Boolean(findProductByBarcode(barcode)),
  );
}

let barcodeResultHandler = null;
let barcodeResultValidator = null;
let barcodeStream = null;
let barcodeAnimationFrame = 0;
let barcodeDetector = null;
let barcodeScanGeneration = 0;
let barcodeVideoTrack = null;
let barcodeScanCanvas = null;
let barcodeCandidate = "";
let barcodeCandidateCount = 0;
let barcodeCandidateStartedAt = 0;
let barcodeCandidateLastSeenAt = 0;
let barcodeLastFrameAt = 0;
let barcodeDetectionErrors = 0;
let barcodeTorchSupported = false;
let barcodeTorchEnabled = false;

const BARCODE_CONFIRMATION_COUNT = 4;
const BARCODE_CONFIRMATION_MIN_MS = 450;
const BARCODE_CONFIRMATION_WINDOW_MS = 1400;
const BARCODE_SCAN_INTERVAL_MS = 140;

async function startBarcodeScanner(resultHandler, resultValidator = null) {
  closeBarcodeScanner();
  const generation = ++barcodeScanGeneration;
  barcodeResultHandler = resultHandler;
  barcodeResultValidator = resultValidator;
  $("barcodeManualInput").value = "";
  $("barcodeStatus").textContent = t("cameraUnavailable");
  $("barcodeDialog").showModal();

  if (!navigator.mediaDevices?.getUserMedia || !("BarcodeDetector" in window)) {
    setTimeout(() => $("barcodeManualInput").focus(), 50);
    return;
  }

  if (!window.matchMedia?.("(pointer: coarse)").matches)
    setTimeout(() => $("barcodeManualInput").focus({ preventScroll: true }), 50);

  try {
    const requestedStream = await openPreferredBarcodeCamera();
    if (generation !== barcodeScanGeneration || !$("barcodeDialog").open) {
      requestedStream.getTracks().forEach((track) => track.stop());
      return;
    }
    barcodeStream = requestedStream;
    const video = $("barcodeVideo");
    video.srcObject = barcodeStream;
    await video.play();
    barcodeVideoTrack = barcodeStream.getVideoTracks()[0] || null;
    await configureBarcodeCamera(barcodeVideoTrack);

    // Grocery products normally use EAN/UPC or Code 128. Formats without a
    // reliable checksum produced most false positives from labels and text.
    const preferredFormats = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"];
    let supportedFormats = preferredFormats;
    try {
      if (typeof BarcodeDetector.getSupportedFormats === "function")
        supportedFormats = await BarcodeDetector.getSupportedFormats();
    } catch { /* use the conservative format list */ }
    const formats = preferredFormats.filter((format) => supportedFormats.includes(format));
    if (!formats.length) throw new Error("No supported retail barcode formats");
    barcodeDetector = new BarcodeDetector({ formats });
    resetBarcodeCandidate();
    $("barcodeStatus").textContent = t("barcodeScanning");
    barcodeAnimationFrame = requestAnimationFrame((time) => detectBarcodeFrame(generation, time));
  } catch {
    if (generation !== barcodeScanGeneration) return;
    $("barcodeStatus").textContent = t("cameraUnavailable");
    stopBarcodeCamera();
    setTimeout(() => $("barcodeManualInput").focus(), 50);
  }
}

async function openPreferredBarcodeCamera() {
  const videoQuality = {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30, max: 30 },
  };

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { ...videoQuality, facingMode: { exact: "environment" } },
      audio: false,
    });
  } catch (error) {
    if (error?.name === "NotAllowedError" || error?.name === "SecurityError") throw error;
    return navigator.mediaDevices.getUserMedia({
      video: { ...videoQuality, facingMode: { ideal: "environment" } },
      audio: false,
    });
  }
}

async function configureBarcodeCamera(track) {
  barcodeTorchSupported = false;
  barcodeTorchEnabled = false;
  updateBarcodeTorchButton();
  if (!track) return;

  let capabilities = {};
  try { capabilities = track.getCapabilities?.() || {}; } catch { /* optional API */ }

  const focusModes = Array.isArray(capabilities.focusMode) ? capabilities.focusMode : [];
  if (focusModes.includes("continuous")) {
    try { await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); }
    catch { /* the camera may expose but reject this optional constraint */ }
  }

  barcodeTorchSupported = capabilities.torch === true;
  updateBarcodeTorchButton();
}

async function toggleBarcodeTorch() {
  if (!barcodeVideoTrack || !barcodeTorchSupported) return;
  const nextValue = !barcodeTorchEnabled;
  try {
    await barcodeVideoTrack.applyConstraints({ advanced: [{ torch: nextValue }] });
    barcodeTorchEnabled = nextValue;
    updateBarcodeTorchButton();
  } catch {
    barcodeTorchSupported = false;
    barcodeTorchEnabled = false;
    updateBarcodeTorchButton();
  }
}

function updateBarcodeTorchButton() {
  const button = $("barcodeTorchButton");
  if (!button) return;
  button.classList.toggle("hidden", !barcodeTorchSupported);
  button.textContent = `🔦 ${t(barcodeTorchEnabled ? "torchOff" : "torchOn")}`;
  button.setAttribute("aria-pressed", String(barcodeTorchEnabled));
}

function createBarcodeDetectionSource(video) {
  if (!video?.videoWidth || !video?.videoHeight) return null;

  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const cropWidth = Math.round(sourceWidth * 0.86);
  const cropHeight = Math.round(sourceHeight * 0.38);
  const sourceX = Math.round((sourceWidth - cropWidth) / 2);
  const sourceY = Math.round((sourceHeight - cropHeight) / 2);
  const scale = Math.min(1, 1280 / cropWidth);
  const targetWidth = Math.max(1, Math.round(cropWidth * scale));
  const targetHeight = Math.max(1, Math.round(cropHeight * scale));

  barcodeScanCanvas ||= document.createElement("canvas");
  if (barcodeScanCanvas.width !== targetWidth) barcodeScanCanvas.width = targetWidth;
  if (barcodeScanCanvas.height !== targetHeight) barcodeScanCanvas.height = targetHeight;
  const context = barcodeScanCanvas.getContext("2d", { alpha: false });
  context.drawImage(video, sourceX, sourceY, cropWidth, cropHeight, 0, 0, targetWidth, targetHeight);
  return barcodeScanCanvas;
}

function validDetectedBarcode(result) {
  const barcode = normalizeBarcode(result?.rawValue);
  if (!barcode) return "";

  const format = String(result?.format || "").toLowerCase();
  if (format === "ean_13" && (barcode.length !== 13 || !hasValidGtinCheckDigit(barcode))) return "";
  if (format === "ean_8" && (barcode.length !== 8 || !hasValidGtinCheckDigit(barcode))) return "";
  if (format === "upc_a" && (barcode.length !== 12 || !hasValidGtinCheckDigit(barcode))) return "";
  if (format === "upc_e" && !/^\d{8}$/.test(barcode)) return "";
  return barcode;
}

function hasValidGtinCheckDigit(value) {
  if (!/^\d+$/.test(value) || value.length < 2) return false;
  let sum = 0;
  for (let index = value.length - 2, position = 0; index >= 0; index--, position++)
    sum += Number(value[index]) * (position % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10 === Number(value[value.length - 1]);
}

function barcodeResultSize(result, source) {
  const box = result?.boundingBox;
  if (!box || !source?.width || !source?.height) return 1;
  return Math.max(Number(box.width || 0) / source.width, Number(box.height || 0) / source.height);
}

function resetBarcodeCandidate() {
  barcodeCandidate = "";
  barcodeCandidateCount = 0;
  barcodeCandidateStartedAt = 0;
  barcodeCandidateLastSeenAt = 0;
  $("barcodeTarget")?.classList.remove("confirming");
}

function confirmBarcodeCandidate(barcode, now) {
  if (barcode !== barcodeCandidate || now - barcodeCandidateLastSeenAt > BARCODE_CONFIRMATION_WINDOW_MS) {
    barcodeCandidate = barcode;
    barcodeCandidateCount = 1;
    barcodeCandidateStartedAt = now;
  } else {
    barcodeCandidateCount = Math.min(barcodeCandidateCount + 1, BARCODE_CONFIRMATION_COUNT);
  }
  barcodeCandidateLastSeenAt = now;
  $("barcodeTarget")?.classList.add("confirming");
  $("barcodeStatus").textContent = `${t("barcodeConfirming")} ${barcodeCandidateCount}/${BARCODE_CONFIRMATION_COUNT}…`;

  return barcodeCandidateCount >= BARCODE_CONFIRMATION_COUNT
    && now - barcodeCandidateStartedAt >= BARCODE_CONFIRMATION_MIN_MS;
}

function scheduleBarcodeFrame(generation) {
  if (generation !== barcodeScanGeneration || !$("barcodeDialog").open) return;
  barcodeAnimationFrame = requestAnimationFrame((time) => detectBarcodeFrame(generation, time));
}

async function detectBarcodeFrame(generation, frameTime) {
  if (generation !== barcodeScanGeneration || !barcodeDetector || !$("barcodeDialog").open) return;

  if (frameTime - barcodeLastFrameAt < BARCODE_SCAN_INTERVAL_MS) {
    scheduleBarcodeFrame(generation);
    return;
  }
  barcodeLastFrameAt = frameTime;

  try {
    const source = createBarcodeDetectionSource($("barcodeVideo"));
    if (!source) {
      scheduleBarcodeFrame(generation);
      return;
    }
    const results = await barcodeDetector.detect(source);
    if (generation !== barcodeScanGeneration || !$("barcodeDialog").open) return;
    barcodeDetectionErrors = 0;

    const candidates = results
      .map((result) => ({ result, barcode: validDetectedBarcode(result), size: barcodeResultSize(result, source) }))
      .filter((candidate) => candidate.barcode)
      .sort((left, right) => right.size - left.size);
    const candidate = candidates[0];

    if (candidate?.size < 0.18) {
      resetBarcodeCandidate();
      $("barcodeStatus").textContent = t("barcodeMoveCloser");
    } else if (candidate && confirmBarcodeCandidate(candidate.barcode, performance.now())) {
      navigator.vibrate?.(80);
      acceptScannedBarcode(candidate.barcode);
      return;
    } else if (!candidate && performance.now() - barcodeCandidateLastSeenAt > BARCODE_CONFIRMATION_WINDOW_MS) {
      resetBarcodeCandidate();
      $("barcodeStatus").textContent = t("barcodeScanning");
    }
  } catch {
    if (generation !== barcodeScanGeneration) return;
    barcodeDetectionErrors++;
    if (barcodeDetectionErrors >= 5) {
      $("barcodeStatus").textContent = t("cameraUnavailable");
      stopBarcodeCamera();
      return;
    }
  }

  scheduleBarcodeFrame(generation);
}

function acceptScannedBarcode(rawValue) {
  const barcode = normalizeBarcode(rawValue);
  if (!barcode) {
    showToast(t("barcodeInvalid"), "error", 5200);
    $("barcodeManualInput").focus();
    $("barcodeManualInput").select();
    return;
  }

  if (barcodeResultValidator && !barcodeResultValidator(barcode)) {
    resetBarcodeCandidate();
    $("barcodeStatus").textContent = t("barcodeNotFound");
    showToast(t("barcodeNotFound"), "error", 4200);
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
  barcodeVideoTrack = null;
  barcodeScanCanvas = null;
  barcodeLastFrameAt = 0;
  barcodeDetectionErrors = 0;
  barcodeTorchSupported = false;
  barcodeTorchEnabled = false;
  resetBarcodeCandidate();
  updateBarcodeTorchButton();
  const video = $("barcodeVideo");
  if (video) video.srcObject = null;
}

function closeBarcodeScanner() {
  barcodeScanGeneration++;
  stopBarcodeCamera();
  barcodeResultHandler = null;
  barcodeResultValidator = null;
  if ($("barcodeDialog")?.open) $("barcodeDialog").close();
}

function startAutomaticSync() {
  setInterval(() => {
    if (!document.hidden) loadAll({ silent: true });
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

function setConnectionState(connection) {
  state.connection = connection;
  for (const name of ["connecting", "online", "offline"]) {
    $("statusButton").classList.toggle(name, connection === name);
  }
  $("statusText").textContent = t(connection);
  $("statusButton").title = t(connection);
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
  return displayFormats.expiry.format(date);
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
    try { await navigator.serviceWorker.register("./sw.js?v=2.2.0", { updateViaCache: "none" }); } catch { /* non-fatal */ }
  }
}

window.openProductForm = openProductForm;
window.openBatchForm = openBatchForm;
window.openQuickReceiveForm = openQuickReceiveForm;
window.openPizzaForm = openPizzaForm;
window.deleteEntity = deleteEntity;
window.changePizza = changePizza;
