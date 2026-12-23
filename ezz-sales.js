/*! عز البيّاع — إضافة النصايح لعز · v0.13.1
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
    // كل زائر بياخد مجموعة ثابتة على جهازه: on (يشوف الإضافة) أو off (عز الحالي بس، للمقارنة).
    // فريق جوارد اللي بيجرّب بـ ?ezz=beta بيتسجّل beta، عشان ما يدخلش في الأرقام.
    var v = 'beta';
    if (beta) on = true;
    else if (typeof S.rollout === 'number' && S.rollout > 0) {
      // المجموعة محفوظة مع النسبة اللي اتحسبت عليها: لو النسبة اتغيّرت (مثلًا من 50 لـ 100) الزائر بياخد مجموعة جديدة
      var saved = localStorage.getItem('ezzs_v'), parts = (saved || '').split(':');
      v = parts[0]; var at = +parts[1];
      if ((v !== 'on' && v !== 'off') || at !== S.rollout) { v = S.rollout >= 100 || Math.random() * 100 < S.rollout ? 'on' : 'off'; localStorage.setItem('ezzs_v', v + ':' + S.rollout); }
      on = v === 'on';
    } else v = '';
    if (v) {
      (window.dataLayer = window.dataLayer || []).push({ event: 'ezz_variant', ezz_variant: v });
      try { if (window.gtag) gtag('set', 'user_properties', { ezz_variant: v }); } catch (e) { }
      // Clarity: نفس المجموعة، عشان نفلتر تسجيلات الجلسات بيها
      (function tagClarity(n) { try { if (window.clarity) return clarity('set', 'ezz_variant', v); } catch (e) { } if (n < 10) setTimeout(function () { tagClarity(n + 1); }, 1000); })(0);
    }
  } catch (e) { }
  if (!on) return;

  function log() { if (beta) try { console.log.apply(console, ['[عز البيّاع]'].concat([].slice.call(arguments))); } catch (e) { } }
  function track(a, msg) { try { if (window.Ezz && Ezz.track) Ezz.track(a, msg); } catch (e) { } }
  // قيمة اللي عز ضافه للسلة بالريال، عشان GA4 يجمعها (مقياس «إيرادات عز»)
  function trackValue(a, value, items) {
    try {
      (window.dataLayer = window.dataLayer || []).push({ event: 'ezz_value', ezz_action: a, value: Math.round(value * 100) / 100, currency: 'SAR', ezz_items: items || '' });
      if (window.gtag) gtag('event', 'ezz_' + a + '_value', { value: Math.round(value * 100) / 100, currency: 'SAR' });
    } catch (e) { }
  }
  function norm(id) { return String(id == null ? '' : id).replace(/-/g, '').toLowerCase(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { n = Math.round(n * 100) / 100; return (n % 1 ? n.toFixed(2) : String(n)); }
  function ss(k, d) { try { var x = sessionStorage.getItem('ezzs_' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }
  function sset(k, x) { try { sessionStorage.setItem('ezzs_' + k, JSON.stringify(x)); } catch (e) { } }
  function ls(k, d) { try { var x = localStorage.getItem('ezzs_' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }
  function lset(k, x) { try { localStorage.setItem('ezzs_' + k, JSON.stringify(x)); } catch (e) { } }
  // آخر المنتجات اللي العميل شافها (على جهازه بس، من غير أي بيانات شخصية)
  function remember(id) {
    var h = ls('seen', []).filter(function (x) { return x && x.id !== id; });
    h.unshift({ id: id, t: Date.now() }); lset('seen', h.slice(0, 10));
  }
  // v0.12.1: لو عز اعتبر التاب ده كمّلة لنفس الزيارة (تاب جديد خلال ٣٠ دقيقة)، الإضافة كمان تكمّل:
  // «لا، شكرًا» اللي اتقالت قبل كده تفضل، و«كمّل من حيث وقفت» ما تظهرش تاني
  try {
    if (sessionStorage.getItem('ezz_cont') === 'true' && !ss('start', 0)) {
      var mm = ls('mvisit', null);
      if (mm && Date.now() - mm.t < 30 * 60000) { sset('start', mm.start); sset('resumed', 1); if (mm.no) sset('no', mm.no); }
    }
  } catch (e) { }
  var SESSION_START = ss('start', 0) || (sset('start', Date.now()), Date.now());
  function mirrorVisit() { lset('mvisit', { t: Date.now(), start: SESSION_START, no: ss('no', null) }); }
  mirrorVisit(); setInterval(function () { if (document.visibilityState !== 'hidden') mirrorVisit(); }, 60000);

  var GOAL = C.freeShippingAt || 250, MAXG = (S.maxWeightKg || 10) * 1000, SHOW = S.showCount || 3;
  var MAXITEM = S.maxItemKg ? S.maxItemKg * 1000 : Infinity;   // اختياري: منتجات أثقل من كده ما تتقترحش (0 = من غير حد)
  var PAIRS = {}; Object.keys(S.pairs || {}).forEach(function (k) { PAIRS[norm(k)] = (S.pairs[k] || []).map(norm); });
  var FILL = (S.fillers || []).map(norm);
  var B = S.bundle || null, BIDS = B && B.products ? B.products.map(norm) : [];
  var TX = Object.assign({
    productTitle: '💡 ناس كثير تاخذ معه',
    similarTitle: '☕ قهوة مختصة ممكن تعجبك',
    sameTitle: '✨ اختيارات تشبهه، الأكثر طلبًا',
    withTitle: '💡 يشبهه، ويمشي معه',
    syrupCoffeeTitle: '☕ نكهات تانية تحلّي قهوتك',
    syrupFruitTitle: '🍹 نكهات تانية لمشروباتك الباردة',
    cartTitle: '💡 يمشي مع اللي ضفته',
    altTitle: '💡 ممكن يعجبك كمان',
    gapTitle: '🚚 باقي لك {left} ريال على الشحن المجاني',
    dealTitle: '☕ عرض 2+1: اختار قطعة قهوة كمان، والثالثة هدية',
    gapTag: 'يوصّلك للشحن المجاني',
    resumeTitle: '👀 كمّل من حيث وقفت',
    quizBtn: 'جهّزلي طلبي',
    quizIntro: 'خلّني أجهّز لك طلبك 🛒',
    quizIntroSub: 'سؤالين بس، وأطلع لك سلة جاهزة تضيفها بلمسة.',
    quizBack: 'غيّر اختياري',
    quizTotal: 'الإجمالي',
    quizAddAll: 'ضيف الكل للسلة',
    quizAddSel: 'ضيف المختار للسلة ({n})',
    quizPickOne: 'اختار منتج واحد على الأقل',
    quizHint: 'شيل العلامة عن اللي ما تبيه، أو غيّر الكمية.',
    quizFree: '🚚 ومع سلتك الحالية، الشحن علينا',
    quizLeft: 'باقي {left} ريال على الشحن المجاني',
    quizDone: 'جهّزت لك سلتك 👌',
    quizSeeCart: 'شوف سلتك',
    quizEmpty: 'المنتجات دي خلصت حاليًا، كلّمني واتساب وأساعدك أختار.',
    lowStock: '⏳ باقي منه {n} بس في المخزون',
    cartWaiting: '🛒 سلتك فيها {n} بـ {total} ريال، ومحفوظة لك.',
    cartGo: 'كمّل طلبك',
    no: 'لا، شكرًا',
    added: 'تم، حطّيته في سلتك 👌',
    addedLeft: 'باقي لك {left} ريال والشحن علينا.',
    addedFree: 'وشحن طلبك صار علينا 🎉',
    addedHeavy: 'طلبك فوق {kg} كيلو، فالشحن بالسعر العادي.',
    heavy: 'طلبك أثقل من {kg} كيلو',
    heavySub: 'الشحن المجاني يشمل الطلبات لحد {kg} كيلو، وطلبك يتشحن بالسعر العادي. ولو الطلب لمشروع، كلّمنا ونطلع لك سعر جملة.',
    b2bLabel: 'سعر جملة للمشاريع',
    b2bWa: 'السلام عليكم، عندي طلب لمشروع وأبي سعر جملة'
  }, S.texts || {});
  function t(s, left) { return String(s || '').replace(/\{kg\}/g, MAXG / 1000).replace(/\{left\}/g, left != null ? Math.ceil(left) : ''); }

  /* ---------- قراءة السلة، ومعرفة آخر منتج اتضاف ---------- */
  function readCart() {
    return Promise.resolve().then(function () { return zid.cart.get(); }).then(function (c) {
      var d = c && (c.data || c); d = (d && (d.cart || d)) || {};
      var tot = (d.totals || []).filter(function (x) { return x.code === 'total'; })[0];
      var items = (d.products || []).map(function (p) { return { id: norm(p.product_id), qty: +p.quantity || 0, w: +p.weight || 0 }; });
      var w = d.products_weight != null ? +d.products_weight : items.reduce(function (s, i) { return s + i.w * i.qty; }, 0);
      // بنقارن السلة بآخر مرة شفناها: اللي كميته زادت هو آخر منتج العميل ضافه
      var now = {}, prev = ss('snap', null), last = ss('last', '');
      items.forEach(function (i) { now[i.id] = i.qty; });
      if (prev) Object.keys(now).forEach(function (k) { if (now[k] > (prev[k] || 0)) last = k; });
      if (last && !now[last]) last = '';
      sset('snap', now); sset('last', last);
      return { total: tot ? +tot.value : 0, weight: w, items: items, last: last };
    });
  }
  var cache = {};
  function nameOf(x) { return typeof x === 'string' ? x : (x && (x.ar || x.en)) || ''; }
  // v0.13 · الماركة: من زد لو متسجّلة، وإلا من اسم المنتج (القايمة دي، وتتزوّد من الإعدادات بـ brands)
  var BRANDS = (S.brands || []).concat(['ديروني', 'ماما صوص', 'ماما', 'وليم', 'ورقاء', 'باديا', 'كورن ورلد', 'كورن وورلد', 'مونين', 'جفان', 'جيفارد', 'روتين', 'تيساري', 'دافنشي',
    'اورينت جاردينز', 'أورينت جاردنز', 'اورينت جاردنز', 'بيدر', 'تشولولا', 'هيلثى اند تيستى', 'هوي فونغ', 'شيفز لاين', 'كيوبي', 'موي فريسكو', 'هولاندر',
    'كاليبوت', 'هيركو', 'دينوفا', 'كليتا', 'ليتوال', 'داون', 'بيلكولاد', 'تشوك كونسبت', 'ايغوبيل', 'ستار', 'بيلافروتا', 'جرانارلو', 'الري', 'فيم', 'تابل',
    'دي ال سي', 'وينرز', 'موكافي', 'فليفرز', 'لافازا', 'البرو', 'بيفاندا', 'شريبر', 'أحلام', 'بونومي', 'كوينز', 'جوليتي', 'نوتيلا', 'ريفي', 'بدرية', 'طاطا', 'باكرمان', 'جوارد']);
  function brandOf(name, z) {
    if (z) return String(z).split(/[|_\-–(]/)[0].trim();
    var n = String(name || '');
    for (var i = 0; i < BRANDS.length; i++) if (n.indexOf(BRANDS[i]) > -1) return BRANDS[i].replace(/وورلد/, 'ورلد').replace(/أورينت|اورينت/, 'اورينت').split(' ')[0];
    var m = /\sمن\s+([^\s–\-]+)/.exec(n);   // «دقوس أحمر من ورقاء»
    return m ? m[1] : '';
  }
  // بيانات المنتج من زد (من get أو من list، الاتنين بيرجعوا نفس الشكل)
  function parseProduct(d) {
    var id = norm(d.id);
    var im = d.images && d.images[0], img = '';
    if (im) img = im.image ? (im.image.small || im.image.thumbnail || im.image.medium || im.image.full_size || '') : ((im.thumbs && (im.thumbs.thumbnail || im.thumbs.small)) || im.origin || '');
    var w = d.weight, unit = w && String(w.unit || 'g').toLowerCase();
    var g = w ? (+w.value || 0) * ({ kg: 1000, g: 1, lb: 453.6, oz: 28.35 }[unit] || 1) : 0;
    var price = +(d.gross_sale_price || d.sale_price || d.gross_price || d.price) || 0;
    var stock = d.is_infinite ? 999 : +(d.quantity != null ? d.quantity : 1);
    return {
      id: id, name: nameOf(d.name), img: img, g: g, price: price, stock: stock,
      options: !!(d.has_options || d.has_fields || (d.variants && d.variants.length) || (d.options && d.options.length)),
      url: d.html_url || ('/products/' + id), live: d.is_published !== false,
      // التصنيفات بأسمائها (عشان نعرف نوع المنتج مهما اتغيّر ترتيب التصنيفات)، والمنتجات المشابهة اللي زد بيطلّعها لوحده
      cats: (d.categories || []).map(function (c) { return nameOf(c.name); }).filter(Boolean),
      // v0.9: أرقام التصنيفات وعمقها (عشان نعرف القسم الأدق للمنتج)، وعدد المبيعات من زد (لترتيب الاقتراحات)
      cids: (d.categories || []).map(function (c) { return { id: c.id, n: nameOf(c.name), d: (c.meta && c.meta.parents || []).length || (c.parent_id ? 1 : 0) }; }),
      sold: +(d.sold_products_count || 0),
      // v0.13: تاريخ الإضافة (عشان المنتج الجديد ياخد فرصة) والماركة (عشان ما تتكررش في الاقتراحات)
      created: Date.parse(d.created_at || '') || 0,
      brand: brandOf(nameOf(d.name), d.brand_name || (d.brand && nameOf(d.brand.name || d.brand))),
      rel: (d.related_products || []).filter(function (r) { return r && (r.is_infinite || +r.quantity > 0); }).map(function (r) { return norm(r.id); }).slice(0, 8)
    };
  }
  function keep(p) { cache[p.id] = Promise.resolve(p); sset('p_' + p.id, { at: Date.now(), p: p }); return p; }
  function product(id, fresh) {
    id = norm(id);
    if (cache[id] && !fresh) return cache[id];
    var saved = fresh ? null : ss('p_' + id, null);   // نفس المنتج ما يتطلبش من زد تاني لمدة ربع ساعة
    if (saved && Date.now() - saved.at < 900000 && saved.p.cats && 'brand' in saved.p) return (cache[id] = Promise.resolve(saved.p));
    cache[id] = Promise.resolve().then(function () { return zid.products.get(id); }).then(function (r) {
      var d = r && (r.data || r); d = d && (d.product || d);
      if (!d || !d.id) throw new Error('no product');
      return keep(parseProduct(d));
    }).catch(function (e) { log('ما قدرتش أجيب المنتج', id, e); delete cache[id]; return null; });
    return cache[id];
  }

  /* ---------- أقسام المتجر: عز بيعرف نوع المنتج من اسم تصنيفه، مش من رقمه ---------- */
  // كل مجموعة: كلمات بتظهر في اسم التصنيف (w)، والمجموعات اللي بتكمّلها (with).
  // لو التصنيفات اتغيّرت أو اتنقلت، طالما الاسم فيه نفس الكلمة، عز يفضل يفهمها. منتج مالوش مجموعة بياخد «منتجات مشابهة» من زد.
  // الترتيب مهم: المجموعة الأدق الأول (مثلًا «التوبينج» قبل «الصوصات»).
  var GROUPS = S.groups || [
    // v0.7: القهوة المختصة بتقترح قهوة مختصة تانية (نفس البلد الأول، وبعدين الأكثر مبيعًا)، مش حليب وسيروب
    { k: 'specialty', w: ['محاصيل', 'المختصة', 'محمصة'], similar: true },
    // v0.8: السيروب بيقترح سيروب من نفس العيلة (نكهات القهوة مع بعض، والفواكه مع بعض) بنكهة مختلفة، ونكهات القهوة معاها حليب باريستا
    { k: 'syrup', w: ['سيروب', 'سموذي'], similar: true, family: true, extra: { coffee: 'milk' } },
    // v0.9: كل مجموعة بتقترح منتجات من نفس قسمها الأدق (الأكثر مبيعًا)، و comp = نوع واحد بيكمّلها فعلًا بيتحط في النص.
    // with = الأنواع المسموح تظهر من «اتشروا مع بعض» (اقتراح من الطلبات من نوع تاني بيتشال)
    { k: 'latte', w: ['لاتيه', 'ماتشا', 'خليط المشروبات'], with: ['milk', 'syrup'], comp: 'milk' },
    { k: 'milk', w: ['حليب'], with: ['coffee', 'syrup', 'latte', 'specialty'], comp: 'coffee' },
    { k: 'barista', w: ['البارستا', 'باريستا'], with: ['coffee', 'milk', 'syrup'] },
    { k: 'tea', w: ['الشاي', 'شاي'], with: ['maamoul'] },
    { k: 'coffee', w: ['قهوة', 'القهوة', 'اسبريسو', 'محمصة', 'كبسولات'], with: ['milk', 'syrup', 'maamoul'], comp: 'syrup' },
    { k: 'topping', w: ['التوبينج', 'توبينج', 'تزيين'], with: ['icecream', 'cream', 'cake'] },
    { k: 'icecream', w: ['مزيج الآيسكريم', 'خليط الآيسكريم', 'الأيسكريم', 'آيسكريم', 'ايسكريم'], with: ['topping', 'syrup'], comp: 'topping' },
    // v0.13: comp ممكن يبقى أكتر من نوع (اللحوم ← بهارات وصوصات)، و subs = نوع المنتج من اسمه، و prefer = كلمات في اسم المنتج اللي بيكمّله تخليه يطلع الأول
    { k: 'fries', w: ['بطاطس'], with: ['sauce', 'chicken', 'spice'], comp: ['sauce', 'spice'],
      subs: [{ w: ['مبهر', 'حار', 'متبل'], prefer: ['ثوم', 'جبن', 'شيدر', 'رانش', 'كاتشب', 'مايونيز'], skip: ['spice'] }, { w: [''], prefer: ['بطاطس', 'جبن', 'شيدر', 'ثوم', 'كاتشب'] }] },
    { k: 'chicken', w: ['الدجاج', 'دجاج', 'دواجن'], with: ['sauce', 'fries', 'spice'], comp: ['sauce', 'spice'],
      subs: [{ w: ['برجر'], prefer: ['برجر', 'شونكي', 'مايونيز', 'جبن', 'شيدر'] }, { w: [''], prefer: ['ثوم', 'رانش', 'ديناميت', 'عسل', 'باربكيو', 'دجاج', 'كيجن', 'بروستد'] }] },
    { k: 'meat', w: ['لحوم', 'ستيك', 'وليم'], with: ['spice', 'sauce', 'fries'], comp: ['spice', 'sauce'],
      subs: [
        { w: ['برجر', 'سماش'], comp: ['sauce', 'cream'], prefer: { sauce: ['برجر', 'شونكي', 'شيدر', 'مايونيز', 'خردل', 'كاتشب', 'مخلل'], cream: ['شرائح جبن', 'شيدر', 'جبن'] } },
        { w: ['مفروم', 'كرات'], comp: ['sauce', 'spice'], prefer: { sauce: ['باستا', 'صلصة طماطم', 'بيتزا', 'مارينارا'], spice: ['كمون', 'سبع بهارات', 'بهارات مشكل', 'فلفل اسود', 'فلفل أسود', 'بابريكا', 'باربكيو'] } },
        { w: [''], prefer: { spice: ['باربكيو', 'مشاوي', 'شواء', 'كبسة', 'كيجن', 'بابريكا'], sauce: ['دقوس', 'شطة', 'معبوج', 'مطازيز', 'كشنة', 'ثوم', 'باربكيو', 'شواء'] } }
      ] },
    { k: 'fish', w: ['أسماك', 'سمك'], with: ['spice', 'sauce', 'fries'], comp: ['sauce', 'spice'],
      subs: [{ w: [''], prefer: ['ترتار', 'ليمون', 'سمك', 'ثوم', 'كيجن', 'بابريكا'] }] },
    { k: 'frozenfruit', w: ['فواكه وخضروات', 'فواكه مجمدة'], with: ['syrup', 'icecream'] },
    { k: 'frozen', w: ['مفرزنات', 'مجمد', 'المجمدات'], with: ['sauce', 'fries'] },
    { k: 'sauce', w: ['الصوصات', 'صوص', 'صلصات', 'مخللات'], with: ['fries', 'chicken', 'nachos'] },
    { k: 'spice', w: ['توابل', 'بهارات'], with: ['chicken', 'meat', 'sauce'] },
    { k: 'oil', w: ['زيت', 'سمن وزبدة', 'زبدة'], with: ['fries', 'cake'] },
    { k: 'filling', w: ['حشوات', 'حشوة'], with: ['cake', 'chocolate', 'cream'] },
    { k: 'cake', w: ['دقيق', 'خلائط الكيك', 'كيك'], with: ['filling', 'chocolate', 'cream'] },
    { k: 'tart', w: ['التارت', 'الفيوتين'], with: ['filling', 'cream', 'chocolate'] },
    { k: 'snacks', w: ['تسالي', 'شيبس', 'البسكوت', 'حلويات وعلك', 'المشروبات الباردة'], with: ['popcorn'] },
    { k: 'chocolate', w: ['الشكولاتة', 'شكولاتة', 'كاكاو'], with: ['cream', 'filling', 'cake'] },
    { k: 'cream', w: ['الكريمة', 'الألبان', 'ألبان', 'أجبان'], with: ['chocolate', 'cake', 'filling'] },
    { k: 'dessert', w: ['الحلا الجاهز', 'حلا'], with: ['cream', 'topping'] },
    { k: 'nuts', w: ['المكسرات', 'مكسرات', 'مجففة'], with: ['chocolate', 'dessert'] },
    { k: 'maamoul', w: ['معمول', 'الشعبيات'], with: ['coffee', 'tea', 'specialty'] },
    { k: 'popcorn', w: ['الفشار', 'فشار', 'الفن فود'], with: ['cotton', 'slush', 'nachos'] },
    { k: 'slush', w: ['السلاش', 'سلاش'], with: ['popcorn', 'cotton'] },
    { k: 'cotton', w: ['غزل البنات'], with: ['popcorn', 'slush'] },
    { k: 'nachos', w: ['الناتشو', 'ناتشو', 'تغميسات'], with: ['sauce', 'popcorn'] }
  ];
  // تصنيفات عامة ما بتقولش نوع المنتج، فبنتجاهلها
  var META = S.metaCategories || ['العروض', 'مميزة', 'الأكثر مبيع', 'تسوق حسب', 'جديد'];
  var GK = {}; GROUPS.forEach(function (g) { GK[g.k] = g; });
  function isMeta(n) { return META.some(function (m) { return n.indexOf(m) > -1; }); }
  function groupOf(p) {
    if (!p || !p.cats || !p.cats.length) return null;
    var names = p.cats.filter(function (n) { return !isMeta(n); });
    for (var i = 0; i < GROUPS.length; i++) {
      var g = GROUPS[i];
      if (names.some(function (n) { return g.w.some(function (w) { return n.indexOf(w) > -1; }); })) return g;
    }
    return null;
  }
  // شجرة التصنيفات من زد (محفوظة على الجهاز ١٢ ساعة)
  var catsP = null;
  function catList() {
    if (catsP) return catsP;
    var saved = ls('cats', null);
    if (saved && Date.now() - saved.at < 43200000 && saved.list && saved.list.length) return (catsP = Promise.resolve(saved.list));
    catsP = Promise.resolve().then(function () { return zid.categories.list(); }).then(function (r) {
      var d = r && (r.data || r), top = Array.isArray(d) ? d : (d && (d.results || d.categories || d.data)) || [], out = [];
      (function walk(arr, depth) {
        (arr || []).forEach(function (c) {
          if (!c || c.is_published === false) return;
          out.push({ id: c.id, n: nameOf(c.name), d: depth });
          walk(c.sub_categories || c.children, depth + 1);
        });
      })(top, 0);
      if (out.length) lset('cats', { at: Date.now(), list: out });
      return out;
    }).catch(function (e) { log('التصنيفات', e); catsP = null; return []; });
    return catsP;
  }
  // تصنيف واحد لكل مجموعة: بنجرّب كلماتها بالترتيب، وأول تصنيف اسمه فيه الكلمة هو اللي بناخده
  // (التصنيف لازم يكون تبع المجموعة دي فعلًا: «الصوصات والتوبينج» تبع التوبينج مش الصوصات)
  function catFor(list, g) {
    for (var i = 0; i < g.w.length; i++) {
      for (var j = 0; j < list.length; j++) {
        var c = list[j];
        if (!isMeta(c.n) && c.n.indexOf(g.w[i]) > -1 && groupOf({ cats: [c.n] }) === g) return c.id;
      }
    }
    return null;
  }
  // v0.13 · كل تصنيفات المجموعة (مثلًا الصوصات = «الصوصات» + «صلصات ومخللات»)، مش أول واحد بس
  function catsFor(list, g) {
    var out = [];
    list.forEach(function (c) { if (!isMeta(c.n) && groupOf({ cats: [c.n] }) === g && out.indexOf(c.id) < 0) out.push(c.id); });
    // التصنيف الأب بيكرر منتجات أولاده، فبناخد الأولاد بس لو موجودين (القايمة مرتبة أب ← أولاد)
    return out.slice(0, S.maxCompCats || 4);
  }
  // منتجات تصنيف (المتوفرة بس)، محفوظة ربع ساعة. زد بيرجعها بنفس ترتيب المتجر.
  var listP = {};
  function catProducts(cid, size) {
    if (listP[cid]) return listP[cid];
    var saved = ss('l3_' + cid, null);
    if (saved && Date.now() - saved.at < 900000) return (listP[cid] = Promise.resolve(saved.ids));
    // v0.13: زد بيرجّع ٢٤ منتج في الصفحة بالكتير، والمنتج الجديد بيتحط في آخر القسم. فبنجيب صفحات القسم كلها (لحد maxPages)
    // عشان المنتجات الجديدة تدخل الاقتراحات زي القديمة
    var PER = 24, MAXP = S.maxPages || 4;
    function page(n) { return Promise.resolve().then(function () { return zid.products.list({ categories: cid, per_page: PER, page: n }); }).then(function (r) { return (r && (r.data || r)) || {}; }).catch(function () { return {}; }); }
    listP[cid] = page(1).then(function (d1) {
      var pages = Math.min(MAXP, Math.ceil((+d1.count || 0) / PER) || 1), more = [];
      for (var n = 2; n <= pages; n++) more.push(page(n));
      return Promise.all(more).then(function (rest) { return [d1].concat(rest); });
    }).then(function (ds) {
      var arr = [], ids = [];
      ds.forEach(function (d) { arr = arr.concat((d && (d.results || d.products || d.data)) || []); });
      arr.forEach(function (x) {
        if (!x || !x.id) return;
        var p = parseProduct(x);
        if (p.live && p.stock > 0 && p.price > 0 && p.price <= (S.maxRecPrice || 200) && ids.indexOf(p.id) < 0) { keep(p); ids.push(p.id); }
      });
      // الأكثر مبيعًا الأول (عدد المبيعات من زد)، وبعدين بترتيب المتجر
      var rank = {}; ids.forEach(function (x, i) { rank[x] = i; });
      arr.forEach(function (x) { if (x && x.id && typeof rank[norm(x.id)] === 'number') rank[norm(x.id)] = [-(+(x.sold_products_count || 0)), rank[norm(x.id)]]; });
      ids.sort(function (a, b) { return (rank[a][0] - rank[b][0]) || (rank[a][1] - rank[b][1]); });
      if (ids.length) sset('l3_' + cid, { at: Date.now(), ids: ids });
      return ids;
    }).catch(function (e) { log('منتجات التصنيف', cid, e); delete listP[cid]; return []; });
    return listP[cid];
  }
  // v0.7 · القهوة المختصة: ترتيب المبيعات الحقيقي (من تقارير زد، يونيو–ديسمبر ٢٠٢٦). يتغيّر من الإعدادات بـ specialtyTop
  var TOP = (S.specialtyTop || [
    'd653b79215bc43cba042dbab2613352b', 'da7730621aa640ab835aa8c9d8e746b6', '5ec63df8ff4e426d9456950ca2fc6db9', '35453d633e244d03a299c249429588a8',
    'b935e53d1cb94b71bda4c820669f3bff', '32bb4acc77d5412696603d42bd17bdb6', 'ae88bcd5b0064e849c3cc227e054c170', '96a57b2347ad4a6a84ff824871213748',
    '38a51c43f43546d9864bae9be182ab31', 'cfcc12bf41744c538808d31a55158e7b', 'fb0d2f48e32c43218609ff65f5880573', '0eb65d1dbd7c41669801896ce0e3f1ac',
    '87aabc34997148bf92bcb76507da530a', 'd7f3009f1c064206aec0220fecbda961', '6ea87d47983640459bb2ebc751d22ea2', '18462b30c6b9484abb192ab1a0e1e58d'
  ]).map(norm);
  // بلد المحصول من اسم المنتج (عشان إثيوبي يقترح إثيوبي الأول)
  var ORIGINS = [['ثيوب', 'ethiop'], ['كولومب', 'colomb'], ['برازيل', 'brazil'], ['كوستا', 'costa'], ['سلفادور', 'salvador'], ['ندونيس', 'indones'], ['يمن', 'حراز', 'yemen'], ['كيني', 'kenya'], ['بنما', 'panama'], ['هندوراس', 'hondur'], ['رواند', 'rwanda'], ['بيرو', 'peru'], ['واتيمال', 'guatem'], ['نيكارا', 'nicara']];
  function originOf(name) {
    var n = String(name || '').toLowerCase();
    for (var i = 0; i < ORIGINS.length; i++) if (ORIGINS[i].some(function (w) { return n.indexOf(w) > -1; })) return i;
    return -1;
  }
  // v0.8 · السيروب: الأكثر مبيعًا (تقارير زد، يونيو–ديسمبر ٢٠٢٦). يتغيّر من الإعدادات بـ syrupTop
  var SYRUP_TOP = (S.syrupTop || [
    'bab003bd3a034f5cb8a27c3d4cb758bb', '5e531a7c11834a8eb10630a618ad8d97', 'dde4a98e0f554833a7d99bafeafa553a', '583957d7f2ad400b8f2a25aad98d2a2e',
    '5b4a85c6da20495f86a38f6a31bbfad2', '60e6775369c64c2d96945fecad5c3ba1', '1c154722222540b9991f8a9356fa328e', 'e2fb76f026c440b2b597c1ec75bff30c',
    '18ea868163374b4ba68a661cca19d0e2', 'b314b0f97c9a4b7f9d27431571f5aaf6', 'b4e9b073da124310b012cc0613d343a7', '2f9a7898de70405db0e6538f2434cda1',
    '4b106296cb8b4fa5b375a4bfeea47101', '0d22c34694544ff4883cf5d7b8300d54', 'a0ef59727cb445f9ad6514e56d30f0dd', 'd5bf7d69159c49e58a620da3af887198'
  ]).map(norm);
  // عيلة السيروب ونكهته من الاسم: نكهات القهوة (فانيليا، كراميل، بندق…) ولا فواكه ومشروبات باردة
  var COFFEE_FLAVORS = S.coffeeFlavors || ['فانيل', 'كراميل', 'بندق', 'توفي', 'موكا', 'شوك', 'قرفة', 'ايرش', 'إيرش', 'آيرش', 'كوكيز', 'لوز', 'جوز الهند', 'بسكو', 'قصب', 'مابل', 'هيل', 'زعفران', 'vanil', 'caramel', 'hazel'];
  var FLAVORS = ['فانيل', 'كراميل مملح', 'كراميل', 'بندق', 'توفي', 'موكا', 'شوك', 'قرفة', 'جوز الهند', 'لوز', 'قصب', 'فراول', 'فرولة', 'خوخ', 'باشن', 'توت ازرق', 'توت أزرق', 'توت الاحمر', 'توت الأحمر', 'توت أحمر', 'توت الأسود', 'توت', 'موهيتو', 'ليمون', 'بلو', 'جراندين', 'رمان', 'بطيخ', 'كركد', 'مانجو', 'تفاح', 'كيوي', 'أناناس', 'اناناس', 'نعناع', 'شاي', 'مشكل'];
  function familyOf(name) { var n = String(name || ''); return COFFEE_FLAVORS.some(function (w) { return n.indexOf(w) > -1; }) ? 'coffee' : 'fruit'; }
  var SAME_FLAVOR = { 'فرولة': 'فراول', 'توت أزرق': 'توت ازرق', 'توت الأحمر': 'توت الاحمر', 'توت أحمر': 'توت الاحمر', 'اناناس': 'أناناس' };   // نفس النكهة بكتابة مختلفة
  function flavorOf(name) { var n = String(name || ''); for (var i = 0; i < FLAVORS.length; i++) if (n.indexOf(FLAVORS[i]) > -1) return SAME_FLAVOR[FLAVORS[i]] || FLAVORS[i]; return ''; }
  function similarCands(bp, g) {
    var top = g.k === 'syrup' ? SYRUP_TOP : TOP;
    var fam = g.family && bp ? familyOf(bp.name) : '', flv = g.family && bp ? flavorOf(bp.name) : '';
    var extraK = g.extra && fam && g.extra[fam];
    return catList().then(function (list) {
      var cid = catFor(list, g), xid = extraK && GK[extraK] ? catFor(list, GK[extraK]) : null;
      return Promise.all([cid ? catProducts(cid, 40) : [], xid ? catProducts(xid) : []]);
    }).then(function (res) {
      var ids = res[0], extra = res[1];
      // منتجات القسم جت من زد مع القايمة (محفوظة)، ومن الأكثر مبيعًا بنطلب أول ١٠ بس
      var all = top.slice(0, 10).concat(ids.filter(function (x) { return top.slice(0, 10).indexOf(x) < 0; }));
      return Promise.all(all.slice(0, 40).map(function (id) { return product(id); })).then(function (ps) {
        var o = g.family ? -1 : originOf(bp && bp.name);
        var ranked = ps.map(function (p, i) { return { p: p, i: i }; }).filter(function (x) {
          if (!x.p || !(ids.indexOf(x.p.id) > -1 || groupOf(x.p) === g)) return false;
          return !fam || familyOf(x.p.name) === fam;   // سيروب قهوة ما يقترحش فواكه، والعكس
        });
        ranked.sort(function (a, b) {
          var sa, sb;
          if (g.family) { sa = flv && flavorOf(a.p.name) === flv ? 1 : 0; sb = flv && flavorOf(b.p.name) === flv ? 1 : 0; }   // نكهة مختلفة الأول
          else { sa = o > -1 && originOf(a.p.name) === o ? 0 : 1; sb = o > -1 && originOf(b.p.name) === o ? 0 : 1; }
          return (sa - sb) || (a.i - b.i);
        });
        // السيروب: نكهة مختلفة في كل اقتراح الأول (مش كراميل مرتين)، والمكرر بعدهم
        if (g.family) {
          var seenF = {}, firstOf = [], rest = [];
          ranked.forEach(function (x) { var f = flavorOf(x.p.name) || x.p.id; (seenF[f] ? rest : firstOf).push(x); seenF[f] = 1; });
          ranked = firstOf.concat(rest);
        }
        var out = ranked.map(function (x) { return x.p.id; });
        // نكهات القهوة: حليب باريستا في التاني
        if (extra && extra.length) out.splice(1, 0, extra[0]);
        return { g: g, ids: out, similar: true, title: g.k === 'syrup' ? (fam === 'coffee' ? TX.syrupCoffeeTitle : TX.syrupFruitTitle) : TX.similarTitle };
      });
    }).catch(function () { return { g: g, ids: top.slice(), similar: true }; });
  }
  // v0.9 · القسم الأدق للمنتج (أعمق تصنيف مش عام)
  function leafCat(bp, g) {
    var c = (bp && bp.cids || []).filter(function (x) { return x && x.id && !isMeta(x.n); });
    // الأول: تصنيف من نفس نوع المنتج (مش تصنيف ماركة زي «جفان» اللي تحت السيروب)، وبعدين الأعمق
    var same = g ? c.filter(function (x) { return groupOf({ cats: [x.n] }) === g; }) : [];
    var pool = same.length ? same : c;
    pool.sort(function (a, b) { return b.d - a.d; });
    return pool[0] || null;
  }
  // v0.13 · نظام الاقتراحات (بيشتغل لوحده مع أي منتج جديد):
  //  - منتج بيكمّل المنتج الأول (cross-sell)، من كل الأقسام اللي بتكمّله، والأنسب لنوعه الأول (subs/prefer)
  //  - منتج من نفس القسم (بديل أو حجم/نوع تاني)
  //  - منتج تاني بيكمّله من نوع أو ماركة مختلفة
  //  - مكان ثابت للجديد: لو مفيش منتج جديد في الاقتراحات (آخر newDays يوم) وفيه واحد مناسب، بياخد المكان التالت
  //  - ماركة واحدة مرة واحدة بس، والاختيارات بتتقلّب بين أحسن المنتجات من زيارة للتانية (ثابتة جوه الزيارة)
  var NEW_MS = (S.newDays || 45) * 86400000, ROT = S.rotateTop == null ? 4 : S.rotateTop;
  function isNew(p) { return p && p.created && Date.now() - p.created < NEW_MS; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // بيقلّب أول ROT عناصر بترتيب ثابت للزيارة دي (مش عشوائي كل مرة، عشان الاقتراحات ما تتغيّرش قدام العميل)
  function rotate(arr, salt) {
    if (!ROT || arr.length < 2) return arr;
    var head = arr.slice(0, ROT), seed = String(SESSION_START) + salt;
    head.sort(function (x, y) { return hash(seed + x.id) - hash(seed + y.id); });
    return head.concat(arr.slice(ROT));
  }
  function subOf(g, bp) {
    // المجموعة ليها subs: أول واحدة كلماتها في اسم المنتج (الكلمة '' = أي منتج)
    var n = (bp && bp.name) || '';
    return (g && g.subs || []).filter(function (s) { return s.w.some(function (w) { return n.indexOf(w) > -1; }); })[0] || null;
  }
  // الكلمة الأولى في prefer أهم من اللي بعدها (باربكيو قبل بهارات)
  // prefer ممكن تبقى قايمة واحدة، أو قايمة لكل نوع ({ spice: [...], sauce: [...] })
  function prefScore(sub, p, key) {
    var w = sub && sub.prefer;
    if (w && !Array.isArray(w)) w = key ? w[key] : null;
    if (!w || !p) return 0;
    for (var i = 0; i < w.length; i++) if (p.name.indexOf(w[i]) > -1) return w.length - i;
    return 0;
  }
  function hasPref(sub, key) { var w = sub && sub.prefer; return !!(w && (Array.isArray(w) ? w.length : w[key] && w[key].length)); }
  function groupCands(bp) {
    var g = groupOf(bp);
    if (g && g.similar) return similarCands(bp, g);
    var leaf = leafCat(bp, g);
    if (!leaf) return Promise.resolve({ g: g, ids: [] });
    var sub = subOf(g, bp);
    var compKeys = ((sub && sub.comp) || (g && g.comp ? [].concat(g.comp) : [])).filter(function (k) { return GK[k] && !(sub && sub.skip && sub.skip.indexOf(k) > -1); });
    return catList().then(function (list) {
      var groups = compKeys.map(function (k) { return catsFor(list, GK[k]).filter(function (c) { return c !== leaf.id; }); });
      return Promise.all([catProducts(leaf.id), Promise.all(groups.map(function (cids) {
        return Promise.all(cids.map(function (c) { return catProducts(c); })).then(function (ls) {
          // أقسام نفس النوع بالتبادل (الأول من كل قسم، وبعدين التاني…)، عشان قسم واحد ما يغطّيش على الباقي
          var out = [], mx = Math.max.apply(null, [0].concat(ls.map(function (l) { return l.length; })));
          for (var i = 0; i < mx; i++) ls.forEach(function (l) { if (l[i] && out.indexOf(l[i]) < 0) out.push(l[i]); });
          return out.slice(0, 40);
        });
      }))]);
    }).then(function (res) {
      var sameIds = res[0].filter(function (x) { return x !== (bp && bp.id); }).slice(0, 30), compLists = res[1];
      var all = sameIds.concat.apply(sameIds, compLists);
      return Promise.all(all.map(function (x) { return product(x); })).then(function (ps) {
        var P = {}; ps.forEach(function (p) { if (p) P[p.id] = p; });
        var ok = function (id) { var p = P[id]; return p && p.live && p.stock > 0; };
        // نفس القسم: نفس نوع المنتج الأول (برجر مع برجر، حاشي مع حاشي)
        var bwords = sub ? sub.w.filter(Boolean) : [], bn = (bp && bp.name) || '';
        var kw = ['حاشي', 'غنم', 'نعيمي', 'بقري', 'دجاج', 'برجر', 'سماش', 'كباب', 'ستيك', 'مفروم', 'كرات', 'شاورما', 'قوصرا'].filter(function (w) { return bn.indexOf(w) > -1; }).concat(bwords);
        var sameAll = sameIds.filter(ok).map(function (id) { return P[id]; });
        var simScore = function (p) { var n = 0; kw.forEach(function (w) { if (p.name.indexOf(w) > -1) n++; }); return n; };
        var sameSorted = sameAll.map(function (p, i) { return { p: p, i: i, s: simScore(p) }; }).sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
        var topS = sameSorted.length ? sameSorted[0].s : 0;
        var same = rotate(sameSorted.filter(function (x) { return x.s === topS; }).map(function (x) { return x.p; }), 's' + leaf.id)
          .concat(sameSorted.filter(function (x) { return x.s !== topS; }).map(function (x) { return x.p; }));
        var comps = compLists.map(function (l, gi) {
          var arr = l.filter(ok).map(function (id, i) { return { p: P[id], i: i }; });
          // القهوة واللاتيه: السيروب اللي بيكمّلهم لازم يكون نكهة قهوة
          if (compKeys[gi] === 'syrup') arr = arr.filter(function (x) { return familyOf(x.p.name) === 'coffee'; });
          var key = compKeys[gi];
          arr.forEach(function (x) { x.s = prefScore(sub, x.p, key); });
          arr.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
          // التقليب بين المنتجات اللي ليها نفس الأولوية بس (باربكيو مع باربكيو، مش باربكيو مع بهارات بطاطس)
          var best = arr.length ? arr[0].s : 0;
          var top = arr.filter(function (x) { return x.s === best; }), rest = arr.filter(function (x) { return x.s !== best; });
          return rotate(top.map(function (x) { return x.p; }), 'c' + gi).concat(rest.map(function (x) { return x.p; }));
        });
        var picked = [], brands = {};
        function brandOk(p) { return !p.brand || !brands[p.brand]; }
        function take(p) { if (!p || picked.indexOf(p) > -1) return false; picked.push(p); if (p.brand) brands[p.brand] = 1; return true; }
        function firstOk(arr, cond) { for (var i = 0; i < arr.length; i++) if (picked.indexOf(arr[i]) < 0 && brandOk(arr[i]) && (!cond || cond(arr[i]))) return arr[i]; return null; }
        // منتج «مناسب» = فيه كلمة من prefer لنوعه، أو النوع ده مالوش prefer
        var good = function (gi) { return function (p) { return !hasPref(sub, compKeys[gi]) || prefScore(sub, p, compKeys[gi]) > 0; }; };
        var bpBrand = bp && bp.brand;
        var c1 = null, gi;
        for (gi = 0; gi < comps.length && !c1; gi++) c1 = firstOk(comps[gi], good(gi));
        take(c1);
        take(firstOk(same));
        var c2 = null;
        for (gi = 0; gi < comps.length && !c2; gi++) if (!c1 || comps[gi].indexOf(c1) < 0) c2 = firstOk(comps[gi], good(gi));   // نوع تاني غير الأول
        for (gi = 0; gi < comps.length && !c2; gi++) c2 = firstOk(comps[gi], good(gi));
        take(c2 || firstOk(same));
        // مكان ثابت للجديد: منتج جديد مناسب (من ماركة غير ماركة المنتج نفسه) لو مفيش واحد في الاقتراحات
        var newOk = function (p) { return isNew(p) && (!bpBrand || p.brand !== bpBrand); };
        if (!picked.some(newOk)) {
          var pool = [];
          comps.forEach(function (l, gi2) { l.filter(good(gi2)).forEach(function (p) { pool.push(p); }); });
          var last = picked[picked.length - 1], nw = null;
          for (var k = 0; k < pool.length && !nw; k++) {
            var q = pool[k];
            if (newOk(q) && picked.indexOf(q) < 0 && (!q.brand || !brands[q.brand] || (last && q.brand === last.brand))) nw = q;
          }
          if (nw) { if (picked.length >= SHOW) picked.splice(picked.length - 1, 1); picked.push(nw); }
        }
        // الباقي (لو حاجة خلصت أو اتقال عليها «لا، شكرًا»)، بماركات مختلفة الأول
        var restAll = [].concat.apply([], comps).concat(same).filter(function (p) { return picked.indexOf(p) < 0; });
        var diff = restAll.filter(function (p) { return !p.brand || !brands[p.brand]; }), dup = restAll.filter(function (p) { return p.brand && brands[p.brand]; });
        var out = picked.concat(diff, dup).map(function (p) { return p.id; });
        var compIds = [].concat.apply([], comps).map(function (p) { return p.id; });
        log('اقتراحات', bp && bp.name, compKeys, picked.map(function (p) { return p.name + (isNew(p) ? ' (جديد)' : ''); }));
        return { g: g, ids: out, comp: picked.filter(function (p) { return compIds.indexOf(p.id) > -1; })[0] ? picked.filter(function (p) { return compIds.indexOf(p.id) > -1; })[0].id : null, same: true };
      });
    }).catch(function (e) { log('groupCands', e); return { g: g, ids: [] }; });
  }

  /* ---------- العميل قال «لا، شكرًا» ---------- */
  // المنتجات اللي ظهرت وقتها ما تتقترحش تاني في الزيارة، ولو قال «لا» مرتين عز يبطّل يقترح لحد الزيارة الجاية
  function refused() { var r = ss('no', null); return r && r.ids ? r : { ids: [], n: 0 }; }
  function stopped() { return refused().n >= (S.maxRefusals || 2); }

  /* ---------- اختيار الاقتراحات ---------- */
  function bundleOn() {
    if (!B || !BIDS.length) return false;
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return !((B.start && today < B.start) || (B.end && today > B.end));
  }
  function bundleUnits(c) { var u = 0; c.items.forEach(function (i) { if (BIDS.indexOf(i.id) > -1) u += i.qty; }); return u; }
  // بنجيب المنتجات ٣ ٣ (أقصى ١٨)، ونقف أول ما يبقى عندنا عدد كفاية
  function fetchValid(cands, ok, enough) {
    if (typeof enough === 'number') { var n = enough; enough = function (l) { return l.length >= n; }; }
    var list = [], i = 0;
    function more() {
      var batch = cands.slice(i, i + 3); i += 3;
      return Promise.all(batch.map(product)).then(function (got) {
        got.forEach(function (p) { if (p && p.live && p.stock > 0 && (!p.g || p.g <= MAXITEM) && ok(p)) list.push(p); });
        return (enough(list) || i >= cands.length || i >= 18) ? list : more();
      });
    }
    return cands.length ? more() : Promise.resolve([]);
  }
  // v0.13 · ماركة واحدة مرة واحدة بس (لو فيه بدائل)، من غير ما يتغيّر الترتيب
  function diverse(l) {
    var seen = {}, a = [], b = [];
    l.forEach(function (p) { if (p.brand && seen[p.brand]) b.push(p); else { if (p.brand) seen[p.brand] = 1; a.push(p); } });
    return a.concat(b);
  }
  function uniq(l) { var seen = {}, n = 0; l.forEach(function (p) { if (!p.brand) n++; else if (!seen[p.brand]) { seen[p.brand] = 1; n++; } }); return n; }
  // ctx: 'product' (صفحة منتج، base = المنتج) · 'cart' (كارت عز بعد الإضافة) · 'strip' (السلة الجانبية)
  function suggest(c, ctx, pid) {
    if (stopped()) return Promise.resolve(null);
    var no = refused().ids, inCart = {}; c.items.forEach(function (i) { inCart[i.id] = 1; });
    var left = GOAL - c.total, light = c.weight <= MAXG;
    var fits = function (p) { return !light || c.weight + p.g <= MAXG; };   // ما نقترحش حاجة تعدّي السلة الـ ١٠ كيلو
    var main = ctx === 'product' ? pid : (c.last || (c.items[c.items.length - 1] || {}).id);

    // عرض 2+1: بس لو آخر حاجة اتضافت قهوة من العرض، وناقصها قطعة. نعرض قهوة العرض نفسها.
    if (ctx !== 'product' && main && bundleOn() && BIDS.indexOf(main) > -1 && bundleUnits(c) % 2 === 1) {
      return fetchValid(BIDS.filter(function (x) { return no.indexOf(x) < 0; }), fits, SHOW).then(function (l) {
        return l.length ? { kind: 'deal', items: l.slice(0, SHOW), left: left } : null;
      });
    }
    // v0.8: الاقتراحات بتتبني على المنتج نفسه (صفحة المنتج) أو آخر حاجة اتضافت. باقي السلة بييجي في الآخر بس،
    // عشان منتج فشار قديم في السلة ما يطلّعش اقتراحات فشار في صفحة بطاطس أو سيروب
    var others = ctx === 'product' ? [] : c.items.map(function (i) { return i.id; }).filter(function (x) { return x !== main; });
    var cands = [];
    function push(x) { if (x && !inCart[x] && no.indexOf(x) < 0 && x !== pid && x !== main && cands.indexOf(x) < 0) cands.push(x); }
    // ١) منتجات العملاء بيشتروها مع بعض فعلًا (من طلبات المتجر)
    (PAIRS[main] || []).forEach(push);
    var pairIds = cands.slice(), allowedK = null, compId = null, sameCat = false;
    // v0.7: جوه السلة الجانبية الموقع بيعرض شريط الشحن، فعز ما بيدوّرش على «منتج يوصّلك للشحن»
    var fill = ctx === 'cart' && left > 0 && light;
    var alt = false, sim = false;
    return (main ? product(main) : Promise.resolve(null)).then(function (bp) {
      // ٢) منتجات من الأقسام اللي بتكمّل نوع المنتج (سيروب ← حليب وقهوة، بطاطس ← صوصات ودجاج، …)
      return groupCands(bp).then(function (gc) {
        // v0.9: اقتراحات «اتشروا مع بعض» بتظهر بس لو من نوع مسموح للمنتج ده (مش فشار مع جبنة مثلًا)
        if (gc.g) allowedK = [gc.g.k].concat(gc.g.with || [], gc.g.comp ? [gc.g.comp] : []);
        compId = gc.comp || null; sameCat = !!gc.same;
        if (gc.similar) {
          // القهوة المختصة والسيروب: بنشيل اقتراحات الطلبات القديمة اللي من نوع تاني (زي فشار مع قهوة)، ونحط المشابه
          sim = gc.title || true; fill = false;
          var keepPairs = cands.filter(function (x) { return gc.ids.indexOf(x) > -1; });
          cands.length = 0; keepPairs.forEach(push);
        }
        gc.ids.forEach(push);
        if (!gc.similar) others.forEach(function (b) { (PAIRS[b] || []).forEach(function (x) { if (pairIds.indexOf(x) < 0) pairIds.push(x); push(x); }); });
        // ٣) مفيش ولا حاجة: منتجات مشابهة من نفس القسم (زد بيطلّعها لوحده)
        if (!cands.length && bp && bp.rel && bp.rel.length) { alt = true; bp.rel.forEach(push); }
      });
    }).then(function () {
    var pairCount = cands.length;
    // v0.8: منتجات «تكمّل للشحن» (fillers) بتتحط بس لو مفيش ولا اقتراح مرتبط بالمنتج، عشان ما يطلعش فشار مع بطاطس
    if (fill && !cands.length) FILL.forEach(push);
    // لو فيه فرق للشحن المجاني، بنكمّل لحد ما نلاقي منتج يوصّل له كمان
    // v0.13: كفاية لما يبقى عندنا SHOW منتجات بماركات مختلفة
    var enough = function (l) { return uniq(l) >= SHOW && (!fill || l.some(function (p) { return p.price >= left; })); };
    var okRec = function (p) {
      if (!fits(p)) return false;
      if (pairIds.indexOf(p.id) < 0 || !allowedK) return true;
      var pg = groupOf(p); return !pg || allowedK.indexOf(pg.k) > -1;
    };
    return fetchValid(cands, okRec, enough).then(function (l) {
      var paired = l.filter(function (p) { return cands.indexOf(p.id) < pairCount; });
      var items = diverse(paired).slice(0, SHOW);
      if (fill) {
        // لو مفيش ولا اقتراح يوصّل للشحن المجاني، والعندنا منتج يوصّل، نحطه آخر واحد
        var closer = l.filter(function (p) { return p.price >= left; })[0];
        if (closer && !items.some(function (p) { return p.price >= left; })) {
          if (items.length >= SHOW) items.pop();
          items.push(closer);
        }
        // سلة من غير اقتراحات مرتبطة: منتجات تكمّل الفرق، بس لو الفرق صغير
        if (!items.length && left <= (S.nearGapMax || 100)) items = l.slice(0, SHOW);
      }
      if (!items.length) return null;
      var gap = fill && items.some(function (p) { return p.price >= left; });
      var title = typeof sim === 'string' ? sim : null;
      if (!title && ctx !== 'deal') {
        if (pairIds.indexOf(items[0].id) > -1) title = TX.productTitle;   // من طلبات حقيقية
        else if (sameCat) title = compId && items.some(function (p) { return p.id === compId; }) ? TX.withTitle : TX.sameTitle;
      }
      return { title: title, kind: sim ? 'similar' : ctx === 'product' ? (alt ? 'alt' : 'product') : (alt ? 'alt' : 'cart'), items: items, left: left, fill: fill };
    });
    });
  }

  /* ---------- الشكل ---------- */
  var css = '' +
    '.ezzs{margin-top:10px;padding-top:9px;border-top:1px solid var(--ezz-line,#E8D3B0);animation:ezzsIn .35s ease;transition:opacity .2s;text-align:right}' +
    '.ezzs.bye{opacity:0}' +
    '.ezzs-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px}' +
    '.ezzs-h{font-size:12px;font-weight:800;line-height:1.5;color:var(--ezz-brand,#C15546)}' +
    '.ezzs .ezzs-no{flex:none;border:0;background:none;color:#a08b79;font-size:11.5px;font-weight:700;cursor:pointer;padding:2px 0;margin:0;font-family:inherit;line-height:1.5;box-shadow:none}' +
    '.ezzs .ezzs-no:hover{color:var(--ezz-ink,#2B1A12)}' +
    '.ezzs-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
    '.ezzs-c{position:relative;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '.ezzs .ezzs-img{display:block;position:relative;aspect-ratio:1;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--ezz-line,#E8D3B0);overflow:hidden;padding:0!important;margin:0!important;background-color:#fff!important}' +
    '.ezzs .ezzs-img img{width:100%;height:100%;object-fit:contain;border:0;border-radius:0;box-shadow:none;animation:none;margin:0;display:block}' +
    '.ezzs-c b{font-size:11.5px;font-weight:700;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:3px;color:var(--ezz-ink,#2B1A12)}' +
    '.ezzs-c span{font-size:11.5px;font-weight:800;color:#6d5a4c}' +
    '.ezzs-c em{font-style:normal;font-size:10px;font-weight:800;color:var(--ezz-ok,#4FA36B);line-height:1.3}' +
    '.ezzs .ezzs-plus{position:absolute;bottom:5px;left:5px;width:30px;height:30px;border-radius:50%;border:1.5px solid var(--ezz-ink,#2B1A12);background:#fff!important;color:var(--ezz-ink,#2B1A12)!important;font-size:19px;font-weight:700;line-height:1;display:grid;place-items:center;padding:0!important;margin:0;cursor:pointer;font-family:inherit;text-decoration:none!important;box-shadow:0 2px 6px rgba(43,26,18,.15);transition:transform .15s}' +
    '.ezzs .ezzs-plus:hover{background:var(--ezz-ink,#2B1A12)!important;color:#fff!important}' +
    '.ezzs .ezzs-plus.ok{background:var(--ezz-ok,#4FA36B)!important;border-color:var(--ezz-ok,#4FA36B);color:#fff!important;font-size:15px}' +
    '.ezzs .ezzs-plus[disabled]{cursor:default}' +
    '.ezzs-imgwrap{position:relative}' +
    '.ezzs-q{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}' +
    '.ezzs .ezzs-ch{border:1.5px solid var(--ezz-line,#E8D3B0);background:#fff;border-radius:12px;padding:9px 10px;margin:0;font-weight:700;font-size:13px;line-height:1.4;text-align:right;color:var(--ezz-ink,#2B1A12);cursor:pointer;font-family:inherit;box-shadow:none}' +
    '.ezzs .ezzs-ch:hover{border-color:var(--ezz-ink,#2B1A12)}' +
    '.ezzs .ezzs-ch.wide{grid-column:1/-1;background:#fff4ee;border-color:#f0b9a5;text-align:center}' +
    // v0.12: زرار «ضيف للسلة» ثابت تحت الكارت وهو بيتعمله سكرول، وعلى الموبايل رسالة «خلّني أجهّز لك طلبك» بتستخبى لما السلة تظهر
    '.ezzs .ezzs-all{position:sticky;bottom:0;z-index:2;box-shadow:0 -10px 12px 2px #fff!important}' +
    // v0.12.1: على كل الشاشات رسالة «خلّني أجهّز لك طلبك» بتستخبى لما السلة تظهر، وسطور السلة صغيرة، ومن غير شريط سكرول ظاهر
    '.ezz-card:has(.ezzs-sel) .ezz-text{display:none}.ezz-card:has(.ezzs-sel) .ezzs-quiz{margin-top:0;padding-top:0;border-top:0}' +
    '.ezzs .ezzs-sel{padding:3px 0;gap:7px}.ezzs .ezzs-sel img{width:30px;height:30px;border-radius:7px}.ezzs-sel .ezzs-rt b{-webkit-line-clamp:1;font-size:11.5px}' +
    '.ezz-card:has(.ezzs-quiz){scrollbar-width:none}.ezz-card:has(.ezzs-quiz)::-webkit-scrollbar{display:none}' +
    '.ezzs-sumnote{font-style:normal;font-size:10.5px;font-weight:700;color:#5b8db8;margin-right:4px}' +
    '.ezzs-sel .ezzs-rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}' +
    '.ezzs-sel .ezzs-rt b{flex:none}.ezzs-sel .ezzs-rt span{font-size:11.5px}' +
    '.ezzs .ezzs-sel a.ezzs-rt,.ezzs .ezzs-sel a.ezzs-rimg{color:inherit!important;text-decoration:none!important;padding:0;margin:0;background:none;cursor:pointer}.ezzs-sel a.ezzs-rimg{flex:none;display:block;line-height:0}.ezzs .ezzs-sel a.ezzs-rt:hover b{text-decoration:underline}' +
    '.ezzs .ezzs-tick{flex:none;width:22px;height:22px;border-radius:7px;border:1.5px solid var(--ezz-line,#E8D3B0);background:#fff!important;color:transparent!important;font-size:13px;font-weight:900;line-height:1;padding:0;margin:0;cursor:pointer;box-shadow:none;display:grid;place-items:center}' +
    '.ezzs-sel.on .ezzs-tick{background:var(--ezz-ok,#4FA36B)!important;border-color:var(--ezz-ok,#4FA36B);color:#fff!important}' +
    '.ezzs-sel:not(.on) img,.ezzs-sel:not(.on) .ezzs-rt{opacity:.4}.ezzs-sel:not(.on) .ezzs-rt b{text-decoration:line-through}' +
    '.ezzs-qty{flex:none;display:flex;align-items:center;gap:2px;border:1px solid var(--ezz-line,#E8D3B0);border-radius:9px;padding:1px}' +
    '.ezzs-qty i{font-style:normal;font-weight:800;font-size:12px;min-width:16px;text-align:center}' +
    '.ezzs .ezzs-qty button{width:22px;height:22px;border:0;border-radius:7px;background:transparent!important;color:var(--ezz-ink,#2B1A12)!important;font-size:15px;font-weight:800;line-height:1;padding:0;margin:0;cursor:pointer;box-shadow:none}' +
    '.ezzs .ezzs-qty button[disabled]{opacity:.3;cursor:default}' +
    '.ezzs-sel:not(.on) .ezzs-qty{opacity:.35}' +
    // v0.12: اقتراحات السلة الجانبية على الموبايل سطر واحد بيتسحب بالعرض (بدل ٣ كروت كبيرة)
    '@media(max-width:767px){.ezz-cartstrip .ezzs{margin-top:6px;padding-top:6px}.ezz-cartstrip .ezzs-top{margin-bottom:6px}' +
    '.ezz-cartstrip .ezzs-list{display:flex;overflow-x:auto;gap:8px;scroll-snap-type:x mandatory;padding-bottom:2px;scrollbar-width:none}.ezz-cartstrip .ezzs-list::-webkit-scrollbar{display:none}' +
    '.ezz-cartstrip .ezzs-c{position:relative;flex:0 0 72%;max-width:210px;display:grid;grid-template-columns:52px 1fr;column-gap:8px;align-items:center;scroll-snap-align:start;background:#fff;border-radius:12px;padding:6px;box-shadow:0 0 0 1px var(--ezz-line,#E8D3B0)}' +
    '.ezz-cartstrip .ezzs-imgwrap{grid-row:1/4;position:static}.ezz-cartstrip .ezzs .ezzs-img{width:52px;box-shadow:none}' +
    '.ezz-cartstrip .ezzs-c b{margin:0;padding-left:32px;font-size:11.5px}.ezz-cartstrip .ezzs-c span,.ezz-cartstrip .ezzs-c em{padding-left:32px}' +
    '.ezz-cartstrip .ezzs .ezzs-plus{top:50%;bottom:auto;left:6px;transform:translateY(-50%);width:28px;height:28px;font-size:17px}}' +
    // الكمبيوتر: كارت السلة الجاهزة ما يطلعش برّه الشاشة القصيرة، ويتعمله سكرول من جوه
    '@media(min-width:768px){.ezz-card:has(.ezzs-quiz){max-height:calc(100vh - 24px - var(--ezz-w)*1.32);overflow-y:auto;overscroll-behavior:contain}}' +
    '.ezzs-r{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed var(--ezz-line,#E8D3B0)}' +
    '.ezzs-r img{width:36px;height:36px;border-radius:9px;object-fit:contain;background:#fff;box-shadow:0 0 0 1px var(--ezz-line,#E8D3B0);border:0;animation:none;margin:0;flex:none}' +
    '.ezzs-r b{flex:1;min-width:0;font-size:12px;font-weight:700;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '.ezzs-r span{flex:none;font-size:12px;font-weight:800;color:#6d5a4c}' +
    '.ezzs-sum{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-weight:800;font-size:13.5px}' +
    '.ezzs-sub{font-size:11.5px;font-weight:700;color:var(--ezz-ok,#4FA36B);margin-top:2px}.ezzs-sub.left{color:#8a7563}' +
    '.ezzs .ezzs-all{display:block;width:100%;margin:9px 0 0;border:0;border-radius:11px;padding:10px;font-weight:800;font-size:14px;background:var(--ezz-ink,#2B1A12)!important;color:#fff!important;cursor:pointer;font-family:inherit;box-shadow:none}' +
    '.ezzs .ezzs-all[disabled]{opacity:.8;cursor:default}' +
    '.ezzs .ezzs-back{display:block;margin:7px auto 0;border:0;background:none;color:#8a7563;font-size:12px;font-weight:700;text-decoration:underline;cursor:pointer;font-family:inherit;padding:2px;box-shadow:none}' +
    '.ezzs-note{display:inline-block;margin-top:7px;font-size:12px;font-weight:800;line-height:1.5;color:#a8432c;background:#fff0ea;border-radius:8px;padding:3px 9px}' +
    // موبايل: سطور سلة «جهّزلي طلبي» أصغر (v0.6)
    '@media(max-width:767px){.ezzs{margin-top:8px;padding-top:7px}.ezzs-r{padding:3px 0;gap:7px}.ezzs-r img{width:30px;height:30px;border-radius:7px}.ezzs-r b{-webkit-line-clamp:1;font-size:11.5px}.ezzs-r span{font-size:11.5px}.ezzs-sum{margin-top:6px;font-size:13px}.ezzs .ezzs-all{padding:9px;margin-top:7px}.ezzs .ezzs-ch{padding:8px;font-size:12.5px}.ezz-card:has(.ezzs-r) .ezz-text small{display:none}}' +
    // v0.10: مكان الاقتراحات بيظهر على طول (مربعات رمادي بتلمع) لحد ما المنتجات توصل
    '.ezzs-skel .ezzs-sk{aspect-ratio:1;border-radius:12px;background:linear-gradient(90deg,#f3ece2 25%,#fbf7f1 50%,#f3ece2 75%);background-size:200% 100%;animation:ezzsSk 1.1s linear infinite}.ezzs-skel .ezzs-skl{height:9px;border-radius:5px;margin-top:6px;width:80%;background:#f3ece2}' +
    '@keyframes ezzsSk{from{background-position:200% 0}to{background-position:-200% 0}}' +
    '@keyframes ezzsIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}';

  function recHtml(r) {
    if (!r || !r.items.length) return '';
    var head = r.kind === 'resume' ? TX.resumeTitle : r.kind === 'deal' ? TX.dealTitle : r.title ? r.title : r.kind === 'similar' ? TX.similarTitle : r.kind === 'product' ? TX.productTitle : r.kind === 'alt' ? TX.altTitle : r.kind === 'gap' ? t(TX.gapTitle, r.left) : TX.cartTitle;
    var cards = r.items.map(function (p) {
      var plus = p.options
        ? '<a class="ezzs-plus" href="' + esc(p.url) + '" data-ezzs-go="' + esc(p.id) + '" aria-label="اختار ' + esc(p.name) + '">›</a>'
        : '<button type="button" class="ezzs-plus" data-ezzs-add="' + esc(p.id) + '" aria-label="ضيف ' + esc(p.name) + ' للسلة">+</button>';
      var tag = r.fill && r.kind !== 'deal' && p.price >= r.left ? '<em>' + esc(TX.gapTag) + '</em>' : '';
      return '<div class="ezzs-c"><div class="ezzs-imgwrap"><a class="ezzs-img" href="' + esc(p.url) + '" data-ezzs-go="' + esc(p.id) + '">' +
        (p.img ? '<img alt="" loading="lazy" src="' + esc(p.img) + '">' : '') + '</a>' + plus + '</div>' +
        '<b title="' + esc(p.name) + '">' + esc(p.name) + '</b><span>' + money(p.price) + ' ر.س</span>' + tag + '</div>';
    }).join('');
    var ids = r.items.map(function (p) { return p.id; }).join(',');
    return '<div class="ezzs" data-kind="' + r.kind + '"><div class="ezzs-top"><span class="ezzs-h">' + esc(head) + '</span>' +
      '<button type="button" class="ezzs-no" data-ezzs-no="' + esc(ids) + '">' + esc(TX.no) + '</button></div>' +
      '<div class="ezzs-list">' + cards + '</div></div>';
  }

  // عز الأساسي بيقول «والشحن علينا» حتى لو السلة فوق حد الوزن. هنا بنصحّحها.
  function heavyFix(c) {
    var tx = card && card.querySelector('.ezz-text'), pr = card && card.querySelector('.ezz-progress');
    if (!tx || !pr) return;
    tx.innerHTML = esc(t(TX.heavy)) + '<small>' + esc(t(TX.heavySub)) + '</small>';
    pr.parentNode.removeChild(pr);
    // عميل المشاريع يروح للواتساب (بنفس شكل زرار الواتساب بتاع عز)
    if (C.whatsapp && !card.querySelector('[data-ezzs-b2b]')) {
      var a = '<a class="ezz-cta wa" data-ezzs-b2b="1" target="_blank" rel="noopener" href="' + esc('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(TX.b2bWa)) + '">' + esc(TX.b2bLabel) + '</a>';
      var ctas = card.querySelector('.ezz-ctas');
      if (ctas) ctas.insertAdjacentHTML('afterbegin', a); else tx.insertAdjacentHTML('afterend', '<div class="ezz-ctas">' + a + '</div>');
    }
    track('heavy_cart', Math.round(c.weight / 1000) + 'kg');
  }
  // بعد ما العميل يضيف من الاقتراحات: الكارت يفضل مفتوح، ورسالة عز وشريط الشحن يتحدّثوا مكانهم
  function afterAddCard(c) {
    var tx = card.querySelector('.ezz-text'); if (!tx) return;
    var left = GOAL - c.total, heavy = c.weight > MAXG;
    tx.innerHTML = esc(TX.added) + '<small>' + esc(heavy ? t(TX.addedHeavy) : left > 0 ? t(TX.addedLeft, left) : TX.addedFree) + '</small>';
    var pr = card.querySelector('.ezz-progress');
    if (pr && heavy) pr.parentNode.removeChild(pr);
    else if (pr) {
      var i = pr.querySelector('i'), sm = pr.querySelector('small');
      if (i) i.style.width = Math.min(100, c.total / GOAL * 100) + '%';
      if (sm) sm.textContent = left > 0 ? c.total.toFixed(2) + ' من ' + GOAL + ' ريال' : 'وصلت للشحن المجاني ✓';
    }
    // العلامة «يوصّلك للشحن المجاني» ما تفضلش ظاهرة بعد ما الشحن بقى مجاني
    if (left <= 0) [].forEach.call(card.querySelectorAll('.ezzs-c em'), function (e) { e.parentNode.removeChild(e); });
  }

  /* ---------- «جهّزلي طلبي»: سؤالين وسلة جاهزة ---------- */
  var Q = S.quiz && S.quiz.enabled !== false && S.quiz.options && S.quiz.options.length ? S.quiz : null;
  var quizOn = false, quizState = {}, quizDoneAt = 0;
  function quizBox(html) {
    var old = card.querySelector('.ezzs-quiz'); if (old) old.parentNode.removeChild(old);
    card.insertAdjacentHTML('beforeend', '<div class="ezzs ezzs-quiz">' + html + '</div>');
    lastEngage = Date.now();
  }
  function quizStep1() {
    quizState = {};
    quizBox('<div class="ezzs-top"><span class="ezzs-h">' + esc(Q.question || 'وش ناوي تسوّي؟') + '</span></div><div class="ezzs-q">' +
      Q.options.map(function (o, i) { return '<button type="button" class="ezzs-ch' + (o.wide ? ' wide' : '') + '" data-ezzs-q1="' + i + '">' + esc(o.label) + '</button>'; }).join('') + '</div>');
  }
  function quizStep2(i) {
    var o = Q.options[i]; quizState.o = o; track('quiz_answer', o.key || o.label);
    if (!o.choices || o.choices.length < 2) return quizResult((o.choices || [o])[0]);
    quizBox('<div class="ezzs-top"><span class="ezzs-h">' + esc(o.ask || 'تختار أي واحد؟') + '</span></div><div class="ezzs-q">' +
      o.choices.map(function (c, k) { return '<button type="button" class="ezzs-ch" data-ezzs-q2="' + k + '">' + esc(c.label) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="ezzs-back" data-ezzs-qback="1">' + esc(TX.quizBack) + '</button>');
  }
  function quizResult(kit) {
    quizState.kit = kit; track('quiz_answer', kit.key || kit.label);
    quizBox('<div class="ezzs-top"><span class="ezzs-h">' + esc(kit.title || kit.label) + '</span></div><div class="ezz-typing"><span></span><span></span><span></span></div>');
    var lines = (kit.items || []).map(function (x) { return { id: norm(x[0]), qty: +x[1] || 1 }; });
    Promise.all([Promise.all(lines.map(function (l) { return product(l.id); })), readCart().catch(function () { return { total: 0, weight: 0, items: [] }; })]).then(function (res) {
      var list = [], total = 0;
      res[0].forEach(function (p, k) { if (p && p.live && p.stock > 0 && !p.options) { var q = Math.min(lines[k].qty, p.stock); list.push({ p: p, qty: q }); total += p.price * q; } });
      quizState.list = list;
      if (!list.length) {
        quizBox('<div class="ezzs-top"><span class="ezzs-h">' + esc(kit.title || kit.label) + '</span></div><p class="ezzs-sub left">' + esc(TX.quizEmpty) + '</p>' +
          '<button type="button" class="ezzs-back" data-ezzs-qback="1">' + esc(TX.quizBack) + '</button>');
        return;
      }
      quizState.cart = res[1];
      list.forEach(function (l) { l.on = true; l.max = Math.max(l.qty, Math.min(l.p.stock, 20)); });
      quizBox('<div class="ezzs-top"><span class="ezzs-h">' + esc(kit.title || kit.label) + '</span></div>' +
        list.map(function (l, k) {
          return '<div class="ezzs-r ezzs-sel on" data-ezzs-row="' + k + '">' +
            '<button type="button" class="ezzs-tick" data-ezzs-tick="' + k + '" aria-pressed="true" aria-label="اختيار">✓</button>' +
            // v0.12.1: الصورة والاسم بيفتحوا صفحة المنتج في تاب جديد، عشان السلة الجاهزة تفضل زي ما هي
            (l.p.img ? '<a class="ezzs-rimg" href="' + esc(l.p.url) + '" target="_blank" rel="noopener" data-ezzs-go="' + esc(l.p.id) + '"><img alt="" src="' + esc(l.p.img) + '"></a>' : '') +
            '<a class="ezzs-rt" href="' + esc(l.p.url) + '" target="_blank" rel="noopener" data-ezzs-go="' + esc(l.p.id) + '"><b>' + esc(l.p.name) + '</b><span>' + money(l.p.price) + ' ر.س</span></a>' +
            '<div class="ezzs-qty"><button type="button" data-ezzs-qd="' + k + '" aria-label="أقل">−</button><i>' + l.qty + '</i><button type="button" data-ezzs-qi="' + k + '" aria-label="أكثر">+</button></div></div>';
        }).join('') +
        '<div class="ezzs-sum"><span>' + esc(TX.quizTotal) + (kit.note ? ' <em class="ezzs-sumnote">' + esc(kit.note) + '</em>' : '') + '</span><span data-ezzs-total></span></div><div data-ezzs-ship></div>' +
        '<button type="button" class="ezzs-all" data-ezzs-qall="1"></button>' +
        '<button type="button" class="ezzs-back" data-ezzs-qback="1">' + esc(TX.quizBack) + '</button>');
      quizRecalc();
      track('quiz_result', (quizState.o && quizState.o.key || '') + ':' + (kit.key || '') + ':' + Math.round(total));
    }).catch(function (e) { log('جهّزلي طلبي', e); quizStep1(); });
  }
  // v0.12: السلة الجاهزة اختيارية: العميل يشيل اللي ما يبيه ويغيّر الكمية، والإجمالي يتحسب على طول
  function quizRecalc() {
    var box = card.querySelector('.ezzs-quiz'); if (!box) return;
    var list = quizState.list || [], cart = quizState.cart || { total: 0, weight: 0 };
    var sel = list.filter(function (l) { return l.on; });
    var total = sel.reduce(function (s, l) { return s + l.p.price * l.qty; }, 0);
    var g = sel.reduce(function (s, l) { return s + l.p.g * l.qty; }, 0);
    var left = GOAL - (cart.total + total);
    list.forEach(function (l, k) {
      var r = box.querySelector('[data-ezzs-row="' + k + '"]'); if (!r) return;
      r.classList.toggle('on', l.on); r.querySelector('.ezzs-tick').setAttribute('aria-pressed', l.on ? 'true' : 'false');
      r.querySelector('.ezzs-qty i').textContent = l.qty;
      r.querySelector('[data-ezzs-qd]').disabled = !l.on || l.qty <= 1;
      r.querySelector('[data-ezzs-qi]').disabled = !l.on || l.qty >= l.max;
    });
    var tt = box.querySelector('[data-ezzs-total]'); if (tt) tt.textContent = money(total) + ' ر.س';
    var sh = box.querySelector('[data-ezzs-ship]');
    if (sh) sh.innerHTML = !sel.length ? '' : left <= 0 && cart.weight + g <= MAXG ? '<div class="ezzs-sub">' + esc(TX.quizFree) + '</div>' : left > 0 ? '<div class="ezzs-sub left">' + esc(t(TX.quizLeft, left)) + '</div>' : '';
    var b = box.querySelector('[data-ezzs-qall]');
    if (b && b.textContent !== '…') {
      b.disabled = !sel.length;
      b.textContent = !sel.length ? TX.quizPickOne : sel.length === list.length ? TX.quizAddAll : TX.quizAddSel.replace('{n}', sel.length);
    }
  }
  function quizTick(k) { var l = (quizState.list || [])[k]; if (!l) return; l.on = !l.on; quizRecalc(); }
  function quizQty(k, d) { var l = (quizState.list || [])[k]; if (!l || !l.on) return; l.qty = Math.max(1, Math.min(l.max, l.qty + d)); quizRecalc(); }
  function quizAddAll(btn) {
    var all = quizState.list || [], list = all.filter(function (l) { return l.on; }); if (!list.length) return;
    btn.disabled = true; btn.textContent = '…';
    var ok = 0;
    addAt = Date.now();
    list.reduce(function (pr, l) {
      return pr.then(function () { return zid.cart.addProduct({ product_id: l.p.id, quantity: l.qty }); }).then(function (r) { if (!(r && (r.status === 'error' || r.success === false))) ok++; }, function (e) { log('إضافة', l.p.id, e); });
    }, Promise.resolve()).then(function () {
      addAt = Date.now();
      track('quiz_add_all', ok + '/' + list.length + '/' + all.length + (list.length < all.length ? ' -' + all.filter(function (l) { return !l.on; }).map(function (l) { return l.p.id.slice(0, 8); }).join(',') : ''));
      trackValue('quiz_add', list.reduce(function (s, l) { return s + l.p.price * l.qty; }, 0), list.map(function (l) { return l.p.id; }).join(','));
      refreshTheme('quiz');
      return readCart();
    }).then(function (c) {
      quizOn = false; quizDoneAt = Date.now();   // بعد السلة الجاهزة عز ما يقترحش حاجة تانية على طول
      var left = GOAL - c.total, heavy = c.weight > MAXG;
      var m = { pose: 'thumbs', text: TX.quizDone, sub: heavy ? t(TX.addedHeavy) : left > 0 ? t(TX.addedLeft, left) : TX.addedFree, cta: { label: TX.quizSeeCart, url: '/cart' }, ms: 9000 };
      if (!heavy) m.progress = { now: Math.min(c.total, GOAL), goal: GOAL, note: left > 0 ? c.total.toFixed(2) + ' من ' + GOAL + ' ريال' : 'وصلت للشحن المجاني ✓' };
      ownSay(m);
    }).catch(function (e) { log('جهّزلي طلبي', e); quizOn = false; });
  }
  function startQuiz(src) {
    if (!Q || !card || !window.Ezz || !Ezz.say) return false;
    var root = card.closest('.ezz-root');
    if (root && root.classList.contains('min')) { root.classList.remove('min'); try { localStorage.setItem('ezz_snooze', '0'); } catch (e) { } }
    quizOn = true; track('quiz_start', src || '');
    ownSay({ pose: 'think', text: TX.quizIntro, sub: TX.quizIntroSub, ms: 0 });
    var n = 0;
    (function ready() {   // نستنى عز يخلّص كتابة رسالته
      var tx = card.querySelector('.ezz-text');
      if (tx && !tx.querySelector('.ezz-typing')) return quizStep1();
      if (++n < 20) setTimeout(ready, 80);
    })();
    return true;
  }
  function quizButton(where, cls) {
    if (!Q || card.querySelector('[data-ezzs-quiz]')) return;
    where.insertAdjacentHTML('afterbegin', cls === 'menu'
      ? '<button type="button" data-ezzs-quiz="menu"><em>🛒</em>' + esc(TX.quizBtn) + '</button>'
      : '<button type="button" class="ezz-cta p" data-ezzs-quiz="' + cls + '">🛒 ' + esc(TX.quizBtn) + '</button>');
  }

  /* ---------- v0.10 · السرعة: الاقتراحات بتتجهّز قبل ما العميل يدوس ---------- */
  function preloadImgs(r) { try { (r && r.items || []).forEach(function (p) { if (p.img) { var i = new Image(); i.src = p.img; } }); } catch (e) { } }
  var preP = null;
  // صفحة المنتج: بعد ثانية من فتح الصفحة بنجهّز الاقتراحات وصورها في الخلفية، فلما العميل يفتح عز تظهر على طول
  function prefetchProduct() {
    if (preP) return preP;
    var pid = productId(); if (!pid || stopped()) return (preP = Promise.resolve(null));
    preP = Promise.all([product(pid, true), readCart().catch(function () { return { total: 0, weight: 0, items: [], last: '' }; })]).then(function (res) {
      return suggest(res[1], 'product', pid).then(function (r) { preloadImgs(r); return { p: res[0], c: res[1], r: r }; });
    }).catch(function (e) { log('تجهيز الاقتراحات', e); return null; });
    return preP;
  }
  // v0.11: اقتراحات كارت السلة (كبسولة «باقي X وتشحن ببلاش»): عز بيطلبها أول ما الكبسولة تتحدد
  var cartPre = null;
  function prefetchCart() {
    if (cartPre && Date.now() - cartPre.at < 60000) return;
    cartPre = { at: Date.now(), p: readCart().then(function (c) { return suggest(c, 'cart').then(function (r) { preloadImgs(r); return { c: c, r: r }; }); }).catch(function () { return null; }) };
  }
  // السلة الجانبية: أول ما العميل يضيف منتج بنبدأ نجهّز الاقتراحات، فتبقى جاهزة لما السلة تفتح
  var stripPre = null;
  function prefetchStrip() {
    setTimeout(function () {
      var at = Date.now();
      stripPre = { at: at, p: readCart().then(function (c) { return suggest(c, 'strip').then(function (r) { preloadImgs(r); return r; }); }).catch(function () { return null; }) };
    }, 600);
  }
  function skelHtml() {
    var b = '<div class="ezzs-c"><div class="ezzs-sk"></div><div class="ezzs-skl"></div></div>';
    return '<div class="ezzs ezzs-skel" aria-hidden="true"><div class="ezzs-top"><span class="ezzs-h">' + esc(TX.cartTitle) + '</span></div><div class="ezzs-list">' + b + b + b + '</div></div>';
  }
  function dropSkel(root) { var k = root && root.querySelector('.ezzs-skel'); if (k) k.parentNode.removeChild(k); }

  /* ---------- الحقن في كارت عز ---------- */
  var card, busy = false, lastEngage = 0, xAt = 0, prodDone = '', holdT = null;
  var path = decodeURIComponent(location.pathname);
  function productId() {
    var mt = document.querySelector('meta[property="product:retailer_item_id"]');
    return mt ? norm(mt.getAttribute('content')) : '';
  }
  function shown(r, where) { track('rec_shown', where + ':' + r.kind + ':' + r.items.map(function (p) { return p.id; }).join(',')); }
  function scan() {
    if (quizOn && !card.querySelector('.ezzs-quiz') && !card.querySelector('.ezz-typing')) quizOn = false;   // العميل قفل الكارت
    if (!card || busy || quizOn || !card.classList.contains('on')) return;
    // مداخل «جهّزلي طلبي»: قايمة عز، ورسالة «محتار وش تختار؟»، وترحيب الزائر الجديد
    var menu = card.querySelector('.ezz-menu');
    if (menu) { quizButton(menu, 'menu'); return; }
    if (card.querySelector('.ezzs')) return;
    var tx = card.querySelector('.ezz-text');
    if (!tx || card.querySelector('.ezz-slide')) return;
    // v0.10: في صفحة المنتج الاقتراحات بتتحط وعز لسه بيكتب، فتظهر مع الرسالة نفسها مش بعدها
    var mid0 = card.getAttribute('data-ezz-id') || '';
    if (tx.querySelector('.ezz-typing') && !(mid0.indexOf('p:') === 0 && /^\/products\/.+/.test(path))) return;
    var T0 = C.texts || {}, tt = tx.textContent || '';
    if (Q && ((T0.idle && T0.idle.text && tt.indexOf(T0.idle.text) === 0) || (T0.helloNew && T0.helloNew.sub && tt.indexOf(T0.helloNew.sub) > -1))) {
      var ctas = card.querySelector('.ezz-ctas');
      if (!ctas) { tx.insertAdjacentHTML('afterend', '<div class="ezz-ctas"></div>'); ctas = card.querySelector('.ezz-ctas'); }
      quizButton(ctas, tt.indexOf((T0.idle || {}).text || '\u0000') === 0 ? 'idle' : 'hello');
      if (card.querySelector('[data-ezzs-quiz]')) return;
    }
    if (card.querySelector('.ezz-progress') || card.getAttribute('data-ezz-id') === 'added') {
      if (Date.now() - quizDoneAt < 20000) return;
      busy = true;
      // v0.11: لو عز جهّز اقتراحات السلة قبل كده (كبسولة الشحن)، بنستخدمها على طول
      var pc = cartPre && Date.now() - cartPre.at < 60000 ? cartPre.p : null; cartPre = null;
      (pc || readCart().then(function (c) { return suggest(c, 'cart').then(function (r) { return { c: c, r: r }; }); })).then(function (res) {
        if (!res) return;
        if (res.c.weight > MAXG) heavyFix(res.c);
        var r = res.r;
        if (r && card.contains(tx) && !card.querySelector('.ezzs')) { card.insertAdjacentHTML('beforeend', recHtml(r)); shown(r, 'card'); }
      }).catch(function (e) { log('السلة', e); }).then(function () { busy = false; });
      return;
    }
    var txt = tx.textContent || '', exitT = ((C.texts || {}).exit || {}).text;
    // عز v0.5 بيكتب نوع الرسالة على الكارت (data-ezz-id)، فبنحط كل إضافة تحت الرسالة اللي تناسبها بس
    var mid = card.getAttribute('data-ezz-id');
    // ٣) العميل خارج وسلته فيها منتجات: نفكّره إنها محفوظة
    if ((mid != null ? mid === 'exit' : exitT && txt.indexOf(exitT) === 0) && !ss('exitcart', 0)) {
      busy = true;
      readCart().then(function (c) {
        var n = c.items.reduce(function (s, i) { return s + i.qty; }, 0);
        if (!n || !card.contains(tx) || card.querySelector('.ezzs-cartgo')) return;
        sset('exitcart', 1);
        tx.insertAdjacentHTML('beforeend', '<span class="ezzs-note">' + esc(TX.cartWaiting.replace('{n}', n === 1 ? 'منتج واحد' : n === 2 ? 'منتجين' : n <= 10 ? n + ' منتجات' : n + ' منتج').replace('{total}', money(c.total))) + '</span>');
        var a = '<a class="ezz-cta p ezzs-cartgo" href="/cart" data-ezzs-cartgo="1">' + esc(TX.cartGo) + '</a>';
        var ctas = card.querySelector('.ezz-ctas');
        if (ctas) ctas.insertAdjacentHTML('afterbegin', a); else tx.insertAdjacentHTML('afterend', '<div class="ezz-ctas">' + a + '</div>');
        track('cart_reminder', n + ':' + Math.round(c.total));
      }).catch(function (e) { log('تذكير السلة', e); }).then(function () { busy = false; });
      return;
    }
    if (/^\/products\/.+/.test(path)) {
      if (prodDone === path) return;
      var pid = productId(); prodDone = path; if (!pid) return;
      busy = true;
      var wantRecs = !(mid != null && mid.indexOf('p:') !== 0), settled = false;
      // لو الاقتراحات لسه ما وصلتش خلال ثانية إلا شوية، بنحط مكانها مربعات بتلمع عشان العميل يعرف إن فيه حاجة جاية
      if (wantRecs) setTimeout(function () { if (!settled && card.contains(tx) && !card.querySelector('.ezzs')) card.insertAdjacentHTML('beforeend', skelHtml()); }, 150);
      prefetchProduct().then(function (pre) {
        settled = true;
        if (!pre) { dropSkel(card); return; }
        var p = pre.p, c = pre.c, LOW = S.lowStock == null ? 5 : S.lowStock;
        // ١) المخزون قليل فعلًا: سطر صغير تحت رسالة عز
        if (p && LOW && p.stock > 0 && p.stock <= LOW) (function addLow(n) {
          // سطر «باقي منه» بيتحط بعد ما عز يخلّص كتابة الرسالة (عشان الكتابة ما تمسحوش)
          if (!card.contains(tx) || card.querySelector('.ezzs-note')) return;
          if (tx.querySelector('.ezz-typing')) { if (n < 25) setTimeout(function () { addLow(n + 1); }, 80); return; }
          tx.insertAdjacentHTML('beforeend', '<span class="ezzs-note">' + esc(TX.lowStock.replace('{n}', p.stock)) + '</span>');
          track('low_stock', pid + ':' + p.stock);
        })(0);
        // الاقتراحات تحت رسالة مساعدة المنتج بس، مش تحت رسالة عرض (عشان العميل ما يفتكرش إن الاقتراح جزء من العرض)
        if (!wantRecs) return;
        var r = pre.r; dropSkel(card);
        if (r && card.contains(tx) && !card.querySelector('.ezzs')) { card.insertAdjacentHTML('beforeend', recHtml(r)); shown(r, 'product'); }
      }).catch(function (e) { log('صفحة المنتج', e); dropSkel(card); }).then(function () { busy = false; settled = true; });
      return;
    }
    if (/^\/cart/.test(path)) return;
    // ٢) زيارة جديدة لعميل شاف منتجات قبل كده: أول رسالة من عز فيها «كمّل من حيث وقفت»
    if (!ss('resumed', 0) && (mid == null || mid === 'hello' || mid === 'idle')) {
      var old = ls('seen', []).filter(function (x) { return x && x.t < SESSION_START; }).map(function (x) { return x.id; });
      sset('resumed', 1);
      if (!old.length || stopped()) return;
      busy = true;
      readCart().catch(function () { return { items: [] }; }).then(function (c) {
        var inCart = {}; c.items.forEach(function (i) { inCart[i.id] = 1; });
        return fetchValid(old.filter(function (x) { return !inCart[x]; }), function () { return true; }, SHOW).then(function (l) {
          if (!l.length || !card.contains(tx) || card.querySelector('.ezzs')) return;
          var r = { kind: 'resume', items: l.slice(0, SHOW), left: 0 };
          card.insertAdjacentHTML('beforeend', recHtml(r)); shown(r, 'resume');
        });
      }).catch(function (e) { log('كمّل من حيث وقفت', e); }).then(function () { busy = false; });
    }
  }
  // السلة الجانبية: الاقتراحات تحت رسالة عز، بعد ما عز يخلّص رسم رسالته
  var stripSeen = 0, stripBusy = false, stripLast = null, stripSig = '';
  // بصمة السلة الجانبية: الكميات والمجموع. لو اتغيّرت (العميل زوّد أو نقّص أو مسح) الاقتراحات بتتحسب من جديد
  function sideSig(sc) {
    var q = [].map.call(sc.querySelectorAll('input'), function (i) { return i.value; }).join(',');
    var txt = (sc.innerText || '').replace(/\s+/g, ' ');
    return q + '|' + txt.slice(-160);
  }
  // v0.13.1: صف اقتراحات واحد بس. عز ممكن يعيد رسم الشريط وإحنا مستنيين زد، فبنجيب الشريط الموجود دلوقتي،
  // ونشيل أي اقتراحات قديمة فيه، وبعدين نحط الجديدة مكانها
  function putStrip(html) {
    var st = document.querySelector('.block-side-cart.show .ezz-cartstrip'), inner = st && st.lastElementChild;
    if (!inner) return false;
    [].forEach.call(st.querySelectorAll('.ezzs'), function (x) { x.parentNode.removeChild(x); });
    if (html) inner.insertAdjacentHTML('beforeend', html);
    return true;
  }
  function scanStrip() {
    var sc = document.querySelector('.block-side-cart.show');
    var st = sc && sc.querySelector('.ezz-cartstrip');
    if (!st) { stripSeen = 0; stripLast = null; stripSig = ''; return; }
    if (!stripSeen) stripSeen = Date.now();
    var sig = sideSig(sc);
    var stale = null;
    if (stripSig && sig !== stripSig && !stripBusy) {
      // السلة اتغيّرت: الاقتراحات القديمة بتفضل ظاهرة لحد ما الجديدة تجهز، وبعدين تتبدّل مكانها (من غير ما ترمش)
      stripLast = null; stripSeen = Date.now() - 600; stale = st.querySelector('.ezzs');
      if (stale) stale.setAttribute('data-stale', '1');
    }
    stripSig = sig;
    stale = stale || st.querySelector('.ezzs[data-stale]');
    if (stripBusy || (st.querySelector('.ezzs') && !stale)) return;
    if (!st.lastElementChild) return;
    // عز بيعيد رسم شريطه مرة أو مرتين بعد الإضافة: لو مسح الاقتراحات بنرجّعها على طول من غير ما نسأل زد تاني
    if (stripLast && Date.now() - stripLast.at < 30000) { putStrip(stripLast.html); return; }
    var fresh = stripPre && Date.now() - stripPre.at < 20000;
    if (Date.now() - stripSeen < (fresh ? 250 : 700)) return;
    stripBusy = true;
    var pre = fresh ? stripPre.p : null; stripPre = null;
    Promise.resolve().then(function () {
      return (pre || readCart().then(function (c) { return suggest(c, 'strip'); })).then(function (r) {
        if (!r) { putStrip(''); return; }
        var h = recHtml(r); stripLast = { at: Date.now(), html: h };
        if (putStrip(h)) shown(r, 'strip');
      });
    }).catch(function (e) { log('السلة الجانبية', e); }).then(function () { stripBusy = false; var s2 = document.querySelector('.block-side-cart.show'); if (s2) stripSig = sideSig(s2); });
  }

  /* ---------- الإضافة للسلة ---------- */
  // بعد الإضافة لازم الثيم يحدّث عدّاد السلة والسلة الجانبية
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
      btn.textContent = '✓'; btn.classList.add('ok'); btn.setAttribute('aria-label', 'انضاف للسلة');
      track('rec_add', id); addAt = Date.now(); stripLast = null;
      product(id).then(function (p) { if (p) trackValue('rec_add', p.price, id); });
      refreshTheme(id);
      lastEngage = Date.now();
      return readCart().then(function (c) { if (inCard) afterAddCard(c); });
    }).catch(function (e) {
      log('ما قدرتش أضيف، هودّيه لصفحة المنتج', e);
      product(id).then(function (p) { location.href = p ? p.url : '/products/' + id; });
    });
  }
  function refuse(ids, btn) {
    var r = refused();
    ids.split(',').forEach(function (x) { if (x && r.ids.indexOf(x) < 0) r.ids.push(x); });
    r.n++; sset('no', r); mirrorVisit(); stripLast = null;
    track('rec_dismiss', ids);
    var box = btn.closest('.ezzs'); if (!box) return;
    box.classList.add('bye');
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 200);
  }
  function onClick(e) {
    if (e.target.closest && e.target.closest('[data-ezzs-b2b]')) { track('whatsapp', 'b2b_heavy'); return; }
    if (e.target.closest && e.target.closest('[data-ezzs-cartgo]')) { track('cta', 'cart_reminder'); return; }
    var q = e.target.closest && e.target.closest('[data-ezzs-quiz],[data-ezzs-q1],[data-ezzs-q2],[data-ezzs-qback],[data-ezzs-qall],[data-ezzs-tick],[data-ezzs-qd],[data-ezzs-qi]');
    if (q) {
      e.preventDefault(); e.stopPropagation(); lastEngage = Date.now();
      if (q.dataset.ezzsQuiz) return startQuiz(q.dataset.ezzsQuiz);
      if (q.dataset.ezzsQ1 != null) return quizStep2(+q.dataset.ezzsQ1);
      if (q.dataset.ezzsQ2 != null) return quizResult(quizState.o.choices[+q.dataset.ezzsQ2]);
      if (q.dataset.ezzsTick != null) return quizTick(+q.dataset.ezzsTick);
      if (q.dataset.ezzsQd != null) return quizQty(+q.dataset.ezzsQd, -1);
      if (q.dataset.ezzsQi != null) return quizQty(+q.dataset.ezzsQi, 1);
      if (q.dataset.ezzsQback) return quizStep1();
      if (q.dataset.ezzsQall && !q.disabled) return quizAddAll(q);
      return;
    }
    var a = e.target.closest && e.target.closest('[data-ezzs-add],[data-ezzs-go],[data-ezzs-no]');
    if (!a) return;
    lastEngage = Date.now();
    if (a.dataset.ezzsAdd) { e.preventDefault(); e.stopPropagation(); if (!a.disabled) add(a.dataset.ezzsAdd, a); }
    else if (a.dataset.ezzsNo) { e.preventDefault(); e.stopPropagation(); refuse(a.dataset.ezzsNo, a); }
    else if (a.dataset.ezzsGo) track('rec_open', a.dataset.ezzsGo);
  }

  /* ---------- لو العميل بيتعامل مع الاقتراحات، الكارت يفضل مفتوح ---------- */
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

  /* ---------- عز العادي وعز البيّاع ما يتكلموش فوق بعض ---------- */
  // عز (ezz.js من v0.5) بيسأل window.__ezzHold قبل أي رسالة. الرد:
  //   'drop' = الرسالة دي مالهاش لازمة (مثلًا «تمت الإضافة» والبيّاع لسه حدّث الكارت بنفسه)
  //   true   = استنى شوية وجرّب تاني (العميل بيتعامل مع اقتراحات أو بيجاوب «جهّزلي طلبي»)
  //   false  = اتفضل
  var selfSay = false, addAt = 0;
  function ownSay(m) { selfSay = true; try { Ezz.say(m); } finally { selfSay = false; } }
  function busyWithUs() {
    if (!card || !card.classList.contains('on')) return false;
    if (quizOn && card.querySelector('.ezzs-quiz, .ezz-typing')) return true;
    return !!card.querySelector('.ezzs') && Date.now() - lastEngage < 15000;
  }
  window.__ezzHold = function (m, auto) {
    try {
      if (selfSay) return false;
      // العميل ضاف من اقتراح أو من «جهّزلي طلبي»: الكارت اتحدّث خلاص، فرسالة «تمت الإضافة» العادية تتشال
      if (!auto && m && m.progress && Date.now() - addAt < 5000) return 'drop';
      if (!busyWithUs()) return false;
      // العميل نفسه داس على حاجة في عز (القايمة، العروض…): دي أولى
      if (!auto && !(m && m.progress)) { quizOn = false; return false; }
      return true;
    } catch (e) { return false; }
  };

  /* ---------- البداية ---------- */
  function start() {
    if (!window.zid || !zid.cart || !zid.cart.get || !zid.products || !zid.products.get) return log('مكتبة زد مش متاحة، الإضافة مقفولة');
    var st = document.createElement('style'); st.id = 'ezzs-style'; st.textContent = css; document.head.appendChild(st);
    readCart().catch(function () { });   // أول صورة للسلة، عشان نعرف بعدين إيه اللي اتضاف
    if (/^\/products\/.+/.test(path)) { var vp = productId(); if (vp) { remember(vp); setTimeout(prefetchProduct, 1000); } }
    // v0.10: أول ما العميل يضيف للسلة بنجهّز اقتراحات السلة الجانبية
    try {
      var origAdd = window.zidAddCartEventTracking;
      if (typeof origAdd === 'function' && !origAdd.__ezzs) {
        window.zidAddCartEventTracking = function () { try { prefetchStrip(); } catch (e) { } return origAdd.apply(this, arguments); };
        window.zidAddCartEventTracking.__ezzs = true; window.zidAddCartEventTracking.__ezz = true;
      }
    } catch (e) { }
    var debounce;
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].type === 'attributes') { hold(); break; }
      clearTimeout(debounce); debounce = setTimeout(scan, 80);
    }).observe(card, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    card.addEventListener('click', onClick, true);
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ezz-x')) xAt = Date.now(); }, true);
    ['pointerover', 'touchstart', 'focusin'].forEach(function (ev) { card.addEventListener(ev, engaged, { passive: true }); });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ezz-cartstrip')) onClick(e); }, true);
    // v0.10: كل ٠.٣٥ ثانية بس بيبص هل السلة الجانبية مفتوحة (سؤال واحد للصفحة)، والشغل الحقيقي بيحصل وهي مفتوحة بس
    setInterval(function () { if (document.visibilityState === 'visible' && document.querySelector('.block-side-cart.show')) scanStrip(); else if (stripSeen) scanStrip(); }, 350);
    // أي رابط في المتجر بـ href="#ezz-quiz" (مثلًا بانر «خلّ عز يجهّز طلبك») بيفتح «جهّزلي طلبي»
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href$="#ezz-quiz"]');
      if (a && startQuiz('link')) e.preventDefault();
    }, true);
    if (location.hash === '#ezz-quiz') setTimeout(function () { startQuiz('url'); }, 1500);
    window.EzzSales = { startQuiz: startQuiz, prefetchCart: prefetchCart };
    log('شغّال ✓', { حد_الشحن: GOAL, حد_الوزن_كجم: MAXG / 1000, منتجات_ليها_اقتراحات: Object.keys(PAIRS).length });
  }
  var tries = 0;
  (function wait() {
    card = document.querySelector('.ezz-root .ezz-card');
    if (card) return start();
    if (++tries < 50) setTimeout(wait, 400);   // عز مش ظاهر (مقفول أو ?ezz=off) → الإضافة ما تشتغلش
  })();
})();
