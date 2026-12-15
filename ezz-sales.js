/*! عز البيّاع — إضافة النصايح لعز · v0.2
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
  function ss(k, d) { try { var x = sessionStorage.getItem('ezzs_' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }
  function sset(k, x) { try { sessionStorage.setItem('ezzs_' + k, JSON.stringify(x)); } catch (e) { } }

  var GOAL = C.freeShippingAt || 250, MAXG = (S.maxWeightKg || 10) * 1000;
  var PAIRS = {}; Object.keys(S.pairs || {}).forEach(function (k) { PAIRS[norm(k)] = (S.pairs[k] || []).map(norm); });
  var WHY = {}; Object.keys(S.reasons || {}).forEach(function (k) { WHY[norm(k)] = S.reasons[k]; });
  var FILL = (S.fillers || []).map(norm);
  var TX = Object.assign({
    pairTitle: 'نصيحة من عز 💡',
    cartPairTitle: 'نصيحة من عز 💡',
    closesGap: 'باقي لك {left} ريال على الشحن المجاني 🚚',
    nearGap: 'يقرّبك من الشحن المجاني 🚚',
    whyPair: 'أغلب اللي أخذوا هذا المنتج، أخذوا معه هذا.',
    whyCart: 'أغلب اللي طلبوا زي طلبك، أخذوا معه هذا.',
    whyGap: 'ولو ضفته، شحن طلبك يصير علينا.',
    add: '+ ضيفه', no: 'لا، شكرًا', view: 'شوفه', addedShort: '✓ في سلتك',
    added: 'تم، حطّيته في سلتك 👌',
    addedLeft: 'باقي لك {left} ريال والشحن علينا.',
    addedFree: 'وشحن طلبك صار علينا 🎉',
    addedHeavy: 'طلبك فوق {kg} كيلو، فالشحن بالسعر العادي.',
    heavy: 'طلبك أثقل من {kg} كيلو',
    heavySub: 'الشحن المجاني يشمل الطلبات لحد {kg} كيلو، وطلبك يتشحن بالسعر العادي. لو للمشروع، أطلع لك سعر جملة.',
    bundleTitle: 'عرض القهوة ٢+١ ☕',
    bundle: 'عندك في السلة قهوة من المحاصيل المختارة. ضيف قطعة قهوة كمان منها، والثالثة هدية علينا.',
    bundleCta: 'شوف قهوة العرض'
  }, S.texts || {});
  function t(s, left) { return String(s || '').replace(/\{kg\}/g, MAXG / 1000).replace(/\{left\}/g, left != null ? Math.ceil(left) : ''); }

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
    var saved = ss('p_' + id, null);   // نفس المنتج ما يتطلبش من زد تاني لمدة ربع ساعة
    if (saved && Date.now() - saved.at < 900000) return (cache[id] = Promise.resolve(saved.p));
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
    }).then(function (p) { sset('p_' + id, { at: Date.now(), p: p }); return p; }).catch(function (e) { log('ما قدرتش أجيب المنتج', id, e); delete cache[id]; return null; });
    return cache[id];
  }

  /* ---------- العميل قال «لا، شكرًا» ---------- */
  // المنتج اللي رفضه ما يتقترحش تاني في الزيارة، ولو رفض مرتين عز يبطّل يقترح لحد الزيارة الجاية
  function refused() { return ss('no', []); }
  function stopped() { return refused().length >= (S.maxRefusals || 2); }

  /* ---------- اختيار الاقتراح ---------- */
  // base = منتجات بندوّر على اللي بيتشال معاها · useFill = نكمّل بمنتجات الشحن المجاني لو فيه فرق
  function pick(c, base, useFill) {
    if (stopped()) return Promise.resolve(null);
    var skip = {}; c.items.forEach(function (i) { skip[i.id] = 1; }); refused().forEach(function (x) { skip[x] = 1; });
    var left = GOAL - c.total, light = c.weight <= MAXG, fill = useFill && left > 0 && light;
    var cands = [], pairSet = {};
    base.forEach(function (b) { (PAIRS[b] || []).forEach(function (x) { if (!skip[x] && base.indexOf(x) < 0 && cands.indexOf(x) < 0) { cands.push(x); pairSet[x] = 1; } }); });
    if (fill) FILL.forEach(function (x) { if (!skip[x] && cands.indexOf(x) < 0) cands.push(x); });
    if (!cands.length) return Promise.resolve(null);
    // بنجيب المنتجات ٣ ٣ (أقصى ٩)، ونقف أول ما نلاقي اقتراح مناسب، عشان ما نعملش طلبات كتير
    var list = [], i = 0;
    function more() {
      var batch = cands.slice(i, i + 3); i += 3;
      return Promise.all(batch.map(product)).then(function (got) {
        got.forEach(function (p) { if (p && p.live && p.stock > 0 && (!light || c.weight + p.g <= MAXG)) list.push(p); });
        var good = list.some(function (p) { return pairSet[p.id] || (fill && p.price >= left); });
        return (good || i >= cands.length || i >= 9) ? choose() : more();
      });
    }
    return more();
    function choose() {
      if (!list.length) return null;
      if (fill) { var closes = list.filter(function (p) { return p.price >= left; }); if (closes.length) return { p: closes[0], closes: true, left: left, paired: !!pairSet[closes[0].id] }; }
      var paired = list.filter(function (p) { return pairSet[p.id]; });
      if (paired.length) return { p: paired[0], left: left, paired: true };
      // منتج «يكمّل الفرق» من غير علاقة بالسلة: بس لو الفرق صغير (افتراضي ١٠٠ ريال)
      if (fill && left <= (S.nearGapMax || 100)) return { p: list[0], left: left, fill: true };
      return null;
    }
  }

  /* ---------- الشكل ---------- */
  var css = '' +
    '.ezzs{margin-top:10px;padding-top:9px;border-top:1px solid var(--ezz-line,#E8D3B0);animation:ezzsIn .35s ease;transition:opacity .2s;text-align:right}' +
    '.ezzs.bye{opacity:0}' +
    '.ezzs-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}' +
    '.ezzs-h{font-size:12px;font-weight:800;color:var(--ezz-brand,#C15546)}' +
    '.ezzs .ezzs-no{border:0;background:none;color:#a08b79;font-size:11.5px;font-weight:700;cursor:pointer;padding:4px 0;font-family:inherit;line-height:1}' +
    '.ezzs .ezzs-no:hover{color:var(--ezz-ink,#2B1A12)}' +
    '.ezzs-row{display:flex;align-items:center;gap:9px}' +
    '.ezzs-row img{width:40px;height:40px;border-radius:10px;object-fit:contain;background:#fff;box-shadow:0 0 0 1px var(--ezz-line,#E8D3B0);border:0;animation:none;flex:none;margin:0}' +
    '.ezzs-i{flex:1;min-width:0;line-height:1.35}' +
    '.ezzs-i b{display:block;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ezzs-i span{display:block;font-size:12px;color:#6d5a4c;font-weight:700}' +
    '.ezzs .ezzs-b{flex:none;display:inline-flex;align-items:center;gap:4px;border:1.5px solid var(--ezz-ink,#2B1A12);border-radius:99px;padding:5px 12px;margin:0;font-weight:800;font-size:12.5px;background:#fff!important;color:var(--ezz-ink,#2B1A12)!important;cursor:pointer;font-family:inherit;text-decoration:none!important;line-height:1.3;box-shadow:none}' +
    '.ezzs .ezzs-b:hover{background:var(--ezz-ink,#2B1A12)!important;color:#fff!important}' +
    '.ezzs .ezzs-b.ok{background:var(--ezz-ok,#4FA36B)!important;border-color:var(--ezz-ok,#4FA36B);color:#fff!important}.ezzs .ezzs-b[disabled]{opacity:.8;cursor:default}' +
    '.ezzs-why{margin:6px 0 0;font-size:12px;line-height:1.55;color:#7a6656}' +
    '.ezzs .ezzs-bundle{display:block;margin:8px 0 0;padding:0;background:none!important;border:0;border-radius:0;font-size:12px;font-weight:700;color:var(--ezz-brand,#C15546)!important;text-decoration:underline!important;text-underline-offset:3px;box-shadow:none}' +
    '.ezzs-deal .ezzs-b{margin-top:8px}' +
    '.ezz-cartstrip .ezzs{margin-top:9px}' +
    '@keyframes ezzsIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}';

  function recHtml(r, ctx, bundle) {
    // تذكير العرض بيظهر لوحده: لو ظهر جنب اقتراح منتج تاني، العميل ممكن يفتكر إن المنتج ده داخل العرض
    if (bundle) return '<div class="ezzs ezzs-deal"><div class="ezzs-top"><span class="ezzs-h">' + esc(TX.bundleTitle) + '</span></div>' +
      '<p class="ezzs-why">' + esc(TX.bundle) + '</p><a class="ezzs-b" href="' + esc(bundle) + '" data-ezzs-bundle="1">' + esc(TX.bundleCta) + '</a></div>';
    var h = '';
    if (r) {
      var p = r.p, why = WHY[p.id] || (ctx === 'product' ? TX.whyPair : r.paired ? TX.whyCart : '');
      if (r.closes) why = (why ? why + ' ' : '') + TX.whyGap;
      // في كارت عز الرسالة نفسها فيها «باقي لك X ريال»، فالعنوان هنا ما يكررهاش
      var head = ctx === 'product' ? TX.pairTitle : (ctx === 'strip' && r.closes) ? t(TX.closesGap, r.left) : (ctx === 'strip' && r.fill) ? TX.nearGap : TX.cartPairTitle;
      var btn = p.options
        ? '<a class="ezzs-b" href="' + esc(p.url) + '" data-ezzs-go="' + esc(p.id) + '">' + esc(TX.view) + '</a>'
        : '<button type="button" class="ezzs-b" data-ezzs-add="' + esc(p.id) + '">' + esc(TX.add) + '</button>';
      h += '<div class="ezzs-top"><span class="ezzs-h">' + esc(head) + '</span><button type="button" class="ezzs-no" data-ezzs-no="' + esc(p.id) + '">' + esc(TX.no) + '</button></div>' +
        '<div class="ezzs-row">' + (p.img ? '<img alt="" src="' + esc(p.img) + '">' : '') + '<div class="ezzs-i"><b title="' + esc(p.name) + '">' + esc(p.name) + '</b><span>' + money(p.price) + ' ر.س</span></div>' + btn + '</div>' +
        (why ? '<p class="ezzs-why">' + esc(why) + '</p>' : '');
    }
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

  // عز الأساسي بيقول «والشحن علينا» حتى لو السلة فوق حد الوزن. هنا بنصحّحها.
  function heavyFix(c) {
    var tx = card && card.querySelector('.ezz-text'), pr = card && card.querySelector('.ezz-progress');
    if (!tx || !pr) return;
    tx.innerHTML = esc(t(TX.heavy)) + '<small>' + esc(t(TX.heavySub)) + '</small>';
    pr.parentNode.removeChild(pr);
    track('heavy_cart', Math.round(c.weight / 1000) + 'kg');
  }

  /* ---------- الحقن في كارت عز ---------- */
  var card, busy = false, lastEngage = 0, xAt = 0, prodDone = '', holdT = null, quietUntil = 0;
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
  function ids(c) { return c.items.map(function (i) { return i.id; }); }
  function scan() {
    if (!card || busy || Date.now() < quietUntil || !card.classList.contains('on') || card.querySelector('.ezzs')) return;
    var tx = card.querySelector('.ezz-text');
    if (!tx || tx.querySelector('.ezz-typing') || card.querySelector('.ezz-menu,.ezz-slide')) return;
    if (card.querySelector('.ezz-progress')) {
      busy = true;
      readCart().then(function (c) {
        var heavy = c.weight > MAXG; if (heavy) heavyFix(c);
        return pick(c, ids(c), !heavy).then(function (r) {
          insert(card, recHtml(r, 'cart', bundleLink(c)), tx, bundleLink(c) ? 'bundle' : r ? (r.closes ? 'gap:' : 'pair:') + r.p.id : '');
        });
      }).catch(function (e) { log('السلة', e); }).then(function () { busy = false; });
      return;
    }
    if (/^\/products\/.+/.test(path) && prodDone !== path) {
      var pid = productId(); if (!pid || !PAIRS[pid]) { prodDone = path; return; }
      busy = true;
      readCart().catch(function () { return { total: 0, weight: 0, items: [] }; }).then(function (c) {
        return pick(c, [pid], false).then(function (r) { if (r) { prodDone = path; insert(card, recHtml(r, 'product'), tx, 'product:' + r.p.id); } });
      }).catch(function (e) { log('صفحة المنتج', e); }).then(function () { busy = false; });
    }
  }
  // السلة الجانبية: اقتراح تحت رسالة عز، بعد ما عز يخلّص رسم رسالته
  var stripSeen = 0, stripBusy = false;
  function scanStrip() {
    var st = document.querySelector('.block-side-cart.show .ezz-cartstrip');
    if (!st) { stripSeen = 0; return; }
    if (!stripSeen) stripSeen = Date.now();
    if (stripBusy || Date.now() - stripSeen < 1500 || st.querySelector('.ezzs')) return;
    var inner = st.lastElementChild; if (!inner) return;
    stripBusy = true;
    readCart().then(function (c) {
      return pick(c, ids(c), c.weight <= MAXG).then(function (r) {
        if (!inner.querySelector('.ezzs')) { var h = recHtml(r, 'strip', bundleLink(c)); if (h) { inner.insertAdjacentHTML('beforeend', h); track('rec_shown', 'strip:' + (bundleLink(c) ? 'bundle' : r ? r.p.id : '')); } }
      });
    }).catch(function (e) { log('السلة الجانبية', e); }).then(function () { stripBusy = false; });
  }

  /* ---------- الإضافة للسلة ---------- */
  // بعد الإضافة لازم الثيم يحدّث عدّاد السلة والسلة الجانبية. S.afterAdd بيتحدد حسب الثيم.
  function refreshTheme(id) {
    if (typeof S.afterAdd === 'function') { try { S.afterAdd(id); } catch (e) { log('afterAdd', e); } }
    else {
      // ثيم شوفاي: نمسح نسخة السلة المحفوظة عنده، وبعدين نخليه يجيب السلة من جديد (بيحدّث العدّاد والسلة الجانبية)
      try { if (typeof window.themeCartInvalidate === 'function') window.themeCartInvalidate(); } catch (e) { log('themeCartInvalidate', e); }
      try { if (typeof window.fetchCart === 'function') { var r = window.fetchCart(); if (r && r.catch) r.catch(function (e) { log('fetchCart', e); }); } } catch (e) { log('fetchCart', e); }
    }
    try { if (zid.cart.refetchCartAPI) zid.cart.refetchCartAPI(); } catch (e) { }
    try { document.dispatchEvent(new CustomEvent('ezz:cart-added', { detail: { product_id: id } })); } catch (e) { }
  }
  function add(id, btn) {
    var inCard = card.contains(btn);
    btn.disabled = true; btn.textContent = '…';
    Promise.resolve().then(function () { return zid.cart.addProduct({ product_id: id, quantity: 1 }); }).then(function (r) {
      if (r && (r.status === 'error' || r.success === false)) throw r;
      track('rec_add', id);
      refreshTheme(id);
      quietUntil = Date.now() + 30000;   // عز ما يقترحش حاجة تانية على طول بعد الإضافة
      return readCart().then(function (c) {
        if (!inCard || !window.Ezz || !Ezz.say) { btn.textContent = TX.addedShort; btn.classList.add('ok'); return; }
        var left = GOAL - c.total, heavy = c.weight > MAXG;
        var m = { pose: 'thumbs', text: TX.added, sub: heavy ? t(TX.addedHeavy) : left > 0 ? t(TX.addedLeft, left) : TX.addedFree, ms: 6500 };
        if (!heavy) m.progress = { now: Math.min(c.total, GOAL), goal: GOAL, note: left > 0 ? c.total.toFixed(2) + ' من ' + GOAL + ' ريال' : 'وصلت للشحن المجاني ✓' };
        Ezz.say(m);
      });
    }).catch(function (e) {
      log('ما قدرتش أضيف، هودّيه لصفحة المنتج', e);
      product(id).then(function (p) { location.href = p ? p.url : '/products/' + id; });
    });
  }
  function refuse(id, btn) {
    var list = refused(); if (list.indexOf(id) < 0) list.push(id); sset('no', list);
    track('rec_dismiss', id);
    var box = btn.closest('.ezzs'); if (!box) return;
    box.classList.add('bye');
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 200);
  }
  function onClick(e) {
    var a = e.target.closest && e.target.closest('[data-ezzs-add],[data-ezzs-go],[data-ezzs-no],[data-ezzs-bundle]');
    if (!a) return;
    lastEngage = Date.now();
    if (a.dataset.ezzsAdd) { e.preventDefault(); e.stopPropagation(); if (!a.disabled) add(a.dataset.ezzsAdd, a); }
    else if (a.dataset.ezzsNo) { e.preventDefault(); e.stopPropagation(); refuse(a.dataset.ezzsNo, a); }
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
  }
  var tries = 0;
  (function wait() {
    card = document.querySelector('.ezz-root .ezz-card');
    if (card) return start();
    if (++tries < 50) setTimeout(wait, 400);   // عز مش ظاهر (مقفول أو ?ezz=off) → الإضافة ما تشتغلش
  })();
})();
