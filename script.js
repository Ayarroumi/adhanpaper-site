const CONFIG = {
  appStoreUrl: "",
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.aey.adhanpaper&pcampaignid=web_share",
  marketplaceUrl: "",
  // Set these after deploying the backend and creating the Cloudflare Turnstile widget.
  waitlistEndpoint: "https://hvqze5mh58.execute-api.eu-west-1.amazonaws.com/waitlist",
  turnstileSiteKey: "0x4AAAAAAEnYmhjGbEBEv5M0"
};

const waitlistText = document.documentElement.lang.toLowerCase().startsWith('nl')
  ? {
      join: 'Schrijf me in',
      joining: 'Inschrijven…',
      invalidEmail: 'Vul een geldig e-mailadres in.',
      endpointUnavailable: 'De wachtlijst is nog niet verbonden.',
      verificationUnavailable: 'De beveiligingscontrole is nog niet ingesteld.',
      verificationRequired: 'Rond de beveiligingscontrole af en probeer het opnieuw.',
      verificationError: 'De beveiligingscontrole is tijdelijk niet beschikbaar. Probeer het zo opnieuw.',
      genericError: 'Er ging iets mis. Probeer het zo opnieuw.'
    }
  : {
      join: 'Join the list',
      joining: 'Joining…',
      invalidEmail: 'Please enter a valid email address.',
      endpointUnavailable: 'The launch list is not connected yet.',
      verificationUnavailable: 'Security verification is not configured yet.',
      verificationRequired: 'Please complete the security check and try again.',
      verificationError: 'Security verification is unavailable. Please try again shortly.',
      genericError: 'Something went wrong. Please try again in a moment.'
    };

const toast = document.querySelector('.toast');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function bindConfiguredLink(selector, url, missingMessage) {
  document.querySelectorAll(selector).forEach(link => {
    link.addEventListener('click', event => {
      if (!url) {
        event.preventDefault();
        showToast(missingMessage);
        return;
      }
      link.href = url;
    });
  });
}

bindConfiguredLink('[data-app-link]', CONFIG.appStoreUrl, 'App Store link coming soon.');
bindConfiguredLink('[data-play-link]', CONFIG.playStoreUrl, 'Google Play link coming soon.');
bindConfiguredLink('[data-marketplace-link]', CONFIG.marketplaceUrl, 'Marketplace link coming soon.');

document.getElementById('year').textContent = new Date().getFullYear();

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Launch waitlist modal
const waitlistModal = document.getElementById('waitlist-modal');
const waitlistDialog = waitlistModal?.querySelector('.waitlist-dialog');
const waitlistForm = document.getElementById('waitlist-form');
const waitlistEmail = document.getElementById('waitlist-email');
const waitlistError = document.getElementById('waitlist-error');
const waitlistFormView = waitlistModal?.querySelector('.waitlist-form-view');
const waitlistSuccess = waitlistModal?.querySelector('.waitlist-success');
let lastFocusedElement = null;
let turnstileWidgetId = null;
let turnstileToken = '';
let turnstileLoader;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstileLoader) return turnstileLoader;

  turnstileLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => reject(new Error('Turnstile could not be loaded'));
    document.head.appendChild(script);
  });

  return turnstileLoader;
}

async function renderTurnstile() {
  const container = document.getElementById('waitlist-turnstile');
  if (!container || !CONFIG.turnstileSiteKey) return;

  try {
    const turnstile = await loadTurnstile();
    if (turnstileWidgetId === null) {
      turnstileWidgetId = turnstile.render(container, {
        sitekey: CONFIG.turnstileSiteKey,
        theme: 'light',
        appearance: 'interaction-only',
        callback: token => {
          turnstileToken = token;
          waitlistError.textContent = '';
        },
        'expired-callback': () => { turnstileToken = ''; },
        'error-callback': () => { turnstileToken = ''; }
      });
    } else {
      turnstile.reset(turnstileWidgetId);
    }
  } catch (_error) {
    waitlistError.textContent = waitlistText.verificationError;
  }
}

function resetTurnstile() {
  turnstileToken = '';
  if (turnstileWidgetId !== null && window.turnstile) {
    window.turnstile.reset(turnstileWidgetId);
  }
}

function resetWaitlist() {
  waitlistForm?.reset();
  resetTurnstile();
  waitlistError.textContent = '';
  waitlistFormView?.classList.remove('is-hidden');
  waitlistSuccess?.classList.remove('is-visible');
  const submitButton = waitlistForm?.querySelector('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = false;
    submitButton.innerHTML = `${waitlistText.join} <i class="bi bi-arrow-right"></i>`;
  }
}

