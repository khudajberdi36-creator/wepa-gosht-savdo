/* ui.js — public sahifa render va interaksiya */

const UI = (() => {

  /* ---- NAVBAR scroll effect ---- */
  function initNavbar() {
    window.addEventListener('scroll', () => {
      const nav = document.getElementById('navbar');
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 40);
    });
  }

  /* ---- Render bosh sahifa ---- */
  function renderPublic() {
    const s = Data.get();

    /* shop name */
    const names = ['nav-shop-name', 'hero-shop-name', 'footer-name'];
    names.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = s.shopName;
    });

    /* availability badge */
    const hcardAvail = document.getElementById('hcard-avail');
    const hcardVal = document.getElementById('hcard-avail-val');
    const hcardHint = document.getElementById('hcard-hint');
    const heroBadge = document.getElementById('hero-status-text');
    const pulseDot = document.querySelector('.pulse-dot');

    if (s.available) {
      hcardVal.innerHTML = '<span class="badge-yes">Bor ✓</span>';
      if (hcardHint) hcardHint.textContent = 'Bosing → bog\'laning';
      if (hcardAvail) hcardAvail.classList.add('clickable-card');
      if (heroBadge) heroBadge.textContent = 'Hozir mol go\'shti mavjud';
      if (pulseDot) { pulseDot.className = 'pulse-dot'; }
    } else {
      hcardVal.innerHTML = '<span class="badge-no">Tugagan ✗</span>';
      if (hcardHint) hcardHint.textContent = 'Hozircha mavjud emas';
      if (hcardAvail) hcardAvail.classList.remove('clickable-card');
      if (heroBadge) heroBadge.textContent = 'Hozircha go\'sht mavjud emas';
      if (pulseDot) { pulseDot.className = 'pulse-dot red'; }
    }

    /* next date */
    const dateEl = document.getElementById('hcard-date');
    if (s.nextDate) {
      const d = new Date(s.nextDate);
      const fmt = d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long' });
      if (dateEl) dateEl.textContent = fmt;
      const upcoming = document.getElementById('pub-upcoming');
      if (upcoming) upcoming.textContent = fmt;
    } else {
      if (dateEl) dateEl.textContent = 'Aniqlanmagan';
    }

    /* hours + open/closed status */
    const hoursEl = document.getElementById('hcard-hours');
    if (hoursEl) hoursEl.textContent = s.hours || '—';
    renderOpenStatus(s.hours);

    /* visitors */
    animateCounter('hcard-visitors', s.visitors ? s.visitors.today : 0);
    const footerV = document.getElementById('footer-visits');
    if (footerV) footerV.textContent = s.visitors ? s.visitors.total.toLocaleString() : '0';

    /* ticker */
    renderTicker(s);

    /* announcement */
    const annBar = document.getElementById('announcement-bar');
    const annText = document.getElementById('announcement-text');
    if (annBar && annText) {
      if (s.announcementVisible && s.announcement) {
        annText.textContent = s.announcement;
        annBar.style.display = 'flex';
      } else {
        annBar.style.display = 'none';
      }
    }

    /* prices */
    renderPrices(s.prices);

    /* calc dropdown */
    Calc.init(s.prices);

    /* history */
    renderHistory(s.history);

    /* location */
    const locAddr = document.getElementById('loc-address');
    if (locAddr) locAddr.textContent = s.address || '—';
    const locHours = document.getElementById('loc-hours');
    if (locHours) locHours.textContent = s.hours || '—';
    const locPhone = document.getElementById('loc-phone');
    if (locPhone) locPhone.textContent = s.phone || '—';
    const mapsLink = document.getElementById('maps-link');
    if (mapsLink) mapsLink.href = s.mapsLink || '#';
  }

  function renderOpenStatus(hoursStr) {
    const badge = document.getElementById('hcard-open-status');
    const locBadge = document.getElementById('loc-open-badge');
    if (!hoursStr) return;

    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const current = h * 60 + m;

    const match = hoursStr.match(/(\d+):(\d+)\s*[–\-]\s*(\d+):(\d+)/);
    if (!match) return;

    const open = parseInt(match[1]) * 60 + parseInt(match[2]);
    const close = parseInt(match[3]) * 60 + parseInt(match[4]);
    const isOpen = current >= open && current < close;

    if (badge) badge.textContent = isOpen ? 'Hozir ochiq ✓' : 'Hozir yopiq';
    if (locBadge) {
      locBadge.textContent = isOpen ? 'Hozir ochiq' : 'Hozir yopiq';
      locBadge.className = 'loc-status ' + (isOpen ? 'open' : 'closed');
    }
  }

  function renderTicker(s) {
    const slots = [
      ['tick-total', 'tick-total2'],
      ['tick-weekly', 'tick-weekly2']
    ];
    const total = s.visitors ? s.visitors.total.toLocaleString() : '0';
    const weekly = s.history && s.history.length > 0
      ? s.history.length + ' marta'
      : '—';

    ['tick-total','tick-total2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = total;
    });
    ['tick-weekly','tick-weekly2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = weekly;
    });
    const loyalEl = document.getElementById('tick-loyal');
    if (loyalEl) loyalEl.textContent = s.visitors ? Math.floor(s.visitors.total * 0.3).toLocaleString() : '—';

    const updEl = document.getElementById('tick-updated');
    if (updEl) {
      const now = new Date();
      updEl.textContent = now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
    }
  }

  function renderPrices(prices) {
    const grid = document.getElementById('price-grid');
    if (!grid) return;
    grid.innerHTML = prices.map((p, i) => `
      <div class="price-row" style="animation-delay:${i * 0.07}s">
        <div class="price-row-left">
          <div class="price-row-name">${p.name}</div>
          <div class="price-row-unit">1 kilogram</div>
        </div>
        <div class="price-row-price">${Math.round(p.price).toLocaleString()} so'm</div>
      </div>
    `).join('');
  }

  function renderHistory(history) {
    const list = document.getElementById('history-list');
    if (!list) return;
    if (!history || history.length === 0) {
      list.innerHTML = '<div class="history-empty">Hali so\'yish tarixi yo\'q</div>';
      return;
    }
    const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
    list.innerHTML = sorted.map((h, i) => {
      const d = new Date(h.date);
      const fmt = d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' });
      return `
        <div class="history-item" style="animation-delay:${i * 0.08}s">
          <div class="history-dot"></div>
          <div>
            <div class="history-date">${fmt}</div>
            <div class="history-note">${h.note}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ---- Counter animation ---- */
  function animateCounter(id, target) {
    const el = document.getElementById(id);
    if (!el) return;
    const start = 0;
    const duration = 1200;
    const startTime = performance.now();
    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + (target - start) * eased).toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---- Phone modal ---- */
  function handleAvailClick() {
    const s = Data.get();
    if (!s.available) return;
    const modal = document.getElementById('phone-modal');
    const phoneEl = document.getElementById('modal-phone-num');
    const nameEl = document.getElementById('modal-contact-name');
    const callBtn = document.getElementById('modal-call-btn');
    if (phoneEl) phoneEl.textContent = s.phone;
    if (nameEl) nameEl.textContent = s.contactName;
    if (callBtn) {
      callBtn.onclick = () => {
        window.location.href = 'tel:' + s.phone.replace(/\s/g, '');
      };
    }
    if (modal) modal.classList.add('open');
  }

  function closeModal() {
    const modal = document.getElementById('phone-modal');
    if (modal) modal.classList.remove('open');
  }

  /* ---- Click outside modal ---- */
  function initModalClose() {
    const modal = document.getElementById('phone-modal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }
  }

  return {
    initNavbar,
    renderPublic,
    renderPrices,
    renderHistory,
    animateCounter,
    handleAvailClick,
    closeModal,
    initModalClose
  };
})();

/* ===== CALCULATOR ===== */
const Calc = (() => {
  let kg = 1.0;
  let prices = [];

  function init(priceList) {
    prices = priceList;
    const sel = document.getElementById('calc-type');
    if (!sel) return;
    sel.innerHTML = prices.map((p, i) =>
      `<option value="${i}">${p.name}</option>`
    ).join('');
    sel.onchange = update;
    update();
  }

  function adjust(delta) {
    kg = Math.max(0.5, Math.round((kg + delta) * 10) / 10);
    const kgEl = document.getElementById('calc-kg');
    if (kgEl) kgEl.textContent = kg.toFixed(1);
    update();
  }

  function update() {
    const sel = document.getElementById('calc-type');
    const totalEl = document.getElementById('calc-total');
    if (!sel || !totalEl || prices.length === 0) return;
    const idx = parseInt(sel.value) || 0;
    const price = prices[idx] ? prices[idx].price : 0;
    const total = Math.round(price * kg);
    totalEl.textContent = total.toLocaleString() + ' so\'m';
  }

  return { init, adjust, update };
})();
