/**
 * Hotel Savoy — Interactive Menu Card Renderer, Filter & Sticky Tab Spy
 * Reads from window.SAVOY_MENU_CATEGORIES and window.SAVOY_MENU_ITEMS.
 */
(function () {
  'use strict';

  let categories = window.SAVOY_MENU_CATEGORIES || [];
  let items = window.SAVOY_MENU_ITEMS || [];
  let config = window.SAVOY_MENU_CONFIG || {
    whatsappNumber: '919137611233'
  };

  const sectionsContainer = document.getElementById('menu-sections');
  const tabsContainer = document.getElementById('menu-category-tabs');
  const searchInput = document.getElementById('menu-search');
  const clearSearchBtn = document.getElementById('menu-search-clear');
  const dietButtons = Array.from(document.querySelectorAll('[data-diet-filter]'));
  const resultCountEl = document.getElementById('menu-results-count');
  const emptyStateEl = document.getElementById('menu-empty-state');
  const resetFilterBtn = document.getElementById('menu-reset-filters');

  if (!sectionsContainer || !categories.length || !items.length) return;

  let activeDiet = 'all';
  let searchTerm = '';

  const PRICE_LABELS = {
    H: 'Half (H)',
    F: 'Full (F)',
    P: 'Plain (P)',
    B: 'Butter (B)'
  };

  const WHATSAPP_ICON =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4.01.57.01.18.01.43-.07.67.51.25.6.84 2.05.91 2.2.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.16 1.41z"/></svg>';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderPriceHtml(price) {
    if (typeof price === 'number') {
      return `<span class="menu-price-single">&#8377;${price}</span>`;
    }
    if (price && typeof price === 'object') {
      const chips = Object.entries(price).map(([key, val]) => {
        const label = PRICE_LABELS[key] || key;
        return `<span class="menu-price-chip"><span class="menu-price-label">${escapeHtml(label)}</span> <strong>&#8377;${val}</strong></span>`;
      });
      return `<div class="menu-price-dual">${chips.join('')}</div>`;
    }
    return `<span class="menu-price-note">${escapeHtml(price || 'Counter Rate')}</span>`;
  }

  function buildWhatsAppOrderUrl(dishName) {
    const text = `Hi Hotel Savoy, I want to order ${dishName}`;
    return `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  function getCategoryTabDiet(cat, catItems) {
    if (activeDiet === 'veg') return 'veg';
    if (activeDiet === 'non-veg') return 'non-veg';
    const hasVeg = catItems && catItems.some((item) => item.veg);
    const hasNonVeg = catItems && catItems.some((item) => !item.veg);
    if (hasVeg && !hasNonVeg) return 'veg';
    if (hasNonVeg && !hasVeg) return 'non-veg';
    return cat.diet || 'mixed';
  }

  function buildCategoryTabs(itemsByCategory) {
    if (!tabsContainer) return;
    const html = categories
      .filter((cat) => itemsByCategory.has(cat.id))
      .map((cat, idx) => {
        const activeClass = idx === 0 ? ' is-active' : '';
        const tabDiet = getCategoryTabDiet(cat, itemsByCategory.get(cat.id));
        return `<a href="#cat-${escapeHtml(cat.id)}" class="menu-cat-tab${activeClass}" data-cat-tab="${escapeHtml(cat.id)}" data-tab-diet="${escapeHtml(tabDiet)}">${escapeHtml(cat.title)}</a>`;
      })
      .join('');
    tabsContainer.innerHTML = html;
  }

  function renderMenu() {
    const query = searchTerm.trim().toLowerCase();
    const filteredItems = items.filter((item) => {
      const matchesDiet =
        activeDiet === 'all' ||
        (activeDiet === 'veg' && item.veg) ||
        (activeDiet === 'non-veg' && !item.veg);
      if (!matchesDiet) return false;

      if (!query) return true;
      const catObj = categories.find((c) => c.id === item.category);
      const haystack = `${item.name} ${item.subGroup || ''} ${catObj ? catObj.title : ''}`.toLowerCase();
      return haystack.includes(query);
    });

    if (resultCountEl) {
      resultCountEl.textContent = `Showing ${filteredItems.length} of ${items.length} dishes`;
    }
    if (clearSearchBtn) {
      clearSearchBtn.hidden = query.length === 0;
    }

    const itemsByCategory = new Map();
    filteredItems.forEach((item) => {
      if (!itemsByCategory.has(item.category)) {
        itemsByCategory.set(item.category, []);
      }
      itemsByCategory.get(item.category).push(item);
    });

    buildCategoryTabs(itemsByCategory);

    if (filteredItems.length === 0) {
      sectionsContainer.innerHTML = '';
      if (emptyStateEl) emptyStateEl.hidden = false;
      return;
    }
    if (emptyStateEl) emptyStateEl.hidden = true;

    const sectionMarkup = categories
      .filter((cat) => itemsByCategory.has(cat.id))
      .map((cat) => {
        const catItems = itemsByCategory.get(cat.id);

        const rowsHtml = catItems
          .map((item) => {
            const dotClass = item.veg ? 'diet-dot--veg' : 'diet-dot--nonveg';
            const dotLabel = item.veg ? 'Veg' : 'Non-Veg';
            const specialBadge = item.special
              ? `<span class="chefs-special-badge">&#9733; Chef's Special</span>`
              : '';
            const subGroupBadge = item.subGroup
              ? `<span class="menu-subgroup-tag">${escapeHtml(item.subGroup)}</span>`
              : '';
            const isAvailable = item.available !== false;
            const oosBadge = !isAvailable
              ? `<span class="menu-oos-badge">Out of Stock</span>`
              : '';
            const rowSpecialClass = `${item.special ? ' menu-dish-card--special' : ''}${!isAvailable ? ' menu-dish-card--oos' : ''}`;
            const priceSummary = typeof item.price === 'number'
              ? `₹${item.price}`
              : (item.price && typeof item.price === 'object'
                ? Object.entries(item.price).map(([k, v]) => `${k === 'H' ? 'Half' : k === 'F' ? 'Full' : k === 'P' ? 'Plain' : k === 'B' ? 'Butter' : k} ₹${v}`).join(' · ')
                : (item.price || 'Counter Rate'));
            const dishMetaAttrs = `data-menu-zoom data-src="${escapeHtml(item.photo)}" data-caption="${escapeHtml(item.name)}" data-price="${escapeHtml(priceSummary)}" data-diet="${item.veg ? 'veg' : 'non-veg'}" data-category="${escapeHtml(cat.title)}${item.subGroup ? ' · ' + escapeHtml(item.subGroup) : ''}" data-special="${item.special ? '1' : '0'}"`;
            const photoHtml = item.photo
              ? `<button type="button" class="menu-dish-thumb" ${dishMetaAttrs} aria-label="View ${escapeHtml(item.name)} photo"><img src="${escapeHtml(item.photo)}" alt="${escapeHtml(item.name)}" loading="lazy" /></button>`
              : `<div class="menu-dish-emblem ${item.veg ? 'menu-dish-emblem--veg' : 'menu-dish-emblem--nonveg'}" aria-hidden="true"><span class="diet-mark ${item.veg ? 'diet-mark--veg' : 'diet-mark--nonveg'}"><span class="diet-dot ${dotClass}"></span></span><span class="menu-dish-emblem-label">${item.veg ? 'VEG' : 'NON-VEG'}</span></div>`;

            return `
              <article class="menu-dish-card${rowSpecialClass}">
                ${photoHtml}
                <div class="menu-dish-main">
                  <div class="menu-dish-title-row">
                    <span class="diet-mark" title="${dotLabel}" aria-label="${dotLabel}">
                      <span class="diet-dot ${dotClass}"></span>
                    </span>
                    <h3 class="menu-dish-name">${escapeHtml(item.name)}</h3>
                  </div>
                  <div class="menu-dish-badges">
                    ${specialBadge}
                    ${subGroupBadge}
                    ${oosBadge}
                  </div>
                </div>
                <div class="menu-dish-right">
                  <div class="menu-dish-price">${renderPriceHtml(item.price)}</div>
                  ${isAvailable
                    ? `<button type="button" class="btn-order-wa" data-order-item="${items.indexOf(item)}" aria-label="Order ${escapeHtml(item.name)}">
                    ${WHATSAPP_ICON}
                    <span>Order</span>
                  </button>`
                    : `<span class="btn-order-wa btn-order-wa--oos" aria-disabled="true">Unavailable</span>`}
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <section class="menu-category-block" id="cat-${escapeHtml(cat.id)}" aria-labelledby="heading-${escapeHtml(cat.id)}">
            <div class="menu-category-head">
              <div class="menu-category-title-wrap">
                <span class="menu-category-pill">${escapeHtml(cat.title)}</span>
                <span class="menu-category-sub">${escapeHtml(cat.badge)} · ${catItems.length} ${catItems.length === 1 ? 'item' : 'items'}</span>
                <h2 id="heading-${escapeHtml(cat.id)}" class="sr-only">${escapeHtml(cat.title)}</h2>
                <p class="menu-category-desc">${escapeHtml(cat.description)}</p>
              </div>
            </div>
            <div class="menu-dishes-grid">
              ${rowsHtml}
            </div>
          </section>
        `;
      })
      .join('');

    sectionsContainer.innerHTML = sectionMarkup;
    setupSectionObserver();
  }

  let observer = null;
  let tabClickLockUntil = 0;

  function setupSectionObserver() {
    if (observer) observer.disconnect();
    const blocks = Array.from(sectionsContainer.querySelectorAll('.menu-category-block'));
    if (!blocks.length || !tabsContainer || !('IntersectionObserver' in window)) return;

    observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < tabClickLockUntil) return;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const catId = entry.target.id.replace('cat-', '');
          const tabs = Array.from(tabsContainer.querySelectorAll('.menu-cat-tab'));
          tabs.forEach((tab) => {
            const isMatch = tab.getAttribute('data-cat-tab') === catId;
            tab.classList.toggle('is-active', isMatch);
            if (isMatch) {
              tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
          });
        });
      },
      { rootMargin: '-140px 0px -65% 0px', threshold: 0.01 }
    );

    blocks.forEach((b) => observer.observe(b));
  }

  if (tabsContainer) {
    tabsContainer.addEventListener('click', (e) => {
      const clickedTab = e.target.closest('.menu-cat-tab');
      if (!clickedTab) return;
      tabClickLockUntil = Date.now() + 700;
      const tabs = Array.from(tabsContainer.querySelectorAll('.menu-cat-tab'));
      tabs.forEach((tab) => {
        tab.classList.toggle('is-active', tab === clickedTab);
      });
    });
  }

  dietButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeDiet = btn.getAttribute('data-diet-filter') || 'all';
      dietButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderMenu();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchTerm = e.target.value || '';
      renderMenu();
    });
  }

  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchTerm = '';
      renderMenu();
      searchInput.focus();
    });
  }

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      activeDiet = 'all';
      searchTerm = '';
      if (searchInput) searchInput.value = '';
      dietButtons.forEach((b) => {
        const active = b.getAttribute('data-diet-filter') === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderMenu();
    });
  }

  // Clean full dish photo lightbox (open, close, prev, next, swipe, Escape)
  const lightbox = document.querySelector('[data-lightbox]');
  if (lightbox) {
    const lbImg = lightbox.querySelector('[data-lightbox-img]');
    const lbCaption = lightbox.querySelector('[data-lightbox-caption]');
    const lbPrice = lightbox.querySelector('[data-lightbox-price]');
    const lbCat = lightbox.querySelector('[data-lightbox-cat]');
    const lbDiet = lightbox.querySelector('[data-lightbox-diet]');
    const lbWa = lightbox.querySelector('[data-lightbox-wa]');
    const btnClose = lightbox.querySelector('[data-lightbox-close]');
    const btnPrev = lightbox.querySelector('[data-lightbox-prev]');
    const btnNext = lightbox.querySelector('[data-lightbox-next]');
    let activeZoomIndex = 0;
    let touchStartX = 0;

    function getZoomButtons() {
      return Array.from(sectionsContainer.querySelectorAll('[data-menu-zoom]'));
    }

    function showZoomAt(idx) {
      const list = getZoomButtons();
      if (!list.length || !lbImg) return;
      activeZoomIndex = (idx + list.length) % list.length;
      const btn = list[activeZoomIndex];
      const cap = btn.getAttribute('data-caption') || '';
      const price = btn.getAttribute('data-price') || '';
      const catText = btn.getAttribute('data-category') || '';
      const diet = btn.getAttribute('data-diet') || '';
      const isSpecial = btn.getAttribute('data-special') === '1';

      lbImg.src = btn.getAttribute('data-src') || '';
      lbImg.alt = cap;
      if (lbCaption) lbCaption.textContent = cap;
      if (lbPrice) lbPrice.textContent = price;
      if (lbCat) {
        lbCat.textContent = isSpecial ? `★ Chef's Special · ${catText}` : catText;
      }
      if (lbDiet) {
        lbDiet.className = `lightbox-diet-badge ${diet === 'veg' ? 'is-veg' : 'is-nonveg'}`;
        lbDiet.textContent = diet === 'veg' ? 'VEG' : diet === 'non-veg' ? 'NON-VEG' : '';
      }
      if (lbWa) {
        if (cap) {
          lbWa.innerHTML = `${WHATSAPP_ICON}<span>Order Now</span>`;
          lbWa.setAttribute('data-lb-dish-name', cap);
          lbWa.hidden = false;
        } else {
          lbWa.hidden = true;
        }
      }
    }

    function closeZoom() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    sectionsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-menu-zoom]');
      if (!btn || !lbImg) return;
      const list = getZoomButtons();
      activeZoomIndex = Math.max(0, list.indexOf(btn));
      showZoomAt(activeZoomIndex);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (btnClose) btnClose.focus();
    });

    if (btnClose) btnClose.addEventListener('click', closeZoom);
    if (btnPrev) btnPrev.addEventListener('click', () => showZoomAt(activeZoomIndex - 1));
    if (btnNext) btnNext.addEventListener('click', () => showZoomAt(activeZoomIndex + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeZoom();
    });

    lightbox.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length) touchStartX = e.touches[0].clientX;
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        showZoomAt(dx < 0 ? activeZoomIndex + 1 : activeZoomIndex - 1);
      }
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeZoom();
      if (e.key === 'ArrowLeft') showZoomAt(activeZoomIndex - 1);
      if (e.key === 'ArrowRight') showZoomAt(activeZoomIndex + 1);
    });

    if (lbWa) {
      lbWa.addEventListener('click', () => {
        const name = lbWa.getAttribute('data-lb-dish-name') || '';
        const found = items.find((it) => it.name === name);
        if (found) {
          closeZoom();
          openOrderModal(found);
        }
      });
    }
  }

  /* ------------------------------------------------------------
     Quick Order Modal (Saves to /api/orders -> Admin Panel + WhatsApp)
     ------------------------------------------------------------ */
  const orderModal = document.getElementById('savoy-order-modal');
  const orderForm = document.getElementById('savoy-order-form');
  const orderSuccess = document.getElementById('savoy-order-success');
  let activeOrderState = null;

  function getPriceVariants(price) {
    if (typeof price === 'number') {
      return [{ key: '', label: 'Standard', amount: price }];
    }
    if (price && typeof price === 'object') {
      return Object.entries(price).map(([k, v]) => ({
        key: k,
        label: PRICE_LABELS[k] || k,
        amount: Number(v) || 0
      }));
    }
    return [{ key: '', label: String(price || 'MRP / At Counter'), amount: null }];
  }

  function updateOrderTotals() {
    if (!activeOrderState) return;
    const v = activeOrderState.variants[activeOrderState.variantIndex] || activeOrderState.variants[0];
    const unitEl = document.getElementById('ord-unit-price');
    const totalEl = document.getElementById('ord-total-price');
    const qtyEl = document.getElementById('ord-qty-val');
    if (qtyEl) qtyEl.textContent = String(activeOrderState.qty);

    if (v && typeof v.amount === 'number') {
      if (unitEl) unitEl.textContent = `₹${v.amount}`;
      if (totalEl) totalEl.textContent = `₹${v.amount * activeOrderState.qty}`;
    } else {
      if (unitEl) unitEl.textContent = (v && v.label) || 'MRP';
      if (totalEl) totalEl.textContent = (v && v.label) || 'At Counter';
    }
  }

  function openOrderModal(item) {
    if (!orderModal || !orderForm || !item) return;
    if (item.available === false) return;

    const catObj = categories.find((c) => c.id === item.category);
    const variants = getPriceVariants(item.price);
    activeOrderState = {
      item,
      categoryTitle: catObj ? catObj.title : item.category,
      variants,
      variantIndex: 0,
      qty: 1,
      orderType: 'takeaway'
    };

    orderForm.hidden = false;
    if (orderSuccess) orderSuccess.hidden = true;
    const errEl = document.getElementById('ord-error');
    if (errEl) errEl.hidden = true;

    const nameEl = document.getElementById('ord-dish-name');
    const catEl = document.getElementById('ord-dish-cat');
    const dietDot = document.getElementById('ord-diet-dot');
    if (nameEl) nameEl.textContent = item.name;
    if (catEl) catEl.textContent = activeOrderState.categoryTitle;
    if (dietDot) {
      dietDot.className = `diet-dot ${item.veg ? 'diet-dot--veg' : 'diet-dot--nonveg'}`;
    }

    const variantWrap = document.getElementById('ord-variant-wrap');
    const variantPills = document.getElementById('ord-variant-pills');
    if (variantWrap && variantPills) {
      if (variants.length > 1) {
        variantWrap.hidden = false;
        variantPills.innerHTML = variants
          .map((v, idx) => `<button type="button" class="savoy-pill${idx === 0 ? ' is-active' : ''}" data-variant-idx="${idx}">${escapeHtml(v.label)}${typeof v.amount === 'number' ? ` · ₹${v.amount}` : ''}</button>`)
          .join('');
      } else {
        variantWrap.hidden = true;
        variantPills.innerHTML = '';
      }
    }

    // Reset order type pills
    orderModal.querySelectorAll('[data-order-type]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-order-type') === 'takeaway');
    });
    const tableWrap = document.getElementById('ord-table-wrap');
    if (tableWrap) tableWrap.hidden = true;
    const noteEl = document.getElementById('ord-note');
    if (noteEl) noteEl.value = '';

    // Pre-fill saved customer name/phone for convenience
    try {
      const savedName = localStorage.getItem('savoy_cust_name');
      const savedPhone = localStorage.getItem('savoy_cust_phone');
      const cn = document.getElementById('ord-cust-name');
      const cp = document.getElementById('ord-cust-phone');
      if (cn && !cn.value && savedName) cn.value = savedName;
      if (cp && !cp.value && savedPhone) cp.value = savedPhone;
    } catch (e) {}

    updateOrderTotals();
    orderModal.classList.add('is-open');
    orderModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeOrderModal() {
    if (!orderModal) return;
    orderModal.classList.remove('is-open');
    orderModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  sectionsContainer.addEventListener('click', (e) => {
    const orderBtn = e.target.closest('[data-order-item]');
    if (!orderBtn) return;
    const idx = Number(orderBtn.getAttribute('data-order-item'));
    if (items[idx]) {
      openOrderModal(items[idx]);
    }
  });

  if (orderModal && orderForm) {
    orderModal.querySelectorAll('[data-order-close]').forEach((btn) => {
      btn.addEventListener('click', closeOrderModal);
    });
    orderModal.addEventListener('click', (e) => {
      if (e.target === orderModal) closeOrderModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && orderModal.classList.contains('is-open')) closeOrderModal();
    });

    const minusBtn = document.getElementById('ord-qty-minus');
    const plusBtn = document.getElementById('ord-qty-plus');
    if (minusBtn) {
      minusBtn.addEventListener('click', () => {
        if (!activeOrderState) return;
        activeOrderState.qty = Math.max(1, activeOrderState.qty - 1);
        updateOrderTotals();
      });
    }
    if (plusBtn) {
      plusBtn.addEventListener('click', () => {
        if (!activeOrderState) return;
        activeOrderState.qty = Math.min(50, activeOrderState.qty + 1);
        updateOrderTotals();
      });
    }

    const variantPills = document.getElementById('ord-variant-pills');
    if (variantPills) {
      variantPills.addEventListener('click', (e) => {
        const pill = e.target.closest('[data-variant-idx]');
        if (!pill || !activeOrderState) return;
        activeOrderState.variantIndex = Number(pill.getAttribute('data-variant-idx'));
        variantPills.querySelectorAll('.savoy-pill').forEach((p) => p.classList.toggle('is-active', p === pill));
        updateOrderTotals();
      });
    }

    orderModal.querySelectorAll('[data-order-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeOrderState) return;
        activeOrderState.orderType = btn.getAttribute('data-order-type');
        orderModal.querySelectorAll('[data-order-type]').forEach((b) => b.classList.toggle('is-active', b === btn));
        const tableWrap = document.getElementById('ord-table-wrap');
        if (tableWrap) tableWrap.hidden = activeOrderState.orderType !== 'dine-in';
      });
    });

    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeOrderState) return;

      const errEl = document.getElementById('ord-error');
      const submitBtn = document.getElementById('ord-submit-btn');
      const customerName = (document.getElementById('ord-cust-name').value || '').trim();
      const customerPhone = (document.getElementById('ord-cust-phone').value || '').trim();
      const tableNumber = (document.getElementById('ord-table-no').value || '').trim();
      const note = (document.getElementById('ord-note').value || '').trim();

      if (!customerName || !customerPhone || customerPhone.replace(/\D/g, '').length < 8) {
        if (errEl) {
          errEl.textContent = 'Please enter your name and valid phone number.';
          errEl.hidden = false;
        }
        return;
      }
      if (errEl) errEl.hidden = true;

      try {
        localStorage.setItem('savoy_cust_name', customerName);
        localStorage.setItem('savoy_cust_phone', customerPhone);
      } catch (err) {}

      const v = activeOrderState.variants[activeOrderState.variantIndex] || activeOrderState.variants[0];
      const payload = {
        dishName: activeOrderState.item.name,
        category: activeOrderState.categoryTitle,
        veg: Boolean(activeOrderState.item.veg),
        variant: v && v.key ? v.label : '',
        qty: activeOrderState.qty,
        unitPrice: v && typeof v.amount === 'number' ? v.amount : null,
        priceLabel: v && typeof v.amount !== 'number' ? v.label : '',
        orderType: activeOrderState.orderType,
        tableNumber,
        customerName,
        customerPhone,
        note
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Placing Order…';

      let orderCode = `HS-${String(Date.now()).slice(-4)}`;
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error((data && data.error) || 'Could not place order.');
        }
        if (data && data.order && data.order.orderCode) {
          orderCode = data.order.orderCode;
        }
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Could not save order. Please try again.';
          errEl.hidden = false;
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Order';
        return;
      }

      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirm Order';

      const totalStr = typeof payload.unitPrice === 'number' ? `₹${payload.unitPrice * payload.qty}` : (payload.priceLabel || 'MRP / At Counter');
      const variantStr = payload.variant ? ` (${payload.variant})` : '';
      const typeStr = payload.orderType === 'dine-in'
        ? `Dine-In${payload.tableNumber ? ` - ${payload.tableNumber}` : ''}`
        : 'Take-Away';

      const waLines = [
        `Hi Hotel Savoy, New Order!`,
        `Order ID: ${orderCode}`,
        `Dish: ${payload.dishName}${variantStr}`,
        `Qty: ${payload.qty}`,
        `Total: ${totalStr}`,
        `Type: ${typeStr}`,
        `Name: ${customerName}`,
        `Phone: ${customerPhone}`
      ];
      if (note) waLines.push(`Note: ${note}`);

      const waLink = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(waLines.join('\n'))}`;

      const codeEl = document.getElementById('ord-success-code');
      const sumEl = document.getElementById('ord-success-summary');
      const waBtn = document.getElementById('ord-success-wa');
      if (codeEl) codeEl.textContent = orderCode;
      if (sumEl) {
        sumEl.textContent = `${payload.qty} × ${payload.dishName}${variantStr} · ${totalStr} · ${typeStr}`;
      }
      if (waBtn) waBtn.href = waLink;

      orderForm.hidden = true;
      if (orderSuccess) orderSuccess.hidden = false;
    });
  }

  renderMenu();

  // Live cloud sync: pull latest menu & contact config saved via /admin
  if (typeof fetch === 'function') {
    fetch('/api/menu', { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.configured) return;
        let changed = false;
        if (data.config && data.config.whatsappNumber) {
          config = Object.assign({}, config, data.config);
          changed = true;
        }
        if (data.hasData && Array.isArray(data.categories) && data.categories.length && Array.isArray(data.items)) {
          categories = data.categories;
          items = data.items;
          changed = true;
        }
        if (changed) renderMenu();
      })
      .catch(() => {
        // Silently keep static js/menu-data.js fallback
      });
  }
})();
