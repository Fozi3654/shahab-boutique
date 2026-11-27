/* =============================================================================
   Shahab Boutique — App
   ============================================================================= */
(function () {
'use strict';

var $ = function (sel, root) { return (root || document).querySelector(sel); };
var $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

var FA_DIGITS = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
function toFa(n) {
  return String(n).replace(/[0-9]/g, function (d) { return FA_DIGITS[+d]; });
}
function fmtPrice(n) {
  return toFa(Math.round(n).toLocaleString('en-US')) + ' ' + SHAHAB.settings.currency;
}
function calcPrices(basePrice) {
  var d = Math.max(0, +SHAHAB.settings.defaultDiscount || 0);
  var final = Math.round(basePrice * (1 - d / 100));
  return { original: basePrice, final: final, discount: d };
}

function stockFor(product, colorName, size) {
  var key = colorName + '|' + size;
  return (product.stockMatrix && product.stockMatrix[key]) || 0;
}

// =========================================================================
//  HERO ENTRANCE — 3 نمای ورود به بوتیک با کراس‌فید + زوم + انتخاب فصل
// =========================================================================
function setupHeroEntrance() {
  var hero = $('.sh-hero');
  if (!hero) return;
  var v1 = $('.sh-hero__view--outside');
  var v2 = $('.sh-hero__view--threshold');
  var v3 = $('.sh-hero__view--inside');
  var intro = $('#heroIntro');
  var seasons = $('#heroSeasons');
  if (!v1 || !v2 || !v3 || !intro || !seasons) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    // حالت کاهش حرکت: نمای داخل ثابت + گزینه‌های فصل همیشه ظاهر
    v1.style.opacity = 0;
    v2.style.opacity = 0;
    v3.style.opacity = 1;
    intro.style.opacity = 0;
    intro.style.pointerEvents = 'none';
    seasons.style.opacity = 1;
    seasons.style.pointerEvents = 'auto';
    return;
  }

  var targetP = 0, currentP = 0;

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  function computeTarget() {
    var rect = hero.getBoundingClientRect();
    var vh = window.innerHeight;
    var scrolled = -rect.top;
    var total = hero.offsetHeight - vh;
    targetP = total > 0 ? clamp01(scrolled / total) : 0;
  }

  // منحنی نرم برای کراس‌فید بین سه نما
  function fadeCurve(p, inStart, inEnd, outStart, outEnd) {
    var fadeIn = clamp01((p - inStart) / (inEnd - inStart));
    var fadeOut = clamp01(1 - (p - outStart) / (outEnd - outStart));
    return fadeIn * fadeOut;
  }

  function loop() {
    currentP += (targetP - currentP) * 0.14;
    var p = currentP;

    // نمای ۱ (بیرون): از ۱ تا ۰.۴۰ محو می‌شود
    var o1 = clamp01(1 - (p - 0.0) / 0.40);
    // نمای ۲ (آستانه): ۰.۲۵ تا ۰.۴۵ ظاهر، ۰.۵۵ تا ۰.۷۰ محو
    var o2 = fadeCurve(p, 0.25, 0.45, 0.55, 0.70);
    // نمای ۳ (داخل): از ۰.۵۵ به بعد ظاهر و باقی می‌ماند
    var o3 = clamp01((p - 0.55) / 0.20);

    // زوم تدریجی (حس حرکت دوربین به جلو)
    var s1 = 1 + p * 0.25;
    var s2 = 1.04 + (p - 0.45) * 0.20;
    var s3 = 1 + (0.7 - p) * 0.15; if (s3 < 1) s3 = 1;

    v1.style.opacity = o1.toFixed(3);
    v1.style.transform = 'scale(' + s1.toFixed(3) + ')';
    v2.style.opacity = o2.toFixed(3);
    v2.style.transform = 'scale(' + s2.toFixed(3) + ')';
    v3.style.opacity = o3.toFixed(3);
    v3.style.transform = 'scale(' + s3.toFixed(3) + ')';

    // عنوان و دکمه ورود: تا ۰.۲۵ پیدا، بعد محو
    var introO = clamp01(1 - p / 0.30);
    intro.style.opacity = introO.toFixed(3);
    intro.style.transform = 'translateY(' + (-p * 60).toFixed(0) + 'px)';
    intro.style.pointerEvents = introO > 0.3 ? 'auto' : 'none';

    // گزینه‌های فصل: از ۰.۷۰ به بعد ظاهر
    var seasonO = clamp01((p - 0.70) / 0.20);
    seasons.style.opacity = seasonO.toFixed(3);
    seasons.style.transform = 'translateY(' + ((1 - seasonO) * 40).toFixed(0) + 'px)';
    seasons.style.pointerEvents = seasonO > 0.3 ? 'auto' : 'none';

    requestAnimationFrame(loop);
  }

  window.addEventListener('scroll', computeTarget, { passive: true });
  window.addEventListener('resize', computeTarget);
  computeTarget();
  loop();

  // دکمه «ورود به بوتیک» — اسکرول به انتهای هیرو (جایی که فصل‌ها دیده می‌شوند)
  var btnEnter = $('#btnEnterBoutique');
  if (btnEnter) {
    btnEnter.addEventListener('click', function () {
      var top = hero.offsetTop + hero.offsetHeight - window.innerHeight - 20;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  }
}

// کارت‌های فصل داخل هیرو
function buildHeroSeasons() {
  var wrap = $('#heroSeasonsGrid');
  if (!wrap || !SHAHAB.seasonList) return;
  wrap.innerHTML = SHAHAB.seasonList.map(function (s) {
    var iconHtml = s.iconSvg
      ? '<span class="sh-season-card__icon" aria-hidden="true">' + s.iconSvg + '</span>'
      : '<span class="sh-season-card__icon" aria-hidden="true">' + s.icon + '</span>';
    return '<a href="#season-' + s.slug + '" class="sh-season-card" data-season-select="' + s.slug + '">' +
             iconHtml +
             '<span>' + s.name + '</span>' +
           '</a>';
  }).join('');
  $$('#heroSeasonsGrid [data-season-select]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      selectSeason(a.dataset.seasonSelect);
    });
  });
}

