
/* app.js — sahifalar orasida o'tish va ishga tushirish */

const App = (() => {

  function showPage(name) {
    const publicEl = document.getElementById('app');
    const loginEl  = document.getElementById('login-page');
    const adminEl  = document.getElementById('admin-page');

    if (publicEl) publicEl.style.display = 'none';
    if (loginEl)  loginEl.style.display  = 'none';
    if (adminEl)  adminEl.style.display  = 'none';

    if (name === 'public') {
      if (publicEl) publicEl.style.display = 'block';
      UI.renderPublic();
    } else if (name === 'login') {
      if (loginEl) loginEl.style.display = 'block';
      ['lu','lp'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      const err = document.getElementById('lerr');
      if (err) err.style.display = 'none';
    } else if (name === 'admin') {
      if (adminEl) adminEl.style.display = 'block';
      Admin.renderAdminPage();
      Admin.initModals();
    }
  }

  async function init() {
    showLoading(true);
    await Data.load();

    Data.onChange((newState) => {
      const publicEl = document.getElementById('app');
      if (publicEl && publicEl.style.display !== 'none') {
        UI.renderPublic();
      }
    });

    await Data.recordVisit();
    UI.initNavbar();
    UI.initModalClose();
    UI.renderPublic();

    showLoading(false);
    showPage('public');
  }

  function showLoading(show) {
    let loader = document.getElementById('page-loader');
    if (show) {
      if (!loader) {
        loader = document.createElement('div');
        loader.id = 'page-loader';
        loader.style.cssText = [
          'position:fixed', 'inset:0', 'background:#0C0608',
          'display:flex', 'align-items:center', 'justify-content:center',
          'z-index:9999', 'flex-direction:column', 'gap:16px'
        ].join(';');
        loader.innerHTML = `
          <div style="font-size:36px;animation:float 2s ease-in-out infinite">🥩</div>
          <div style="font-size:13px;color:rgba(249,237,232,0.4);letter-spacing:2px">YUKLANMOQDA...</div>
        `;
        document.body.appendChild(loader);
      }
      loader.style.display = 'flex';
    } else {
      if (loader) {
        loader.style.opacity = '0';
        loader.style.transition = 'opacity 0.4s';
        setTimeout(() => loader.remove(), 400);
      }
    }
  }

  return { showPage, init };
})();

const Auth = (() => {
  function login() {
    const u   = document.getElementById('lu').value.trim();
    const p   = document.getElementById('lp').value;
    const err = document.getElementById('lerr');

    const creds = Data.getAdminCreds();

    if (u === creds.user && p === creds.pass) {
      if (err) err.style.display = 'none';
      App.showPage('admin');
    } else {
      if (err) err.style.display = 'block';
      const inp = document.getElementById('lp');
      if (inp) {
        inp.style.borderColor = '#f87171';
        setTimeout(() => { inp.style.borderColor = ''; }, 1500);
      }
    }
  }
  return { login };
})();

document.addEventListener('DOMContentLoaded', App.init);