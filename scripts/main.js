// ---- simple stats logging ----
const SITE_NAME = 'frankwoodmusic.com';

const SKIP_LOGGING = (() => {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('skip-logging')) return false;

  const v = (params.get('skip-logging') ?? '').trim().toLowerCase();

  // Treat "?skip-logging" (no value) as true
  if (v === '') return true;

  // Treat these as true
  return ['1', 'true', 'yes', 'y', 'on'].includes(v);
})();

document.addEventListener('DOMContentLoaded', () => {
  // 1) Set footer year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 1b) If admin key is valid, turn "Frank Wood" (top-left) into a link to stats.php
  enableAdminStatsLink().catch(() => {});

  // 2) Section switching via nav
  const navLinks = document.querySelectorAll(
    '.center-nav-link, .top-contact-link'
  );
  const sections = document.querySelectorAll('.view-section');

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();

      const targetId = link.dataset.section; // e.g., "about", "sync-reels"
      if (!targetId) return;

      // hide all sections
      sections.forEach((sec) => sec.classList.add('is-hidden'));

      // show requested section
      const target = document.getElementById(targetId);
      if (target) {
        target.classList.remove('is-hidden');

        trackSection(targetId);

        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  // 3) Clicking the signature = go "Home" (show hero)
  const signature = document.querySelector('.center-nav-signature');
  if (signature) {
    signature.addEventListener('click', () => {
      // hide all sections
      sections.forEach((sec) => sec.classList.add('is-hidden'));

      // show hero
      const hero = document.getElementById('hero');
      if (hero) {
        hero.classList.remove('is-hidden');

        trackSection('hero');

        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  trackSection('hero');
});

async function enableAdminStatsLink() {
  const titleEl = document.querySelector('.top-bar-left .top-site-title');
  if (!titleEl) return;

  const params = new URLSearchParams(window.location.search);
  const adminKey = params.get('key');
  if (!adminKey) return;

  // Validate with server so random keys don't reveal the link
  let res;
  try {
    res = await fetch(
      `/stats.php?mode=check&key=${encodeURIComponent(adminKey)}`,
      { cache: 'no-store', credentials: 'same-origin' }
    );
  } catch (e) {
    return; // fail closed
  }

  if (!res.ok) return;

  // Swap <span> -> <a>, keeping the same class/styling
  const a = document.createElement('a');
  a.className = titleEl.className;
  a.textContent = titleEl.textContent;
  a.href = `/stats.php?key=${encodeURIComponent(adminKey)}`;

  // Keep it looking like your title text (optional)
  a.style.color = 'inherit';
  a.style.textDecoration = 'none';

  // Optional: add a subtle hover underline only for you
  a.addEventListener(
    'mouseenter',
    () => (a.style.textDecoration = 'underline')
  );
  a.addEventListener('mouseleave', () => (a.style.textDecoration = 'none'));

  titleEl.replaceWith(a);
}

function trackSection(sectionId) {
  if (SKIP_LOGGING) {
    return;
  }

  // Map your section ids -> the allowed keys in track.php
  const map = {
    hero: 'home',
    about: 'about',
    'sync-reels': 'reels',
    licensing: 'licensing',
    contact: 'contact',
  };

  const key = map[sectionId];
  if (!key) return;

  const body = new URLSearchParams({
    site: SITE_NAME,
    section: key,
  });

  // Prefer sendBeacon (won’t block navigation)
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/track.php', body);
  } else {
    fetch('/track.php', { method: 'POST', body, keepalive: true }).catch(
      () => {}
    );
  }
}