// =========================================================================
//  URL HASH — مدیریت لینک فصل برای اشتراک‌پذیری
// =========================================================================
function selectSeason(slug) {
  currentSeason = slug || 'all';
  if (slug && slug !== 'all') {
    history.pushState(null, '', '#season-' + slug);
  } else {
    history.pushState(null, '', window.location.pathname);
  }
  renderProducts();
  updateActiveSeasonBar();
  var products = $('#products');
  if (products) products.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function getSeasonFromHash() {
  var m = (window.location.hash || '').match(/#season-(\w+)/);
  return m ? m[1] : null;
}
function applyHashSeason() {
  var s = getSeasonFromHash();
  currentSeason = s || 'all';
  renderProducts();
  updateActiveSeasonBar();
}
function updateActiveSeasonBar() {
  var bar = $('#activeSeasonBar');
  if (!bar) return;
  if (currentSeason && currentSeason !== 'all' && SHAHAB.seasonList) {
    var s = SHAHAB.seasonList.find(function (x) { return x.slug === currentSeason; });
    if (s) {
      $('#activeSeasonName').textContent = s.icon + ' ' + s.name;
      bar.hidden = false;
      return;
    }
  }
  bar.hidden = true;
}

// =========================================================================
//  CART (localStorage)
// =========================================================================
var CART_KEY = 'shahab_cart_v1';
function loadCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
  catch (e) { return []; }
}
function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  updateCartBadge();
}
function updateCartBadge() {
  var cart = loadCart();
  var count = cart.reduce(function (s, it) { return s + it.qty; }, 0);
  var badge = $('#cartBadge');
  if (badge) badge.textContent = toFa(count);
}

function cartAdd(productId, color, size, qty) {
  var cart = loadCart();
  var key = productId + '|' + color + '|' + size;
  var existing = cart.find(function (it) { return it.key === key; });
  var p = SHAHAB.products.find(function (x) { return x.id === productId; });
  var available = stockFor(p, color, size);
  if (existing) {
    existing.qty = Math.min(available, existing.qty + qty);
  } else {
    cart.push({ key: key, productId: productId, color: color, size: size, qty: Math.min(available, qty) });
  }
  saveCart(cart);
}
function cartRemove(key) {
  var cart = loadCart().filter(function (it) { return it.key !== key; });
  saveCart(cart);
  renderCart();
}
function cartChangeQty(key, delta) {
  var cart = loadCart();
  var it = cart.find(function (x) { return x.key === key; });
  if (!it) return;
  var p = SHAHAB.products.find(function (x) { return x.id === it.productId; });
  var available = stockFor(p, it.color, it.size);
  it.qty = Math.max(1, Math.min(available, it.qty + delta));
  saveCart(cart);
  renderCart();
}

function cartTotals(cart) {
  var subtotal = 0, saved = 0;
  cart.forEach(function (it) {
    var p = SHAHAB.products.find(function (x) { return x.id === it.productId; });
    if (!p) return;
    var pr = calcPrices(p.basePrice);
    subtotal += pr.final * it.qty;
    saved    += (pr.original - pr.final) * it.qty;
  });
  return { subtotal: subtotal, saved: saved };
}

// =========================================================================
//  PRODUCT GRID + FILTERS
// =========================================================================
var currentFilter = 'all';
var currentSeason = 'all';
var currentSearch = '';
var inStockOnly = false;
var priceMinSel = 0;
var priceMaxSel = 3000000;

function totalStock(p) {
  var s = 0;
  if (p.stockMatrix) Object.values(p.stockMatrix).forEach(function (v) { s += v; });
  return s;
}

function matchesSeason(p, seasonSlug) {
  if (seasonSlug === 'all') return true;
  var arr = p.season || ['all'];
  if (arr.indexOf('all') >= 0) return true; // چهارفصل
  return arr.indexOf(seasonSlug) >= 0;
}

