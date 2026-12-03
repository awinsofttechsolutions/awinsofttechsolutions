import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

const NAVIGATION_PENDING_KEY = 'awin-navigation-pending';
const COMPANY_LOGO_URL = 'https://awinsofttechsolutions.com/media_12174a65d13d4669f60d45fa16899061b3651fb96.png';
let navigationOverlay;
let navigationOverlayDelay;
let navigationCleanupTimeout;
let pageIsLeaving = false;

function reportStorageError(error) {
  // eslint-disable-next-line no-console
  console.warn('Navigation loading state could not be stored.', error);
}

function showNavigationOverlay() {
  if (navigationOverlay || !document.body) return;

  navigationOverlay = document.createElement('div');
  navigationOverlay.className = 'page-navigation-overlay';
  navigationOverlay.setAttribute('role', 'status');
  navigationOverlay.setAttribute('aria-live', 'polite');
  navigationOverlay.setAttribute('aria-atomic', 'true');
  navigationOverlay.setAttribute('aria-label', 'Loading AWIN Softtech Solutions');

  const content = document.createElement('div');
  content.className = 'page-navigation-overlay-content';

  const logo = document.createElement('img');
  logo.className = 'page-navigation-overlay-logo';
  logo.alt = '';
  logo.src = COMPANY_LOGO_URL;
  logo.addEventListener('error', () => {
    const brand = document.createElement('span');
    brand.className = 'page-navigation-overlay-brand';
    brand.textContent = 'AWIN Softtech Solutions';
    logo.replaceWith(brand);
  }, { once: true });
  content.append(logo);

  const shimmer = document.createElement('span');
  shimmer.className = 'page-navigation-overlay-shimmer';
  shimmer.setAttribute('aria-hidden', 'true');

  content.append(shimmer);
  navigationOverlay.append(content);
  document.body.append(navigationOverlay);
}

function hideNavigationOverlay() {
  window.clearTimeout(navigationOverlayDelay);
  navigationOverlayDelay = undefined;

  if (!navigationOverlay) return;

  const overlay = navigationOverlay;
  navigationOverlay = undefined;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.classList.add('is-hidden');
  window.setTimeout(() => overlay.remove(), 180);
}

function clearPendingNavigation() {
  try {
    sessionStorage.removeItem(NAVIGATION_PENDING_KEY);
  } catch (error) {
    reportStorageError(error);
  }
}

function consumePendingNavigation() {
  try {
    const storedState = sessionStorage.getItem(NAVIGATION_PENDING_KEY);
    sessionStorage.removeItem(NAVIGATION_PENDING_KEY);
    if (!storedState) return false;

    const state = JSON.parse(storedState);
    const startedAt = typeof state === 'number' ? state : state?.startedAt;
    if (typeof startedAt !== 'number' || startedAt <= 0 || Date.now() - startedAt >= 30000) {
      return false;
    }

    return true;
  } catch (error) {
    reportStorageError(error);
    return false;
  }
}

function showOverlayForNavigation(event) {
  if (
    event.defaultPrevented
    || event.button !== 0
    || event.metaKey
    || event.ctrlKey
    || event.shiftKey
    || event.altKey
  ) return;

  const link = event.target instanceof Element
    ? event.target.closest('a[href]')
    : null;
  if (!link || link.hasAttribute('download')) return;
  if (link.target && link.target.toLowerCase() !== '_self') return;

  const destination = new URL(link.href, window.location.href);
  if (!['http:', 'https:'].includes(destination.protocol)) return;
  if (destination.origin !== window.location.origin) return;
  if (
    destination.pathname === window.location.pathname
    && destination.search === window.location.search
  ) return;

  const currentUrl = window.location.href;
  try {
    sessionStorage.setItem(NAVIGATION_PENDING_KEY, String(Date.now()));
  } catch (error) {
    reportStorageError(error);
  }

  showNavigationOverlay();
  window.clearTimeout(navigationCleanupTimeout);
  navigationCleanupTimeout = window.setTimeout(() => {
    if (!pageIsLeaving && window.location.href === currentUrl) {
      clearPendingNavigation();
      hideNavigationOverlay();
    }
  }, 3000);
}

function initializeNavigationOverlay() {
  document.addEventListener('click', showOverlayForNavigation);
  window.addEventListener('pagehide', () => {
    pageIsLeaving = true;
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    pageIsLeaving = false;
    clearPendingNavigation();
    hideNavigationOverlay();
  });

  if (consumePendingNavigation()) {
    navigationOverlayDelay = window.setTimeout(showNavigationOverlay, 120);
  }
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  const main = doc.querySelector('main');

  // Don't load header/footer on error pages
  if (!window.isErrorPage) {
    loadHeader(doc.querySelector('body > header'));
  }

  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  if (!window.isErrorPage) {
    loadFooter(doc.querySelector('body > footer'));
  }

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  try {
    await loadEager(document);
    await loadLazy(document);
    loadDelayed();
  } finally {
    hideNavigationOverlay();
  }
}

initializeNavigationOverlay();
loadPage();
