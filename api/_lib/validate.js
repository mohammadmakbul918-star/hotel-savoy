/**
 * Hotel Savoy — Payload Validators & Sanitizers
 */

function cleanText(val, maxLen = 200) {
  return String(val === undefined || val === null ? '' : val)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanMultiline(val, maxLen = 1000) {
  return String(val === undefined || val === null ? '' : val)
    .trim()
    .slice(0, maxLen);
}

function isSafeUrl(val) {
  const s = String(val || '').trim();
  if (!s) return true;
  if (/^https?:\/\//i.test(s)) return true;
  if (/^assets\/[a-zA-Z0-9._\-\/]+$/.test(s)) return true;
  if (/^\/assets\/[a-zA-Z0-9._\-\/]+$/.test(s)) return true;
  if (/^\/[a-zA-Z0-9._\-\/]*$/.test(s)) return true;
  if (/^tel:\+?[0-9\-\s()]+$/i.test(s)) return true;
  return false;
}

function slugifyId(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function sanitizePrice(price) {
  if (typeof price === 'number' && Number.isFinite(price) && price >= 0) {
    return Math.round(price);
  }
  if (price && typeof price === 'object' && !Array.isArray(price)) {
    const allowed = ['H', 'F', 'P', 'B'];
    const out = {};
    allowed.forEach((k) => {
      if (price[k] !== undefined && price[k] !== null && price[k] !== '') {
        const num = Number(price[k]);
        if (Number.isFinite(num) && num >= 0) {
          out[k] = Math.round(num);
        }
      }
    });
    if (Object.keys(out).length > 0) return out;
  }
  const text = cleanText(price, 60);
  if (/^\d+$/.test(text)) return Number(text);
  return text || 'MRP / At Counter';
}

function sanitizeCategories(categories) {
  if (!Array.isArray(categories)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of categories.slice(0, 80)) {
    if (!raw || typeof raw !== 'object') continue;
    const id = slugifyId(raw.id || raw.title);
    const title = cleanText(raw.title, 80);
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    const diet = ['veg', 'non-veg', 'mixed'].includes(raw.diet) ? raw.diet : 'mixed';
    result.push({
      id,
      title,
      badge: cleanText(raw.badge, 80),
      diet,
      description: cleanText(raw.description, 260)
    });
  }
  return result;
}

function sanitizeItems(items, validCategoryIds) {
  if (!Array.isArray(items)) return [];
  const result = [];
  for (const raw of items.slice(0, 600)) {
    if (!raw || typeof raw !== 'object') continue;
    const name = cleanText(raw.name, 120);
    const category = slugifyId(raw.category);
    if (!name || !category) continue;
    if (validCategoryIds && validCategoryIds.size > 0 && !validCategoryIds.has(category)) {
      continue;
    }
    const photoRaw = cleanText(raw.photo, 400);
    const item = {
      name,
      category,
      veg: Boolean(raw.veg),
      price: sanitizePrice(raw.price),
      available: raw.available !== false
    };
    if (raw.special) item.special = true;
    const subGroup = cleanText(raw.subGroup, 60);
    if (subGroup) item.subGroup = subGroup;
    if (photoRaw && isSafeUrl(photoRaw)) item.photo = photoRaw;
    result.push(item);
  }
  return result;
}

function sanitizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const digitsOnly = (s) => String(s || '').replace(/\D/g, '').slice(0, 15);
  const phoneDisplay = cleanText(input.phoneDisplay || '9137611233', 24);
  const phoneDigits = digitsOnly(input.phoneHref || phoneDisplay) || '919137611233';
  const waDigits = digitsOnly(input.whatsappNumber || '919137611233') || '919137611233';
  const mapsUrl = isSafeUrl(input.mapsUrl) ? cleanText(input.mapsUrl, 300) : 'https://maps.app.goo.gl/FRXipdxEdGwyJ8um8';

  const bannerRaw = input.banner && typeof input.banner === 'object' ? input.banner : {};
  const bannerTone = ['gold', 'teal', 'red'].includes(bannerRaw.tone) ? bannerRaw.tone : 'gold';
  const bannerLink = cleanText(bannerRaw.link, 240);

  return {
    phoneDisplay,
    phoneHref: phoneDigits.length === 10 ? `tel:+91${phoneDigits}` : `tel:+${phoneDigits}`,
    whatsappNumber: waDigits.length === 10 ? `91${waDigits}` : waDigits,
    mapsUrl: mapsUrl || 'https://maps.app.goo.gl/FRXipdxEdGwyJ8um8',
    address: cleanText(input.address || 'Mumbai Nashik Highway, Latifwadi, Kasara 421602 (near Kasara Ghat & Orange City), Maharashtra', 260),
    hoursLabel: cleanText(input.hoursLabel || 'Open 24/7 (24 Hours)', 80),
    roomNote: cleanText(input.roomNote || '', 240),
    banner: {
      enabled: Boolean(bannerRaw.enabled),
      text: cleanText(bannerRaw.text, 220),
      linkLabel: cleanText(bannerRaw.linkLabel, 40),
      link: bannerLink && isSafeUrl(bannerLink) ? bannerLink : '',
      tone: bannerTone
    },
    updatedAt: new Date().toISOString()
  };
}

function sanitizeEnquiryInput(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const name = cleanText(input.name, 100);
  const phone = cleanText(input.phone, 30);
  const message = cleanMultiline(input.message, 1000);
  const source = cleanText(input.source || 'contact-page', 40);

  if (!name || !phone || !message) {
    return { error: 'Please provide name, phone number, and message.' };
  }

  return {
    enquiry: {
      id: `enq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      phone,
      message,
      source,
      status: 'new',
      note: '',
      createdAt: new Date().toISOString()
    }
  };
}

function sanitizeOrderInput(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const dishName = cleanText(input.dishName, 140);
  const category = cleanText(input.category, 80);
  const variant = cleanText(input.variant, 40);
  const customerName = cleanText(input.customerName, 100);
  const customerPhone = cleanText(input.customerPhone, 24);
  const orderType = ['dine-in', 'takeaway'].includes(input.orderType) ? input.orderType : 'takeaway';
  const tableNumber = cleanText(input.tableNumber, 24);
  const note = cleanMultiline(input.note, 400);
  const veg = Boolean(input.veg);

  const qtyRaw = Number(input.qty);
  const qty = Number.isFinite(qtyRaw) ? Math.min(50, Math.max(1, Math.round(qtyRaw))) : 1;

  const unitPriceRaw = Number(input.unitPrice);
  const unitPrice = Number.isFinite(unitPriceRaw) && unitPriceRaw >= 0 ? Math.round(unitPriceRaw) : null;
  const totalPrice = unitPrice !== null ? unitPrice * qty : null;
  const priceLabel = cleanText(input.priceLabel, 60);

  if (!dishName) {
    return { error: 'Dish name is required.' };
  }
  if (!customerName || !customerPhone) {
    return { error: 'Please enter your name and phone number.' };
  }
  if (customerPhone.replace(/\D/g, '').length < 8) {
    return { error: 'Please enter a valid phone number.' };
  }

  const codeSuffix = String(Date.now()).slice(-4) + Math.floor(Math.random() * 9);
  const orderCode = `HS-${codeSuffix}`;

  return {
    order: {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderCode,
      dishName,
      category,
      veg,
      variant,
      qty,
      unitPrice,
      totalPrice,
      priceLabel: priceLabel || (unitPrice !== null ? `₹${unitPrice}` : 'MRP / At Counter'),
      orderType,
      tableNumber: orderType === 'dine-in' ? tableNumber : '',
      customerName,
      customerPhone,
      note,
      status: 'new',
      createdAt: new Date().toISOString()
    }
  };
}

module.exports = {
  cleanText,
  cleanMultiline,
  sanitizeCategories,
  sanitizeItems,
  sanitizeSettings,
  sanitizeEnquiryInput,
  sanitizeOrderInput
};