function renderProducts() {
  var grid = $('#productsGrid');
  if (!grid) return;
  var q = currentSearch.trim().toLowerCase();
  var items = SHAHAB.products.filter(function (p) {
    if (currentFilter !== 'all' && p.category !== currentFilter) return false;
    if (!matchesSeason(p, currentSeason)) return false;
    if (inStockOnly && totalStock(p) <= 0) return false;
    var pr = calcPrices(p.basePrice).final;
    if (pr < priceMinSel || pr > priceMaxSel) return false;
    if (q) {
      var hay = (p.name + ' ' + p.category + ' ' + (p.gender || '') + ' ' + (p.description || '')).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  grid.innerHTML = '';
  items.forEach(function (p) { grid.appendChild(productCard(p)); });
  $('#emptyState').hidden = items.length > 0;
}

// =========================================================================
//  PRICE DUAL-SLIDER
// =========================================================================
function updatePriceUI() {
  var pMin = $('#priceMin'), pMax = $('#priceMax'), fill = $('#priceRangeFill');
  if (!pMin || !pMax || !fill) return;
  var min = +pMin.value, max = +pMax.value;
  if (min > max - 50000) { min = max - 50000; pMin.value = min; }
  priceMinSel = min; priceMaxSel = max;
  var total = +pMin.max;
  var lp = (min / total) * 100;
  var rp = (max / total) * 100;
  // در RTL، "right" سمت کوچک range است
  fill.style.right = lp + '%';
  fill.style.left  = (100 - rp) + '%';
  var lblMin = $('#priceMinLabel'), lblMax = $('#priceMaxLabel');
  if (lblMin) lblMin.textContent = toFa(min.toLocaleString('en-US'));
  if (lblMax) lblMax.textContent = toFa(max.toLocaleString('en-US'));
}
function setupPriceSlider() {
  var pMin = $('#priceMin'), pMax = $('#priceMax');
  if (!pMin || !pMax) return;
  // بر اساس بالاترین قیمت محصول (کمی سقف بالاتر)
  var maxPrice = 0;
  SHAHAB.products.forEach(function (p) {
    var f = calcPrices(p.basePrice).final;
    if (f > maxPrice) maxPrice = f;
  });
  maxPrice = Math.ceil((maxPrice + 100000) / 100000) * 100000;
  pMin.max = maxPrice; pMax.max = maxPrice;
  pMax.value = maxPrice;
  priceMaxSel = maxPrice;
  updatePriceUI();
  function onChange() { updatePriceUI(); renderProducts(); }
  pMin.addEventListener('input', onChange);
  pMax.addEventListener('input', onChange);
}

// ساخت کارت‌های بخش «دسته‌ها» از SHAHAB.categoryList
function buildCategoryCards() {
  var wrap = $('#categoriesGrid');
  if (!wrap || !SHAHAB.categoryList) return;
  wrap.innerHTML = SHAHAB.categoryList.map(function (c) {
    // عکس اولویت: فیلد cover → اولین عکس محصول نماینده → بنر عمومی
    var img = c.cover;
    if (!img) {
      var repProduct = SHAHAB.products.find(function (p) { return p.category === c.slug; });
      img = repProduct && repProduct.images[0] ? repProduct.images[0].url : 'assets/banners/banner-about.webp';
    }
    return [
      '<a href="#products" class="sh-cat-card" data-cat="', c.slug, '">',
        '<img class="sh-cat-card__img" src="', img, '" alt="', c.name, '" width="800" height="1000" loading="lazy">',
        '<div class="sh-cat-card__body"><h3>', c.name, '</h3><span class="sh-cat-card__arrow">←</span></div>',
      '</a>'
    ].join('');
  }).join('');

  // کلیک روی هر کارت دسته → فقط اسکرول به محصولات (بدون فیلتر، چون بخش فیلتر حذف شده)
  $$('#categoriesGrid [data-cat]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      $('#products').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

// تزریق chip‌های دسته و فصل
function buildFilterChips() {
  var catWrap = $('#filterCategory');
  if (catWrap && SHAHAB.categoryList) {
    SHAHAB.categoryList.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sh-filter-chip';
      btn.dataset.catFilter = c.slug;
      btn.textContent = c.name;
      catWrap.appendChild(btn);
    });
  }
  var seasonWrap = $('#filterSeason');
  if (seasonWrap && SHAHAB.seasonList) {
    SHAHAB.seasonList.forEach(function (s) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sh-filter-chip';
      btn.dataset.seasonFilter = s.slug;
      btn.innerHTML = '<span aria-hidden="true">' + s.icon + '</span>' + s.name;
      seasonWrap.appendChild(btn);
    });
  }
}

function productCard(p) {
  var pr = calcPrices(p.basePrice);
  var front = p.images[0];
  var back = p.images[1] || p.images[0];
  var el = document.createElement('article');
  el.className = 'sh-product-card';
  el.setAttribute('data-id', p.id);
  el.innerHTML = [
    '<div class="sh-product-card__media">',
      '<span class="sh-product-card__badge-disc">', toFa(pr.discount), '٪ تخفیف</span>',
      '<img class="sh-product-card__img sh-product-card__img--front" src="', front.url, '" alt="', p.name, ' — نمای جلو" loading="lazy" width="500" height="625">',
      p.images[1] ? '<img class="sh-product-card__img sh-product-card__img--back"  src="' + back.url + '" alt="' + p.name + ' — نمای پشت" loading="lazy" width="500" height="625">' : '',
      p.images[1] ? '<button type="button" class="sh-product-card__flip-btn" aria-label="تعویض نما">نمای ' + (back.view || 'پشت') + '</button>' : '',
    '</div>',
    '<div class="sh-product-card__body">',
      '<h3 class="sh-product-card__name">', p.name, '</h3>',
      '<span class="sh-product-card__meta">', (p.gender || ''), (p.gender ? ' · ' : ''), p.images.length > 1 ? toFa(p.images.length) + ' نما' : '', '</span>',
      '<div class="sh-product-card__prices">',
        pr.discount > 0 ? '<span class="sh-price-old">' + fmtPrice(pr.original) + '</span>' : '',
        '<span class="sh-price-new">', fmtPrice(pr.final), '</span>',
      '</div>',
      '<div class="sh-product-card__colors">',
        p.colors.map(function (c) { return '<span class="sh-color-dot" style="background:' + c.hex + '" title="' + c.name + '"></span>'; }).join(''),
      '</div>',
    '</div>'
  ].join('');
  // Click opens modal (excluding flip button)
  el.addEventListener('click', function (e) {
    if (e.target.closest('.sh-product-card__flip-btn')) {
      var media = el.querySelector('.sh-product-card__media');
      media.classList.toggle('is-flipped');
      var btn = e.target.closest('.sh-product-card__flip-btn');
      // toggle visually via opacity swap (CSS-based) — just swap img z/opacity
      var front = media.querySelector('.sh-product-card__img--front');
      var back = media.querySelector('.sh-product-card__img--back');
      if (front && back) {
        var isBack = front.style.opacity === '0';
        front.style.opacity = isBack ? '1' : '0';
        back.style.opacity = isBack ? '0' : '1';
      }
      return;
    }
    openProductModal(p.id);
  });
  return el;
}

// =========================================================================
//  PRODUCT MODAL
// =========================================================================
var modalState = { product: null, colorIdx: 0, imgIdx: 0, size: null, partnerSize: null };

function openProductModal(productId) {
  var p = SHAHAB.products.find(function (x) { return x.id === productId; });
  if (!p) return;
  modalState.product = p;
  modalState.colorIdx = 0;
  modalState.imgIdx = 0;
  modalState.size = null;
  modalState.partnerSize = null;
  renderProductModal();
  openModal('#productModal');
}

function renderProductModal() {
  var p = modalState.product;
  var pr = calcPrices(p.basePrice);
  var currentColor = p.colors[modalState.colorIdx];
  var selectedImg = p.images[modalState.imgIdx] || p.images[0];
  var stock = modalState.size ? stockFor(p, currentColor.name, modalState.size) : 0;

  var html = [
    '<div class="sh-pm-grid">',
      '<div class="sh-pm-gallery">',
        '<div class="sh-pm-gallery__main"><img src="', selectedImg.url, '" alt="', p.name, '"></div>',
        '<div class="sh-pm-gallery__thumbs">',
          p.images.map(function (img, i) {
            return '<button type="button" class="sh-pm-thumb ' + (i === modalState.imgIdx ? 'is-active' : '') + '" data-thumb="' + i + '"><img src="' + img.url + '" alt="' + (img.view || '') + '"></button>';
          }).join(''),
        '</div>',
      '</div>',
      '<div class="sh-pm-info">',
        '<h2 id="pmTitle">', p.name, '</h2>',
        '<div class="sh-pm-info__meta">', (p.gender || ''), p.fabric ? ' · ' + p.fabric : '', '</div>',
        '<div class="sh-pm-info__prices">',
          pr.discount > 0 ? '<span class="sh-price-old">' + fmtPrice(pr.original) + '</span>' : '',
          '<span class="sh-price-new">', fmtPrice(pr.final), '</span>',
        '</div>',
        '<p class="sh-pm-info__desc">', p.description, '</p>',

        p.colors.length > 1 ? (
          '<div class="sh-pm-row">' +
            '<span class="sh-pm-row__label">رنگ: <b>' + currentColor.name + '</b></span>' +
            '<div class="sh-swatches">' +
              p.colors.map(function (c, i) {
                return '<button type="button" class="sh-swatch ' + (i === modalState.colorIdx ? 'is-active' : '') + '" data-color="' + i + '">' +
                       '<span class="sh-swatch__dot" style="background:' + c.hex + '"></span>' + c.name + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        ) : '',

        '<div class="sh-pm-row">',
          '<span class="sh-pm-row__label">سایز <a href="#sizeguide" data-close-modal>راهنمای سایز ←</a></span>',
          '<div class="sh-sizes">',
            p.sizes.map(function (s) {
              var avail = stockFor(p, currentColor.name, s);
              return '<button type="button" class="sh-size ' + (modalState.size === s ? 'is-active' : '') + '" data-size="' + s + '"' + (avail <= 0 ? ' disabled' : '') + '>' + s + '</button>';
            }).join(''),
          '</div>',
          modalState.size ? '<span class="sh-pm-stock ' + (stock > 0 ? 'sh-pm-stock--in' : 'sh-pm-stock--out') + '">' + (stock > 0 ? toFa(stock) + ' عدد موجود' : 'ناموجود') + '</span>' : '',
        '</div>',

        p.isCouple ? (
          '<div class="sh-couple-picker">' +
            '<h4>سایز نفر دوم</h4>' +
            '<div class="sh-sizes">' +
              p.sizes.map(function (s) {
                var avail = stockFor(p, currentColor.name, s);
                return '<button type="button" class="sh-size ' + (modalState.partnerSize === s ? 'is-active' : '') + '" data-partner-size="' + s + '"' + (avail <= 0 ? ' disabled' : '') + '>' + s + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        ) : '',

        '<div class="sh-pm-actions">',
          '<button type="button" class="sh-btn sh-btn--primary" id="btnAddToCart"' + (!modalState.size || stock <= 0 ? ' disabled' : '') + '>افزودن به سبد</button>',
          '<button type="button" class="sh-btn sh-btn--ghost" data-close-modal>ادامه خرید</button>',
        '</div>',
      '</div>',
    '</div>'
  ].join('');
  $('#productModalBody').innerHTML = html;

  // bind
  $$('#productModalBody [data-thumb]').forEach(function (b) {
    b.addEventListener('click', function () {
      modalState.imgIdx = +b.dataset.thumb;
      // If gallery entries tied to colors (couple/trio), also sync color
      if (modalState.product.colors.length === modalState.product.images.length) {
        modalState.colorIdx = modalState.imgIdx;
      }
      renderProductModal();
    });
  });
  $$('#productModalBody [data-color]').forEach(function (b) {
    b.addEventListener('click', function () {
      modalState.colorIdx = +b.dataset.color;
      // Sync image if mapping exists
      if (modalState.product.colors.length === modalState.product.images.length) {
        modalState.imgIdx = modalState.colorIdx;
      }
      modalState.size = null;
      modalState.partnerSize = null;
      renderProductModal();
    });
  });
  $$('#productModalBody [data-size]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      modalState.size = b.dataset.size;
      renderProductModal();
    });
  });
  $$('#productModalBody [data-partner-size]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      modalState.partnerSize = b.dataset.partnerSize;
      renderProductModal();
    });
  });
  $$('#productModalBody [data-info]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openInfoModal(a.dataset.info); });
  });

  var btnAdd = $('#btnAddToCart');
  if (btnAdd) btnAdd.addEventListener('click', function () {
    var p = modalState.product;
    var color = p.colors[modalState.colorIdx].name;
    if (!modalState.size) return;
    cartAdd(p.id, color, modalState.size, 1);
    if (p.isCouple && modalState.partnerSize) {
      cartAdd(p.id, color, modalState.partnerSize, 1);
    }
    closeModal('#productModal');
    openCart();
    renderCart();
  });
}

