// Snap2Cook — reklamy zamiast abonamentu.
//
// JEDYNE miejsce konfiguracji reklam. Po założeniu konta AdMob Mateusz
// podmienia tutaj testowe ID Google na własne (patrz README.md, checklista).
//
// Uwaga o platformie: obecny Snap2Cook to prototyp webowy (HTML/JS).
// AdMob działa w aplikacjach Android/iOS, nie w przeglądarce — dlatego
// w wersji webowej pokazujemy placeholdery miejsc reklamowych, a prawdziwe
// reklamy włączy się po opakowaniu aplikacji (np. Capacitor) albo po
// przejściu na AdSense dla wersji webowej. Testowe ID poniżej to oficjalne
// ID testowe Google dla AdMob (Android).
(function (global) {
  "use strict";

  var ADS_CONFIG = {
    enabled: true,
    // "placeholder" = ramki testowe w przeglądarce.
    // Po podpięciu prawdziwego SDK reklam zmień na "live".
    mode: "placeholder",

    admob: {
      // Oficjalne testowe ID Google (Android). Podmień na własne z AdMob:
      appId: "ca-app-pub-3940256099942544~3347511713", // TODO Mateusz: własny App ID
      bannerUnitId: "ca-app-pub-3940256099942544/6300978111", // TODO Mateusz: własna jednostka banner
      interstitialUnitId: "ca-app-pub-3940256099942544/1033173712" // TODO Mateusz: własna jednostka interstitial
    },

    // Tylko gdyby wersja webowa miała zarabiać przez AdSense:
    adsense: {
      client: "ca-pub-XXXXXXXXXXXXXXXX", // TODO Mateusz: własny identyfikator wydawcy
      bannerSlot: "XXXXXXXXXX"
    },

    // Interstitial po analizie, ale nie częściej niż co 3 minuty.
    interstitialAfterAnalysis: true,
    interstitialMinIntervalMs: 3 * 60 * 1000,
    interstitialCloseDelayMs: 2000
  };

  function placeholderLabel(kind) {
    return kind === "interstitial"
      ? "Reklama pełnoekranowa (miejsce testowe)"
      : "Miejsce na reklamę (test)";
  }

  function initBanners() {
    if (!ADS_CONFIG.enabled || typeof document === "undefined") return;
    document.querySelectorAll("[data-ad-slot]").forEach(function (slot) {
      if (ADS_CONFIG.mode !== "placeholder") return;
      slot.textContent = placeholderLabel("banner");
      slot.setAttribute("aria-label", "Miejsce na reklamę");
    });
  }

  var lastInterstitialAt = 0;
  try {
    lastInterstitialAt = Number(localStorage.getItem("snap2cook_last_interstitial") || 0);
  } catch (e) { /* localStorage niedostępny — trudno */ }

  function maybeShowInterstitial() {
    if (!ADS_CONFIG.enabled || !ADS_CONFIG.interstitialAfterAnalysis) return;
    if (typeof document === "undefined") return;
    if (document.querySelector(".ad-interstitial-overlay")) return;
    var now = Date.now();
    if (now - lastInterstitialAt < ADS_CONFIG.interstitialMinIntervalMs) return;
    lastInterstitialAt = now;
    try { localStorage.setItem("snap2cook_last_interstitial", String(now)); } catch (e) {}

    if (ADS_CONFIG.mode !== "placeholder") {
      // TODO po opakowaniu w aplikację mobilną: wywołaj tu natywne
      // AdMob interstitial z ADS_CONFIG.admob.interstitialUnitId.
      return;
    }

    var overlay = document.createElement("div");
    overlay.className = "ad-interstitial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Reklama");
    overlay.innerHTML =
      '<div class="ad-interstitial-box">' +
      "<p>" + placeholderLabel("interstitial") + "</p>" +
      '<p class="ad-interstitial-note">Snap2Cook jest darmowy dzięki reklamom. ' +
      "Tu pojawi się prawdziwa reklama po podpięciu AdMob.</p>" +
      '<button type="button" class="ad-interstitial-close" disabled>Zamknij</button>' +
      "</div>";
    document.body.appendChild(overlay);

    var closeBtn = overlay.querySelector(".ad-interstitial-close");
    function closeOverlay() {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
    }
    function onKeydown(event) {
      if (event.key === "Escape" && !closeBtn.disabled) closeOverlay();
    }
    document.addEventListener("keydown", onKeydown);
    setTimeout(function () {
      closeBtn.disabled = false;
      if (closeBtn.focus) closeBtn.focus();
    }, ADS_CONFIG.interstitialCloseDelayMs);
    closeBtn.addEventListener("click", closeOverlay);
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initBanners);
    } else {
      initBanners();
    }
  }

  var api = {
    config: ADS_CONFIG,
    initBanners: initBanners,
    maybeShowInterstitial: maybeShowInterstitial
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.Snap2CookAds = api;
})(typeof window !== "undefined" ? window : globalThis);
