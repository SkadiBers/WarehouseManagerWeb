// Apply the saved choice before CSS paints the page, including on offline launches.
const deliTheme = (() => {
  const key = "wm-theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');

  function saved() {
    const choice = localStorage.getItem(key);
    return choice === "light" || choice === "dark" ? choice : "system";
  }

  function apply(choice) {
    const dark = choice === "dark" || (choice === "system" && system.matches);
    root.dataset.theme = dark ? "dark" : "light";
    color.content = dark ? "#191925" : "#ffffff";
    document.dispatchEvent(new Event("deli-theme-change"));
  }

  function save(choice) {
    localStorage.setItem(key, choice);
    apply(choice);
  }

  function sync() {
    const form = document.getElementById("settingsForm");
    const preview = form?.closest("dialog[open]") && form.elements.themeMode.value;
    apply(preview || saved());
  }

  apply(saved());
  system.addEventListener("change", sync);
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) sync();
  });
  return { saved, apply, save };
})();