// =========================================================================
//  CART DRAWER
// =========================================================================
function openCart() { $('#cartDrawer').classList.add('is-open'); $('#cartDrawer').setAttribute('aria-hidden','false'); document.body.style.overflow = 'hidden'; }
function closeCart() { $('#cartDrawer').classList.remove('is-open'); $('#cartDrawer').setAttribute('aria-hidden','true'); document.body.style.overflow = ''; }

function renderCart() {
  var cart = loadCart();
  var body = $('#cartBody');
  var foot = $('#cartFoot');
  if (!cart.length) {
    body.innerHTML = '<div class="sh-cart-empty">سبد خرید شما خالی است.<br><br>محصولات مورد علاقه‌تان را اضافه کنید.</div>';
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.map(function (it) {
    var p = SHAHAB.products.find(function (x) { return x.id === it.productId; });
    if (!p) return '';
    var pr = calcPrices(p.basePrice);
    var color = p.colors.find(function (c) { return c.name === it.color; }) || p.colors[0];
    // pick image matching color if possible
    var img = p.images[p.colors.indexOf(color)] || p.images[0];
    return [
      '<div class="sh-cart-item">',
        '<img class="sh-cart-item__img" src="', img.url, '" alt="', p.name, '">',
        '<div>',
          '<p class="sh-cart-item__name">', p.name, '</p>',
          '<p class="sh-cart-item__meta">رنگ: ', it.color, ' · سایز: ', toFa(it.size), '</p>',
          '<div class="sh-cart-item__qty">',
            '<button type="button" data-qty-up="', it.key, '">+</button>',
            '<span>', toFa(it.qty), '</span>',
            '<button type="button" data-qty-down="', it.key, '">−</button>',
          '</div>',
        '</div>',
        '<div class="sh-cart-item__price">',
          '<button type="button" class="sh-cart-item__remove" data-remove="', it.key, '" aria-label="حذف">✕</button>',
          fmtPrice(pr.final * it.qty),
        '</div>',
      '</div>'
    ].join('');
  }).join('');

  var t = cartTotals(cart);
  foot.innerHTML = [
    '<div class="sh-cart-summary">',
      '<div class="sh-cart-summary__row"><span>مجموع اقلام</span><span>', fmtPrice(t.subtotal), '</span></div>',
      t.saved > 0 ? '<div class="sh-cart-summary__row"><span>سود شما از تخفیف</span><span style="color:var(--sh-maroon)">' + fmtPrice(t.saved) + '</span></div>' : '',
      '<div class="sh-cart-summary__row sh-cart-summary__row--total"><span>مبلغ قابل پرداخت</span><span>', fmtPrice(t.subtotal), '</span></div>',
    '</div>',
    '<button type="button" class="sh-btn sh-btn--primary sh-btn--block" id="btnCheckout">ادامه و تسویه‌حساب</button>'
  ].join('');

  $$('#cartBody [data-qty-up]').forEach(function (b) { b.addEventListener('click', function () { cartChangeQty(b.dataset.qtyUp, +1); }); });
  $$('#cartBody [data-qty-down]').forEach(function (b) { b.addEventListener('click', function () { cartChangeQty(b.dataset.qtyDown, -1); }); });
  $$('#cartBody [data-remove]').forEach(function (b) { b.addEventListener('click', function () { cartRemove(b.dataset.remove); }); });
  var btnCo = $('#btnCheckout'); if (btnCo) btnCo.addEventListener('click', function () { closeCart(); openCheckout(); });
}

// =========================================================================
//  CHECKOUT
// =========================================================================
var checkoutState = { fullName:'', phone:'', city:'', address:'', postal:'', shipping:'local' };

function openCheckout() {
  var cart = loadCart();
  if (!cart.length) { alert('سبد خرید شما خالی است.'); return; }
  renderCheckout();
  openModal('#checkoutModal');
}

function detectShippingOptions(city) {
  var s = SHAHAB.settings.shipping;
  if (!city || city.trim() === SHAHAB.settings.originCity) {
    return [
      { id: 'local', label: s.local.label, cost: 0, eta: s.local.eta },
      { id: 'express', label: s.express.label, cost: s.express.cost, eta: s.express.eta }
    ];
  }
  // Find zone by city
  var zone = s.zones.find(function (z) {
    return z.cities.some(function (c) { return city.trim().indexOf(c) >= 0 || c.indexOf(city.trim()) >= 0; });
  });
  if (!zone) {
    return [ { id: 'quote', label: 'استعلام هزینه ارسال برای ' + (city || 'این شهر'), cost: null, eta: 'بعد از تماس' } ];
  }
  return [
    { id: 'zone', label: 'ارسال با پست ' + zone.label, cost: zone.cost, eta: zone.eta },
    { id: 'express', label: s.express.label, cost: s.express.cost, eta: s.express.eta }
  ];
}

function renderCheckout() {
  var cart = loadCart();
  var t = cartTotals(cart);
  var shipOpts = detectShippingOptions(checkoutState.city);
  var selected = shipOpts.find(function (o) { return o.id === checkoutState.shipping; }) || shipOpts[0];
  checkoutState.shipping = selected.id;
  var grandTotal = t.subtotal + (selected.cost || 0);

  $('#checkoutBody').innerHTML = [
    '<div class="sh-co-step">',
      '<h3>تسویه‌حساب</h3>',
      '<p class="sub">این یک ثبت سفارش <b>آزمایشی</b> است — در نمونه نمایشی، هیچ پرداخت واقعی انجام نمی‌شود.</p>',
      '<form id="coForm" class="sh-co-form" autocomplete="on">',
        '<div class="sh-form-field"><label>نام و نام خانوادگی</label><input type="text" name="fullName" value="', checkoutState.fullName, '" required></div>',
        '<div class="sh-form-field"><label>موبایل</label><input type="tel" name="phone" value="', checkoutState.phone, '" required inputmode="numeric"></div>',
        '<div class="sh-form-field"><label>شهر مقصد</label><input type="text" name="city" value="', checkoutState.city, '" placeholder="مثلاً تهران، اصفهان…" required></div>',
        '<div class="sh-form-field"><label>کد پستی</label><input type="text" name="postal" value="', checkoutState.postal, '" inputmode="numeric"></div>',
        '<div class="sh-form-field sh-form-field--full"><label>نشانی کامل</label><textarea name="address" rows="2" required>', checkoutState.address, '</textarea></div>',
      '</form>',

      '<div class="sh-pm-row"><span class="sh-pm-row__label">روش ارسال</span>',
        '<div class="sh-co-ship-opts">',
          shipOpts.map(function (o) {
            return '<label class="sh-co-ship-opt ' + (o.id === selected.id ? 'is-active' : '') + '">' +
              '<input type="radio" name="ship" value="' + o.id + '"' + (o.id === selected.id ? ' checked' : '') + '>' +
              '<div class="sh-co-ship-opt__info"><strong>' + o.label + '</strong><span>' + o.eta + '</span></div>' +
              '<span class="sh-co-ship-opt__price">' + (o.cost === 0 ? 'رایگان' : (o.cost == null ? 'استعلام' : fmtPrice(o.cost))) + '</span>' +
            '</label>';
          }).join(''),
        '</div>',
      '</div>',

      '<div class="sh-co-summary">',
        '<div class="sh-co-summary__row"><span>اقلام سبد (', toFa(cart.length), ')</span><span>', fmtPrice(t.subtotal), '</span></div>',
        '<div class="sh-co-summary__row"><span>هزینه ارسال</span><span>', (selected.cost === 0 ? 'رایگان' : (selected.cost == null ? 'استعلام' : fmtPrice(selected.cost))), '</span></div>',
        '<div class="sh-co-summary__row sh-co-summary__row--total"><span>مبلغ نهایی</span><span>', fmtPrice(grandTotal), '</span></div>',
      '</div>',

      '<button type="button" class="sh-btn sh-btn--primary sh-btn--block" id="btnPlaceOrder"' + (selected.cost == null ? ' disabled' : '') + '>',
        (selected.cost == null ? 'ابتدا هزینه ارسال را استعلام کنید' : 'ثبت سفارش آزمایشی'),
      '</button>',
    '</div>'
  ].join('');

  // Bind form
  var form = $('#coForm');
  form.addEventListener('input', function (e) {
    checkoutState[e.target.name] = e.target.value;
    if (e.target.name === 'city') {
      // Re-render shipping options
      renderCheckout();
    }
  });
  $$('#checkoutBody input[name="ship"]').forEach(function (r) {
    r.addEventListener('change', function () {
      checkoutState.shipping = r.value;
      renderCheckout();
    });
  });

  var btn = $('#btnPlaceOrder');
  if (btn) btn.addEventListener('click', function () {
    if (!checkoutState.fullName || !checkoutState.phone || !checkoutState.city || !checkoutState.address) {
      alert('لطفاً اطلاعات لازم را کامل کنید.');
      return;
    }
    submitOrder(selected, grandTotal);
  });
}

function submitOrder(shipping, total) {
  var orderNo = 'SH-' + Date.now().toString().slice(-7);
  var order = {
    id: orderNo,
    customer: Object.assign({}, checkoutState),
    shipping: shipping,
    total: total,
    cart: loadCart(),
    at: new Date().toISOString()
  };
  try {
    var all = JSON.parse(localStorage.getItem('shahab_orders') || '[]');
    all.push(order);
    localStorage.setItem('shahab_orders', JSON.stringify(all));
  } catch (e) {}
  // Clear cart
  saveCart([]);
  $('#checkoutBody').innerHTML = [
    '<div class="sh-success">',
      '<div class="sh-success__check">✓</div>',
      '<h3>سفارش آزمایشی ثبت شد</h3>',
      '<p>کد پیگیری سفارش شما:</p>',
      '<p class="sh-success__order"><b>', orderNo, '</b></p>',
      '<p>روش ارسال: <b>', shipping.label, '</b></p>',
      '<p>مبلغ: <b>', fmtPrice(total), '</b></p>',
      '<p style="margin:16px 0 20px;color:var(--sh-ink-3);font-size:13px">این سفارش <b>نمایشی</b> است. در نسخه واقعی، به درگاه پرداخت هدایت می‌شوید.</p>',
      '<button type="button" class="sh-btn sh-btn--primary" data-close-modal>ادامه خرید</button>',
    '</div>'
  ].join('');
  // re-bind close
  $$('[data-close-modal]').forEach(function (b) { b.onclick = function () { closeModal('#checkoutModal'); closeModal('#productModal'); closeModal('#infoModal'); }; });
}

// =========================================================================
//  SIZE GUIDE TABS — سوئیچ بین جدول‌های تی‌شرت/کاپشن/شلوار/کمربند
// =========================================================================
function setupSizeGuideTabs() {
  var tabs = $$('.sh-sg-tab');
  var panels = $$('.sh-sg-panel');
  if (!tabs.length) return;
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var target = t.dataset.sgTab;
      tabs.forEach(function (x) {
        var active = x.dataset.sgTab === target;
        x.classList.toggle('is-active', active);
        x.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('is-active', p.dataset.sgPanel === target);
      });
    });
  });
}

