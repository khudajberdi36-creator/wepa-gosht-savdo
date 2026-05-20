/* data.js — Firebase Realtime Database bilan real-time sync */

// =====================================================
// FIREBASE CONFIG — o'z loyihangiz uchun o'zgartiring
// firebase.google.com → yangi project → Realtime Database
// =====================================================
const FIREBASE_URL = 'https://YOUR-PROJECT-ID-default-rtdb.firebaseio.com';
// =====================================================

// ── Firebase URL tekshiruvi ──────────────────────────
(function checkFirebaseUrl() {
  if (FIREBASE_URL.includes('YOUR-PROJECT-ID')) {
    document.addEventListener('DOMContentLoaded', () => {
      const banner = document.createElement('div');
      banner.id = 'firebase-warn-banner';
      banner.className = 'firebase-warn-banner';
      banner.style.cssText = [
        'position:fixed', 'bottom:0', 'left:0', 'right:0', 'z-index:9999',
        'border-radius:0', 'border-left:none', 'border-right:none', 'border-bottom:none'
      ].join(';');
      banner.innerHTML = `
        ⚠️ <span>
          <b>Firebase sozlanmagan!</b> — <code>data.js</code> faylidagi
          <code>FIREBASE_URL</code> ni o'z loyihangizning URL-i bilan almashtiring.
          <a href="https://firebase.google.com" target="_blank">firebase.google.com</a>
          → yangi project → Realtime Database → URL ni nusxalang.
          <button onclick="document.getElementById('firebase-warn-banner').remove()"
            style="margin-left:12px;background:none;border:1px solid rgba(232,162,48,0.5);
            color:#E8A230;padding:2px 8px;border-radius:4px;cursor:pointer;
            font-family:inherit;font-size:12px;">
            Yopish
          </button>
        </span>
      `;
      document.body.appendChild(banner);
    });
  }
})();

// ── Admin credentials — xavfsiz saqlash ─────────────
const DEFAULT_CREDS = { user: 'admin', pass: '1234' };

function _encodeCreds(creds) {
  try { return btoa(JSON.stringify(creds)); } catch { return null; }
}
function _decodeCreds(str) {
  try { return JSON.parse(atob(str)); } catch { return null; }
}

let ADMIN_CREDS = (() => {
  try {
    const saved = localStorage.getItem('qassob_creds_v2');
    if (saved) {
      const decoded = _decodeCreds(saved);
      if (decoded && decoded.user && decoded.pass) return decoded;
    }
    // Eski versiyadan migratsiya
    const old = localStorage.getItem('qassob_creds');
    if (old) {
      const parsed = JSON.parse(old);
      if (parsed && parsed.user && parsed.pass) {
        localStorage.removeItem('qassob_creds');
        localStorage.setItem('qassob_creds_v2', _encodeCreds(parsed));
        return parsed;
      }
    }
  } catch (_) {}
  return { ...DEFAULT_CREDS };
})();

const DEFAULT_STATE = {
  shopName: "Halol Go'sht",
  available: true,
  nextDate: '',
  phone: '+998 90 123 45 67',
  contactName: 'Abdulloh aka',
  hours: '06:00 – 20:00',
  address: 'Chilonzor 5-kvartal, 12-uy',
  mapsLink: 'https://maps.google.com',
  announcement: '',
  announcementVisible: false,
  prices: [
    { name: "Mol go'shti (qorin)",    price: 85000 },
    { name: "Mol go'shti (do'sh)",    price: 90000 },
    { name: "Mol go'shti (orqa but)", price: 95000 },
    { name: "Mol go'shti (bo'yin)",   price: 80000 },
    { name: "Jigar",                  price: 45000 }
  ],
  history: [
    { date: '2025-05-01', note: '2 bosh mol, taxminan 400 kg' },
    { date: '2025-04-18', note: '1 bosh mol, taxminan 200 kg' },
    { date: '2025-04-05', note: '3 bosh mol, taxminan 620 kg' }
  ],
  visitors: {
    total: 0, today: 0, thisWeek: 0, lastVisitDate: ''
  },
  debts: []
};

