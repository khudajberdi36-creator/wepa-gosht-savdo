/* admin.js — admin panel operatsiyalari */

const Admin = (() => {

  // ─── Render admin page ────────────────────────────
  function renderAdminPage() {
    const s = Data.get();

    _setVal('adm-avail',    s.available,            'checked');
    _setVal('adm-ann',      s.announcement || '');
    _setVal('adm-ann-show', s.announcementVisible,  'checked');
    _setVal('adm-phone',    s.phone || '');
    _setVal('adm-cname',    s.contactName || '');
    _setVal('adm-hours',    s.hours || '');
    _setVal('adm-address',  s.address || '');
    _setVal('adm-maps',     s.mapsLink || '');
    if (s.nextDate) _setVal('adm-date', s.nextDate);

    renderAdminPrices(s.prices);
    renderAdminHistory(s.history || []);
    renderVisitorStats(s.visitors || {});
    renderDebts();
    updateSyncStatus('ok');

    const smsEl = document.getElementById('sms-message-text');
    if (smsEl) smsEl.value = _smsText;
  }

  function _setVal(id, val, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    if (prop === 'checked') el.checked = val;
    else el.value = val;
  }

  // ─── Sync indicator ───────────────────────────────
  function updateSyncStatus(status) {
    const dot   = document.getElementById('sync-dot');
    const label = document.getElementById('sync-label');
    if (!dot || !label) return;
    if (status === 'syncing') {
      dot.className = 'sync-dot syncing';
      label.textContent = 'Saqlanmoqda...';
    } else if (status === 'ok') {
      dot.className = 'sync-dot';
      const now = new Date();
      label.textContent = `Saqlandi · ${now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      dot.className = 'sync-dot error';
      label.textContent = 'Xatolik — internet aloqasini tekshiring';
    }
  }

  async function runSave(fn) {
    updateSyncStatus('syncing');
    try { await fn(); updateSyncStatus('ok'); }
    catch (e) { updateSyncStatus('error'); }
  }

  // ─── Save helpers ─────────────────────────────────
  async function saveAvail() {
    await runSave(async () => {
      const tog = document.getElementById('adm-avail');
      await Data.set('available', tog ? tog.checked : false);
      showToast("Go'sht holati saqlandi!");
    });
  }

  async function saveAnnouncement() {
    await runSave(async () => {
      const text = document.getElementById('adm-ann').value;
      const show = document.getElementById('adm-ann-show').checked;
      await Data.update({ announcement: text, announcementVisible: show });
      showToast("E'lon saqlandi!");
    });
  }

  async function savePhone() {
    await runSave(async () => {
      const phone = document.getElementById('adm-phone').value;
      const cname = document.getElementById('adm-cname').value;
      await Data.update({ phone, contactName: cname });
      showToast('Telefon saqlandi!');
    });
  }

  async function saveLocation() {
    await runSave(async () => {
      const hours    = document.getElementById('adm-hours').value;
      const address  = document.getElementById('adm-address').value;
      const mapsLink = document.getElementById('adm-maps').value;
      await Data.update({ hours, address, mapsLink });
      showToast('Manzil va vaqt saqlandi!');
    });
  }

  async function saveDate() {
    await runSave(async () => {
      const dateVal = document.getElementById('adm-date').value;
      await Data.set('nextDate', dateVal);
      showToast('Sana saqlandi!');
    });
  }

  // ─── Prices ───────────────────────────────────────
  function renderAdminPrices(prices) {
    const container = document.getElementById('adm-prices');
    if (!container) return;
    container.innerHTML = prices.map((p, i) => `
      <div class="adm-price-row" style="animation:fadeSlide 0.35s ease ${i*0.05}s both">
        <span class="adm-price-name">${p.name}</span>
        <input type="number" class="adm-price-input" value="${p.price}"
          onchange="Admin.updatePrice(${i}, this.value)" />
        <span style="font-size:12px;color:rgba(249,237,232,0.3);margin-right:4px">so'm</span>
        <button class="adm-del-btn" onclick="Admin.deletePrice(${i})">×</button>
      </div>
    `).join('');
  }

  async function updatePrice(idx, val) {
    const s = Data.get();
    if (s.prices[idx]) s.prices[idx].price = parseInt(val) || 0;
    await runSave(() => Data.save());
    renderDebts();
  }

  async function deletePrice(idx) {
    await runSave(async () => {
      const s = Data.get();
      s.prices.splice(idx, 1);
      await Data.save();
      renderAdminPrices(s.prices);
      showToast("O'chirildi!");
    });
  }

  async function addPrice() {
    const name  = document.getElementById('new-pname').value.trim();
    const price = parseInt(document.getElementById('new-pprice').value) || 0;
    if (!name) { showToast('Nom kiriting!', true); return; }
    await runSave(async () => {
      const s = Data.get();
      s.prices.push({ name, price });
      await Data.save();
      document.getElementById('new-pname').value  = '';
      document.getElementById('new-pprice').value = '';
      renderAdminPrices(s.prices);
      showToast("Qo'shildi!");
    });
  }

  async function savePrices() {
    await runSave(async () => {
      await Data.save();
      showToast('Narxlar saqlandi!');
      UI.renderPrices(Data.get().prices);
    });
  }

  // ─── History ──────────────────────────────────────
  function renderAdminHistory(history) {
    const container = document.getElementById('adm-history-preview');
    if (!container) return;
    if (!history.length) {
      container.innerHTML = '<div style="color:rgba(249,237,232,0.3);font-size:13px;padding:8px 0">Hali yozuv yo\'q</div>';
      return;
    }
    const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
    container.innerHTML = sorted.map((h) => {
      const d = new Date(h.date);
      const fmt = d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
      const origIdx = history.indexOf(h);
      return `
        <div class="adm-hist-row" style="animation:fadeSlide 0.3s ease both">
          <span class="adm-hist-date">${fmt}</span>
          <span class="adm-hist-note">${h.note}</span>
          <button class="adm-hist-del" onclick="Admin.deleteHistory(${origIdx})">×</button>
        </div>
      `;
    }).join('');
  }

  async function addHistory() {
    const date = document.getElementById('hist-date').value;
    const note = document.getElementById('hist-note').value.trim();
    if (!date || !note) { showToast('Sana va izoh kiriting!', true); return; }
    await runSave(async () => {
      const s = Data.get();
      if (!s.history) s.history = [];
      s.history.push({ date, note });
      await Data.save();
      document.getElementById('hist-date').value = '';
      document.getElementById('hist-note').value = '';
      renderAdminHistory(s.history);
      UI.renderHistory(s.history);
      showToast("Tarix qo'shildi!");
    });
  }

  async function deleteHistory(idx) {
    await runSave(async () => {
      const s = Data.get();
      s.history.splice(idx, 1);
      await Data.save();
      renderAdminHistory(s.history);
      UI.renderHistory(s.history);
    });
  }

  // ─── Visitors ─────────────────────────────────────
  function renderVisitorStats(v) {
    const container = document.getElementById('visitor-stats');
    if (!container) return;
    container.innerHTML = `
      <div class="vstat"><div class="vstat-num">${(v.total||0).toLocaleString()}</div><div class="vstat-label">Jami tashrif</div></div>
      <div class="vstat"><div class="vstat-num">${(v.today||0).toLocaleString()}</div><div class="vstat-label">Bugun</div></div>
      <div class="vstat"><div class="vstat-num">${(v.thisWeek||0).toLocaleString()}</div><div class="vstat-label">Bu hafta</div></div>
      <div class="vstat"><div class="vstat-num">${v.lastVisitDate||'—'}</div><div class="vstat-label">Oxirgi tashrif</div></div>
    `;
  }

  async function resetVisitors() {
    if (!confirm('Statistikani tozalashni tasdiqlaysizmi?')) return;
    await runSave(async () => {
      await Data.resetVisitors();
      renderVisitorStats(Data.get().visitors);
      showToast('Statistika tozalandi!');
    });
  }

  // ═══════════════════════════════════════════════════
  // ─── QARZDORLAR ───────────────────────────────────
  // ═══════════════════════════════════════════════════

  let _debtFilter = { search: '', dateFilter: '', showPaid: false };

  function renderDebts() {
    const s = Data.get();
    const debts = s.debts || [];

    const active = debts.filter(d => !d.paid);
    const paid   = debts.filter(d => d.paid);
    const totalSum = active.reduce((a, d) => a + (d.sum || 0), 0);
    const paidSum  = paid.reduce((a, d) => a + (d.sum || 0), 0);

    const sumEl    = document.getElementById('debt-total-sum');
    const countEl  = document.getElementById('debt-count');
    const paidSumEl = document.getElementById('debt-paid-sum');
    const paidCntEl = document.getElementById('debt-paid-count');
    if (sumEl)     sumEl.textContent    = totalSum.toLocaleString() + " so'm";
    if (countEl)   countEl.textContent  = active.length + ' kishi';
    if (paidSumEl) paidSumEl.textContent = paidSum.toLocaleString() + " so'm";
    if (paidCntEl) paidCntEl.textContent = paid.length + ' ta';

    _fillSlaughterDates(s.history || []);
    _renderDebtList();
    renderInactiveDebtors();
  }

  function _fillSlaughterDates(history) {
    const sel = document.getElementById('debt-slaughter-date');
    if (!sel) return;
    const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
    sel.innerHTML = '<option value="">— So\'yish sanasini tanlang —</option>' +
      sorted.map(h => {
        const fmt = new Date(h.date).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' });
        return `<option value="${h.date}">${fmt} — ${h.note}</option>`;
      }).join('');
  }

  function _renderDebtList() {
    const s = Data.get();
    const debts = s.debts || [];
    const container = document.getElementById('debt-list');
    if (!container) return;

    const { search, dateFilter, showPaid } = _debtFilter;

    let filtered = debts.map((d, i) => ({ ...d, _origIdx: i })).filter(d => {
      if (!showPaid && d.paid) return false;
      if (dateFilter && d.slaughterDate !== dateFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (d.name||'').toLowerCase().includes(q) ||
               (d.phone||'').includes(q) ||
               (d.meat||'').toLowerCase().includes(q);
      }
      return true;
    });

    if (!filtered.length) {
      container.innerHTML = `<div class="debt-empty">${search ? '🔍 Topilmadi' : showPaid ? 'Hali to\'langan qarz yo\'q' : "Qarzdor yo'q — yaxshi! 🎉"}</div>`;
      return;
    }

    const groups = {};
    filtered.forEach(d => {
      const key = d.slaughterDate || d.date || 'nodate';
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });

    const sortedKeys = Object.keys(groups).sort((a, b) => new Date(b) - new Date(a));

    container.innerHTML = sortedKeys.map(dateKey => {
      const items = groups[dateKey];
      const groupActive = items.filter(d => !d.paid);
      const groupSum = groupActive.reduce((a, d) => a + (d.sum||0), 0);
      const dateFmt = dateKey !== 'nodate'
        ? new Date(dateKey).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })
        : "Sana ko'rsatilmagan";

      return `
        <div class="debt-group">
          <div class="debt-group-header">
            <span class="debt-group-date">📅 ${dateFmt}</span>
            <span class="debt-group-sum">${groupActive.length} qarz · ${groupSum.toLocaleString()} so'm</span>
          </div>
          ${items.map(d => _renderDebtRow(d)).join('')}
        </div>
      `;
    }).join('');
  }

  function _renderDebtRow(d) {
    const idx = d._origIdx;
    return `
      <div class="debt-row${d.paid ? ' paid' : ''}" id="debt-row-${idx}" onclick="Admin.openDebtDetail(${idx})">
        <div class="debt-row-main">
          <div class="debt-name-phone">
            <span class="debt-name">${d.name}</span>
            ${d.phone ? `<span class="debt-phone">📞 ${d.phone}</span>` : ''}
          </div>
          <div class="debt-meta">
            <span class="debt-meat-tag">${d.meat || '—'}</span>
            <span class="debt-kg-tag">${d.kg ? d.kg + ' kg' : '—'}</span>
          </div>
        </div>
        <div class="debt-row-right">
          <div class="debt-sum">${d.sum ? d.sum.toLocaleString() + " so'm" : '—'}</div>
          <div class="debt-row-actions">
            ${d.paid
              ? `<span class="debt-paid-tag">✓ To'landi</span>`
              : `<button class="debt-pay-btn" onclick="event.stopPropagation();Admin.markDebtPaid(${idx})">✓ To'landi</button>`
            }
            <button class="debt-del-btn2" onclick="event.stopPropagation();Admin.deleteDebt(${idx})">×</button>
          </div>
        </div>
      </div>
    `;
  }

  // ─── Debt detail modal ────────────────────────────
  function openDebtDetail(idx) {
    const s = Data.get();
    const d = s.debts[idx];
    if (!d) return;

    const modal = document.getElementById('debt-detail-modal');
    if (!modal) return;

    const slaughterFmt = d.slaughterDate
      ? new Date(d.slaughterDate).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })
      : "Ko'rsatilmagan";
    const dateFmt = d.date
      ? new Date(d.date).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';
    const paidFmt = d.paidDate
      ? new Date(d.paidDate).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';

    document.getElementById('dd-name').textContent  = d.name;
    document.getElementById('dd-phone').textContent = d.phone || '—';
    document.getElementById('dd-meat').textContent  = d.meat || '—';
    document.getElementById('dd-kg').textContent    = d.kg ? d.kg + ' kg' : '—';
    document.getElementById('dd-price').textContent = d.pricePerKg ? d.pricePerKg.toLocaleString() + " so'm/kg" : '—';
    document.getElementById('dd-sum').textContent   = d.sum ? d.sum.toLocaleString() + " so'm" : '—';
    document.getElementById('dd-date').textContent  = dateFmt;
    document.getElementById('dd-slaughter').textContent = slaughterFmt;
    document.getElementById('dd-note').textContent  = d.note || '—';
    document.getElementById('dd-status').textContent = d.paid ? `✓ To'landi (${paidFmt})` : "⏳ To'lanmagan";
    document.getElementById('dd-status').className  = 'dd-status ' + (d.paid ? 'paid' : 'unpaid');

    const payBtn = document.getElementById('dd-pay-btn');
    if (payBtn) {
      payBtn.style.display = d.paid ? 'none' : 'block';
      payBtn.onclick = () => { markDebtPaid(idx); closeDebtDetail(); };
    }

    // Telegram tugmasi
    const tgBtn = document.getElementById('dd-tg-btn');
    if (tgBtn) {
      if (d.phone && !d.paid) {
        tgBtn.style.display = 'block';
        tgBtn.onclick = () => openSingleTelegram(d);
      } else {
        tgBtn.style.display = 'none';
      }
    }

    // WhatsApp tugmasi
    const waBtn = document.getElementById('dd-wa-btn');
    if (waBtn) {
      if (d.phone && !d.paid) {
        waBtn.style.display = 'block';
        waBtn.onclick = () => openSingleWhatsApp(d);
      } else {
        waBtn.style.display = 'none';
      }
    }

    // SMS tugmasi
    const smsBtn = document.getElementById('dd-sms-btn');
    if (smsBtn) {
      if (d.phone && !d.paid) {
        smsBtn.style.display = 'block';
        smsBtn.onclick = () => sendSingleSms(d.phone, d.name);
      } else {
        smsBtn.style.display = 'none';
      }
    }

    const editBtn = document.getElementById('dd-edit-btn');
    if (editBtn) editBtn.onclick = () => { closeDebtDetail(); openDebtEdit(idx); };

    modal.classList.add('open');
  }

  function closeDebtDetail() {
    const modal = document.getElementById('debt-detail-modal');
    if (modal) modal.classList.remove('open');
  }

  // ─── Debt edit modal ──────────────────────────────
  function openDebtEdit(idx) {
    const s = Data.get();
    const d = s.debts[idx];
    if (!d) return;

    const modal = document.getElementById('debt-edit-modal');
    if (!modal) return;

    document.getElementById('de-name').value   = d.name || '';
    document.getElementById('de-phone').value  = d.phone || '';
    document.getElementById('de-meat').value   = d.meat || '';
    document.getElementById('de-kg').value     = d.kg || '';
    document.getElementById('de-price').value  = d.pricePerKg || '';
    document.getElementById('de-sum').value    = d.sum || '';
    document.getElementById('de-note').value   = d.note || '';

    document.getElementById('de-kg').oninput    = _calcEditSum;
    document.getElementById('de-price').oninput = _calcEditSum;
    document.getElementById('de-save-btn').onclick = () => saveDebtEdit(idx);
    modal.classList.add('open');
  }

  function _calcEditSum() {
    const kg    = parseFloat(document.getElementById('de-kg').value) || 0;
    const price = parseInt(document.getElementById('de-price').value) || 0;
    if (kg && price) document.getElementById('de-sum').value = Math.round(kg * price);
  }

  async function saveDebtEdit(idx) {
    await runSave(async () => {
      const s = Data.get();
      if (!s.debts[idx]) return;
      s.debts[idx].name       = document.getElementById('de-name').value.trim();
      s.debts[idx].phone      = document.getElementById('de-phone').value.trim();
      s.debts[idx].meat       = document.getElementById('de-meat').value.trim();
      s.debts[idx].kg         = parseFloat(document.getElementById('de-kg').value) || 0;
      s.debts[idx].pricePerKg = parseInt(document.getElementById('de-price').value) || 0;
      s.debts[idx].sum        = parseInt(document.getElementById('de-sum').value) || 0;
      s.debts[idx].note       = document.getElementById('de-note').value.trim();
      await Data.save();
      closeDebtEdit();
      renderDebts();
      showToast("O'zgartirish saqlandi!");
    });
  }

  function closeDebtEdit() {
    const modal = document.getElementById('debt-edit-modal');
    if (modal) modal.classList.remove('open');
  }

  // ─── Add debt ─────────────────────────────────────
  function calcDebtSum() {
    const s = Data.get();
    const meatSel  = document.getElementById('debt-meat');
    const kgInp    = document.getElementById('debt-kg');
    const sumInp   = document.getElementById('debt-sum');
    const priceInp = document.getElementById('debt-price-per-kg');
    if (!meatSel || !kgInp || !sumInp) return;

    const selectedMeat = meatSel.value;
    const kg = parseFloat(kgInp.value) || 0;
    const found = s.prices.find(p => p.name === selectedMeat);
    const pricePerKg = found ? found.price : 0;
    if (priceInp) priceInp.value = pricePerKg;
    if (kg && pricePerKg) sumInp.value = Math.round(kg * pricePerKg);
  }

  function fillMeatSelect() {
    const s = Data.get();
    const sel = document.getElementById('debt-meat');
    if (!sel) return;
    sel.innerHTML = '<option value="">— Go\'sht turini tanlang —</option>' +
      s.prices.map(p => `<option value="${p.name}">${p.name} (${p.price.toLocaleString()} so'm/kg)</option>`).join('');
    sel.onchange = calcDebtSum;
  }

  async function addDebt() {
    const name          = document.getElementById('debt-name').value.trim();
    const phone         = document.getElementById('debt-phone').value.trim();
    const meat          = document.getElementById('debt-meat').value;
    const kg            = parseFloat(document.getElementById('debt-kg').value) || 0;
    const pricePerKg    = parseInt(document.getElementById('debt-price-per-kg').value) || 0;
    const sum           = parseInt(document.getElementById('debt-sum').value) || 0;
    const slaughterDate = document.getElementById('debt-slaughter-date').value;
    const note          = document.getElementById('debt-note-inp').value.trim();

    if (!name) { showToast('Ism kiriting!', true); return; }
    if (!meat) { showToast("Go'sht turini tanlang!", true); return; }

    await runSave(async () => {
      const s = Data.get();
      if (!s.debts) s.debts = [];
      s.debts.push({
        id: Data.genId(),
        name, phone, meat, kg, pricePerKg, sum,
        slaughterDate,
        date: new Date().toISOString().slice(0, 10),
        paid: false,
        paidDate: null,
        note
      });
      await Data.save();
      ['debt-name','debt-phone','debt-kg','debt-sum','debt-note-inp'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      const meatEl = document.getElementById('debt-meat');
      if (meatEl) meatEl.value = '';
      const priceEl = document.getElementById('debt-price-per-kg');
      if (priceEl) priceEl.value = '';
      renderDebts();
      showToast("Qarzdor qo'shildi!");
    });
  }

  async function markDebtPaid(idx) {
    await runSave(async () => {
      const s = Data.get();
      if (s.debts[idx]) {
        s.debts[idx].paid     = true;
        s.debts[idx].paidDate = new Date().toISOString().slice(0, 10);
      }
      await Data.save();
      renderDebts();
      showToast("To'lov qabul qilindi! ✓");
    });
  }

  async function deleteDebt(idx) {
    if (!confirm("Bu yozuvni o'chirasizmi?")) return;
    await runSave(async () => {
      const s = Data.get();
      s.debts.splice(idx, 1);
      await Data.save();
      renderDebts();
      showToast("O'chirildi!");
    });
  }

  // ═══════════════════════════════════════════════════
  // ─── 1 OYDAN ORTIQ QO'SHMAGAN QARZDORLAR ──────────
  // ═══════════════════════════════════════════════════

  let _smsText = "Assalomu alaykum! Sizda go'sht do'konida to'lanmagan qarz bor. Iltimos, qarzingizni to'lang. Rahmat!";

  // ── Clipboard — HTTP va HTTPS ikkalasida ham ishlaydi ──
  function _copyToClipboard(text) {
    // Zamonaviy usul (HTTPS kerak)
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback — HTTP da ham ishlaydi
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
  }

  // ── Telefon raqamni xalqaro formatga o'tkazish ──
  function _formatPhone(phone) {
    if (!phone) return '';
    const clean = phone.replace(/[\s\-\(\)]/g, '');
    if (clean.startsWith('+998')) return clean;
    if (clean.startsWith('998'))  return '+' + clean;
    if (clean.startsWith('0') && clean.length === 10) return '+998' + clean.slice(1);
    if (clean.length === 9) return '+998' + clean;
    return clean;
  }

  function _getInactiveDebtors() {
    const s = Data.get();
    const debts = s.debts || [];
    const now = new Date();
    const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

    return debts
      .map((d, i) => ({ ...d, _origIdx: i }))
      .filter(d => {
        if (d.paid) return false;
        const debtDate = new Date(d.slaughterDate || d.date || '');
        return debtDate <= oneMonthAgo;
      })
      .sort((a, b) => new Date(a.slaughterDate || a.date) - new Date(b.slaughterDate || b.date));
  }

  function renderInactiveDebtors() {
    const inactive = _getInactiveDebtors();
    const now = new Date();

    const container = document.getElementById('inactive-debt-list');
    const countEl   = document.getElementById('inactive-debt-count');
    const totalEl   = document.getElementById('inactive-debt-total');
    if (!container) return;

    if (countEl) countEl.textContent = inactive.length + ' kishi';
    const totalSum = inactive.reduce((a, d) => a + (d.sum || 0), 0);
    if (totalEl) totalEl.textContent = totalSum.toLocaleString() + " so'm";

    if (!inactive.length) {
      container.innerHTML = `<div class="debt-empty">🎉 1 oydan ortiq qarz bermagan hech kim yo'q!</div>`;
      _updateMsgBtns([]);
      return;
    }

    container.innerHTML = inactive.map(d => {
      const debtDate = new Date(d.slaughterDate || d.date || '');
      const daysPassed = Math.floor((now - debtDate) / 86400000);
      const dateFmt = debtDate.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' });
      const hasPhone = !!d.phone;
      // JSON.stringify ni xavfsiz encode qilish uchun
      const dJson = encodeURIComponent(JSON.stringify(d));
      return `
        <div class="inactive-debt-row">
          <div class="inactive-debt-info">
            <div class="inactive-debt-name">${d.name}</div>
            <div class="inactive-debt-meta">
              ${hasPhone
                ? `<span class="inactive-phone">📞 ${d.phone}</span>`
                : '<span class="inactive-phone no-phone">📵 Telefon yo\'q</span>'
              }
              <span class="inactive-days">${daysPassed} kun oldin</span>
            </div>
            <div class="inactive-debt-sub">${d.meat || '—'} · ${d.kg ? d.kg + ' kg' : '—'} · ${dateFmt}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div class="inactive-debt-sum">${d.sum ? d.sum.toLocaleString() + " so'm" : '—'}</div>
            ${hasPhone ? `
              <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                <button class="inactive-tg-btn"
                  onclick="Admin.openSingleTelegramByJson('${dJson}')"
                  title="Telegramda yozing">✈️ TG</button>
                <button class="inactive-wa-btn"
                  onclick="Admin.openSingleWhatsAppByJson('${dJson}')"
                  title="WhatsApp">💬 WA</button>
                <button class="inactive-sms-btn"
                  onclick="Admin.sendSingleSms('${(d.phone||'').replace(/'/g,'')}','${(d.name||'').replace(/'/g,'')}')"
                  title="SMS">📱 SMS</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    _updateMsgBtns(inactive);
  }

  function _updateMsgBtns(inactive) {
    const withPhone = inactive.filter(d => d.phone);

    const smsBtn = document.getElementById('send-sms-btn');
    if (smsBtn) {
      smsBtn.disabled = withPhone.length === 0;
      smsBtn.textContent = withPhone.length === 0
        ? '📵 Telefon raqam yo\'q'
        : `📱 ${withPhone.length} kishiga SMS`;
    }

    const tgBtn = document.getElementById('send-tg-btn');
    if (tgBtn) {
      tgBtn.disabled = withPhone.length === 0;
      tgBtn.textContent = withPhone.length === 0
        ? '📵 Telefon raqam yo\'q'
        : `✈️ ${withPhone.length} kishiga Telegram`;
    }

    const waBtn = document.getElementById('send-wa-btn');
    if (waBtn) {
      waBtn.disabled = withPhone.length === 0;
      waBtn.textContent = withPhone.length === 0
        ? '📵 Telefon raqam yo\'q'
        : `💬 ${withPhone.length} kishiga WhatsApp`;
    }

    const hint = document.getElementById('sms-phones-hint');
    if (hint) hint.textContent = withPhone.map(d => d.name + ' (' + d.phone + ')').join(', ');
  }

  // ─── JSON-dan object qaytarish (inline onclick uchun) ─────
  function _debtFromJson(encoded) {
    try { return JSON.parse(decodeURIComponent(encoded)); } catch { return null; }
  }

  // ─── Bitta kishiga Telegram ───────────────────────
  function openSingleTelegramByJson(encoded) {
    const d = _debtFromJson(encoded);
    if (d) openSingleTelegram(d);
  }

  function openSingleTelegram(d) {
    const phone = _formatPhone(d.phone);
    if (!phone) { showToast('Telefon raqam topilmadi!', true); return; }

    const msg = `Assalomu alaykum, ${d.name}! Sizda go'sht do'konida to'lanmagan qarz bor: ${d.sum ? d.sum.toLocaleString() + " so'm" : ''} (${d.meat || ''}, ${d.kg ? d.kg + ' kg' : ''}). Iltimos, qarzingizni to'lang. Rahmat!`;

    _copyToClipboard(msg)
      .then(() => showToast('Xabar clipboard da! ✓'))
      .catch(() => showToast('Telegram ochildi (clipboard ishlamadi)', false));

    // Telegram: telefon raqam orqali chat ochish (+ belgisi kerak)
    const tgUrl = `https://t.me/${phone.replace('+', '%2B')}`;
    window.open(tgUrl, '_blank');
  }

  // ─── Bitta kishiga WhatsApp ───────────────────────
  function openSingleWhatsAppByJson(encoded) {
    const d = _debtFromJson(encoded);
    if (d) openSingleWhatsApp(d);
  }

  function openSingleWhatsApp(d) {
    const phone = _formatPhone(d.phone);
    if (!phone) { showToast('Telefon raqam topilmadi!', true); return; }

    const msg = `Assalomu alaykum, ${d.name}! Sizda go'sht do'konida to'lanmagan qarz bor: ${d.sum ? d.sum.toLocaleString() + " so'm" : ''} (${d.meat || ''}, ${d.kg ? d.kg + ' kg' : ''}). Iltimos, qarzingizni to'lang. Rahmat!`;

    // WhatsApp: xabar avtomatik joylashadi — Telegramdan ishonchliroq
    const waUrl = `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');
    showToast('WhatsApp ochildi ✓');
  }

  // ─── Bitta kishiga SMS ────────────────────────────
  function sendSingleSms(phone, name) {
    if (!phone) { showToast('Telefon raqam yo\'q!', true); return; }
    const cleanPhone = _formatPhone(phone);
    const msg = `Assalomu alaykum, ${name}! Sizda go'sht do'konida to'lanmagan qarz bor. Iltimos, to'lang. Rahmat!`;
    const encoded = encodeURIComponent(msg);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const sep = isIOS ? '&' : '?';
    // window.open ishlatamiz — admin sahifasi yo'qolmasin
    const smsUrl = `sms:${cleanPhone}${sep}body=${encoded}`;
    const a = document.createElement('a');
    a.href = smsUrl;
    a.click();
    showToast('SMS ilovasi ochildi ✓');
  }

  // ─── Hammaga Telegram (modal) ─────────────────────
  function sendTelegramToInactive() {
    const inactive = _getInactiveDebtors();
    const withPhone = inactive.filter(d => d.phone);

    if (!withPhone.length) {
      showToast('Telefon raqam topilmadi!', true);
      return;
    }

    _copyToClipboard(_smsText)
      .then(() => {})
      .catch(() => {});

    const existing = document.getElementById('tg-mass-modal');
    if (existing) existing.remove();

    const now = new Date();

    const modal = document.createElement('div');
    modal.id = 'tg-mass-modal';
    modal.className = 'modal-bg open';
    modal.innerHTML = `
      <div class="modal-box tg-modal-box animate-pop">
        <div class="dd-header">
          <span class="dd-title">✈️ Telegram — ${withPhone.length} kishi</span>
          <button class="dd-close" onclick="document.getElementById('tg-mass-modal').remove()">×</button>
        </div>
        <div class="tg-modal-body">
          <div class="tg-info-box">
            📋 Xabar matni clipboard ga nusxalandi! Har bir raqamga bosing → Telegram ochilib, xabarni joylashtiring va yuboring.
          </div>
          <div class="tg-msg-preview">${_smsText}</div>
          <div class="tg-links-list">
            ${withPhone.map(d => {
              const phone = _formatPhone(d.phone);
              const tgUrl = `https://t.me/${phone.replace('+', '%2B')}`;
              const daysPassed = Math.floor((now - new Date(d.slaughterDate || d.date || now)) / 86400000);
              return `
                <a href="${tgUrl}" target="_blank" class="tg-link-row" onclick="Admin._copyOnTgClick()">
                  <div class="tg-link-info">
                    <div class="tg-link-name">${d.name}</div>
                    <div class="tg-link-meta">
                      ${phone}
                      <span class="inactive-days" style="margin-left:6px">${daysPassed} kun</span>
                      ${d.sum ? `<span style="color:#f87171;font-weight:700;margin-left:6px">${d.sum.toLocaleString()} so'm</span>` : ''}
                    </div>
                  </div>
                  <div class="tg-open-chip">Telegram →</div>
                </a>
              `;
            }).join('')}
          </div>
          <button class="tg-copy-btn" onclick="Admin._recopyMsg()">
            📋 Xabarni qayta nusxalash
          </button>
        </div>
      </div>
    `;

    modal.addEventListener('click', e => {
      if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
  }

  function _copyOnTgClick() {
    _copyToClipboard(_smsText).catch(() => {});
  }

  function _recopyMsg() {
    _copyToClipboard(_smsText)
      .then(() => showToast('Xabar nusxalandi! ✓'))
      .catch(() => showToast('Nusxalab olmadi', true));
  }

  // ─── Hammaga WhatsApp (modal) ─────────────────────
  function sendWhatsAppToInactive() {
    const inactive = _getInactiveDebtors();
    const withPhone = inactive.filter(d => d.phone);

    if (!withPhone.length) {
      showToast('Telefon raqam topilmadi!', true);
      return;
    }

    const existing = document.getElementById('wa-mass-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'wa-mass-modal';
    modal.className = 'modal-bg open';
    modal.innerHTML = `
      <div class="modal-box tg-modal-box animate-pop" style="border-color:rgba(37,211,102,0.35);background:linear-gradient(145deg,#081a0e,#040f08)">
        <div class="dd-header" style="background:rgba(37,211,102,0.08);border-bottom-color:rgba(37,211,102,0.2)">
          <span class="dd-title" style="color:rgba(37,211,102,0.8)">💬 WhatsApp — ${withPhone.length} kishi</span>
          <button class="dd-close" onclick="document.getElementById('wa-mass-modal').remove()">×</button>
        </div>
        <div class="tg-modal-body">
          <div class="tg-info-box" style="background:rgba(37,211,102,0.1);border-color:rgba(37,211,102,0.25);color:#5de897">
            💬 WhatsApp da xabar matn avtomatik joylashadi — yuborish uchun faqat "Yuborish" tugmasini bosing!
          </div>
          <div class="tg-msg-preview">${_smsText}</div>
          <div class="tg-links-list">
            ${withPhone.map(d => {
              const phone = _formatPhone(d.phone);
              const msg = encodeURIComponent(_smsText);
              const waUrl = `https://wa.me/${phone.replace('+', '')}?text=${msg}`;
              const now = new Date();
              const daysPassed = Math.floor((now - new Date(d.slaughterDate || d.date || now)) / 86400000);
              return `
                <a href="${waUrl}" target="_blank" class="tg-link-row"
                  style="background:rgba(37,211,102,0.06);border-color:rgba(37,211,102,0.18)">
                  <div class="tg-link-info">
                    <div class="tg-link-name">${d.name}</div>
                    <div class="tg-link-meta">
                      ${phone}
                      <span class="inactive-days" style="margin-left:6px">${daysPassed} kun</span>
                      ${d.sum ? `<span style="color:#f87171;font-weight:700;margin-left:6px">${d.sum.toLocaleString()} so'm</span>` : ''}
                    </div>
                  </div>
                  <div class="tg-open-chip" style="color:#5de897;border-color:rgba(37,211,102,0.35)">WhatsApp →</div>
                </a>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    modal.addEventListener('click', e => {
      if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
  }

  // ─── Hammaga SMS ──────────────────────────────────
  function sendSmsToInactive() {
    const inactive = _getInactiveDebtors();
    const phones = inactive
      .filter(d => d.phone)
      .map(d => _formatPhone(d.phone));

    if (!phones.length) {
      showToast('Telefon raqam topilmadi!', true);
      return;
    }

    const text = encodeURIComponent(_smsText);
    const numbersStr = phones.join(',');
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const sep = isIOS ? '&' : '?';
    // window.location.href o'rniga <a> ishlatamiz — admin sahifa yo'qolmasin
    const a = document.createElement('a');
    a.href = `sms:${numbersStr}${sep}body=${text}`;
    a.click();
    showToast(`${phones.length} kishiga SMS ilovasi ochildi!`);
  }

  function saveSmsText() {
    const el = document.getElementById('sms-message-text');
    if (el) {
      _smsText = el.value.trim() || _smsText;
      showToast('Xabar matni saqlandi!');
    }
  }

  // ─── Debt filter controls ─────────────────────────
  function setDebtSearch(val) {
    _debtFilter.search = val;
    _renderDebtList();
  }

  function setDebtDateFilter(val) {
    _debtFilter.dateFilter = val;
    _renderDebtList();
  }

  function toggleShowPaid() {
    _debtFilter.showPaid = !_debtFilter.showPaid;
    const btn = document.getElementById('toggle-paid-btn');
    if (btn) btn.textContent = _debtFilter.showPaid ? "✓ To'langanlarni yashirish" : "✓ To'langanlarni ko'rish";
    _renderDebtList();
  }

  // ─── Password change ──────────────────────────────
  async function changePassword() {
    const oldPass  = document.getElementById('pw-old').value;
    const newUser  = document.getElementById('pw-user').value.trim();
    const newPass  = document.getElementById('pw-new').value;
    const confPass = document.getElementById('pw-conf').value;
    const errEl    = document.getElementById('pw-err');

    const creds = Data.getAdminCreds();

    if (oldPass !== creds.pass) {
      if (errEl) { errEl.textContent = "Joriy parol noto'g'ri!"; errEl.style.display = 'block'; }
      return;
    }
    if (!newPass || newPass.length < 4) {
      if (errEl) { errEl.textContent = "Yangi parol kamida 4 ta belgi bo'lsin!"; errEl.style.display = 'block'; }
      return;
    }
    if (newPass !== confPass) {
      if (errEl) { errEl.textContent = "Parollar mos kelmadi!"; errEl.style.display = 'block'; }
      return;
    }
    if (errEl) errEl.style.display = 'none';

    Data.updateAdminCreds(newUser || creds.user, newPass);
    ['pw-old','pw-new','pw-conf'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    showToast('Parol muvaffaqiyatli yangilandi! 🔐');
  }

  // ─── Toast ────────────────────────────────────────
  function showToast(msg, isError) {
    let toast = document.getElementById('adm-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'adm-toast';
      toast.style.cssText = [
        'position:fixed', 'bottom:28px', 'left:50%', 'transform:translateX(-50%)',
        'padding:12px 30px', 'border-radius:28px', 'font-size:14px', 'font-weight:600',
        'z-index:9999', 'opacity:0', 'transition:opacity 0.3s', 'pointer-events:none',
        'white-space:nowrap', 'font-family:inherit'
      ].join(';');
      document.body.appendChild(toast);
    }
    toast.textContent = (isError ? '⚠ ' : '✓ ') + (msg || 'Saqlandi!');
    toast.style.background = isError ? '#3d1010' : '#0d2e1c';
    toast.style.color       = isError ? '#f87171' : '#5dd88a';
    toast.style.border      = isError ? '1px solid #6b2d2d' : '1px solid #1e5c38';
    toast.style.opacity     = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
  }

  // ─── Init ─────────────────────────────────────────
  function initModals() {
    ['debt-detail-modal','debt-edit-modal'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', e => {
        if (e.target === el) el.classList.remove('open');
      });
    });
    fillMeatSelect();
    const kgEl = document.getElementById('debt-kg');
    if (kgEl) kgEl.oninput = calcDebtSum;
  }

  return {
    renderAdminPage, initModals,
    saveAvail, saveAnnouncement, savePhone, saveLocation, saveDate,
    renderAdminPrices, updatePrice, deletePrice, addPrice, savePrices,
    addHistory, deleteHistory,
    renderVisitorStats, resetVisitors,
    renderDebts, addDebt, markDebtPaid, deleteDebt,
    openDebtDetail, closeDebtDetail,
    openDebtEdit, closeDebtEdit, saveDebtEdit,
    calcDebtSum, fillMeatSelect,
    setDebtSearch, setDebtDateFilter, toggleShowPaid,
    changePassword,
    renderInactiveDebtors, sendSmsToInactive, saveSmsText,
    // Telegram
    sendTelegramToInactive, openSingleTelegram, openSingleTelegramByJson,
    // WhatsApp
    sendWhatsAppToInactive, openSingleWhatsApp, openSingleWhatsAppByJson,
    // SMS
    sendSingleSms,
    // Clipboard helpers
    _copyOnTgClick, _recopyMsg
  };
})();