// =========================================================================
//  SIZE GUIDE — جدول کامل راهنمای سایز بر اساس برند (برای modal — استفاده قدیمی)
// =========================================================================
function sizeGuideHTML() {
  return [
    '<div class="sh-info sh-sizeguide">',
      '<h3>📏 راهنمای کامل سایز بوتیک شهاب</h3>',
      '<p class="sh-sizeguide__intro">با این راهنما، بدون تردید بهترین سایز را انتخاب کنید. همه اندازه‌ها بر حسب <b>سانتی‌متر</b> هستند.</p>',

      // --- نحوه اندازه‌گیری ---
      '<details class="sh-sizeguide__howto" open>',
        '<summary>📐 چطور خودتان را اندازه بگیرید؟</summary>',
        '<div class="sh-sizeguide__howto-body">',
          '<div class="sh-howto-item"><b>۱. دور سینه</b> — نوار متر را دور پهن‌ترین قسمت سینه بپیچید (زیر بغل‌ها). بدون فشار، صاف.</div>',
          '<div class="sh-howto-item"><b>۲. دور کمر</b> — باریک‌ترین قسمت کمر، معمولاً کمی بالای ناف.</div>',
          '<div class="sh-howto-item"><b>۳. دور باسن</b> — پهن‌ترین قسمت باسن (برای شلوار و ست).</div>',
          '<div class="sh-howto-item"><b>۴. طول آستین</b> — از پایین شانه تا مچ دست، در حالت کمی خم.</div>',
          '<div class="sh-howto-item"><b>۵. قد پا</b> — از کمر تا کف پا، از کنار (برای شلوار).</div>',
          '<p class="sh-sizeguide__tip">💡 توصیه: نوار متر پارچه‌ای استفاده کنید. دوست یا عضوی از خانواده کمک کند تا اندازه دقیق‌تر باشد.</p>',
        '</div>',
      '</details>',

      // --- تی‌شرت و پیراهن ---
      '<h4 class="sh-sizeguide__h4">👕 تی‌شرت و پیراهن مردانه</h4>',
      '<div class="sh-size-table-wrap">',
        '<table class="sh-size-table">',
          '<thead><tr><th>سایز</th><th>دور سینه</th><th>دور کمر</th><th>طول لباس</th><th>طول آستین</th></tr></thead>',
          '<tbody>',
            '<tr><td><b>S</b></td><td>۹۲–۹۶</td><td>۷۶–۸۰</td><td>۶۸</td><td>۲۰</td></tr>',
            '<tr><td><b>M</b></td><td>۹۶–۱۰۰</td><td>۸۰–۸۴</td><td>۷۰</td><td>۲۱</td></tr>',
            '<tr><td><b>L</b></td><td>۱۰۰–۱۰۴</td><td>۸۴–۸۸</td><td>۷۲</td><td>۲۲</td></tr>',
            '<tr><td><b>XL</b></td><td>۱۰۴–۱۰۸</td><td>۸۸–۹۴</td><td>۷۴</td><td>۲۳</td></tr>',
            '<tr><td><b>XXL</b></td><td>۱۰۸–۱۱۴</td><td>۹۴–۱۰۰</td><td>۷۶</td><td>۲۴</td></tr>',
          '</tbody>',
        '</table>',
      '</div>',

      // --- کاپشن ---
      '<h4 class="sh-sizeguide__h4">🧥 کاپشن مردانه</h4>',
      '<p class="sh-sizeguide__note">کاپشن‌ها کمی گشادتر از تی‌شرت دوخته می‌شوند تا روی لباس زیر جا بگیرند.</p>',
      '<div class="sh-size-table-wrap">',
        '<table class="sh-size-table">',
          '<thead><tr><th>سایز</th><th>دور سینه</th><th>دور کمر</th><th>طول پشت</th><th>طول آستین</th></tr></thead>',
          '<tbody>',
            '<tr><td><b>S</b></td><td>۹۶–۱۰۰</td><td>۸۲–۸۶</td><td>۶۸</td><td>۶۲</td></tr>',
            '<tr><td><b>M</b></td><td>۱۰۰–۱۰۴</td><td>۸۶–۹۰</td><td>۷۰</td><td>۶۳</td></tr>',
            '<tr><td><b>L</b></td><td>۱۰۴–۱۰۸</td><td>۹۰–۹۴</td><td>۷۲</td><td>۶۴</td></tr>',
            '<tr><td><b>XL</b></td><td>۱۰۸–۱۱۲</td><td>۹۴–۱۰۰</td><td>۷۴</td><td>۶۵</td></tr>',
            '<tr><td><b>XXL</b></td><td>۱۱۲–۱۱۸</td><td>۱۰۰–۱۰۶</td><td>۷۶</td><td>۶۶</td></tr>',
          '</tbody>',
        '</table>',
      '</div>',

      // --- شلوار ---
      '<h4 class="sh-sizeguide__h4">👖 شلوار مردانه</h4>',
      '<p class="sh-sizeguide__note">سایز شلوار معمولاً با عدد اینچی (دور کمر) نمایش داده می‌شود. اگر بین دو سایز بودید، از اندازه دور باسن کمک بگیرید.</p>',
      '<div class="sh-size-table-wrap">',
        '<table class="sh-size-table">',
          '<thead><tr><th>سایز</th><th>دور کمر</th><th>دور باسن</th><th>قد پا</th></tr></thead>',
          '<tbody>',
            '<tr><td><b>۳۰</b></td><td>۷۶–۷۸</td><td>۹۲–۹۴</td><td>۹۸–۱۰۰</td></tr>',
            '<tr><td><b>۳۲</b></td><td>۸۰–۸۲</td><td>۹۶–۹۸</td><td>۱۰۰–۱۰۲</td></tr>',
            '<tr><td><b>۳۴</b></td><td>۸۴–۸۶</td><td>۱۰۰–۱۰۲</td><td>۱۰۲–۱۰۴</td></tr>',
            '<tr><td><b>۳۶</b></td><td>۸۸–۹۰</td><td>۱۰۴–۱۰۶</td><td>۱۰۴–۱۰۶</td></tr>',
            '<tr><td><b>۳۸</b></td><td>۹۲–۹۴</td><td>۱۰۸–۱۱۰</td><td>۱۰۴–۱۰۶</td></tr>',
            '<tr><td><b>۴۰</b></td><td>۹۶–۹۸</td><td>۱۱۲–۱۱۴</td><td>۱۰۴–۱۰۶</td></tr>',
          '</tbody>',
        '</table>',
      '</div>',

      // --- کمربند ---
      '<h4 class="sh-sizeguide__h4">⌚ کمربند</h4>',
      '<p class="sh-sizeguide__note">سایز کمربند = دور کمر + ۵ تا ۱۰ سانتی‌متر. برای تناسب بهتر، یه سایز بزرگ‌تر از دور کمر خودتان انتخاب کنید.</p>',
      '<div class="sh-size-table-wrap">',
        '<table class="sh-size-table">',
          '<thead><tr><th>سایز کمربند</th><th>دور کمر شما</th><th>مناسب برای</th></tr></thead>',
          '<tbody>',
            '<tr><td><b>۸۵</b></td><td>۷۵–۸۰</td><td>سایز شلوار ۲۸–۳۰</td></tr>',
            '<tr><td><b>۹۰</b></td><td>۸۰–۸۵</td><td>سایز شلوار ۳۰–۳۲</td></tr>',
            '<tr><td><b>۹۵</b></td><td>۸۵–۹۰</td><td>سایز شلوار ۳۲–۳۴</td></tr>',
            '<tr><td><b>۱۰۰</b></td><td>۹۰–۹۵</td><td>سایز شلوار ۳۴–۳۶</td></tr>',
            '<tr><td><b>۱۰۵</b></td><td>۹۵–۱۰۰</td><td>سایز شلوار ۳۶–۳۸</td></tr>',
            '<tr><td><b>۱۱۰</b></td><td>۱۰۰–۱۰۵</td><td>سایز شلوار ۳۸–۴۰</td></tr>',
          '</tbody>',
        '</table>',
      '</div>',

      // --- تفاوت بین برندها ---
      '<h4 class="sh-sizeguide__h4">🏷️ تفاوت سایز در برندهای مختلف</h4>',
      '<p class="sh-sizeguide__note">همه برندها از این چارت استفاده نمی‌کنند. طبق تجربه ما:</p>',
      '<div class="sh-brand-grid">',
        '<div class="sh-brand-card"><div class="sh-brand-card__name">🇰🇷 آسیایی / چینی</div><div class="sh-brand-card__note">Y-3 · Chrome Hearts · FCB · Honda · Adidas Originals</div><div class="sh-brand-card__rec"><b>یک سایز بزرگ‌تر بگیرید.</b> این برندها معمولاً کوچک‌تر دوخته می‌شوند.</div></div>',
        '<div class="sh-brand-card"><div class="sh-brand-card__name">🇪🇺 اروپایی</div><div class="sh-brand-card__note">Polo · Armor of God · Keiton</div><div class="sh-brand-card__rec">مطابق چارت. سایز استاندارد خود را بگیرید.</div></div>',
        '<div class="sh-brand-card"><div class="sh-brand-card__name">🇹🇷 ترکی</div><div class="sh-brand-card__note">Jean brands · DN Fashion</div><div class="sh-brand-card__rec">معمولاً سایز به سایز. اگر بین دو سایز بودید، کوچک‌تر را بگیرید.</div></div>',
        '<div class="sh-brand-card"><div class="sh-brand-card__name">🇮🇷 ایرانی</div><div class="sh-brand-card__note">تولید داخل</div><div class="sh-brand-card__rec"><b>یک سایز بزرگ‌تر بگیرید.</b> اغلب برندهای داخلی کمی کوچک‌تر دوخته می‌شوند.</div></div>',
      '</div>',

      // --- نکات طلایی ---
      '<div class="sh-sizeguide__tips">',
        '<h4 class="sh-sizeguide__h4" style="margin-top:0">✨ نکات طلایی</h4>',
        '<ul>',
          '<li>بین دو سایز مردد هستید؟ <b>سایز بزرگ‌تر</b> را بگیرید — راحت‌تر و قابل اصلاح است.</li>',
          '<li>برای بدن ورزشکاری و شانه پهن، سایز از روی <b>دور سینه</b> انتخاب کنید نه دور کمر.</li>',
          '<li>طرح کاپشن هاوایی یا اوورسایز؟ <b>یک سایز بزرگ‌تر</b> برای افتادگی بهتر.</li>',
          '<li>تا <b>۷ روز</b> پس از تحویل، تعویض سایز رایگان است (با حفظ برچسب و پلمب).</li>',
          '<li>هنوز مطمئن نیستید؟ با <a href="tel:+989179070540" dir="ltr">۰۹۱۷۹۰۷۰۵۴۰</a> در تماس باشید یا به واتساپ ما پیام بدهید.</li>',
        '</ul>',
      '</div>',

    '</div>'
  ].join('');
}

