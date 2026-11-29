import * as logger from "./logger.js";
import { getFocusableControls, restoreModalFocus } from "./modal-focus.js";

const DISMISSED_KEY = "vista-install-dismissed";
const SHOW_DELAY = 10000;
const ANNOUNCE_DELAY = 250;
// The 404 document is served at arbitrary URLs, so pages are identified by their body class.
const EXCLUDED_PAGES = ".page--404, .page--offline, .page--thank-you";
const OPEN_MODAL = '[aria-modal="true"]:not([hidden])';
const FORM_FIELD = [
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  'input:not([type="button"]):not([type="submit"]):not([type="reset"])',
].join(", ");

// idle: no valid install event yet; waiting: counting visible time; ready: presentable; done: never again here.
const IDLE = 0;
const WAITING = 1;
const READY = 2;
const DONE = 3;

function createBanner() {
  const banner = document.createElement("aside");
  banner.className = "install-banner";
  banner.setAttribute("aria-labelledby", "vista-install-title");
  banner.hidden = true;

  const logo = document.querySelector(".site-header__logo");
  if (logo) {
    const icon = document.createElement("img");
    icon.className = "install-banner__icon";
    icon.src = logo.currentSrc || logo.src;
    icon.alt = "";
    icon.width = 40;
    icon.height = 40;
    banner.append(icon);
  }

  const content = document.createElement("div");
  content.className = "install-banner__content";
  const title = document.createElement("h2");
  title.id = "vista-install-title";
  title.className = "install-banner__title";
  title.textContent = "Zainstaluj Vista";
  const text = document.createElement("p");
  text.className = "install-banner__text";
  text.textContent = "Miej Vista zawsze pod ręką.";
  content.append(title, text);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "install-banner__close";
  close.setAttribute("aria-label", "Zamknij baner instalacji aplikacji");
  close.innerHTML = '<svg class="icon" aria-hidden="true"><use href="/assets/img/icons/sprite.svg#icon-close"></use></svg>';

  const install = document.createElement("button");
  install.type = "button";
  install.className = "btn btn--primary install-banner__install";
  install.textContent = "Zainstaluj aplikację";

  const status = document.createElement("p");
  status.className = "visually-hidden";
  status.setAttribute("role", "status");

  banner.append(content, close, install, status);
  return { banner, close, install, status };
}