const Data = (() => {
  let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  let onChangeCallbacks = [];

  // ── Firebase helpers ──────────────────────────────
  async function fbGet(path) {
    try {
      const res = await fetch(`${FIREBASE_URL}/${path}.json`);
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (e) { console.warn('Firebase GET failed:', e.message); return null; }
  }

  async function fbSet(path, data) {
    try {
      const res = await fetch(`${FIREBASE_URL}/${path}.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error(res.status);
      return true;
    } catch (e) { console.warn('Firebase SET failed:', e.message); return false; }
  }

  async function fbPatch(path, data) {
    try {
      const res = await fetch(`${FIREBASE_URL}/${path}.json`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error(res.status);
      return true;
    } catch (e) { console.warn('Firebase PATCH failed:', e.message); return false; }
  }

  // ── Real-time listener ────────────────────────────
  function startRealtimeListener() {
    try {
      const evtSource = new EventSource(`${FIREBASE_URL}/shop.json?`);
      evtSource.addEventListener('put', (e) => {
        try {
          const parsed = JSON.parse(e.data);
          if (parsed && parsed.data && typeof parsed.data === 'object') {
            state = Object.assign({}, DEFAULT_STATE, parsed.data);
            onChangeCallbacks.forEach(fn => fn(state));
          }
        } catch (_) {}
      });
      evtSource.addEventListener('patch', (e) => {
        try {
          const parsed = JSON.parse(e.data);
          if (parsed && parsed.data) {
            Object.assign(state, parsed.data);
            onChangeCallbacks.forEach(fn => fn(state));
          }
        } catch (_) {}
      });
      evtSource.onerror = () => {
        evtSource.close();
        setTimeout(startRealtimeListener, 5000);
      };
    } catch (e) {
      startPolling();
    }
  }

  function startPolling() {
    setInterval(async () => {
      const remote = await fbGet('shop');
      if (remote) {
        state = Object.assign({}, DEFAULT_STATE, remote);
        onChangeCallbacks.forEach(fn => fn(state));
      }
    }, 10000);
  }

  // ── Load ──────────────────────────────────────────
  async function load() {
    try {
      const saved = localStorage.getItem('qassob_local');
      if (saved) state = Object.assign({}, DEFAULT_STATE, JSON.parse(saved));
    } catch (_) {}

    const remote = await fbGet('shop');
    if (remote && typeof remote === 'object') {
      state = Object.assign({}, DEFAULT_STATE, remote);
    } else {
      await fbSet('shop', state);
    }

    startRealtimeListener();
  }

  // ── Save ──────────────────────────────────────────
  async function save() {
    try { localStorage.setItem('qassob_local', JSON.stringify(state)); } catch (_) {}
    return await fbSet('shop', state);
  }

  function get() { return state; }

  async function set(key, val) {
    state[key] = val;
    await save();
  }

  async function update(obj) {
    Object.assign(state, obj);
    await save();
  }

  // ── Visitor tracking ──────────────────────────────
  async function recordVisit() {
    const today = new Date().toISOString().slice(0, 10);
    if (!state.visitors) state.visitors = { ...DEFAULT_STATE.visitors };
    state.visitors.total += 1;
    if (state.visitors.lastVisitDate !== today) {
      state.visitors.today = 1;
      const daysSinceReset = state.visitors.lastVisitDate
        ? Math.floor((new Date(today) - new Date(state.visitors.lastVisitDate)) / 86400000) : 999;
      if (daysSinceReset >= 7) state.visitors.thisWeek = 1;
      else state.visitors.thisWeek += 1;
      state.visitors.lastVisitDate = today;
    } else {
      state.visitors.today += 1;
      state.visitors.thisWeek += 1;
    }
    await fbPatch('shop/visitors', state.visitors);
    try { localStorage.setItem('qassob_local', JSON.stringify(state)); } catch (_) {}
  }

  async function resetVisitors() {
    state.visitors = { ...DEFAULT_STATE.visitors };
    await save();
  }

  // ── Password management ────────────────────────────
  function getAdminCreds() { return ADMIN_CREDS; }

  function updateAdminCreds(user, pass) {
    ADMIN_CREDS = { user, pass };
    try {
      localStorage.removeItem('qassob_creds');
      localStorage.setItem('qassob_creds_v2', _encodeCreds(ADMIN_CREDS));
    } catch (_) {}
  }

  // ── Debt helpers ──────────────────────────────────
  function genId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function getDebtsByDate() {
    const debts = state.debts || [];
    const groups = {};
    debts.forEach((d, idx) => {
      const key = d.slaughterDate || d.date || 'nodate';
      if (!groups[key]) groups[key] = [];
      groups[key].push({ ...d, _origIdx: idx });
    });
    return groups;
  }

  // ── onChange ──────────────────────────────────────
  function onChange(fn) { onChangeCallbacks.push(fn); }

  return {
    load, save, get, set, update,
    recordVisit, resetVisitors,
    getAdminCreds, updateAdminCreds,
    getDebtsByDate, genId,
    onChange
  };
})();