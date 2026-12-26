/**
 * Hotel Savoy — Admin Panel Logic
 * Talks to /api/admin/* serverless endpoints backed by Upstash Redis / Vercel Blob.
 * Gracefully loads default static menu data from window.SAVOY_MENU_* for seeding or offline export.
 */
(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    phoneDisplay: '9137611233',
    phoneHref: 'tel:+919137611233',
    whatsappNumber: '919137611233',
    mapsUrl: 'https://maps.app.goo.gl/FRXipdxEdGwyJ8um8',
    address: 'Mumbai Nashik Highway, Latifwadi, Kasara 421602 (near Kasara Ghat & Orange City), Maharashtra',
    hoursLabel: 'Open 24/7 (24 Hours)',
    roomNote: '',
    banner: {
      enabled: false,
      text: '',
      linkLabel: 'View Menu',
      link: '/menu',
      tone: 'gold'
    }
  };

  const state = {
    authenticated: false,
    adminPasswordConfigured: false,
    storage: {
      configured: false,
      mode: 'none',
      hasRedis: false,
      hasBlob: false,
      enquiriesConfigured: false,
      uploadConfigured: false
    },
    categories: [],
    items: [],
    menuSource: 'local',
    menuHasCloudData: false,
    menuUpdatedAt: null,
    dirtyMenu: false,
    settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    enquiries: [],
    enqFilter: 'all',
    orders: [],
    ordFilter: 'all',
    knownOrderIds: new Set(),
    ordersLoadedOnce: false,
    pollTimer: null,
    activeTab: 'overview'
  };

  /* ---------------- Helpers ---------------- */

  function $(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  function resolveAssetPreview(src) {
    if (!src) return '';
    if (/^https?:\/\//i.test(src) || src.startsWith('/')) return src;
    return '/' + src;
  }

  function formatPriceShort(price) {
    if (typeof price === 'number') return `₹${price}`;
    if (price && typeof price === 'object') {
      return Object.entries(price)
        .map(([k, v]) => `${k} ₹${v}`)
        .join(' · ');
    }
    return String(price || 'Counter Rate');
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return iso;
    }
  }

  let toastTimer = null;
  function toast(msg, isError = false) {
    const el = $('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', Boolean(isError));
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3600);
  }

  function cloneDefaultMenu() {
    const cats = Array.isArray(window.SAVOY_MENU_CATEGORIES)
      ? JSON.parse(JSON.stringify(window.SAVOY_MENU_CATEGORIES))
      : [];
    const items = Array.isArray(window.SAVOY_MENU_ITEMS)
      ? JSON.parse(JSON.stringify(window.SAVOY_MENU_ITEMS)).map((it) => ({
          ...it,
          available: it.available !== false
        }))
      : [];
    return { categories: cats, items };
  }

  async function apiFetch(url, options = {}) {
    const opts = {
      credentials: 'same-origin',
      headers: { ...(options.headers || {}) },
      ...options
    };
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof Blob) && !(opts.body instanceof File) && !(opts.body instanceof ArrayBuffer)) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, opts);
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function markMenuDirty(flag) {
    state.dirtyMenu = Boolean(flag);
    const pill = $('unsaved-pill');
    const saveBtn = $('save-menu-btn');
    if (pill) pill.hidden = !state.dirtyMenu;
    if (saveBtn) {
      saveBtn.hidden = !state.dirtyMenu && state.activeTab !== 'menu' && state.activeTab !== 'categories';
      saveBtn.textContent = state.dirtyMenu ? 'Save Menu Live *' : 'Save Menu Live';
    }
  }

  /* ---------------- Theme ---------------- */

  function applyTheme(dark) {
    document.body.classList.toggle('theme-dark', dark);
    try {
      localStorage.setItem('savoy-admin-theme', dark ? 'dark' : 'light');
    } catch (e) {}
  }

  function initTheme() {
    let dark = false;
    try {
      dark = localStorage.getItem('savoy-admin-theme') === 'dark';
    } catch (e) {}
    applyTheme(dark);
    ['theme-toggle-btn', 'login-theme-toggle'].forEach((id) => {
      const btn = $(id);
      if (btn) {
        btn.addEventListener('click', () => {
          applyTheme(!document.body.classList.contains('theme-dark'));
        });
      }
    });
  }

  /* ---------------- Boot & Auth ---------------- */

  async function boot() {
    initTheme();
    bindEvents();

    try {
      const session = await apiFetch('/api/admin/session');
      state.authenticated = Boolean(session.authenticated);
      state.adminPasswordConfigured = Boolean(session.adminPasswordConfigured);
      state.storage = session.storage || state.storage;
    } catch (err) {
      // Likely running locally without serverless backend
      state.authenticated = false;
      state.adminPasswordConfigured = false;
    }

    $('auth-loading').hidden = true;

    if (state.authenticated) {
      showApp();
      await loadAllData();
      startOrdersPolling();
    } else {
      showLogin();
    }
  }

  function showLogin() {
    $('admin-app').hidden = true;
    $('login-view').hidden = false;
    $('login-setup-alert').hidden = state.adminPasswordConfigured;
    $('login-error').hidden = true;
  }

  function showApp() {
    $('login-view').hidden = true;
    $('admin-app').hidden = false;
    renderStorageBanner();
    renderStatusLists();
  }

  async function handleLogin(e) {
    e.preventDefault();
    const pwd = $('admin-password').value || '';
    const errEl = $('login-error');
    const submitBtn = $('login-submit');
    errEl.hidden = true;

    if (!pwd) {
      errEl.textContent = 'Please enter your admin password.';
      errEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying…';
    try {
      const res = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: { password: pwd }
      });
      state.authenticated = true;
      state.storage = res.storage || state.storage;
      $('admin-password').value = '';
      showApp();
      await loadAllData();
      startOrdersPolling();
      toast('Welcome back to Hotel Savoy Admin!');
    } catch (err) {
      errEl.textContent = err.message || 'Login failed.';
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Unlock Admin Panel';
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {}
    state.authenticated = false;
    stopOrdersPolling();
    markMenuDirty(false);
    showLogin();
    toast('Logged out safely.');
  }

  /* ---------------- Data Loading ---------------- */

  async function loadAllData() {
    await Promise.all([loadMenu(), loadSettings(), loadEnquiries(), loadOrders()]);
    renderAll();
  }

  function playOrderChime() {
    const toggle = $('ord-sound-toggle');
    if (toggle && !toggle.checked) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
  }

  async function loadOrders(silentPoll = false) {
    try {
      const res = await apiFetch('/api/admin/orders');
      if (res.storage) state.storage = res.storage;
      const incoming = Array.isArray(res.items) ? res.items : [];

      if (state.ordersLoadedOnce && silentPoll) {
        const fresh = incoming.filter((o) => !state.knownOrderIds.has(o.id) && o.status === 'new');
        if (fresh.length > 0) {
          playOrderChime();
          toast(`New Order Received: ${fresh[0].dishName} (${fresh[0].orderCode})!`);
        }
      }

      state.orders = incoming;
      state.knownOrderIds = new Set(incoming.map((o) => o.id));
      state.ordersLoadedOnce = true;

      if (silentPoll) {
        renderOrders();
        renderOverview();
        updateSidebarBadges();
      }
    } catch (e) {
      if (!silentPoll) state.orders = [];
    }
  }

  function startOrdersPolling() {
    stopOrdersPolling();
    state.pollTimer = setInterval(() => {
      if (state.authenticated && !document.hidden) {
        loadOrders(true);
      }
    }, 20000);
  }

  function stopOrdersPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function loadMenu() {
    try {
      const res = await apiFetch('/api/admin/menu');
      if (res.storage) state.storage = res.storage;
      state.menuHasCloudData = Boolean(res.hasData);
      state.menuUpdatedAt = res.updatedAt || null;
      state.menuSource = res.hasData ? (res.source || 'cloud') : 'default-local';

      if (res.hasData) {
        state.categories = res.categories || [];
        state.items = (res.items || []).map((it) => ({ ...it, available: it.available !== false }));
      } else {
        const def = cloneDefaultMenu();
        state.categories = def.categories;
        state.items = def.items;
      }
      markMenuDirty(false);
    } catch (err) {
      if (err.status === 401) {
        showLogin();
        return;
      }
      const def = cloneDefaultMenu();
      state.categories = def.categories;
      state.items = def.items;
      toast('Loaded local default menu (cloud unavailable).', true);
    }
  }

  async function loadSettings() {
    try {
      const res = await apiFetch('/api/admin/settings');
      if (res.storage) state.storage = res.storage;
      if (res.settings) {
        state.settings = {
          ...DEFAULT_SETTINGS,
          ...res.settings,
          banner: { ...DEFAULT_SETTINGS.banner, ...(res.settings.banner || {}) }
        };
      }
    } catch (e) {}
    populateSettingsForm();
  }

  async function loadEnquiries() {
    try {
      const res = await apiFetch('/api/admin/enquiries');
      if (res.storage) state.storage = res.storage;
      state.enquiries = Array.isArray(res.items) ? res.items : [];
    } catch (e) {
      state.enquiries = [];
    }
  }

  /* ---------------- Save Menu Live ---------------- */

  async function saveMenuLive() {
    if (!state.storage.configured) {
      toast('Storage not connected yet. Connect Upstash Redis or Vercel Blob in Vercel Dashboard — or use "Download JS" in Backup.', true);
      return;
    }
    const saveBtn = $('save-menu-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const res = await apiFetch('/api/admin/menu', {
        method: 'PUT',
        body: {
          categories: state.categories,
          items: state.items
        }
      });
      state.menuHasCloudData = true;
      state.menuUpdatedAt = res.updatedAt || new Date().toISOString();
      state.menuSource = res.source || 'cloud';
      markMenuDirty(false);
      renderAll();
      toast(`Menu saved live (${res.itemCount} dishes across ${res.categoryCount} categories)!`);
    } catch (err) {
      toast(err.message || 'Could not save menu.', true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = state.dirtyMenu ? 'Save Menu Live *' : 'Save Menu Live';
    }
  }

  /* ---------------- Tabs & Mobile Sidebar ---------------- */

  const TAB_META = {
    overview: ['Overview', 'Hotel Savoy · Live Cloud Management'],
    orders: ['Live Orders', 'Incoming orders from Hotel Savoy Menu Card'],
    menu: ['Menu Dishes', 'Add, edit, price, and toggle dish stock'],
    categories: ['Categories', 'Reorder, add, or edit menu sections'],
    enquiries: ['Customer Enquiries', 'Contact & booking requests from website'],
    settings: ['Settings & Banner', 'Phone, WhatsApp, Maps & announcement bar'],
    backup: ['Backup & Setup', 'Vercel Storage status, JSON backup & JS export']
  };

  function switchTab(tab) {
    if (!TAB_META[tab]) tab = 'overview';
    state.activeTab = tab;

    document.querySelectorAll('.adm-nav-item').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.adm-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${tab}`);
    });

    $('page-title').textContent = TAB_META[tab][0];
    $('page-subtitle').textContent = TAB_META[tab][1];
    markMenuDirty(state.dirtyMenu);

    // Close mobile sidebar
    $('sidebar').classList.remove('is-open');
    $('sidebar-backdrop').hidden = true;
  }

  /* ---------------- Rendering ---------------- */

  function renderAll() {
    renderStorageBanner();
    renderStatusLists();
    renderOverview();
    renderOrders();
    renderCategoryFilterOptions();
    renderDishesTable();
    renderCategoriesGrid();
    renderEnquiries();
    updateSidebarBadges();
  }

  function updateSidebarBadges() {
    $('badge-dishes').textContent = String(state.items.length);
    $('badge-cats').textContent = String(state.categories.length);
    const newOrdCount = state.orders.filter((o) => o.status === 'new').length;
    const ordBadge = $('badge-orders');
    if (ordBadge) ordBadge.textContent = String(newOrdCount);
    const newCount = state.enquiries.filter((e) => e.status === 'new').length;
    $('badge-enquiries').textContent = String(newCount);
  }

  function renderStorageBanner() {
    const banner = $('storage-banner');
    if (!banner) return;
    if (!state.storage.configured) {
      banner.hidden = false;
      banner.innerHTML = `
        <span><strong>Preview Mode:</strong> Upstash Redis or Vercel Blob is not connected yet. You can edit dishes &amp; download <code>menu-data.js</code> now, or connect storage in Vercel for instant live saving.</span>
        <button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-goto-inline="backup">Setup Guide</button>
      `;
      const btn = banner.querySelector('[data-goto-inline]');
      if (btn) btn.addEventListener('click', () => switchTab('backup'));
    } else if (!state.menuHasCloudData) {
      banner.hidden = false;
      banner.innerHTML = `
        <span><strong>Cloud Connected!</strong> Click <em>Import Default Menu</em> to publish the current ${state.items.length} dishes to cloud storage so you can manage them live.</span>
        <button type="button" class="adm-btn adm-btn--primary adm-btn--xs" id="banner-seed-btn">Publish Default Menu</button>
      `;
      const btn = $('banner-seed-btn');
      if (btn) btn.addEventListener('click', saveMenuLive);
    } else {
      banner.hidden = true;
    }
  }

  function statusRow(label, ok, okText, failText) {
    const cls = ok ? 'adm-status-pill--ok' : 'adm-status-pill--warn';
    return `
      <li class="adm-status-item">
        <span>${escapeHtml(label)}</span>
        <span class="adm-status-pill ${cls}">${escapeHtml(ok ? okText : failText)}</span>
      </li>
    `;
  }

  function renderStatusLists() {
    const s = state.storage;
    const html = [
      statusRow('Admin Password (ADMIN_PASSWORD)', state.adminPasswordConfigured, 'Configured', 'Missing'),
      statusRow('Upstash Redis (Menu + Enquiries)', s.hasRedis, 'Connected', 'Not connected'),
      statusRow('Vercel Blob (Photo Uploads)', s.hasBlob, 'Connected', 'Not connected'),
      statusRow('Cloud Menu Data', state.menuHasCloudData, `Live (${state.menuSource})`, 'Using default')
    ].join('');

    ['overview-status-list', 'backup-status-list'].forEach((id) => {
      const el = $(id);
      if (el) el.innerHTML = html;
    });

    const seedBox = $('overview-seed-box');
    if (seedBox) {
      seedBox.hidden = !(s.configured && !state.menuHasCloudData);
    }

    const uploadHint = $('upload-hint');
    const uploadLabel = $('upload-photo-label');
    if (uploadHint && uploadLabel) {
      if (s.uploadConfigured) {
        uploadHint.textContent = 'Upload JPG/PNG/WebP/AVIF (max 4 MB) directly to Vercel Blob, or paste a URL.';
        uploadLabel.style.opacity = '1';
      } else {
        uploadHint.textContent = 'Paste an image URL/path. Connect Vercel Blob in Vercel Dashboard to enable direct upload.';
        uploadLabel.style.opacity = '0.7';
      }
    }
  }

  function renderOverview() {
    const total = state.items.length;
    const vegCount = state.items.filter((i) => i.veg).length;
    const nonVegCount = total - vegCount;
    const oosCount = state.items.filter((i) => i.available === false).length;
    const specialCount = state.items.filter((i) => i.special).length;
    const newEnq = state.enquiries.filter((e) => e.status === 'new').length;
    const newOrd = state.orders.filter((o) => o.status === 'new').length;
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayOrders = state.orders.filter((o) => String(o.createdAt || '').slice(0, 10) === todayKey && o.status !== 'cancelled');
    const todayRev = todayOrders.reduce((sum, o) => sum + (typeof o.totalPrice === 'number' ? o.totalPrice : 0), 0);

    $('kpi-orders-new').textContent = String(newOrd);
    $('kpi-orders-meta').textContent = `Today: ₹${todayRev} (${todayOrders.length} orders)`;
    $('kpi-total').textContent = String(total);
    $('kpi-cats-meta').textContent = `${state.categories.length} categories`;
    $('kpi-diet').textContent = `${vegCount} / ${nonVegCount}`;
    $('kpi-oos').textContent = String(oosCount);
    $('kpi-special-meta').textContent = `${specialCount} chef specials`;
    $('kpi-enquiries').textContent = String(newEnq);
    $('kpi-enq-meta').textContent = `Total ${state.enquiries.length} received`;

    const miniOrd = $('overview-orders');
    if (miniOrd) {
      if (!state.storage.hasRedis) {
        miniOrd.innerHTML = `<p class="adm-muted">Connect <strong>Upstash Redis</strong> in Vercel to receive live menu orders here.</p>`;
      } else if (!state.orders.length) {
        miniOrd.innerHTML = `<p class="adm-muted">No orders received yet. When a guest clicks <strong>Order</strong> on the Menu page, it will appear here instantly!</p>`;
      } else {
        miniOrd.innerHTML = state.orders.slice(0, 4).map((o) => `
          <div class="adm-mini-item">
            <div>
              <strong>${escapeHtml(o.orderCode)} · ${escapeHtml(o.qty)}× ${escapeHtml(o.dishName)}${o.variant ? ` (${escapeHtml(o.variant)})` : ''}</strong>
              <div class="adm-dish-sub">${escapeHtml(o.customerName)} · ${escapeHtml(o.customerPhone)} · ${o.totalPrice !== null ? `₹${o.totalPrice}` : escapeHtml(o.priceLabel || 'MRP')}</div>
            </div>
            <span class="adm-status-pill ${o.status === 'new' ? 'adm-status-pill--warn' : o.status === 'completed' || o.status === 'ready' ? 'adm-status-pill--ok' : o.status === 'cancelled' ? 'adm-status-pill--err' : 'adm-status-pill--teal'}">${escapeHtml(o.status)}</span>
          </div>
        `).join('');
      }
    }

    const mini = $('overview-enquiries');
    if (!state.storage.enquiriesConfigured) {
      mini.innerHTML = `<p class="adm-muted">Connect <strong>Upstash Redis</strong> in Vercel Dashboard to collect and manage private customer enquiries here.</p>`;
    } else if (!state.enquiries.length) {
      mini.innerHTML = `<p class="adm-muted">No enquiries received yet. Website contact form submissions will appear here automatically.</p>`;
    } else {
      mini.innerHTML = state.enquiries.slice(0, 4).map((enq) => `
        <div class="adm-mini-item">
          <div>
            <strong>${escapeHtml(enq.name)}</strong>
            <span class="adm-muted"> · ${escapeHtml(enq.phone)}</span>
            <div class="adm-dish-sub">${escapeHtml((enq.message || '').slice(0, 90))}${enq.message && enq.message.length > 90 ? '…' : ''}</div>
          </div>
          <span class="adm-status-pill ${enq.status === 'new' ? 'adm-status-pill--warn' : enq.status === 'completed' ? 'adm-status-pill--ok' : 'adm-status-pill--teal'}">${escapeHtml(enq.status)}</span>
        </div>
      `).join('');
    }
  }

  function renderCategoryFilterOptions() {
    const filterSel = $('filter-category');
    const dishSel = $('dish-category');
    const currentFilter = filterSel.value || 'all';
    const currentDishCat = dishSel.value;

    const opts = state.categories
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)}</option>`)
      .join('');

    filterSel.innerHTML = `<option value="all">All Categories</option>${opts}`;
    filterSel.value = state.categories.some((c) => c.id === currentFilter) ? currentFilter : 'all';

    dishSel.innerHTML = opts;
    if (currentDishCat && state.categories.some((c) => c.id === currentDishCat)) {
      dishSel.value = currentDishCat;
    }
  }

  function renderDishesTable() {
    const query = ($('dish-search').value || '').trim().toLowerCase();
    const catFilter = $('filter-category').value || 'all';
    const dietFilter = $('filter-diet').value || 'all';
    const availFilter = $('filter-avail').value || 'all';

    const catMap = new Map(state.categories.map((c) => [c.id, c.title]));

    const rows = state.items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        if (catFilter !== 'all' && item.category !== catFilter) return false;
        if (dietFilter === 'veg' && !item.veg) return false;
        if (dietFilter === 'non-veg' && item.veg) return false;
        if (availFilter === 'in' && item.available === false) return false;
        if (availFilter === 'out' && item.available !== false) return false;
        if (availFilter === 'special' && !item.special) return false;
        if (query) {
          const hay = `${item.name} ${item.subGroup || ''} ${catMap.get(item.category) || item.category}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

    $('dish-count-label').textContent = `Showing ${rows.length} of ${state.items.length} dishes`;
    $('menu-last-saved').textContent = state.menuUpdatedAt
      ? `Last saved: ${formatDate(state.menuUpdatedAt)}`
      : (state.menuHasCloudData ? '' : 'Not published to cloud yet');

    const tbody = $('dishes-tbody');
    const empty = $('dishes-empty');

    if (!rows.length) {
      tbody.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    tbody.innerHTML = rows.map(({ item, index }) => {
      const dotCls = item.veg ? 'adm-dot--veg' : 'adm-dot--nonveg';
      const inStock = item.available !== false;
      const thumb = item.photo
        ? `<img src="${escapeHtml(resolveAssetPreview(item.photo))}" alt="" class="adm-dish-thumb" loading="lazy" />`
        : `<span class="adm-dish-thumb adm-dish-thumb--empty"><span class="adm-dot ${dotCls}"></span></span>`;

      return `
        <tr class="${inStock ? '' : 'is-oos'}">
          <td>
            <div class="adm-dish-cell">
              ${thumb}
              <div>
                <div class="adm-dish-name">
                  <span class="adm-dot ${dotCls}" title="${item.veg ? 'Veg' : 'Non-Veg'}"></span>
                  <span>${escapeHtml(item.name)}</span>
                </div>
                ${item.subGroup ? `<div class="adm-dish-sub">${escapeHtml(item.subGroup)}</div>` : ''}
              </div>
            </div>
          </td>
          <td>${escapeHtml(catMap.get(item.category) || item.category)}</td>
          <td><strong>${escapeHtml(formatPriceShort(item.price))}</strong></td>
          <td>
            <button type="button" class="adm-toggle-btn ${item.special ? 'is-star' : ''}" data-toggle-special="${index}">
              ${item.special ? '★ Special' : '☆ Normal'}
            </button>
          </td>
          <td>
            <button type="button" class="adm-toggle-btn ${inStock ? 'is-on' : 'is-out'}" data-toggle-stock="${index}">
              ${inStock ? 'In Stock' : 'Out of Stock'}
            </button>
          </td>
          <td class="adm-right">
            <div class="adm-row-actions">
              <button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-edit-dish="${index}">Edit</button>
              <button type="button" class="adm-btn adm-btn--danger adm-btn--xs" data-delete-dish="${index}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderCategoriesGrid() {
    const grid = $('categories-grid');
    if (!state.categories.length) {
      grid.innerHTML = `<div class="adm-card"><p class="adm-muted">No categories yet. Click <strong>+ Add Category</strong> to start.</p></div>`;
      return;
    }

    const counts = new Map();
    state.items.forEach((it) => counts.set(it.category, (counts.get(it.category) || 0) + 1));

    grid.innerHTML = state.categories.map((cat, idx) => {
      const dotCls = cat.diet === 'veg' ? 'adm-dot--veg' : cat.diet === 'non-veg' ? 'adm-dot--nonveg' : 'adm-dot--mixed';
      const count = counts.get(cat.id) || 0;
      return `
        <article class="adm-cat-card">
          <div class="adm-cat-head">
            <div>
              <h3 class="adm-cat-title"><span class="adm-dot ${dotCls}"></span> ${escapeHtml(cat.title)}</h3>
              <span class="adm-dish-sub"><code>${escapeHtml(cat.id)}</code> · ${escapeHtml(cat.badge || 'Menu section')}</span>
            </div>
            <span class="adm-status-pill adm-status-pill--teal">${count} ${count === 1 ? 'dish' : 'dishes'}</span>
          </div>
          <p class="adm-cat-desc">${escapeHtml(cat.description || 'No description.')}</p>
          <div class="adm-cat-foot">
            <div class="adm-row-actions">
              <button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-move-cat="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
              <button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-move-cat="${idx}" data-dir="1" ${idx === state.categories.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
            </div>
            <div class="adm-row-actions">
              <button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-edit-cat="${idx}">Edit</button>
              <button type="button" class="adm-btn adm-btn--danger adm-btn--xs" data-delete-cat="${idx}">Delete</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderOrders() {
    const container = $('orders-container');
    if (!container) return;

    const todayKey = new Date().toISOString().slice(0, 10);
    const countNew = state.orders.filter((o) => o.status === 'new').length;
    const countPrep = state.orders.filter((o) => o.status === 'preparing').length;
    const countReady = state.orders.filter((o) => o.status === 'ready').length;
    const todayOrders = state.orders.filter((o) => String(o.createdAt || '').slice(0, 10) === todayKey && o.status !== 'cancelled');
    const todayRev = todayOrders.reduce((sum, o) => sum + (typeof o.totalPrice === 'number' ? o.totalPrice : 0), 0);

    $('ord-stat-new').textContent = String(countNew);
    $('ord-stat-preparing').textContent = String(countPrep);
    $('ord-stat-ready').textContent = String(countReady);
    $('ord-stat-today-count').textContent = String(todayOrders.length);
    $('ord-stat-today-rev').textContent = `₹${todayRev}`;

    if (!state.storage.hasRedis) {
      container.innerHTML = `<div class="adm-card"><p class="adm-muted">Connect <strong>Upstash Redis</strong> in Vercel Dashboard to receive and manage live menu orders privately.</p></div>`;
      return;
    }

    const filtered = state.orders.filter((o) => state.ordFilter === 'all' || o.status === state.ordFilter);
    if (!filtered.length) {
      container.innerHTML = `<div class="adm-card adm-empty"><p>No ${state.ordFilter === 'all' ? '' : state.ordFilter + ' '}orders yet.</p></div>`;
      return;
    }

    container.innerHTML = filtered.map((o) => {
      const cleanPhone = String(o.customerPhone || '').replace(/\D/g, '');
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const statusText = o.status === 'ready'
        ? 'is READY for pickup / serving!'
        : o.status === 'preparing'
          ? 'is now being prepared in our kitchen!'
          : o.status === 'completed'
            ? 'is completed. Thank you for ordering from Hotel Savoy!'
            : 'has been received!';
      const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${o.customerName}, your Hotel Savoy order ${o.orderCode} (${o.qty}× ${o.dishName}) ${statusText}`)}`;
      const pillCls = o.status === 'new'
        ? 'adm-status-pill--warn'
        : (o.status === 'completed' || o.status === 'ready')
          ? 'adm-status-pill--ok'
          : o.status === 'cancelled'
            ? 'adm-status-pill--err'
            : 'adm-status-pill--teal';
      const typeLabel = o.orderType === 'dine-in'
        ? `Dine-In${o.tableNumber ? ` · ${o.tableNumber}` : ''}`
        : 'Take-Away';

      return `
        <article class="adm-ord-card is-${escapeHtml(o.status)}">
          <div class="adm-enq-head">
            <div>
              <strong>${escapeHtml(o.orderCode)}</strong>
              <span class="adm-muted"> · ${escapeHtml(formatDate(o.createdAt))}</span>
            </div>
            <span class="adm-status-pill ${pillCls}">${escapeHtml(o.status.toUpperCase())}</span>
          </div>
          <div class="adm-ord-dish-box">
            <div class="adm-ord-dish-title">
              <span class="adm-dot ${o.veg ? 'adm-dot--veg' : 'adm-dot--nonveg'}"></span>
              <span>${escapeHtml(o.qty)}× ${escapeHtml(o.dishName)}${o.variant ? ` (${escapeHtml(o.variant)})` : ''}</span>
            </div>
            <span class="adm-ord-price">${o.totalPrice !== null ? `₹${o.totalPrice}` : escapeHtml(o.priceLabel || 'MRP')}</span>
          </div>
          <div class="adm-ord-meta-row">
            <span><strong>Customer:</strong> ${escapeHtml(o.customerName)}</span>
            <span><strong>Phone:</strong> ${escapeHtml(o.customerPhone)}</span>
            <span><strong>Type:</strong> ${escapeHtml(typeLabel)}</span>
          </div>
          ${o.note ? `<p class="adm-ord-note"><strong>Note:</strong> ${escapeHtml(o.note)}</p>` : ''}
          <div class="adm-enq-actions">
            ${cleanPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" class="adm-btn adm-btn--outline adm-btn--xs">Call</a>` : ''}
            ${waPhone ? `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="adm-btn adm-btn--wa adm-btn--xs">WhatsApp Update</a>` : ''}
            <select data-ord-status-select="${escapeHtml(o.id)}" aria-label="Update order status">
              <option value="new" ${o.status === 'new' ? 'selected' : ''}>New</option>
              <option value="preparing" ${o.status === 'preparing' ? 'selected' : ''}>Preparing</option>
              <option value="ready" ${o.status === 'ready' ? 'selected' : ''}>Ready</option>
              <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Completed</option>
              <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--xs" data-delete-ord="${escapeHtml(o.id)}" style="margin-left:auto;">Delete</button>
          </div>
        </article>
      `;
    }).join('');
  }

  async function updateOrderStatus(id, status) {
    try {
      const res = await apiFetch('/api/admin/orders', {
        method: 'PATCH',
        body: { id, status }
      });
      state.orders = state.orders.map((it) => (it.id === id ? res.item : it));
      renderOrders();
      renderOverview();
      updateSidebarBadges();
      toast(`Order marked as ${status}.`);
    } catch (err) {
      toast(err.message || 'Could not update order.', true);
    }
  }

  async function deleteOrder(id) {
    if (!confirm('Delete this order permanently?')) return;
    try {
      await apiFetch('/api/admin/orders', {
        method: 'DELETE',
        body: { id }
      });
      state.orders = state.orders.filter((it) => it.id !== id);
      state.knownOrderIds.delete(id);
      renderOrders();
      renderOverview();
      updateSidebarBadges();
      toast('Order deleted.');
    } catch (err) {
      toast(err.message || 'Could not delete order.', true);
    }
  }

  function renderEnquiries() {
    const container = $('enquiries-container');
    if (!state.storage.enquiriesConfigured) {
      container.innerHTML = `
        <div class="adm-card">
          <h3 style="margin-top:0;">Private Storage Required for Enquiries</h3>
          <p class="adm-muted">Customer enquiries contain guest names and phone numbers. Connect <strong>Upstash Redis</strong> in Vercel Dashboard (Storage → Upstash Redis) so enquiries are stored privately and appear here automatically.</p>
          <p class="adm-muted" style="margin-bottom:0;">In the meantime, your Contact page still sends enquiries directly to WhatsApp without interruption.</p>
        </div>
      `;
      return;
    }

    const filtered = state.enquiries.filter((e) => state.enqFilter === 'all' || e.status === state.enqFilter);
    if (!filtered.length) {
      container.innerHTML = `<div class="adm-card adm-empty"><p>No ${state.enqFilter === 'all' ? '' : state.enqFilter + ' '}enquiries found.</p></div>`;
      return;
    }

    container.innerHTML = filtered.map((enq) => {
      const cleanPhone = String(enq.phone || '').replace(/\D/g, '');
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${enq.name}, thank you for contacting Hotel Savoy! Regarding your enquiry:`)}`;
      const pillCls = enq.status === 'new' ? 'adm-status-pill--warn' : enq.status === 'completed' ? 'adm-status-pill--ok' : 'adm-status-pill--teal';

      return `
        <article class="adm-enq-card">
          <div class="adm-enq-head">
            <div>
              <strong>${escapeHtml(enq.name)}</strong>
              <span class="adm-muted"> · ${escapeHtml(enq.phone)}</span>
              <div class="adm-dish-sub">${escapeHtml(formatDate(enq.createdAt))} · ${escapeHtml(enq.source || 'contact-page')}</div>
            </div>
            <span class="adm-status-pill ${pillCls}">${escapeHtml(enq.status.toUpperCase())}</span>
          </div>
          <div class="adm-enq-msg">${escapeHtml(enq.message)}</div>
          <div class="adm-enq-actions">
            ${cleanPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" class="adm-btn adm-btn--outline adm-btn--xs">Call Guest</a>` : ''}
            ${waPhone ? `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="adm-btn adm-btn--wa adm-btn--xs">Reply on WhatsApp</a>` : ''}
            <select data-enq-status-select="${escapeHtml(enq.id)}" aria-label="Update enquiry status">
              <option value="new" ${enq.status === 'new' ? 'selected' : ''}>New</option>
              <option value="contacted" ${enq.status === 'contacted' ? 'selected' : ''}>Contacted</option>
              <option value="completed" ${enq.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--xs" data-delete-enq="${escapeHtml(enq.id)}" style="margin-left:auto;">Delete</button>
          </div>
        </article>
      `;
    }).join('');
  }

  /* ---------------- Dish Modal ---------------- */

  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  }

  function syncPriceFields() {
    const type = $('dish-price-type').value;
    $('price-single-wrap').hidden = type !== 'single';
    $('price-hf-wrap').hidden = type !== 'hf';
    $('price-pb-wrap').hidden = type !== 'pb';
    $('price-b-wrap').hidden = type !== 'b';
    $('price-text-wrap').hidden = type !== 'text';
  }

  function syncPhotoPreview() {
    const val = ($('dish-photo').value || '').trim();
    const wrap = $('dish-photo-preview-wrap');
    const img = $('dish-photo-preview');
    if (val) {
      img.src = resolveAssetPreview(val);
      wrap.hidden = false;
    } else {
      wrap.hidden = true;
    }
  }

  function openDishModal(index = -1) {
    renderCategoryFilterOptions();
    $('dish-index').value = String(index);
    $('dish-modal-title').textContent = index >= 0 ? 'Edit Dish' : 'Add New Dish';

    // Clear numeric inputs
    ['dish-price-single', 'dish-price-h', 'dish-price-f', 'dish-price-p', 'dish-price-b', 'dish-price-bo', 'dish-price-text'].forEach((id) => {
      $(id).value = '';
    });

    if (index >= 0 && state.items[index]) {
      const it = state.items[index];
      $('dish-name').value = it.name || '';
      $('dish-category').value = it.category || (state.categories[0] && state.categories[0].id) || '';
      $('dish-subgroup').value = it.subGroup || '';
      document.querySelector(`input[name="dish-veg"][value="${it.veg ? 'true' : 'false'}"]`).checked = true;
      $('dish-special').checked = Boolean(it.special);
      $('dish-available').checked = it.available !== false;
      $('dish-photo').value = it.photo || '';

      if (typeof it.price === 'number') {
        $('dish-price-type').value = 'single';
        $('dish-price-single').value = String(it.price);
      } else if (it.price && typeof it.price === 'object') {
        if (it.price.H !== undefined || it.price.F !== undefined) {
          $('dish-price-type').value = 'hf';
          $('dish-price-h').value = it.price.H !== undefined ? String(it.price.H) : '';
          $('dish-price-f').value = it.price.F !== undefined ? String(it.price.F) : '';
        } else if (it.price.P !== undefined) {
          $('dish-price-type').value = 'pb';
          $('dish-price-p').value = String(it.price.P);
          $('dish-price-b').value = it.price.B !== undefined ? String(it.price.B) : '';
        } else if (it.price.B !== undefined) {
          $('dish-price-type').value = 'b';
          $('dish-price-bo').value = String(it.price.B);
        } else {
          $('dish-price-type').value = 'text';
          $('dish-price-text').value = JSON.stringify(it.price);
        }
      } else {
        $('dish-price-type').value = 'text';
        $('dish-price-text').value = String(it.price || 'MRP / At Counter');
      }
    } else {
      $('dish-name').value = '';
      $('dish-subgroup').value = '';
      if (state.categories[0]) $('dish-category').value = state.categories[0].id;
      document.querySelector('input[name="dish-veg"][value="true"]').checked = true;
      $('dish-special').checked = false;
      $('dish-available').checked = true;
      $('dish-price-type').value = 'single';
      $('dish-photo').value = '';
    }

    syncPriceFields();
    syncPhotoPreview();
    openModal('dish-modal');
    setTimeout(() => $('dish-name').focus(), 40);
  }

  function readPriceFromModal() {
    const type = $('dish-price-type').value;
    if (type === 'single') {
      return Number($('dish-price-single').value || 0);
    }
    if (type === 'hf') {
      const out = {};
      if ($('dish-price-h').value !== '') out.H = Number($('dish-price-h').value);
      if ($('dish-price-f').value !== '') out.F = Number($('dish-price-f').value);
      return Object.keys(out).length ? out : 0;
    }
    if (type === 'pb') {
      const out = {};
      if ($('dish-price-p').value !== '') out.P = Number($('dish-price-p').value);
      if ($('dish-price-b').value !== '') out.B = Number($('dish-price-b').value);
      return Object.keys(out).length ? out : 0;
    }
    if (type === 'b') {
      return { B: Number($('dish-price-bo').value || 0) };
    }
    return ($('dish-price-text').value || '').trim() || 'MRP / At Counter';
  }

  function handleDishSubmit(e) {
    e.preventDefault();
    const index = Number($('dish-index').value);
    const name = ($('dish-name').value || '').trim();
    const category = $('dish-category').value;
    if (!name || !category) {
      toast('Dish name and category are required.', true);
      return;
    }

    const veg = document.querySelector('input[name="dish-veg"]:checked').value === 'true';
    const subGroup = ($('dish-subgroup').value || '').trim();
    const photo = ($('dish-photo').value || '').trim();

    const item = {
      name,
      category,
      veg,
      price: readPriceFromModal(),
      available: $('dish-available').checked
    };
    if ($('dish-special').checked) item.special = true;
    if (subGroup) item.subGroup = subGroup;
    if (photo) item.photo = photo;

    if (index >= 0 && state.items[index]) {
      state.items[index] = item;
      toast(`Updated "${name}". Remember to click Save Menu Live.`);
    } else {
      state.items.unshift(item);
      toast(`Added "${name}". Remember to click Save Menu Live.`);
    }

    markMenuDirty(true);
    closeModal('dish-modal');
    renderAll();
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!state.storage.uploadConfigured) {
      toast('Connect Vercel Blob in Vercel Dashboard to upload photos directly.', true);
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast('Image must be 4 MB or smaller.', true);
      return;
    }

    toast('Uploading photo to Vercel Blob…');
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': file.type || 'image/jpeg',
          'x-file-name': file.name || 'dish.jpg'
        },
        body: file
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error((data && data.error) || 'Upload failed.');
      }
      $('dish-photo').value = data.url;
      syncPhotoPreview();
      toast('Photo uploaded! Click Save Dish to apply.');
    } catch (err) {
      toast(err.message || 'Upload failed.', true);
    }
  }

  /* ---------------- Category Modal ---------------- */

  function openCatModal(index = -1) {
    $('cat-index').value = String(index);
    $('cat-modal-title').textContent = index >= 0 ? 'Edit Category' : 'Add Category';
    if (index >= 0 && state.categories[index]) {
      const c = state.categories[index];
      $('cat-title').value = c.title || '';
      $('cat-id').value = c.id || '';
      $('cat-id').disabled = true; // preserve references
      $('cat-diet').value = c.diet || 'mixed';
      $('cat-badge').value = c.badge || '';
      $('cat-desc').value = c.description || '';
    } else {
      $('cat-title').value = '';
      $('cat-id').value = '';
      $('cat-id').disabled = false;
      $('cat-diet').value = 'veg';
      $('cat-badge').value = '';
      $('cat-desc').value = '';
    }
    openModal('cat-modal');
    setTimeout(() => $('cat-title').focus(), 40);
  }

  function handleCatSubmit(e) {
    e.preventDefault();
    const index = Number($('cat-index').value);
    const title = ($('cat-title').value || '').trim();
    const id = slugify($('cat-id').value || title);
    if (!title || !id) {
      toast('Category title and ID are required.', true);
      return;
    }

    const catObj = {
      id,
      title,
      badge: ($('cat-badge').value || '').trim(),
      diet: $('cat-diet').value,
      description: ($('cat-desc').value || '').trim()
    };

    if (index >= 0 && state.categories[index]) {
      state.categories[index] = catObj;
      toast(`Updated category "${title}".`);
    } else {
      if (state.categories.some((c) => c.id === id)) {
        toast(`Category ID "${id}" already exists.`, true);
        return;
      }
      state.categories.push(catObj);
      toast(`Added category "${title}".`);
    }

    markMenuDirty(true);
    closeModal('cat-modal');
    renderAll();
  }

  /* ---------------- Settings ---------------- */

  function populateSettingsForm() {
    const s = state.settings;
    $('set-phone-display').value = s.phoneDisplay || '';
    $('set-whatsapp').value = s.whatsappNumber || '';
    $('set-maps-url').value = s.mapsUrl || '';
    $('set-hours').value = s.hoursLabel || '';
    $('set-address').value = s.address || '';
    $('set-room-note').value = s.roomNote || '';

    const b = s.banner || DEFAULT_SETTINGS.banner;
    $('set-banner-enabled').checked = Boolean(b.enabled);
    $('set-banner-text').value = b.text || '';
    $('set-banner-link-label').value = b.linkLabel || '';
    $('set-banner-link').value = b.link || '';
    $('set-banner-tone').value = b.tone || 'gold';
    updateBannerPreview();
  }

  function updateBannerPreview() {
    const preview = $('banner-preview');
    const text = ($('set-banner-text').value || '').trim() || 'Weekend Special: Live Tandoori Platter & Fresh Chai 24/7!';
    const linkLabel = ($('set-banner-link-label').value || '').trim();
    const tone = $('set-banner-tone').value || 'gold';
    preview.className = `adm-banner-preview is-${tone}`;
    preview.innerHTML = `<span>${escapeHtml(text)}</span>${linkLabel ? `<span class="adm-banner-preview-btn">${escapeHtml(linkLabel)}</span>` : ''}`;
  }

  async function handleSettingsSubmit(e) {
    e.preventDefault();
    if (!state.storage.configured) {
      toast('Connect Upstash Redis or Vercel Blob in Vercel Dashboard to save live settings.', true);
      return;
    }
    const payload = {
      phoneDisplay: $('set-phone-display').value.trim(),
      whatsappNumber: $('set-whatsapp').value.trim(),
      mapsUrl: $('set-maps-url').value.trim(),
      hoursLabel: $('set-hours').value.trim(),
      address: $('set-address').value.trim(),
      roomNote: $('set-room-note').value.trim(),
      banner: {
        enabled: $('set-banner-enabled').checked,
        text: $('set-banner-text').value.trim(),
        linkLabel: $('set-banner-link-label').value.trim(),
        link: $('set-banner-link').value.trim(),
        tone: $('set-banner-tone').value
      }
    };

    const btn = $('save-settings-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: payload
      });
      state.settings = res.settings;
      toast('Settings & announcement banner saved live!');
    } catch (err) {
      toast(err.message || 'Could not save settings.', true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Settings & Banner';
    }
  }

  /* ---------------- Enquiries Mutations ---------------- */

  async function updateEnquiryStatus(id, status) {
    try {
      const res = await apiFetch('/api/admin/enquiries', {
        method: 'PATCH',
        body: { id, status }
      });
      state.enquiries = state.enquiries.map((it) => (it.id === id ? res.item : it));
      renderEnquiries();
      renderOverview();
      updateSidebarBadges();
      toast(`Enquiry marked as ${status}.`);
    } catch (err) {
      toast(err.message || 'Could not update status.', true);
    }
  }

  async function deleteEnquiry(id) {
    if (!confirm('Delete this enquiry permanently?')) return;
    try {
      await apiFetch('/api/admin/enquiries', {
        method: 'DELETE',
        body: { id }
      });
      state.enquiries = state.enquiries.filter((it) => it.id !== id);
      renderEnquiries();
      renderOverview();
      updateSidebarBadges();
      toast('Enquiry deleted.');
    } catch (err) {
      toast(err.message || 'Could not delete enquiry.', true);
    }
  }

  /* ---------------- Backup & Export ---------------- */

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      config: {
        phoneDisplay: state.settings.phoneDisplay,
        phoneHref: state.settings.phoneHref,
        whatsappNumber: state.settings.whatsappNumber,
        mapsUrl: state.settings.mapsUrl
      },
      categories: state.categories,
      items: state.items
    };
    downloadFile(`hotel-savoy-menu-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
    toast('JSON backup downloaded.');
  }

  function exportMenuDataJs() {
    const cfg = {
      phoneDisplay: state.settings.phoneDisplay || '9137611233',
      phoneHref: state.settings.phoneHref || 'tel:+919137611233',
      whatsappNumber: state.settings.whatsappNumber || '919137611233',
      mapsUrl: state.settings.mapsUrl || 'https://maps.app.goo.gl/FRXipdxEdGwyJ8um8'
    };
    const content = [
      '/**',
      ' * Hotel Savoy — Menu Card Data (Exported from Admin Panel)',
      ` * Exported: ${new Date().toISOString()}`,
      ' */',
      `window.SAVOY_MENU_CONFIG = ${JSON.stringify(cfg, null, 2)};`,
      '',
      `window.SAVOY_MENU_CATEGORIES = ${JSON.stringify(state.categories, null, 2)};`,
      '',
      `window.SAVOY_MENU_ITEMS = ${JSON.stringify(state.items, null, 2)};`,
      ''
    ].join('\n');
    downloadFile('menu-data.js', content, 'application/javascript');
    toast('menu-data.js downloaded! Replace js/menu-data.js to update statically.');
  }

  function importJson(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.items)) {
          throw new Error('JSON must contain "categories" and "items" arrays.');
        }
        state.categories = parsed.categories;
        state.items = parsed.items;
        markMenuDirty(true);
        renderAll();
        toast(`Imported ${parsed.items.length} dishes! Click Save Menu Live to publish.`);
      } catch (err) {
        toast(err.message || 'Invalid JSON backup file.', true);
      }
    };
    reader.readAsText(file);
  }

  function importDefaultIntoEditor() {
    if (!confirm('Load the default static menu from js/menu-data.js into the editor? Unsaved changes will be replaced.')) return;
    const def = cloneDefaultMenu();
    state.categories = def.categories;
    state.items = def.items;
    markMenuDirty(true);
    renderAll();
    toast(`Loaded ${def.items.length} default dishes. Click Save Menu Live to publish.`);
  }

  /* ---------------- Event Binding ---------------- */

  function bindEvents() {
    $('login-form').addEventListener('submit', handleLogin);
    $('toggle-pwd-btn').addEventListener('click', () => {
      const inp = $('admin-password');
      const showing = inp.type === 'text';
      inp.type = showing ? 'password' : 'text';
      $('toggle-pwd-btn').textContent = showing ? 'Show' : 'Hide';
    });
    $('logout-btn').addEventListener('click', handleLogout);

    // Navigation
    document.querySelectorAll('.adm-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-goto')));
    });
    document.querySelectorAll('[data-action="add-dish"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab('menu');
        openDishModal(-1);
      });
    });
    document.querySelectorAll('[data-action="download-js"]').forEach((btn) => {
      btn.addEventListener('click', exportMenuDataJs);
    });

    // Mobile sidebar
    $('mobile-menu-btn').addEventListener('click', () => {
      $('sidebar').classList.add('is-open');
      $('sidebar-backdrop').hidden = false;
    });
    $('sidebar-backdrop').addEventListener('click', () => {
      $('sidebar').classList.remove('is-open');
      $('sidebar-backdrop').hidden = true;
    });

    // Save menu
    $('save-menu-btn').addEventListener('click', saveMenuLive);
    $('overview-seed-btn').addEventListener('click', saveMenuLive);

    // Dish filters
    ['dish-search', 'filter-category', 'filter-diet', 'filter-avail'].forEach((id) => {
      $(id).addEventListener('input', renderDishesTable);
      $(id).addEventListener('change', renderDishesTable);
    });
    $('reset-dish-filters').addEventListener('click', () => {
      $('dish-search').value = '';
      $('filter-category').value = 'all';
      $('filter-diet').value = 'all';
      $('filter-avail').value = 'all';
      renderDishesTable();
    });

    // Dishes table actions (delegated)
    $('dishes-tbody').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-dish]');
      if (editBtn) {
        openDishModal(Number(editBtn.getAttribute('data-edit-dish')));
        return;
      }
      const delBtn = e.target.closest('[data-delete-dish]');
      if (delBtn) {
        const idx = Number(delBtn.getAttribute('data-delete-dish'));
        const it = state.items[idx];
        if (it && confirm(`Delete "${it.name}" from menu?`)) {
          state.items.splice(idx, 1);
          markMenuDirty(true);
          renderAll();
          toast('Dish removed. Click Save Menu Live to apply.');
        }
        return;
      }
      const stockBtn = e.target.closest('[data-toggle-stock]');
      if (stockBtn) {
        const idx = Number(stockBtn.getAttribute('data-toggle-stock'));
        if (state.items[idx]) {
          state.items[idx].available = state.items[idx].available === false;
          markMenuDirty(true);
          renderAll();
        }
        return;
      }
      const specBtn = e.target.closest('[data-toggle-special]');
      if (specBtn) {
        const idx = Number(specBtn.getAttribute('data-toggle-special'));
        if (state.items[idx]) {
          state.items[idx].special = !state.items[idx].special;
          markMenuDirty(true);
          renderAll();
        }
      }
    });

    // Add dish / cat buttons
    $('add-dish-btn').addEventListener('click', () => openDishModal(-1));
    $('add-cat-btn').addEventListener('click', () => openCatModal(-1));

    // Categories grid actions
    $('categories-grid').addEventListener('click', (e) => {
      const moveBtn = e.target.closest('[data-move-cat]');
      if (moveBtn) {
        const idx = Number(moveBtn.getAttribute('data-move-cat'));
        const dir = Number(moveBtn.getAttribute('data-dir'));
        const nextIdx = idx + dir;
        if (nextIdx >= 0 && nextIdx < state.categories.length) {
          const temp = state.categories[idx];
          state.categories[idx] = state.categories[nextIdx];
          state.categories[nextIdx] = temp;
          markMenuDirty(true);
          renderAll();
        }
        return;
      }
      const editBtn = e.target.closest('[data-edit-cat]');
      if (editBtn) {
        openCatModal(Number(editBtn.getAttribute('data-edit-cat')));
        return;
      }
      const delBtn = e.target.closest('[data-delete-cat]');
      if (delBtn) {
        const idx = Number(delBtn.getAttribute('data-delete-cat'));
        const cat = state.categories[idx];
        if (!cat) return;
        const used = state.items.filter((it) => it.category === cat.id).length;
        if (used > 0) {
          toast(`Cannot delete "${cat.title}" while ${used} dishes belong to it.`, true);
          return;
        }
        if (confirm(`Delete category "${cat.title}"?`)) {
          state.categories.splice(idx, 1);
          markMenuDirty(true);
          renderAll();
          toast('Category removed.');
        }
      }
    });

    // Modals
    $('dish-form').addEventListener('submit', handleDishSubmit);
    $('dish-price-type').addEventListener('change', syncPriceFields);
    $('dish-photo').addEventListener('input', syncPhotoPreview);
    $('dish-photo-file').addEventListener('change', handlePhotoUpload);
    $('clear-dish-photo').addEventListener('click', () => {
      $('dish-photo').value = '';
      syncPhotoPreview();
    });

    $('cat-form').addEventListener('submit', handleCatSubmit);
    $('cat-title').addEventListener('input', () => {
      if (Number($('cat-index').value) < 0) {
        $('cat-id').value = slugify($('cat-title').value);
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    document.querySelectorAll('.adm-modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.adm-modal.is-open').forEach((m) => closeModal(m.id));
      }
    });

    // Orders
    $('ord-filter-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-ord-status]');
      if (!chip) return;
      state.ordFilter = chip.getAttribute('data-ord-status');
      document.querySelectorAll('[data-ord-status]').forEach((c) => {
        c.classList.toggle('is-active', c === chip);
      });
      renderOrders();
    });
    $('refresh-ord-btn').addEventListener('click', async () => {
      await loadOrders(false);
      renderOrders();
      renderOverview();
      updateSidebarBadges();
      toast('Orders refreshed.');
    });
    $('orders-container').addEventListener('change', (e) => {
      const sel = e.target.closest('[data-ord-status-select]');
      if (sel) {
        updateOrderStatus(sel.getAttribute('data-ord-status-select'), sel.value);
      }
    });
    $('orders-container').addEventListener('click', (e) => {
      const del = e.target.closest('[data-delete-ord]');
      if (del) {
        deleteOrder(del.getAttribute('data-delete-ord'));
      }
    });

    // Enquiries
    $('enq-filter-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-enq-status]');
      if (!chip) return;
      state.enqFilter = chip.getAttribute('data-enq-status');
      document.querySelectorAll('[data-enq-status]').forEach((c) => {
        c.classList.toggle('is-active', c === chip);
      });
      renderEnquiries();
    });
    $('refresh-enq-btn').addEventListener('click', async () => {
      await loadEnquiries();
      renderEnquiries();
      renderOverview();
      updateSidebarBadges();
      toast('Enquiries refreshed.');
    });
    $('enquiries-container').addEventListener('change', (e) => {
      const sel = e.target.closest('[data-enq-status-select]');
      if (sel) {
        updateEnquiryStatus(sel.getAttribute('data-enq-status-select'), sel.value);
      }
    });
    $('enquiries-container').addEventListener('click', (e) => {
      const del = e.target.closest('[data-delete-enq]');
      if (del) {
        deleteEnquiry(del.getAttribute('data-delete-enq'));
      }
    });

    // Settings
    $('settings-form').addEventListener('submit', handleSettingsSubmit);
    ['set-banner-text', 'set-banner-link-label', 'set-banner-tone'].forEach((id) => {
      $(id).addEventListener('input', updateBannerPreview);
      $(id).addEventListener('change', updateBannerPreview);
    });

    // Backup
    $('backup-seed-btn').addEventListener('click', importDefaultIntoEditor);
    $('export-js-btn').addEventListener('click', exportMenuDataJs);
    $('export-json-btn').addEventListener('click', exportJson);
    $('import-json-input').addEventListener('change', importJson);

    // Warn on close with unsaved menu edits
    window.addEventListener('beforeunload', (e) => {
      if (state.dirtyMenu) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  boot();
})();