// =========================================================================
//  INFO MODAL
// =========================================================================
function openInfoModal(kind) {
  var body = $('#infoBody');
  var s = SHAHAB.settings.shipping;
  var zones = s.zones.map(function (z) { return '<li><b>' + z.label + '</b> (' + z.cities.join('، ') + '): ' + fmtPrice(z.cost) + ' — ' + z.eta + '</li>'; }).join('');
  var content = {
    shipping: '<div class="sh-info"><h3>روش‌های ارسال</h3>' +
      '<ul>' +
        '<li><b>' + s.local.label + ':</b> رایگان — ' + s.local.eta + '</li>' +
        '<li><b>' + s.express.label + ':</b> ' + fmtPrice(s.express.cost) + ' — ' + s.express.eta + '</li>' +
        zones +
      '</ul>' +
      '<p>اگر مقصد شما در فهرست نیست، هزینه ارسال پس از تماس اعلام و در سفارش منظور می‌شود.</p>' +
      '</div>',
    size: sizeGuideHTML(),
    exchange: '<div class="sh-info"><h3>شرایط تعویض سایز</h3>' +
      '<p>تا <b>۷ روز</b> بعد از تحویل سفارش، در صورت عدم استفاده و پلمب بودن برچسب محصول، می‌توانید سایز را بدون پرداخت هزینه اضافی تعویض کنید. هزینه ارسال رفت و برگشت بر عهده مشتری است، مگر در تهران که خود بوتیک آن را پوشش می‌دهد.</p>' +
      '<p><small>شرایط دقیق تعویض پس از تحویل سفارش توسط مالک بوتیک قابل تنظیم است.</small></p>' +
      '</div>',
    contact: '<div class="sh-info"><h3>تماس با بوتیک شهاب</h3>' +
      '<p>📍 ایران، استان فارس، شهر اوز — پاساژ شهرداری</p>' +
      '<p>📞 <a href="tel:+989179070540" dir="ltr" style="color:var(--sh-maroon);font-weight:700">۰۹۱۷ ۹۰۷ ۰۵۴۰</a></p>' +
      '<p>💬 <a href="https://wa.me/989179070540" target="_blank" rel="noopener" style="color:var(--sh-maroon);font-weight:700">واتساپ بوتیک</a></p>' +
      '<p>📷 <a href="https://instagram.com/shahab.boutique" target="_blank" rel="noopener" style="color:var(--sh-maroon);font-weight:700">اینستاگرام</a></p>' +
      '<p>ساعات پاسخگویی: شنبه تا پنج‌شنبه، ۹ تا ۲۲</p>' +
      '</div>'
  };
  body.innerHTML = content[kind] || '<p>محتوایی یافت نشد.</p>';
  openModal('#infoModal');
}

