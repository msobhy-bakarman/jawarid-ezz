/*! عز البيّاع — إضافة الاقتراحات لعز · v0.1
    ملف منفصل: ما بيغيّرش ezz.js ولا إعداداته. بيقرا window.EZZ_CONFIG وwindow.EZZ_SALES.
    بيشتغل بس لو:
      - EZZ_SALES.enabled = true
      - و rollout = 'beta' والزائر فاتح ?ezz=beta (يتلغى بـ ?ezz=nobeta)،
        أو rollout = رقم من 1 لـ 100 (نسبة الزوار اللي يشوفوه، والباقي مجموعة مقارنة).
    لو أي حاجة فشلت (زد، المنتج، الشبكة) بيسكت، وعز الأساسي يكمّل عادي. */
(function () {
  'use strict';
  if (window.__ezzSalesLoaded) return; window.__ezzSalesLoaded = true;
  var S = window.EZZ_SALES; if (!S || S.enabled === false) return;
  var C = window.EZZ_CONFIG || {};

  /* ---------- مين يشوف الإضافة ---------- */
  var beta = false, on = false;
  try {
    var qm = /[?&]ezz=(beta|nobeta)/.exec(location.search);
    if (qm) sessionStorage.setItem('ezzs_beta', qm[1] === 'beta' ? '1' : '0');
    beta = sessionStorage.getItem('ezzs_beta') === '1';
    if (beta) on = true;
    else if (typeof S.rollout === 'number' && S.rollout > 0) {
      var v = localStorage.getItem('ezzs_v');
      if (v !== 'on' && v !== 'off') { v = Math.random() * 100 < S.rollout ? 'on' : 'off'; localStorage.setItem('ezzs_v', v); }
      on = v === 'on';
      (window.dataLayer = window.dataLayer || []).push({ event: 'ezz_variant', ezz_variant: v });
      try { if (window.gtag) gtag('set', 'user_properties', { ezz_variant: v }); } catch (e) { }
    }
  } catch (e) { }
  if (!on) return;

  function log() { if (beta) try { console.log.apply(console, ['[عز البيّاع]'].concat([].slice.call(arguments))); } catch (e) { } }
  function track(a, msg) { try { if (window.Ezz && Ezz.track) Ezz.track(a, msg); } catch (e) { } }
  function norm(id) { return String(id == null ? '' : id).replace(/-/g, '').toLowerCase(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { n = Math.round(n * 100) / 100; return (n % 1 ? n.toFixed(2) : String(n)); }

  var GOAL = C.freeShippingAt || 250, MAXG = (S.maxWeightKg || 10) * 1000;
  var PAIRS = {}; Object.keys(S.pairs || {}).forEach(function (k) { PAIRS[norm(k)] = (S.pairs[k] || []).map(norm); });
  var FILL = (S.fillers || []).map(norm);
  var TX = Object.assign({
    pairTitle: 'الناس اللي تاخذ هذا، تاخذ معه:',
    cartPairTitle: 'يكمّل طلبك:',
    closesGap: 'ضيفه، وطلبك يوصلك ببلاش 🚚',
    nearGap: 'يقرّبك من الشحن المجاني',
    add: 'ضيف', added: '✓ انضاف', view: 'شوفه',
    freeNow: 'أبشر! الشحن علينا',
    freeNowSub: 'سلتك عدّت حد الشحن المجاني.',
    heavy: 'طلبك أثقل من {kg} كيلو',
    heavySub: 'الشحن المجاني يشمل الطلبات لحد {kg} كيلو، وطلبك يتشحن بالسعر العادي. لو للمشروع، أطلع لك سعر جملة.',
    bundle: '🎁 ضيف قطعة كمان من المحاصيل المختارة، والثالثة هدية علينا'
  }, S.texts || {});
  function t(s) { return String(s || '').replace(/\{kg\}/g, MAXG / 1000); }

  /* ---------- قراءة السلة والمنتجات من زد ---------- */
  function readCart() {
    return Promise.resolve().then(function () { return zid.cart.get(); }).then(function (c) {
      var d = c && (c.data || c); d = (d && (d.cart || d)) || {};
      var tot = (d.totals || []).filter(function (x) { return x.code === 'total'; })[0];
      var items = (d.products || []).map(function (p) { return { id: norm(p.product_id), qty: +p.quantity || 0, w: +p.weight || 0 }; });
      var w = d.products_weight != null ? +d.products_weight : items.reduce(function (s, i) { return s + i.w * i.qty; }, 0);
      return { total: tot ? +tot.value : 0, weight: w, items: items };
    });
  }
  var cache = {};
  function product(id) {
    id = norm(id);
    if (cache[id]) return cache[id];
    cache[id] = Promise.resolve().then(function () { return zid.products.get(id); }).then(function (r) {
      var d = r && (r.data || r); d = d && (d.product || d);
      if (!d || !d.id) throw new Error('no product');
      var name = typeof d.name === 'string' ? d.name : (d.name && (d.name.ar || d.name.en)) || '';
      var im = d.images && d.images[0], img = '';
      if (im) img = im.image ? (im.image.small || im.image.thumbnail || im.image.medium || im.image.full_size || '') : ((im.thumbs && (im.thumbs.thumbnail || im.thumbs.small)) || im.origin || '');
      var w = d.weight, unit = w && String(w.unit || 'g').toLowerCase();
      var g = w ? (+w.value || 0) * ({ kg: 1000, g: 1, lb: 453.6, oz: 28.35 }[unit] || 1) : 0;
      var price = +(d.gross_sale_price || d.sale_price || d.gross_price || d.price) || 0;
      var stock = d.is_infinite ? 999 : +(d.quantity != null ? d.quantity : 1);
      return {
        id: id, name: name, img: img, g: g, price: price, stock: stock,
        options: !!(d.has_options || d.has_fields || (d.variants && d.variants.length) || (d.options && d.options.length)),
        url: d.html_url || ('/products/' + id), live: d.is_published !== false
      };
    }).catch(function (e) { log('ما قدرتش أجيب المنتج', id, e); delete cache[id]; return null; });
    return cache[id];
  }

  /* ---------- اختيار الاقتراح ---------- */
  // base = منتجات بندوّر على اللي بيتشال معاها · useFill = نكمّل بمنتجات الشحن المجاني لو فيه فرق
  function pick(c, base, useFill) {
    var inCart = {}; c.items.forEach(function (i) { inCart[i.id] = 1; });
    var left = GOAL - c.total, light = c.weight <= MAXG, fill = useFill && left > 0 && light;
    var cands = [], pairSet = {};
    base.forEach(function (b) { (PAIRS[b] || []).forEach(function (x) { if (!inCart[x] && base.indexOf(x) < 0 && cands.indexOf(x) < 0) { cands.push(x); pairSet[x] = 1; } }); });
    if (fill) FILL.forEach(function (x) { if (!inCart[x] && cands.indexOf(x) < 0) cands.push(x); });
    if (!cands.length) return Promise.resolve(null);
    return Promise.all(cands.slice(0, 8).map(product)).then(function (list) {
      list = list.filter(function (p) { return p && p.live && p.stock > 0 && (!light || c.weight + p.g <= MAXG); });
      if (!list.length) return null;
      if (fill) { var closes = list.filter(function (p) { return p.price >= left; }); if (closes.length) return { p: closes[0], closes: true, left: left }; }
      var paired = list.filter(function (p) { return pairSet[p.id]; });
      if (paired.length) return { p: paired[0], closes: false, left: left };
      // منتج «يكمّل الفرق» من غير علاقة بالسلة: بس لو الفرق صغير (افتراضي ١٠٠ ريال)
      if (fill && left <= (S.nearGapMax || 100)) return { p: list[0], closes: false, left: left, fill: true };
      return null;
    });
  }

  /* ---------- الشكل ---------- */
  var css = '' +
    '.ezzs{margin-top:10px;padding-top:9px;border-top:1.5px dashed var(--ezz-line,#E8D3B0);animation:ezzsIn .35s ease}' +
    '.ezzs-h{font-size:12.5px;font-weight:800;color:var(--ezz-brand,#C15546);margin-bottom:6px}' +
    '.ezzs-row{display:flex;align-items:center;gap:9px}' +
    '.ezzs-row img{width:46px;height:46px;border-radius:10px;object-fit:contain;background:#fff;border:1.5px solid var(--ezz-line,#E8D3B0);flex:none;margin:0}' +
    '.ezzs-i{flex:1;min-width:0;line-height:1.35}.ezzs-i b{display:block;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '.ezzs-i span{font-size:12.5px;color:#6d5a4c;font-weight:700}' +
    '.ezzs-b{flex:none;border:0;border-radius:10px;padding:8px 13px;font-weight:800;font-size:13.5px;background:var(--ezz-ink,#2B1A12);color:var(--ezz-soft,#FFF4DC)!important;cursor:pointer;font-family:inherit;text-decoration:none!important;line-height:1.3}' +
    '.ezzs-b.ok{background:var(--ezz-ok,#4FA36B);color:#fff!important}.ezzs-b[disabled]{opacity:.75;cursor:default}' +
    '.ezzs-bundle{display:block;margin-top:8px;font-size:12.5px;font-weight:700;color:var(--ezz-ink,#2B1A12)!important;background:var(--ezz-soft,#FFF4DC);border:1.5px solid var(--ezz-line,#E8D3B0);border-radius:10px;padding:6px 9px;text-decoration:none!important}' +
    '.ezz-cartstrip .ezzs{margin-top:8px;padding-top:8px}.ezz-cartstrip .ezzs-row img{width:40px;height:40px}' +
    '@keyframes ezzsIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}';

  function recHtml(r, title, bundle) {
    var h = '';
    if (r) {
      var p = r.p, head = r.closes ? TX.closesGap : (r.fill ? TX.nearGap : title);
      var btn = p.options
        ? '<a class="ezzs-b" href="' + esc(p.url) + '" data-ezzs-go="' + esc(p.id) + '">' + esc(TX.view) + '</a>'
        : '<button type="button" class="ezzs-b" data-ezzs-add="' + esc(p.id) + '">' + esc(TX.add) + '</button>';
      h += '<div class="ezzs-h">' + esc(head) + '</div><div class="ezzs-row">' + (p.img ? '<img alt="" src="' + esc(p.img) + '">' : '') +
        '<div class="ezzs-i"><b>' + esc(p.name) + '</b><span>' + money(p.price) + ' ر.س</span></div>' + btn + '</div>';
    }
    if (bundle) h += '<a class="ezzs-bundle" href="' + esc(bundle) + '" data-ezzs-bundle="1">' + esc(TX.bundle) + '</a>';
    return h ? '<div class="ezzs">' + h + '</div>' : '';
  }
  function bundleLink(c) {
    var B = S.bundle; if (!B || !B.products) return null;
    var today = new Date(); today = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
    if ((B.start && today < B.start) || (B.end && today > B.end)) return null;
    var ids = B.products.map(norm), units = 0;
    c.items.forEach(function (i) { if (ids.indexOf(i.id) > -1) units += i.qty; });
    return units % 2 === 1 ? (B.url || '/') : null;
  }

  /* ---------- تحديث شريط الشحن في كارت عز بعد الإضافة ---------- */
  function refreshProgress(c) {
    if (!card) return;
    var pr = card.querySelector('.ezz-progress'); if (!pr) return;
    if (c.weight > MAXG) return heavyFix(c);
    var i = pr.querySelector('i'), sm = pr.querySelector('small');
    if (i) i.style.width = Math.min(100, c.total / GOAL * 100) + '%';
    if (c.total >= GOAL) {
      if (sm) sm.textContent = 'وصلت للشحن المجاني ✓';
      var tx = card.querySelector('.ezz-text'); if (tx) tx.innerHTML = esc(TX.freeNow) + '<small>' + esc(TX.freeNowSub) + '</small>';
    } else if (sm) sm.textContent = c.total.toFixed(2) + ' من ' + GOAL + ' ريال';
  }
  // عز الأساسي بيقول «والشحن علينا» حتى لو السلة فوق حد الوزن. هنا بنصحّحها.
  function heavyFix(c) {
    var tx = card && card.querySelector('.ezz-text'), pr = card && card.querySelector('.ezz-progress');
    if (!tx || !pr) return;
    tx.innerHTML = esc(t(TX.heavy)) + '<small>' + esc(t(TX.heavySub)) + '</small>';
    pr.parentNode.removeChild(pr);
    track('heavy_cart', Math.round(c.weight / 1000) + 'kg');
  }

  /* ---------- الحقن في كارت عز ---------- */
  var card, busy = false, lastEngage = 0, xAt = 0, prodDone = '', holdT = null;
  var path = decodeURIComponent(location.pathname);
  function productId() {
    var mt = document.querySelector('meta[property="product:retailer_item_id"]');
    return mt ? norm(mt.getAttribute('content')) : '';
  }
  function insert(where, html, stamp, what) {
    if (!html || !where || where.querySelector('.ezzs')) return;
    if (stamp && !card.contains(stamp)) return;   // الرسالة اتغيّرت أثناء التحميل
    where.insertAdjacentHTML('beforeend', html);
    track('rec_shown', what);
  }
  function scan() {
    if (!card || busy || !card.classList.contains('on') || card.querySelector('.ezzs')) return;
    var tx = card.querySelector('.ezz-text');
    if (!tx || tx.querySelector('.ezz-typing') || card.querySelector('.ezz-menu,.ezz-slide')) return;
    if (card.querySelector('.ezz-progress')) {
      busy = true;
      readCart().then(function (c) {
        if (c.weight > MAXG) { heavyFix(c); return pick(c, c.items.map(function (i) { return i.id; }), false).then(function (r) { insert(card, recHtml(r, TX.cartPairTitle, bundleLink(c)), tx, r ? r.p.id : 'bundle'); }); }
        return pick(c, c.items.map(function (i) { return i.id; }), true).then(function (r) {
          insert(card, recHtml(r, TX.cartPairTitle, bundleLink(c)), tx, r ? (r.closes ? 'gap:' : 'pair:') + r.p.id : 'bundle');
        });
      }).catch(function (e) { log('السلة', e); }).then(function () { busy = false; });
      return;
    }
    if (/^\/products\/.+/.test(path) && prodDone !== path) {
      var pid = productId(); if (!pid || !PAIRS[pid]) { prodDone = path; return; }
      busy = true;
      readCart().catch(function () { return { total: 0, weight: 0, items: [] }; }).then(function (c) {
        return pick(c, [pid], false).then(function (r) { if (r) { prodDone = path; insert(card, recHtml(r, TX.pairTitle), tx, 'product:' + r.p.id); } });
      }).catch(function (e) { log('صفحة المنتج', e); }).then(function () { busy = false; });
    }
  }
  // السلة الجانبية: سطر اقتراح تحت رسالة عز، بعد ما عز يخلّص رسم رسالته
  var stripSeen = 0, stripBusy = false;
  function scanStrip() {
    var st = document.querySelector('.block-side-cart.show .ezz-cartstrip');
    if (!st) { stripSeen = 0; return; }
    if (!stripSeen) stripSeen = Date.now();
    if (stripBusy || Date.now() - stripSeen < 1500 || st.querySelector('.ezzs')) return;
    var inner = st.lastElementChild; if (!inner) return;
    stripBusy = true;
    readCart().then(function (c) {
      return pick(c, c.items.map(function (i) { return i.id; }), true).then(function (r) {
        if (!inner.querySelector('.ezzs')) { var h = recHtml(r, TX.cartPairTitle, bundleLink(c)); if (h) { inner.insertAdjacentHTML('beforeend', h); track('rec_shown', 'strip:' + (r ? r.p.id : 'bundle')); } }
      });
    }).catch(function (e) { log('السلة الجانبية', e); }).then(function () { stripBusy = false; });
  }

  /* ---------- الإضافة للسلة ---------- */
  function add(id, btn) {
    btn.disabled = true; btn.textContent = '…';
    Promise.resolve().then(function () { return zid.cart.addProduct({ product_id: id, quantity: 1 }); }).then(function (r) {
      if (r && (r.status === 'error' || r.success === false)) throw r;
      btn.textContent = TX.added; btn.classList.add('ok');
      track('rec_add', id);
      try { if (zid.cart.refetchCartAPI) zid.cart.refetchCartAPI(); } catch (e) { }
      try { document.dispatchEvent(new CustomEvent('ezz:cart-added', { detail: { product_id: id } })); } catch (e) { }
      lastEngage = Date.now();
      return readCart().then(refreshProgress);
    }).catch(function (e) {
      log('ما قدرتش أضيف، هودّيه لصفحة المنتج', e);
      product(id).then(function (p) { location.href = p ? p.url : '/products/' + id; });
    });
  }
  function onClick(e) {
    var a = e.target.closest && e.target.closest('[data-ezzs-add],[data-ezzs-go],[data-ezzs-bundle]');
    if (!a) return;
    lastEngage = Date.now();
    if (a.dataset.ezzsAdd) { e.preventDefault(); e.stopPropagation(); if (!a.disabled) add(a.dataset.ezzsAdd, a); }
    else if (a.dataset.ezzsGo) track('rec_open', a.dataset.ezzsGo);
    else track('bundle_nudge', 'click');
  }

  /* ---------- لو العميل بيتعامل مع الاقتراح، الكارت يفضل مفتوح ---------- */
  function engaged(e) { if (e.target.closest && e.target.closest('.ezzs')) lastEngage = Date.now(); }
  function hold() {
    if (!card || !card.querySelector('.ezzs') || card.classList.contains('on')) return;
    if (Date.now() - lastEngage > 15000 || Date.now() - xAt < 1500) return;
    card.classList.add('on'); card.style.display = '';
    clearTimeout(holdT);
    (function release() {
      holdT = setTimeout(function () {
        if (!card.classList.contains('on') || !card.querySelector('.ezzs')) return;
        if (Date.now() - lastEngage < 15000) return release();
        card.classList.remove('on');
        setTimeout(function () { if (!card.classList.contains('on')) { card.style.display = 'none'; card.innerHTML = ''; } }, 260);
      }, 2000);
    })();
  }

  /* ---------- البداية ---------- */
  function start() {
    if (!window.zid || !zid.cart || !zid.cart.get || !zid.products || !zid.products.get) return log('مكتبة زد مش متاحة، الإضافة مقفولة');
    var st = document.createElement('style'); st.id = 'ezzs-style'; st.textContent = css; document.head.appendChild(st);
    var debounce;
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].type === 'attributes') { hold(); break; }
      clearTimeout(debounce); debounce = setTimeout(scan, 80);
    }).observe(card, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    card.addEventListener('click', onClick, true);
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ezz-x')) xAt = Date.now(); }, true);
    ['pointerover', 'touchstart', 'focusin'].forEach(function (ev) { card.addEventListener(ev, engaged, { passive: true }); });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ezz-cartstrip')) onClick(e); }, true);
    setInterval(function () { if (document.visibilityState === 'visible') scanStrip(); }, 900);
    log('شغّال ✓', { حد_الشحن: GOAL, حد_الوزن_كجم: MAXG / 1000, منتجات_ليها_اقتراحات: Object.keys(PAIRS).length });
    if (beta) zid.products.get(Object.keys(PAIRS)[0] || '').then(function (r) { log('اختبار قراءة منتج ✓', r); }, function (e) { log('اختبار قراءة منتج ✗', e); });
  }
  var tries = 0;
  (function wait() {
    card = document.querySelector('.ezz-root .ezz-card');
    if (card) return start();
    if (++tries < 50) setTimeout(wait, 400);   // عز مش ظاهر (مقفول أو ?ezz=off) → الإضافة ما تشتغلش
  })();
})();