function openWaitlist(event) {
  event?.preventDefault();
  lastFocusedElement = document.activeElement;
  resetWaitlist();
  waitlistModal?.classList.add('is-open');
  waitlistModal?.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  renderTurnstile();
  requestAnimationFrame(() => waitlistEmail?.focus());
}

function closeWaitlist() {
  waitlistModal?.classList.remove('is-open');
  waitlistModal?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  lastFocusedElement?.focus?.();
}

document.querySelectorAll('[data-shop-link]').forEach(link => {
  link.addEventListener('click', openWaitlist);
});

document.querySelectorAll('[data-waitlist-close]').forEach(button => {
  button.addEventListener('click', closeWaitlist);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && waitlistModal?.classList.contains('is-open')) {
    closeWaitlist();
  }

  if (event.key === 'Tab' && waitlistModal?.classList.contains('is-open')) {
    const focusable = [...waitlistDialog.querySelectorAll('button, input:not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])')]
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

waitlistForm?.addEventListener('submit', async event => {
  event.preventDefault();
  waitlistError.textContent = '';

  const email = waitlistEmail.value.trim();
  if (!email || !waitlistEmail.validity.valid) {
    waitlistError.textContent = waitlistText.invalidEmail;
    waitlistEmail.focus();
    return;
  }

  if (!CONFIG.waitlistEndpoint) {
    waitlistError.textContent = waitlistText.endpointUnavailable;
    return;
  }

  if (!CONFIG.turnstileSiteKey) {
    waitlistError.textContent = waitlistText.verificationUnavailable;
    return;
  }

  if (!turnstileToken) {
    waitlistError.textContent = waitlistText.verificationRequired;
    return;
  }

  const submitButton = waitlistForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = waitlistText.joining;

  try {
    const response = await fetch(CONFIG.waitlistEndpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email,
        turnstileToken,
        website: new FormData(waitlistForm).get('website') || ''
      })
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.message || 'Submission failed');
    }

    waitlistFormView?.classList.add('is-hidden');
    waitlistSuccess?.classList.add('is-visible');
    waitlistSuccess?.querySelector('button')?.focus();
  } catch (error) {
    waitlistError.textContent = error.message || waitlistText.genericError;
    resetTurnstile();
    submitButton.disabled = false;
    submitButton.innerHTML = `${waitlistText.join} <i class="bi bi-arrow-right"></i>`;
  }
});
document.querySelectorAll('[data-comparison]').forEach(async (section) => {
  const controls = section.querySelector('.comparison-controls');
  const range = controls.querySelector('input');
  const thumb = controls.querySelector('.comparison-thumb');
  const stops = Array.from(controls.querySelectorAll('[data-light]'));
  const description = section.querySelector('[data-comparison-description]');
  const stage = section.querySelector('.comparison-stage');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeStop;
  let animationFrame;

  function setLighting(value) {
    const position = value / 100;
    stage.style.setProperty('--light-position', position);
    stage.style.setProperty('--evening-light', Math.min(1, position * 2));
    stage.style.setProperty('--night-light', Math.max(0, position * 2 - 1));

    const stop = stops[Math.round(position * 2)];
    if (stop === activeStop) return;

    activeStop = stop;
    range.setAttribute('aria-valuetext', stop.textContent);
    thumb.textContent = stop.dataset.symbol;
    stops.forEach((button) => button.setAttribute('aria-pressed', button === stop));
    description.textContent = stop.dataset.description;
  }

  function slideTo(target) {
    cancelAnimationFrame(animationFrame);
    const start = range.valueAsNumber;
    if (start === target) return;
    if (reduceMotion.matches) {
      range.value = target;
      setLighting(target);
      return;
    }

    const started = performance.now();
    function advance(now) {
      const progress = Math.min(1, (now - started) / 360);
      const eased = progress * progress * (3 - 2 * progress);
      range.value = Math.round(start + (target - start) * eased);
      setLighting(range.valueAsNumber);
      if (progress < 1) animationFrame = requestAnimationFrame(advance);
    }
    animationFrame = requestAnimationFrame(advance);
  }

  // Decode the lighting layers before enabling the control to avoid flashes while dragging.
  try {
    const images = Array.from(stage.querySelectorAll('.comparison-photo img'));
    await Promise.all(images.map((image) => image.decode()));
  } catch {
    return;
  }

  range.addEventListener('pointerdown', () => cancelAnimationFrame(animationFrame));
  range.addEventListener('input', () => {
    cancelAnimationFrame(animationFrame);
    setLighting(range.valueAsNumber);
  });
  stops.forEach((stop, index) => stop.addEventListener('click', () => slideTo(index * 50)));
  setLighting(range.valueAsNumber);
  controls.hidden = false;
});
