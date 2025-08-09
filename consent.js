(function () {
  const CC_STORAGE_KEY = "cc.preferences.v1"; // збереження стану
  const CATEGORY_KEYS = ["essential", "functional", "analytics", "marketing"]; // стандартні категорії
  const DEFAULTS = {
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
  };

  // ---- storage helpers
  const store = {
    get() {
      try {
        const raw = localStorage.getItem(CC_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },
    set(prefs) {
      localStorage.setItem(CC_STORAGE_KEY, JSON.stringify(prefs));
    },
    clear() {
      localStorage.removeItem(CC_STORAGE_KEY);
    },
  };

  // ---- DOM helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function isAllowed(category, prefs) {
    if (!category) return false;
    const list = String(category)
      .split(",")
      .map((s) => s.trim());
    return list.some((cat) => !!prefs[cat]);
  }

  let appliedOnce = false;

  function applyConsent(prefs) {
    if (appliedOnce) return;
    const pending = $$('script[type="text/plain"][data-consent]');
    pending.sort((a, b) => {
      const ao = parseInt(a.dataset.order || "0", 10);
      const bo = parseInt(b.dataset.order || "0", 10);
      return ao - bo;
    });

    pending.forEach((node) => {
      const categories = node.dataset.consent || "";
      if (!isAllowed(categories, prefs)) return;

      if (node.dataset.loaded === "1") return;

      const src = node.dataset.src; // зовнішній скрипт
      const inlineCode = node.textContent?.trim();
      const asyncAttr = node.hasAttribute("data-async");
      const deferAttr = node.hasAttribute("data-defer");
      const nonce = node.getAttribute("nonce");

      const s = document.createElement("script");
      if (nonce) s.setAttribute("nonce", nonce);

      if (src) {
        s.src = src;
        if (asyncAttr) s.async = true;
        if (deferAttr) s.defer = true;
      } else if (inlineCode) {
        s.text = inlineCode;
      } else {
        node.dataset.loaded = "1";
        return;
      }

      node.parentNode.insertBefore(s, node.nextSibling);
      node.dataset.loaded = "1";
    });

    appliedOnce = true;
  }

  function showBanner(show) {
    const el = $("#cc-banner");
    if (!el) return;
    el.style.display = show ? "block" : "none";
  }

  function openSettings() {
    const el = $("#cc-modal");
    if (!el) return;
    el.style.display = "block";
    const prefs = store.get() || DEFAULTS;
    CATEGORY_KEYS.forEach((k) => {
      const cb = $(`input[data-cc-cat="${k}"]`);
      if (cb) cb.checked = !!prefs[k];
      if (k === "essential" && cb) cb.disabled = true; // essential завжди true
    });
  }
  function closeSettings() {
    const el = $("#cc-modal");
    if (!el) return;
    el.style.display = "none";
  }

  function acceptAll() {
    const prefs = CATEGORY_KEYS.reduce((acc, k) => ((acc[k] = true), acc), {});
    store.set(prefs);
    showBanner(false);
    closeSettings();
    applyConsent(prefs);
  }

  function rejectAll() {
    const prefs = {
      ...DEFAULTS,
      functional: false,
      analytics: false,
      marketing: false,
    };
    store.set(prefs);
    showBanner(false);
    closeSettings();
  }

  function saveChoicesFromUI() {
    const prefs = {};
    CATEGORY_KEYS.forEach((k) => {
      const cb = $(`input[data-cc-cat="${k}"]`);
      prefs[k] = k === "essential" ? true : !!(cb && cb.checked);
    });
    store.set(prefs);
    showBanner(false);
    closeSettings();
    applyConsent(prefs);
  }

  window.CookieConsent = {
    open: openSettings,
    reset() {
      store.clear();
      appliedOnce = false;
      showBanner(true);
    },
    get() {
      return store.get() || DEFAULTS;
    },
    apply() {
      applyConsent(store.get() || DEFAULTS);
    },
  };

  document.addEventListener("DOMContentLoaded", function () {
    $$("[data-open-cookie-settings]").forEach((btn) => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        openSettings();
      });
    });

    const saved = store.get();
    if (saved) {
      showBanner(false);
      applyConsent(saved);
    } else {
      showBanner(true);
    }

    const btnAcceptAll = $("#cc-accept-all");
    const btnRejectAll = $("#cc-reject-all");
    const btnSettings = $("#cc-open-settings");
    btnAcceptAll && btnAcceptAll.addEventListener("click", acceptAll);
    btnRejectAll && btnRejectAll.addEventListener("click", rejectAll);
    btnSettings && btnSettings.addEventListener("click", openSettings);

    const btnSave = $("#cc-save");
    const btnClose = $("#cc-close");
    btnSave && btnSave.addEventListener("click", saveChoicesFromUI);
    btnClose && btnClose.addEventListener("click", closeSettings);
  });
})();