// =========================================================================
//  MODAL HELPERS
// =========================================================================
function openModal(sel) {
  var m = $(sel);
  if (!m) return;
  m.classList.add('is-open');
  m.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
}
function closeModal(sel) {
  var m = $(sel);
  if (!m) return;
  m.classList.remove('is-open');
  m.setAttribute('aria-hidden','true');
  document.body.style.overflow = '';
}

// =========================================================================
//  INIT
// =========================================================================
document.addEventListener('DOMContentLoaded', function () {
  setupHeroEntrance();
  buildHeroSeasons();
  buildCategoryCards();
  buildFilterChips();
  setupSizeGuideTabs();   // تب‌های جدول راهنمای سایز
  applyHashSeason();        // اگر URL شامل #season-X باشد، فیلتر اعمال شود
  updateCartBadge();
  renderCart();

  // کلید «همه محصولات ✕» → پاک کردن فیلتر فصل
  var btnClearSeason = $('#btnClearSeason');
  if (btnClearSeason) btnClearSeason.addEventListener('click', function () { selectSeason(null); });

  // لینک «همه محصولات» در هیرو
  var heroShowAll = $('#heroShowAll');
  if (heroShowAll) heroShowAll.addEventListener('click', function (e) {
    e.preventDefault();
    selectSeason(null);
  });

  // تغییر URL (back/forward) هم فیلتر فصل را بروز کند
  window.addEventListener('hashchange', applyHashSeason);
  window.addEventListener('popstate', applyHashSeason);

  // Category filter (optional - only if element exists)
  $$('#filterCategory [data-cat-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#filterCategory [data-cat-filter]').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      currentFilter = b.dataset.catFilter;
      renderProducts();
    });
  });
  // Season filter (optional)
  $$('#filterSeason [data-season-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#filterSeason [data-season-filter]').forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      currentSeason = b.dataset.seasonFilter;
      renderProducts();
    });
  });

  // Price slider (optional)
  if ($('#priceMin') && $('#priceMax')) setupPriceSlider();

  var inStockEl = $('#filterInStock');
  if (inStockEl) inStockEl.addEventListener('change', function (e) {
    inStockOnly = e.target.checked;
    renderProducts();
  });
  function resetAllFilters() {
    currentFilter = 'all'; currentSeason = 'all'; currentSearch = ''; inStockOnly = false;
    priceMinSel = 0; priceMaxSel = 3000000;
    if ($('#filterInStock')) $('#filterInStock').checked = false;
    if ($('#searchInput')) $('#searchInput').value = '';
    $$('#filterCategory [data-cat-filter]').forEach(function (x) { x.classList.toggle('is-active', x.dataset.catFilter === 'all'); });
    $$('#filterSeason [data-season-filter]').forEach(function (x) { x.classList.toggle('is-active', x.dataset.seasonFilter === 'all'); });
    var pMin = $('#priceMin'), pMax = $('#priceMax');
    if (pMin && pMax) { pMin.value = 0; pMax.value = 3000000; updatePriceUI(); }
    renderProducts();
  }
  var btnReset = $('#btnResetFilters'); if (btnReset) btnReset.addEventListener('click', resetAllFilters);
  var btnClear = $('#btnClearFilters'); if (btnClear) btnClear.addEventListener('click', resetAllFilters);

  // Search
  $('#btnSearchOpen').addEventListener('click', function () {
    var bar = $('#searchBar');
    bar.hidden = false;
    setTimeout(function () { $('#searchInput').focus(); }, 50);
  });
  $('#btnSearchClose').addEventListener('click', function () {
    $('#searchBar').hidden = true;
    $('#searchInput').value = '';
    currentSearch = '';
    renderProducts();
  });
  $('#searchInput').addEventListener('input', function (e) {
    currentSearch = e.target.value || '';
    renderProducts();
    // scroll to products
    if (currentSearch) $('#products').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Cart
  $('#btnCartOpen').addEventListener('click', function () { renderCart(); openCart(); });
  $$('[data-close-drawer]').forEach(function (b) { b.addEventListener('click', closeCart); });

  // Menu mobile
  var nav = $('.sh-nav');
  $('#btnMenuOpen').addEventListener('click', function () {
    var isOpen = nav.classList.toggle('is-open');
    $('#btnMenuOpen').setAttribute('aria-expanded', isOpen);
  });
  $$('.sh-nav__link').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('is-open');
      $('#btnMenuOpen').setAttribute('aria-expanded', 'false');
    });
  });

  // Modal close
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close-modal]')) {
      $$('.sh-modal.is-open').forEach(function (m) { closeModal('#' + m.id); });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      $$('.sh-modal.is-open').forEach(function (m) { closeModal('#' + m.id); });
      if ($('#cartDrawer').classList.contains('is-open')) closeCart();
    }
  });

  // Footer info links
  $$('[data-info]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openInfoModal(a.dataset.info); });
  });

  // Category cards click handling is done inside buildCategoryCards()
});

// Expose some helpers for admin.html
window.SHAHAB.helpers = {
  fmtPrice: fmtPrice,
  toFa: toFa,
  calcPrices: calcPrices,
  loadCart: loadCart,
  saveCart: saveCart
};

})();