export function initInstallAction() {
  if (document.documentElement.dataset.vistaBuild !== "production") return;
  if (!("onbeforeinstallprompt" in window)) return;
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) return;

  let phase = IDLE;
  let deferredPrompt = null;
  let dismissedInDocument = false;
  let elapsed = 0;
  let visibleSince = null;
  let timer = 0;
  let announceTimer = 0;
  let ui = null;
  let returnFocus = null;
  let conflictObserver = null;
  let sizeObserver = null;

  // A session flag only; without session storage the in-memory flag covers this document.
  function isDismissed() {
    if (dismissedInDocument) return true;
    try {
      return window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      return false;
    }
  }

  function recordDismissal() {
    dismissedInDocument = true;
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Restricted storage: the in-memory flag still applies.
    }
  }

  function isFormField(element) {
    return element instanceof Element && element.matches(FORM_FIELD);
  }

  // The mobile navigation, an open modal and an active form field take precedence over the banner.
  function hasConflict(focusTarget = document.activeElement) {
    return document.body.classList.contains("is-nav-open") || document.querySelector(OPEN_MODAL) !== null || isFormField(focusTarget);
  }

  // Lets the end of the page scroll clear the banner and keeps focused content out from under it.
  function reserveSpace() {
    if (!ui || ui.banner.hidden) return;
    const space = ui.banner.offsetHeight + parseFloat(getComputedStyle(ui.banner).bottom);
    document.documentElement.style.setProperty("--install-banner-space", `${Math.ceil(space)}px`);
  }

  function releaseSpace() {
    sizeObserver?.disconnect();
    document.documentElement.classList.remove("has-install-banner");
    document.documentElement.style.removeProperty("--install-banner-space");
  }

  function showBanner() {
    if (!ui) {
      ui = createBanner();
      ui.close.addEventListener("click", onClose);
      ui.install.addEventListener("click", onInstall);
      ui.banner.addEventListener("keydown", onKeyDown);
      ui.banner.addEventListener("focusin", onBannerFocusIn);
      document.body.append(ui.banner);
      // The live region exists before its text changes, so the change is announced politely, once.
      announceTimer = setTimeout(() => {
        ui.status.textContent = "Wyświetlono baner instalacji aplikacji Vista.";
      }, ANNOUNCE_DELAY);
    }
    if (!ui.banner.hidden) return;

    ui.banner.hidden = false;
    document.documentElement.classList.add("has-install-banner");
    reserveSpace();
    if ("ResizeObserver" in window) {
      sizeObserver ??= new ResizeObserver(reserveSpace);
      sizeObserver.observe(ui.banner);
    }
  }

  // The original control or the active modal first. Otherwise stay inside an open modal or the mobile
  // navigation (their first control), or take the last control before the banner in tab order.
  function restoreFocus() {
    if (restoreModalFocus(returnFocus)) return;
    const nav = document.body.classList.contains("is-nav-open") ? document.getElementById("site-nav") : null;
    const scope = document.querySelector(OPEN_MODAL) || nav || document.body;
    const controls = getFocusableControls(scope);
    const target = scope === document.body ? controls[controls.length - 1] : controls[0];
    target?.focus({ preventScroll: true });
  }

  // Hiding never records a dismissal. Focus leaves the banner only if it was inside it.
  function hideBanner() {
    if (!ui || ui.banner.hidden) return;
    const focused = ui.banner.contains(document.activeElement);
    ui.banner.hidden = true;
    releaseSpace();
    if (focused) restoreFocus();
  }

  function sync(focusTarget) {
    if (phase !== READY) return;
    if (deferredPrompt && !hasConflict(focusTarget)) showBanner();
    else hideBanner();
  }

  // One timer: every call cancels the pending one and counts only visible time.
  function schedule() {
    clearTimeout(timer);
    timer = 0;
    if (phase !== WAITING || visibleSince === null) return;

    const now = performance.now();
    elapsed += now - visibleSince;
    visibleSince = now;
    if (elapsed >= SHOW_DELAY) {
      becomeReady();
    } else {
      timer = setTimeout(schedule, SHOW_DELAY - elapsed);
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      if (visibleSince === null) visibleSince = performance.now();
    } else if (visibleSince !== null) {
      elapsed += performance.now() - visibleSince;
      visibleSince = null;
    }
    schedule();
  }

  function onFocusIn(event) {
    sync(event.target);
  }

  // Without a related target, focus either left the page (the field stays active) or went to the body.
  function onFocusOut(event) {
    sync(event.relatedTarget || document.activeElement);
  }

  function onBannerFocusIn(event) {
    if (!ui.banner.contains(event.relatedTarget)) returnFocus = event.relatedTarget;
  }

  function becomeReady() {
    phase = READY;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    conflictObserver = new MutationObserver(() => sync());
    conflictObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    for (const modal of document.querySelectorAll('[aria-modal="true"]')) {
      conflictObserver.observe(modal, { attributes: true, attributeFilter: ["hidden"] });
    }
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    sync();
  }

  function finish() {
    if (phase === DONE) return;
    phase = DONE;
    deferredPrompt = null;
    clearTimeout(timer);
    clearTimeout(announceTimer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("focusout", onFocusOut);
    window.removeEventListener("pageshow", onPageShow);
    conflictObserver?.disconnect();
    if (ui) {
      hideBanner();
      ui.banner.remove();
      ui = null;
    }
  }

  // A restored document keeps its state, but its install event may be stale. Wait for a fresh one,
  // and respect a dismissal recorded by another page of this session in the meantime.
  function onPageShow(event) {
    if (!event.persisted) return;
    deferredPrompt = null;
    if (isDismissed()) finish();
    else sync();
  }

  function onClose(event) {
    if (!event.isTrusted || phase !== READY) return;
    recordDismissal();
    finish();
  }

  function onKeyDown(event) {
    if (event.key !== "Escape" || !event.isTrusted || phase !== READY) return;
    event.preventDefault();
    recordDismissal();
    finish();
  }

  async function onInstall(event) {
    if (!event.isTrusted || !deferredPrompt || phase !== READY) return;

    // The event is single-use. A subsequent attempt needs a fresh event from the browser.
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    recordDismissal();

    try {
      // Called before any await, while the click still carries the user activation.
      const promptResult = promptEvent.prompt();
      finish();
      await promptResult;
      const { outcome } = await promptEvent.userChoice;
      logger.info("[PWA] Wybór w oknie instalacji", outcome);
    } catch (error) {
      logger.warn("[PWA] Nie udało się otworzyć instalatora", error);
    } finally {
      finish();
    }
  }

  function onBeforeInstallPrompt(event) {
    if (!event.cancelable || typeof event.prompt !== "function") return;

    // Installation stays user-initiated: the browser's own invitation is suppressed on every page.
    event.preventDefault();
    if (phase === DONE) return;

    if (phase === IDLE) {
      if (isDismissed() || document.body.matches(EXCLUDED_PAGES)) {
        phase = DONE;
        return;
      }
      phase = WAITING;
      visibleSince = document.visibilityState === "visible" ? performance.now() : null;
      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pageshow", onPageShow);
      schedule();
    }

    deferredPrompt = event;
    sync();
  }

  function onAppInstalled() {
    window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    finish();
  }

  window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  window.addEventListener("appinstalled", onAppInstalled, { once: true });
}
