/*! عز — شخصية جوارد التفاعلية · v1.8.1
    محرك عز: مش محتاج تعديل. كل النصوص والعروض في EZZ_CONFIG.
    يعتمد على window.EZZ_CONFIG، وعلى window.EZZ_ASSETS (اختياري) أو EZZ_CONFIG.assets كرابط للصور. */
(function () {
  'use strict';
  if (window.__ezzLoaded) return; window.__ezzLoaded = true;
  var C = window.EZZ_CONFIG; if (!C || C.enabled === false) return;
  // test switch for the team: ?ezz=off hides Ezz in this browser only, ?ezz=on brings him back, ?ezz=full forces animations
  try {
    var qm = /[?&]ezz=(off|on|full|lite|debug|notrack|plain)/.exec(location.search);
    if (qm) sessionStorage.setItem('ezz_mode', qm[1]);
    var MODE = sessionStorage.getItem('ezz_mode') || '';
    if (MODE === 'off') return;
  } catch (e) { var MODE = ''; }
  // phones get a lite Ezz: no continuous idle motion (only pose changes and messages animate)
  var LITE = MODE === 'lite' || (MODE !== 'full' && !C.mobileAnimations && window.matchMedia && matchMedia('(pointer:coarse)').matches);
  var L = C.limits || {}, T = C.texts || {};
  var MAXP = L.maxAutoPerPage || 3, MAXS = L.maxAutoPerSession || 6, GAP = (L.gapSeconds || 9) * 1000, SNOOZE = (L.snoozeMinutes || 30) * 60000;
  var POSES = ['wave', 'hips', 'present', 'think', 'write', 'thumbs'];
  var RIGHT = C.side === 'right';
  // الرسايل اللي عز بيقولها لوحده بتطلع فقاعة صغيرة (peek)، إلا لو peek: false في الإعدادات
  var PEEK = C.peek !== false, PEEK_MS = (C.peekSeconds || 7) * 1000;
  // تذكير الشحن المجاني برّه السلة بيظهر بس لما الباقي يبقى قليل (الافتراضي ٦٠ ريال)
  var SHIP_NEAR = C.shipNearAt == null ? 60 : C.shipNearAt;
  // v1.6 · الموبايل: عز يظهر بحجمه أول مرة، وبعدين يدخل في دايرة صغيرة؛ الضغط عليها يرجّعه ويفتح الاقتراحات. للإيقاف: mobileDot: false
  var DOTM = C.mobileDot !== false && window.innerWidth < 768;
  // v1.7 · ترحيب كبير على الموبايل: أول صفحة في الزيارة عز بيظهر كبير في نص الشاشة ويشاور ويرحّب،
  // وبعد heroSeconds (٤٫٥) بيصغر ويطير لحد الدايرة في الركن. الضغط في أي مكان أو السكرول بيخلّيه يصغر على طول.
  // للإيقاف والرجوع لسلوك v1.6: mobileHero: false
  var HERO = DOTM && C.mobileHero !== false && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) && !!Element.prototype.animate;
  var HERO_MS = (C.heroSeconds || 4.5) * 1000;
  // v1.4 · رمشة العين: صورة العينين مقفولة فوق وش عز (left, top, width, height بالنسبة لصورة الوضعية 280×398).
  // think و write راسه مايلة فيهم، فمفيش رمشة. للإيقاف: blink: false
  var EYES = C.blink === false ? {} : { wave: [36.43, 22.11, 22.14, 6.28], hips: [36.79, 21.36, 19.64, 5.78], present: [36.43, 22.11, 22.14, 6.28], thumbs: [35.71, 22.36, 22.14, 6.28] };
  // v1.4 · رسالة صفحة المنتج حسب القسم أو اسم المنتج. أول واحدة تنطبق هي اللي بتظهر، والباقي بياخد texts.product.
  // name = كلمات في اسم المنتج، cat = كلمات في مسار التصنيف (البريدكرامب)، not = كلمات لو موجودة في الاسم الرسالة ما تنطبقش
  var TIPS = C.productTips || [
    { key: 'fries', name: ['بطاطس'], any: ['مبهر', 'متبل', 'متبّل', 'حار', 'كاجون', 'بالبهارات', 'Seasoned', 'Spicy'], pose: 'thumbs', text: 'متبّلة وجاهزة، ما تحتاج بهارات 🍟' },
    { key: 'cold', cat: ['المجمدات', 'المبردات', 'مجمد', 'مبرد', 'مفرزنات'], name: [], orName: ['مجمد', 'مبرد', 'مفرزن'], pose: 'present', text: 'ينشحن لك مبرّد عشان يوصلك زي ما هو 🧊' },
    { key: 'coffee', cat: ['محاصيل القهوة', 'القهوة المختصة'], not: ['تركي', 'كبسول', 'سريعة'], pose: 'think', text: 'تبي أقولك وش نوع الطحنة اللي تناسبك؟ ☕', sub: 'إسبريسو: ناعمة · V60 وكيمكس: وسط · فرنش بريس: خشنة.' },
    // v1.6 · أقسام تانية: معلومات استخدام عامة وصحيحة، مش وعود عن المتجر
    { key: 'popMushroom', name: ['فشار'], any: ['مشروم'], not: ['نكهة', 'خليط', 'بوكس'], pose: 'present', text: 'حبوب المشروم بتفتح كور مدوّرة تمسك النكهة والكراميل أكثر 🍿' },
    { key: 'popButterfly', name: ['فشار'], any: ['فراشة'], not: ['نكهة', 'خليط', 'بوكس'], pose: 'present', text: 'حبوب الفراشة هشّة وخفيفة، ممتازة مع الزبدة والملح 🍿' },
    { key: 'popSeason', name: ['نكهة'], cat: ['الفشار'], pose: 'present', text: 'رشّ النكهة والفشار لسه سخن عشان تلزق أكثر 🍿' },
    { key: 'syrupCoffee', name: ['سيروب'], any: ['فانيل', 'كراميل', 'بندق', 'توفي', 'موكا', 'قرفة', 'ايرش', 'إيرش'], pose: 'present', text: 'حوالي ٢٠ مل تكفي كوب لاتيه وسط ☕' },
    { key: 'syrupFruit', name: ['سيروب'], pose: 'present', text: 'يضبط للموهيتو والآيس تي والصودا والعصيرات 🍹' },
    { key: 'barista', name: ['باريستا', 'الباريستا', 'البارستا'], pose: 'present', text: 'نسخة الباريستا معمولة عشان تتخفق وتعطي رغوة للاتيه ☕' },
    { key: 'sauce', cat: ['الصوصات', 'صلصات'], notCat: ['التوبينج'], pose: 'present', text: 'بعد الفتح خلّه في الثلاجة عشان يحافظ على طعمه' },
    { key: 'choc', cat: ['الشكولاتة'], pose: 'present', text: 'احفظها في مكان بارد وجاف بعيد عن الشمس 🍫' },
    { key: 'cream', name: ['كريمة خفق', 'كريمة الخفق', 'كريمة طبخ'], not: ['كبسولات'], pose: 'present', text: 'تنخفق أحسن وهي باردة من الثلاجة' },
    { key: 'spice', cat: ['توابل', 'بهارات'], pose: 'present', text: 'سكّرها كويس بعد الاستخدام عشان تحافظ على ريحتها' },
    { key: 'maamoul', name: ['معمول', 'كليجا'], pose: 'present', text: 'يمشي مع القهوة العربية والشاي ☕' },
    { key: 'slush', name: ['سلاش'], pose: 'present', text: 'خفّفه بالمي حسب النسبة المكتوبة على العبوة 🧊' }
  ];
  function asset(n) { var A = window.EZZ_ASSETS; return A && A[n] ? A[n] : (C.assets || '') + n + '.webp'; }

  /* ---------- storage (localStorage = across visits, sessionStorage = this visit) ---------- */
  function get(s, k, d) { try { var v = s.getItem('ezz_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(s, k, v) { try { s.setItem('ezz_' + k, JSON.stringify(v)); } catch (e) { } }
  var LS = window.localStorage, SS = window.sessionStorage;
  // v1.8.1: تاب جديد خلال ٣٠ دقيقة من آخر نشاط (مثلًا العميل فتح منتج في تاب جديد) = نفس الزيارة:
  // من غير ترحيب كبير ولا «أهلًا» تاني، والرسايل اللي ظهرت ما تتكررش، وعداد الزيارات ما يزيدش
  var VISIT_GAP = 30 * 60000;
  try {
    if (!get(SS, 'counted', false) && Date.now() - get(LS, 'active', 0) < VISIT_GAP) {
      set(SS, 'counted', true); set(SS, 'greeted', true); set(SS, 'dotted', true); set(SS, 'cont', true);
      set(SS, 'auto', get(LS, 'mauto', 0)); set(SS, 'seen', get(LS, 'mseen', []));
    }
  } catch (e) { }
  function stillHere() { if (document.visibilityState !== 'hidden') set(LS, 'active', Date.now()); }
  stillHere(); setInterval(stillHere, 60000); document.addEventListener('visibilitychange', function () { set(LS, 'active', Date.now()); });

  /* ---------- context ---------- */
  var path = decodeURIComponent(location.pathname);
  function detectPage() {
    var main = (document.querySelector('main') || document.body).innerText || '';
    if (/الصفحة غير موجودة/.test(main.slice(0, 400))) return 'notfound';
    if (/^\/products\/.+/.test(path)) return 'product';
    if (/^\/cart/.test(path)) return 'cart';
    if (/^\/categories\//.test(path)) return 'category';
    if (path === '/' || path === '') return 'home';
    return 'other';
  }
  var page = 'other', productName = null, productId = null, categoryId = null;
  function greeting() { var h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 17 ? 'يا هلا والله' : 'مساء الخير'; }
  function fill(s, extra) {
    if (!s) return '';
    return s.replace('{greeting}', greeting()).replace('{product}', productName || '').replace('{cart}', extra && extra.left != null ? Math.ceil(extra.left) : '');
  }
  function cart() {
    try {
      if (window.zid && zid.cart && zid.cart.get) return zid.cart.get().then(function (c) {
        var d = c && (c.data || c); d = d && (d.cart || d);
        var tot = (d && d.totals || []).filter(function (t) { return t.code === 'total'; })[0];
        return { total: tot ? +tot.value : 0, qty: d ? +(d.products_count || 0) : 0 };
      }).catch(function () { return { total: 0, qty: 0 }; });
    } catch (e) { }
    return Promise.resolve({ total: 0, qty: 0 });
  }

  /* ---------- analytics ---------- */
  function track(a, msg) {
    if (MODE === 'notrack') return;
    var ev = { event: 'ezz_interaction', ezz_action: a, ezz_page: page, ezz_msg: msg || '' };
    (window.dataLayer = window.dataLayer || []).push(ev);
    try { if (window.gtag) gtag('event', 'ezz_' + a, { ezz_page: page, ezz_msg: msg || '' }); } catch (e) { }
    try { if (window.clarity) clarity('event', 'ezz_' + a); } catch (e) { }
  }
  function waLink(text) {
    var ref = productName ? '\n(المنتج: ' + productName + ')\n' + location.href : '';
    return 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(text + ref);
  }

  /* ---------- styles ---------- */
  var css = '' +
    '.ezz-root{--ezz-w:118px;--ezz-ink:#2B1A12;--ezz-brand:#7B4A2D;--ezz-soft:#FFF4DC;--ezz-line:#E8D3B0;--ezz-bar:#C68B59;--ezz-ok:#4FA36B;position:fixed;left:10px;bottom:78px;z-index:998;transform:translateZ(0);transition:opacity .25s,transform .35s cubic-bezier(.3,.7,.3,1);font-family:inherit;direction:rtl;color:var(--ezz-ink)}' +
    '@media(max-width:767px){.ezz-root{--ezz-w:var(--ezz-wm,78px)!important;left:2px;bottom:86px}}' +
    '.ezz-body{position:relative;width:var(--ezz-w);aspect-ratio:280/398;cursor:pointer;opacity:0;transform:translateY(18px);transition:opacity .6s,transform .6s cubic-bezier(.3,.7,.3,1);outline:none;-webkit-tap-highlight-color:transparent}' +
    '.ezz-root.in .ezz-body{opacity:1;transform:none}' +
    '.ezz-root.away{opacity:0;transform:translateX(-120%);pointer-events:none}' +
    '.ezz-body:focus-visible{outline:3px solid var(--ezz-ok);outline-offset:4px;border-radius:12px}' +
    '.ezz-lean,.ezz-act,.ezz-breath,.ezz-pose{position:absolute;inset:0}' +
    '.ezz-lean,.ezz-act,.ezz-breath{transform-origin:50% 98%}.ezz-lean{transition:transform .9s cubic-bezier(.3,.7,.3,1)}' +
    '.ezz-breath{animation:ezzB 4.4s ease-in-out infinite;will-change:transform}' +
    '.ezz-root{contain:layout style}.ezz-root.scrolling *{animation-play-state:paused!important}' +
    '.ezz-root.lite .ezz-breath{animation:none;will-change:auto}.ezz-root.lite:not(.pop) .ezz-act{animation:none!important}.ezz-root.lite .ezz-typing span{animation:none}' +
    '.ezz-root.lite{transform:translateZ(0)!important;will-change:transform;contain:none;transition:opacity .2s}'+
    '.ezz-root.lite .ezz-card{box-shadow:4px 4px 0 var(--ezz-ink,#2B1A12)!important;transition:opacity .2s;transform:none!important}.ezz-root.lite .ezz-cartstrip,.ezz-cartstrip{box-shadow:3px 3px 0 var(--ezz-ink,#2B1A12)}.ezz-root.lite .ezz-badge{box-shadow:none}' +
    '.ezz-root.lite.away{display:none}.ezz-root.lite .ezz-pose{display:none;transition:none}.ezz-root.lite .ezz-pose.on{display:block}.ezz-root.lite .ezz-lean{transition:none}.ezz-root.lite .ezz-shadow{display:none}' +
    '.ezz-pose{opacity:0;transition:opacity .15s linear;pointer-events:none}.ezz-pose.on{opacity:1}' +
    '.ezz-pose img{position:absolute;inset:0;width:100%;height:100%;user-select:none;-webkit-user-drag:none;margin:0;max-width:none}' +
    '.ezz-pose img.ezz-eyes{right:auto;bottom:auto;opacity:0;pointer-events:none}.ezz-root.blink .ezz-pose.on img.ezz-eyes{opacity:1}' +
    '.ezz-arm{transform-origin:71.2% 34.3%}.ezz-root.waving .ezz-arm{animation:ezzW 2s ease-in-out 1}' +
    '.ezz-shadow{position:absolute;bottom:.5%;left:28%;width:44%;height:3%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.2),rgba(0,0,0,0))}' +
    '.ezz-root.pop .ezz-act{animation:ezzP .5s cubic-bezier(.3,.6,.3,1)}' +
    '.ezz-root[data-p=think]:not(.pop) .ezz-act{animation:ezzT 3s ease-in-out infinite alternate}' +
    '.ezz-root[data-p=write]:not(.pop) .ezz-act{animation:ezzS .45s ease-in-out infinite alternate}' +
    '.ezz-root[data-p=present]:not(.pop) .ezz-act{animation:ezzO 2.6s ease-in-out infinite alternate}' +
    '.ezz-root[data-p=thumbs]:not(.pop) .ezz-act{animation:ezzN 1.2s ease-in-out 2}' +
    '.ezz-root[data-p=hips]:not(.pop) .ezz-act{animation:ezzY 3.2s ease-in-out infinite alternate}' +
    '.ezz-badge{position:absolute;top:6%;right:4%;min-width:20px;height:20px;border-radius:10px;background:#E85D45;color:#fff;font-weight:800;font-size:12px;line-height:20px;text-align:center;padding:0 5px;box-shadow:0 0 0 3px #fff;transform:scale(0);transition:transform .3s cubic-bezier(.3,1.6,.5,1)}' +
    '.ezz-root.has-badge .ezz-badge{transform:scale(1)}' +
    '.ezz-card{position:absolute;left:calc(var(--ezz-w)*.55);bottom:calc(var(--ezz-w)*1.32);width:290px;max-width:calc(100vw - 24px);background:#fff;border:2px solid var(--ezz-ink);border-radius:18px 18px 18px 6px;box-shadow:5px 5px 0 var(--ezz-ink),0 12px 30px rgba(43,26,18,.18);padding:12px 14px;opacity:0;transform:translateY(8px) scale(.95);transform-origin:0 100%;transition:opacity .22s,transform .25s cubic-bezier(.3,1.3,.5,1);pointer-events:none;text-align:right}' +
    '@media(max-width:767px){.ezz-card{left:6px;width:calc(100vw - 24px);max-width:320px;bottom:calc(var(--ezz-w)*1.5)}}' +
    '.ezz-card.on{opacity:1;transform:none;pointer-events:auto}' +
    '.ezz-name{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:var(--ezz-brand);margin:0 0 2px}' +
    '.ezz-name i{width:7px;height:7px;border-radius:50%;background:var(--ezz-ok);box-shadow:0 0 0 3px rgba(79,163,107,.2)}' +
    '.ezz-text{font-size:15.5px;font-weight:700;line-height:1.55;padding-left:22px}.ezz-text small{display:block;font-weight:500;font-size:13px;color:#6d5a4c;margin-top:2px}' +
    '.ezz-typing{display:inline-flex;gap:4px;padding:6px 0}.ezz-typing span{width:7px;height:7px;border-radius:50%;background:var(--ezz-bar);animation:ezzD 1s infinite}' +
    '.ezz-typing span:nth-child(2){animation-delay:.15s}.ezz-typing span:nth-child(3){animation-delay:.3s}' +
    '.ezz-x{position:absolute;top:6px;left:8px;width:24px;height:24px;border-radius:50%;border:0;background:#f3ebdd;color:var(--ezz-ink);font-weight:800;line-height:24px;padding:0;cursor:pointer;font-size:15px}' +
    '.ezz-ctas{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}' +
    '.ezz-cta{border:0;border-radius:10px;padding:7px 12px;font-weight:800;font-size:13.5px;text-decoration:none!important;display:inline-flex;align-items:center;gap:6px;cursor:pointer;line-height:1.4}' +
    '.ezz-cta.p{background:var(--ezz-ink);color:var(--ezz-soft)!important}.ezz-cta.wa{background:#25D366;color:#fff!important}.ezz-cta.s{background:var(--ezz-soft);color:var(--ezz-ink);border:1.5px solid var(--ezz-line)}' +
    '.ezz-cta svg{width:16px;height:16px}' +
    '.ezz-progress{margin-top:8px}.ezz-progress .t{height:8px;background:#efe6d6;border-radius:99px;overflow:hidden}' +
    '.ezz-progress .t i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--ezz-bar),var(--ezz-ok));border-radius:99px;transition:width .8s ease}' +
    '.ezz-progress small{font-size:12px;color:#6d5a4c}' +
    '.ezz-menu{display:grid;gap:6px;margin-top:8px}' +
    '.ezz-menu button{text-align:right;border:1.5px solid var(--ezz-line);background:var(--ezz-soft);border-radius:12px;padding:8px 10px;font-weight:700;font-size:14px;color:var(--ezz-ink);display:flex;align-items:center;gap:8px;cursor:pointer;font-family:inherit}' +
    '.ezz-menu button:hover{border-color:var(--ezz-bar);background:#fff}.ezz-menu em{font-style:normal;font-size:17px}' +
    '.ezz-foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11.5px;color:#9a8572}' +
    '.ezz-foot button{border:0;background:none;color:#9a8572;text-decoration:underline;font-size:11.5px;padding:0;cursor:pointer;font-family:inherit}' +
    '.ezz-tab{position:absolute;left:-10px;bottom:0;width:52px;height:56px;border:2px solid var(--ezz-ink);border-left:0;border-radius:0 16px 16px 0;background:var(--ezz-soft);padding:3px;display:none;box-shadow:3px 3px 0 var(--ezz-ink);cursor:pointer}' +
    '.ezz-tab img{width:100%;height:100%;object-fit:contain;border-radius:50%}' +
    '.ezz-root.min .ezz-tab{display:block}.ezz-root.min .ezz-body,.ezz-root.min .ezz-card{display:none}' +
    '.ezz-cartstrip{display:flex;gap:10px;align-items:flex-start;margin:4px 0 12px;padding:10px 12px;background:var(--ezz-soft,#FFF4DC);border:1.5px solid var(--ezz-ink,#2B1A12);border-radius:14px;box-shadow:3px 3px 0 var(--ezz-ink,#2B1A12);direction:rtl;text-align:right;color:var(--ezz-ink,#2B1A12);animation:ezzIn .45s cubic-bezier(.3,1.3,.5,1)}' +
    '.ezz-cartstrip img{width:46px;height:46px;border-radius:50%;flex:none;border:2px solid #fff;box-shadow:0 0 0 1.5px var(--ezz-ink,#2B1A12);animation:ezzHi 1.6s ease-in-out 1;transform-origin:50% 90%;margin:0}' +
    '.ezz-cartstrip b{display:block;font-size:14.5px;line-height:1.5}.ezz-cartstrip small{display:block;font-size:12.5px;color:#6d5a4c;line-height:1.5}' +
    '.ezz-cartstrip a{display:inline-flex;align-items:center;gap:5px;margin-top:6px;background:#25D366;color:#fff!important;border-radius:9px;padding:4px 10px;font-size:12.5px;font-weight:800;text-decoration:none!important}' +
    '.ezz-cartstrip a svg{width:14px;height:14px}' +
    // v1.8: شريط السلة على الموبايل أصغر: الأفاتار والعنوان أصغر، والسطر التاني بيستخبى لما يكون فيه اقتراحات
    '@media(max-width:767px){.ezz-cartstrip{margin:2px 2px 10px;padding:8px 10px;gap:8px;box-shadow:2px 2px 0 var(--ezz-ink,#2B1A12)}.ezz-cartstrip>img{width:30px;height:30px}.ezz-cartstrip>div{flex:1;min-width:0}.ezz-cartstrip b{font-size:13px}.ezz-cartstrip:has(.ezzs) small{display:none}}' +
    '@keyframes ezzIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
    '@keyframes ezzHi{0%,100%{transform:rotate(0)}20%,60%{transform:rotate(-8deg)}40%,80%{transform:rotate(6deg)}}' +
    '.ezz-chip{display:inline-block;background:var(--ezz-brand,#C15546);color:#fff;border-radius:99px;padding:1px 9px;font-size:11.5px;font-weight:800;margin-bottom:4px}' +
    '.ezz-slide{display:none}.ezz-slide.on{display:block;animation:ezzIn .35s ease}' +
    '.ezz-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}' +
    '.ezz-dots{display:flex;gap:5px;align-items:center}.ezz-dots i{width:7px;height:7px;border-radius:99px;background:var(--ezz-line,#E8D3B0);transition:width .25s,background .25s;cursor:pointer}' +
    '.ezz-dots i.on{width:18px;background:var(--ezz-brand,#C15546)}' +
    '.ezz-arrows{display:flex;gap:6px}.ezz-arrows button{width:28px;height:28px;border-radius:50%;border:1.5px solid var(--ezz-line,#E8D3B0);background:#fff;color:var(--ezz-ink,#2B1A12);font-weight:800;line-height:1;padding:0;cursor:pointer;font-family:inherit}' +
    '.ezz-arrows button:hover{border-color:var(--ezz-brand,#C15546)}' +
    // موبايل: قايمة عمودين، وأي كارت ما يطلعش أطول من الشاشة (v1.2)
    '@media(max-width:767px){.ezz-card{max-height:calc(100vh - 110px - var(--ezz-w)*1.5);max-height:calc(100dvh - 100px - var(--ezz-w)*1.5);overflow-y:auto;overscroll-behavior:contain;padding:10px 12px}.ezz-text{font-size:14.5px;line-height:1.5}.ezz-text small{font-size:12.5px}.ezz-menu{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:7px}.ezz-menu button{padding:8px;font-size:12.5px;line-height:1.3;border-radius:10px;gap:5px;min-height:40px}.ezz-menu button:first-child:nth-last-child(odd){grid-column:1/-1}.ezz-menu em{font-size:15px}.ezz-foot{margin-top:6px}}' +
    // v1.3 · عز على اليمين (side: 'right'): الكارت والتاب والبادج بيتقلبوا، وعز بيبص ناحية الصفحة
    '.ezz-root.r{left:auto;right:10px}.ezz-root.r.away{transform:translateX(120%)}' +
    '.ezz-root.r .ezz-card{left:auto;right:calc(var(--ezz-w)*.55);border-radius:18px 18px 6px 18px;transform-origin:100% 100%;box-shadow:-5px 5px 0 var(--ezz-ink),0 12px 30px rgba(43,26,18,.18)}' +
    '.ezz-root.r .ezz-badge{right:auto;left:4%}' +
    '.ezz-root.r .ezz-tab{left:auto;right:-10px;border-left:2px solid var(--ezz-ink);border-right:0;border-radius:16px 0 0 16px;box-shadow:-3px 3px 0 var(--ezz-ink)}' +
    '.ezz-root.r.mirror .ezz-pose{transform:scaleX(-1)}' +
    '@media(max-width:767px){.ezz-root.r{left:auto;right:2px}.ezz-root.r .ezz-card{left:auto;right:6px}}' +
    // v1.3 · فقاعة صغيرة بدل الكارت الكامل: رسايل عز اللي بتظهر لوحدها ما بتغطيش الصفحة، والعميل يدوس عليها عشان يشوف الباقي
    '.ezz-peek{position:absolute;bottom:calc(var(--ezz-w)*.95);left:calc(var(--ezz-w)*.82);max-width:230px;width:max-content;background:#fff;border:2px solid var(--ezz-ink);border-radius:16px 16px 16px 4px;box-shadow:3px 3px 0 var(--ezz-ink);padding:7px 11px;font-size:13.5px;font-weight:800;line-height:1.45;color:var(--ezz-ink);cursor:pointer;display:none;opacity:0;transform:translateY(6px) scale(.96);transform-origin:0 100%;transition:opacity .2s,transform .25s cubic-bezier(.3,1.3,.5,1);text-align:right;font-family:inherit}' +
    '.ezz-peek.on{opacity:1;transform:none}.ezz-peek small{display:block;font-size:11.5px;font-weight:700;color:var(--ezz-brand);margin-top:1px}' +
    '.ezz-peek b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:800}' +
    '.ezz-root.r .ezz-peek{left:auto;right:calc(var(--ezz-w)*.82);border-radius:16px 16px 4px 16px;box-shadow:-3px 3px 0 var(--ezz-ink);transform-origin:100% 100%}' +
    '.ezz-root.min .ezz-peek{display:none!important}' +
    // v1.5 · «الطُعم»: كبسولة صغيرة فوق راس عز فيها سبب يخلّي العميل يدوس (عرض، اقتراحات، جهّزلي طلبي، الشحن)
    '.ezz-hook{position:absolute;bottom:calc(var(--ezz-w)*1.44 + 2px);right:50%;transform:translateX(50%) translateY(6px) scale(.9);opacity:0;pointer-events:none;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis;background:var(--ezz-hook,#E76F51);color:#fff;border:0;border-radius:99px;padding:6px 11px 6px 12px;font-weight:800;font-size:12.5px;line-height:1.2;font-family:inherit;box-shadow:0 4px 14px rgba(231,111,81,.35),0 0 0 2px #fff;cursor:pointer;transition:opacity .25s,transform .3s cubic-bezier(.3,1.5,.5,1);direction:rtl}' +
    '.ezz-hook:after{content:"";position:absolute;bottom:-5px;left:50%;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:var(--ezz-hook,#E76F51)}' +
    '.ezz-hook i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#fff;margin-left:6px;vertical-align:1px;animation:ezzDot 1.6s ease-in-out infinite}' +
    '.ezz-root.hook .ezz-hook{opacity:1;pointer-events:auto;transform:translateX(50%)}' +
    '.ezz-root.hook.wig .ezz-hook{animation:ezzWig .9s ease-in-out 1}' +
    '.ezz-root.r .ezz-hook{right:0;transform:translateY(6px) scale(.9);transform-origin:100% 100%}.ezz-root.r.hook .ezz-hook{transform:none}.ezz-root.r .ezz-hook:after{left:auto;right:calc(var(--ezz-w)*.5 - 5px);margin-left:0}' +
    '.ezz-root.min .ezz-hook,.ezz-root.away .ezz-hook{display:none}' +
    '@media(max-width:767px){.ezz-hook{font-size:11.5px;padding:5px 9px 5px 10px;max-width:170px}}' +
    // v1.6 · دايرة عز على الموبايل
    '.ezz-root{transition:opacity .25s,transform .35s cubic-bezier(.3,.7,.3,1),bottom .25s ease}' +
    '.ezz-dot{box-sizing:border-box;display:none;position:absolute;right:4px;bottom:0;width:58px;height:58px;border-radius:50%;padding:0;margin:0;border:3px solid #fff;background:var(--ezz-soft,#FFF4DC);box-shadow:0 0 0 2px var(--ezz-hook,#E76F51),0 6px 16px rgba(43,26,18,.28);overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.ezz-dot img{width:100%;height:100%;object-fit:cover;display:block;margin:0;border:0;max-width:none}' +
    '.ezz-root:not(.r) .ezz-dot{right:auto;left:4px}' +
    '.ezz-root.dot .ezz-body{display:none}.ezz-root.dot .ezz-dot{display:block;animation:ezzDotIn .4s cubic-bezier(.3,1.5,.5,1),ezzRing 2.4s ease-out .5s 2}' +
    '.ezz-root.dot .ezz-peek{bottom:8px;right:70px}.ezz-root.dot:not(.r) .ezz-peek{right:auto;left:70px}' +
    '.ezz-root.dot .ezz-hook{bottom:66px}.ezz-root.dot.r .ezz-hook:after{right:24px}' +
    '.ezz-root.min .ezz-dot{display:none!important}' +
    '@keyframes ezzDotIn{from{opacity:0;transform:scale(.4) translateY(20px)}to{opacity:1;transform:none}}' +
    '@keyframes ezzRing{0%{box-shadow:0 0 0 2px var(--ezz-hook,#E76F51),0 0 0 2px rgba(231,111,81,.45),0 6px 16px rgba(43,26,18,.28)}100%{box-shadow:0 0 0 2px var(--ezz-hook,#E76F51),0 0 0 16px rgba(231,111,81,0),0 6px 16px rgba(43,26,18,.28)}}' +
    '.ezz-root.unfold .ezz-body{animation:ezzUnfold .35s cubic-bezier(.3,1.3,.5,1)}@keyframes ezzUnfold{from{opacity:0;transform:scale(.5) translateY(30px)}to{opacity:1;transform:none}}' +
    /* v1.7 · الترحيب الكبير في نص الشاشة على الموبايل، وبعدين يصغر ويطير للدايرة */
    '.ezz-root.staged{visibility:hidden!important}' +
    '.ezz-stage{position:fixed;inset:0;z-index:9990;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:0 20px 6vh;direction:rtl;font-family:inherit;-webkit-tap-highlight-color:transparent}' +
    '.ezz-stage-bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 56%,rgba(255,244,220,.97) 0,rgba(255,248,238,.9) 32%,rgba(255,250,244,.78) 70%);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}' +
    '.ezz-stage-say{position:relative;max-width:300px;background:#fff;border:2px solid var(--ezz-ink,#2B1A12);border-radius:20px;box-shadow:4px 4px 0 var(--ezz-ink,#2B1A12);padding:13px 18px 12px;text-align:center;color:var(--ezz-ink,#2B1A12)}' +
    '.ezz-stage-say:after{content:"";position:absolute;bottom:-9px;left:50%;width:14px;height:14px;margin-left:-7px;background:#fff;border:2px solid var(--ezz-ink,#2B1A12);border-top:0;border-left:0;transform:rotate(45deg)}' +
    '.ezz-stage-say b{display:block;font-size:19px;font-weight:900;line-height:1.4}.ezz-stage-say small{display:block;font-size:14px;font-weight:600;opacity:.75;margin-top:3px;line-height:1.5}' +
    '.ezz-stage-fig{position:relative;width:min(54vw,215px);aspect-ratio:280/398}' +
    '.ezz-stage-fig img{position:absolute;inset:0;width:100%;height:100%;margin:0;max-width:none;user-select:none;-webkit-user-drag:none}' +
    '.ezz-stage-fig .ezz-arm{transform-origin:71.2% 34.3%}.ezz-stage-fig img.ezz-eyes{inset:auto;opacity:0}' +
    '.ezz-stage-fig:after{content:"";position:absolute;bottom:-1%;left:24%;width:52%;height:4%;border-radius:50%;background:radial-gradient(closest-side,rgba(43,26,18,.22),rgba(43,26,18,0))}' +
    '.ezz-stage-av{position:fixed;left:0;top:0;border-radius:50%;overflow:hidden;border:3px solid #fff;background:var(--ezz-soft,#FFF4DC);box-shadow:0 0 0 2px var(--ezz-hook,#E76F51),0 8px 22px rgba(43,26,18,.3);opacity:0;pointer-events:none;transform-origin:50% 50%}' +
    '.ezz-stage-av img{width:100%;height:100%;display:block;margin:0;max-width:none}.ezz-stage-av{box-sizing:border-box;border-style:solid;border-color:#fff}' +
    '.ezz-stage-disc{position:absolute;border-radius:50%;background:var(--ezz-soft,#FFF4DC);opacity:0}' +
    '.ezz-root.dot.soft .ezz-dot{animation:ezzRing 2.4s ease-out .2s 2}' +
    '.ezz-root.shrink .ezz-dot{display:block;opacity:0;transform:scale(.6);transition:opacity .25s ease .35s,transform .45s cubic-bezier(.3,1.6,.5,1) .35s}.ezz-root.shrink.go .ezz-dot{opacity:1;transform:none}' +
    '@keyframes ezzDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}' +
    '@keyframes ezzWig{0%,100%{rotate:0deg}20%{rotate:-4deg}40%{rotate:4deg}60%{rotate:-3deg}80%{rotate:2deg}}' +
    '@media(max-width:767px){.ezz-peek{max-width:calc(100vw - var(--ezz-w) - 30px);font-size:12.5px;padding:6px 10px}}' +
    (C.hideThemeWhatsapp ? '.whatsapp-icon{display:none!important}' : '') +
    (C.hideLoyaltyButton ? '.loyalty_button_footer{display:none!important}' : '') +
    '@keyframes ezzB{0%,100%{transform:scale(1,1)}50%{transform:scale(1.006,1.012)}}' +
    '@keyframes ezzW{0%,100%{transform:rotate(0)}15%,50%{transform:rotate(-8deg)}32%,68%{transform:rotate(5deg)}85%{transform:rotate(-3deg)}}' +
    '@keyframes ezzP{0%,100%{transform:scale(1,1)}25%{transform:scale(1.04,.95)}55%{transform:scale(.985,1.03)}80%{transform:scale(1.006,.996)}}' +
    '@keyframes ezzT{from{transform:rotate(-.6deg)}to{transform:rotate(1.8deg)}}@keyframes ezzY{from{transform:rotate(-1deg)}to{transform:rotate(1deg)}}' +
    '@keyframes ezzS{from{transform:rotate(-.4deg)}to{transform:rotate(.4deg) translateY(-1px)}}@keyframes ezzO{from{transform:rotate(0)}to{transform:rotate(2.2deg)}}' +
    '@keyframes ezzN{0%,100%{transform:translateY(0)}40%{transform:translateY(-1.5%)}}' +
    '@keyframes ezzD{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}' +
    '@media(prefers-reduced-motion:reduce){.ezz-root *{animation:none!important;transition:none!important}}';

  var WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.5.8.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- DOM ---------- */
  var hookEl, hook = null, hookDone = false, root, body, card, peekEl, peekMsg = null, peekT, cur = 'wave', hideT, pageAuto = 0, seen = get(SS, 'seen', []);
  function build() {
    var st = document.createElement('style'); st.id = 'ezz-style'; st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'ezz-root' + (LITE ? ' lite' : '') + (RIGHT ? ' r' + (C.mirror === false ? '' : ' mirror') : ''); root.dataset.p = 'wave';
    function eyes(p) { var e = EYES[p]; return e ? '<img class="ezz-eyes" alt="" loading="lazy" src="' + asset('eyes_' + p) + '" style="left:' + e[0] + '%;top:' + e[1] + '%;width:' + e[2] + '%;height:' + e[3] + '%">' : ''; }
    var layers = POSES.map(function (p) {
      return p === 'wave'
        ? '<div class="ezz-pose on" data-p="wave"><img alt="" src="' + asset('wave_base') + '">' + eyes('wave') + '<img class="ezz-arm" alt="" src="' + asset('wave_arm') + '"></div>'
        : '<div class="ezz-pose" data-p="' + p + '"><img alt="" loading="lazy" src="' + asset(p) + '">' + eyes(p) + '</div>';
    }).join('');
    root.innerHTML = '<div class="ezz-card" role="dialog" aria-live="polite" aria-label="رسالة من عز"></div>' +
      '<button class="ezz-peek" type="button" aria-live="polite"></button>' +
      '<button class="ezz-hook" type="button"></button>' +
      '<button class="ezz-dot" type="button" aria-label="كلّم عز"><img alt="" src="' + asset('avatar') + '"></button>' +
      '<div class="ezz-body" tabindex="0" role="button" aria-label="كلّم عز"><div class="ezz-shadow"></div>' +
      '<div class="ezz-lean"><div class="ezz-act"><div class="ezz-breath">' + layers + '</div></div></div><span class="ezz-badge">1</span></div>' +
      '<button class="ezz-tab" aria-label="رجّع عز"><img alt="" src="' + asset('avatar') + '"></button>';
    var th = C.theme || {}, map = { ink: '--ezz-ink', brand: '--ezz-brand', soft: '--ezz-soft', line: '--ezz-line', bar: '--ezz-bar', ok: '--ezz-ok' };
    Object.keys(map).forEach(function (k) { if (th[k]) root.style.setProperty(map[k], th[k]); });
    if (C.size && C.size.desktop) root.style.setProperty('--ezz-w', C.size.desktop + 'px');
    if (C.size && C.size.mobile) root.style.setProperty('--ezz-wm', C.size.mobile + 'px');
    mountRoot();
    body = root.querySelector('.ezz-body'); card = root.querySelector('.ezz-card'); card.style.display = 'none';
    peekEl = root.querySelector('.ezz-peek');
    hookEl = root.querySelector('.ezz-hook');
    hookEl.addEventListener('click', function () { if (!hook) return; track('hook_tap', hook.key); hideHook(true); try { hook.run(); } catch (e) { openMenu(); } });
    peekEl.addEventListener('click', openPeek);
    body.addEventListener('click', function () { if (peekEl.classList.contains('on') && peekMsg) return openPeek(); openMenu(); });
    body.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMenu(); } });
    root.querySelector('.ezz-tab').addEventListener('click', restore);
    card.addEventListener('click', onCard);
    card.addEventListener('mouseenter', function () { slidePaused = true; });
    var sx = 0;
    card.addEventListener('touchstart', function (e) { slidePaused = true; sx = e.touches[0].clientX; }, { passive: true });
    card.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40 && slideList) goSlide(slideI + (dx > 0 ? 1 : -1)); }, { passive: true });
    root.querySelector('.ezz-arm').addEventListener('animationend', function () { root.classList.remove('waving'); });
    if (matchMedia('(hover:hover)').matches) document.addEventListener('mousemove', function (e) {
      var r = body.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), t = Math.max(-1, Math.min(1, dx / 600));
      root.querySelector('.ezz-lean').style.transform = Math.abs(dx) < 900 ? 'rotate(' + (t * 2.2) + 'deg)' : 'none';
    }, { passive: true });
    if (Date.now() < get(LS, 'snooze', 0)) root.classList.add('min');
    root.querySelector('.ezz-dot').addEventListener('click', tapDot);
    // الموبايل: أول صفحة في الزيارة عز بيظهر بحجمه، وبعد كده بيبدأ دايرة على طول
    if (DOTM) {
      if (get(SS, 'dotted', false)) root.classList.add('dot');
      else if (HERO && !root.classList.contains('min')) heroIn();
      else setTimeout(maybeDot, 9000);
    }
    setTimeout(function () { root.classList.add('in'); }, 400);
  }
  // attach Ezz inside the theme's page wrapper (.mm-page) so the theme's popups, cart and search
  // (which live inside it with z-index 999+) always cover him; fall back to <body>
  function mountRoot() { if (root.parentNode !== document.body) document.body.appendChild(root); }
  function pose(p) {
    if (POSES.indexOf(p) < 0) p = 'hips';
    if (p === cur) { if (p === 'wave') wave(); return; }
    root.classList.remove('pop'); void root.offsetWidth; root.classList.add('pop');
    setTimeout(function () {
      [].forEach.call(root.querySelectorAll('.ezz-pose'), function (x) { x.classList.toggle('on', x.dataset.p === p); });
      root.dataset.p = p; cur = p; if (p === 'wave') wave();
    }, 110);
    setTimeout(function () { root.classList.remove('pop'); }, 520);
  }
  function wave() { root.classList.remove('waving'); void root.offsetWidth; root.classList.add('waving'); }

  /* m = {id,pose,text,sub,cta:{label,url},wa,waLabel,act,progress:{now,goal,note},menu,ms} */
  function ctasHtml(m) {
    var id = esc(m.id || ''), c = '';
    if (m.cta) c += '<a class="ezz-cta p" href="' + esc(m.cta.url) + '" data-track="cta" data-id="' + id + '">' + esc(m.cta.label) + '</a>';
    if (m.wa) c += '<a class="ezz-cta wa" href="' + esc(waLink(m.wa)) + '" target="_blank" rel="noopener" data-track="whatsapp" data-id="' + id + '">' + WA + esc(m.waLabel || 'كلّمني واتساب') + '</a>';
    if (m.act) c += '<button class="ezz-cta s" data-act="' + esc(m.act) + '">' + esc(m.actLabel || 'ساعدني أختار') + '</button>';
    return c ? '<div class="ezz-ctas">' + c + '</div>' : '';
  }
  var slideT = null, slideI = 0, slideList = null, slidePaused = false;
  function stopSlides() { clearInterval(slideT); slideT = null; slideList = null; }
  function goSlide(i) {
    if (!slideList) return;
    var n = slideList.length; slideI = (i + n) % n;
    [].forEach.call(card.querySelectorAll('.ezz-slide'), function (el, k) { el.classList.toggle('on', k === slideI); });
    [].forEach.call(card.querySelectorAll('.ezz-dots i'), function (el, k) { el.classList.toggle('on', k === slideI); });
    pose(slideList[slideI].pose || 'present');
    track('offer_view', slideList[slideI].id);
  }
  function slidesHtml(list) {
    return '<span class="ezz-chip">' + (list.length === 2 ? 'عرضين لك' : list.length + ' عروض لك') + '</span>' +
      list.map(function (o, k) {
        return '<div class="ezz-slide' + (k ? '' : ' on') + '"><div class="ezz-text">' + esc(o.text) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</div>' + ctasHtml(o) + '</div>';
      }).join('') +
      '<div class="ezz-nav"><div class="ezz-dots">' + list.map(function (o, k) { return '<i data-slide="' + k + '"' + (k ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' +
      '<div class="ezz-arrows"><button data-nav="-1" aria-label="العرض السابق">›</button><button data-nav="1" aria-label="العرض التالي">‹</button></div></div>';
  }
  var sayN = 0;
  function say(m, auto, extra) {
    if (!m || !root) return false;
    if (root.classList.contains('min')) { if (auto) root.classList.add('has-badge'); return false; }
    // إضافة (زي عز البيّاع) ممكن تطلب من عز يستنى: العميل في نص حاجة جوه الكارت. الرسالة بتتأجل (لحد ~٤٠ ثانية) مش بتتلغي.
    if (typeof window.__ezzHold === 'function') {
      var hold = false; try { hold = window.__ezzHold(m, !!auto); } catch (e) { }
      if (hold === 'drop') return false;
      if (hold) { var n = (m.__held || 0) + 1; if (n <= 8) setTimeout(function () { say(Object.assign({}, m, { __held: n }), auto, extra); }, 5000); return false; }
    }
    // العميل فاتح كارت عز بنفسه: رسالة لوحدها ما تقاطعهوش
    if (PEEK && (auto || m.peek) && !m.full && card.classList.contains('on')) return false;
    if (auto) {
      if (overlayHint() && overlayOpen()) return false;
      if (m.id && seen.indexOf(m.id) > -1) return false;
      var sessAuto = get(SS, 'auto', 0), lo = get(SS, 'last', 0), last = (lo && lo.p === path) ? lo.t : 0; // gap only within the same page
      if (pageAuto >= MAXP || (!m.essential && sessAuto >= MAXS)) return false;
      if (Date.now() - last < GAP) {
        // too soon after the previous message (often from the previous page): try once more when the gap is over
        if (!m.__retry) { var mm = Object.assign({}, m, { __retry: true }); setTimeout(function () { say(mm, true, extra); }, GAP - (Date.now() - last) + 400); }
        return false;
      }
      set(SS, 'auto', sessAuto + 1); set(LS, 'mauto', sessAuto + 1); pageAuto++;
      if (m.id) { seen.push(m.id); set(SS, 'seen', seen); set(LS, 'mseen', seen.slice(-30)); }
    }
    set(SS, 'last', { t: Date.now(), p: path });
    if (PEEK && (auto || m.peek) && !m.full) return showPeek(m, extra, auto);
    hidePeek(); root.classList.remove('hook');
    stopSlides();
    pose(m.pose);
    var ctas = ctasHtml(m);
    var prog = m.progress ? '<div class="ezz-progress"><div class="t"><i></i></div><small>' + esc(m.progress.note) + '</small></div>' : '';
    var menu = m.menu ? '<div class="ezz-menu">' + (C.quickMenu || []).map(function (q, i) { return '<button data-q="' + i + '"><em>' + esc(q.icon) + '</em>' + esc(q.label) + '</button>'; }).join('') + '</div>' +
      '<div class="ezz-foot"><span>بنرد عادةً خلال دقائق</span><button data-act="minimize">أخفي عز</button></div>' : '';
    card.innerHTML = '<button class="ezz-x" aria-label="إغلاق">×</button><div class="ezz-name"><i></i>عز · من فريق جوارد</div>' +
      '<div class="ezz-text"><span class="ezz-typing"><span></span><span></span><span></span></span></div>';
    // كل رسالة ليها رقم: لو رسالة جديدة جت قبل ما القديمة تخلّص كتابة، القديمة ما تكتبش فوق الجديدة
    var my = ++sayN;
    card.setAttribute('data-ezz-id', m.id || ''); card.setAttribute('data-ezz-auto', auto ? '1' : '0');
    clearTimeout(cardT); card.style.display = ''; void card.offsetWidth;
    card.classList.add('on'); root.classList.remove('has-badge');
    if (m.slides && m.slides.length > 1) {
      var list = m.slides;
      setTimeout(function () {
        if (my !== sayN) return;
        var tx = card.querySelector('.ezz-text'); if (!tx) return; tx.parentNode.removeChild(tx);
        card.insertAdjacentHTML('beforeend', slidesHtml(list));
        slideList = list; slideI = 0; slidePaused = false; track('offer_view', list[0].id);
        slideT = setInterval(function () { if (!slidePaused) goSlide(slideI + 1); }, m.every || 5500);
      }, auto ? 650 : 250);
      track(auto ? 'auto_message' : 'message', m.id || 'offers');
      clearTimeout(hideT);
      if (m.ms !== 0) hideT = setTimeout(function () { close(); if (m.badgeAfter) { root.querySelector('.ezz-badge').textContent = list.length; root.classList.add('has-badge'); } }, (m.ms || 8000) + 650);
      return true;
    }
    setTimeout(function () {
      if (my !== sayN || !card.querySelector('.ezz-text')) return;
      card.querySelector('.ezz-text').innerHTML = esc(fill(m.text, extra)) + (m.sub ? '<small>' + esc(fill(m.sub, extra)) + '</small>' : '');
      card.insertAdjacentHTML('beforeend', prog + ctas + menu);
      if (m.progress) setTimeout(function () { var i = card.querySelector('.ezz-progress i'); if (i) i.style.width = Math.min(100, m.progress.now / m.progress.goal * 100) + '%'; }, 60);
    }, auto ? 650 : 250);
    track(auto ? 'auto_message' : 'message', m.id || m.text);
    clearTimeout(hideT);
    if (m.ms !== 0) hideT = setTimeout(close, (m.ms || 8000) + 650);
    return true;
  }
  /* ---------- الفقاعة الصغيرة (v1.3) ---------- */
  function showPeek(m, extra, auto) {
    close(); pose(m.pose); root.classList.remove('hook');
    var many = m.slides && m.slides.length > 1;
    var head = many ? (m.slides.length === 2 ? '🎁 عندي عرضين لك' : '🎁 عندي ' + m.slides.length + ' عروض لك') : fill(m.text, extra);
    var more = many || m.sub || m.cta || m.wa || m.act || m.progress || /^p:/.test(m.id || '');
    peekMsg = { m: m, extra: extra };
    peekEl.innerHTML = '<b>' + esc(head) + '</b>' + (more ? '<small>' + esc(C.peekHint || 'اضغط وأقولك ›') + '</small>' : '');
    peekEl.setAttribute('aria-label', head);
    clearTimeout(peekT); peekEl.style.display = 'block'; void peekEl.offsetWidth; peekEl.classList.add('on');
    track(auto ? 'auto_message' : 'message', m.id || (many ? 'offers' : m.text));
    track('peek', m.id || '');
    var ms = Math.max(PEEK_MS, m.ms && m.ms > 0 ? Math.min(m.ms, 12000) : 0);
    peekT = setTimeout(hidePeek, ms);
    return true;
  }
  function hidePeek() {
    if (!peekEl) return;
    setTimeout(syncHook, 300);
    clearTimeout(peekT); peekEl.classList.remove('on');
    peekT = setTimeout(function () { if (!peekEl.classList.contains('on')) { peekEl.style.display = 'none'; peekMsg = null; } }, 220);
  }
  function openPeek() {
    var p = peekMsg; if (!p) return openMenu();
    peekMsg = null; hidePeek(); track('peek_open', p.m.id || '');
    var m = Object.assign({}, p.m, { full: true, ms: 0 });
    if (!m.act && !m.menu && !m.slides) { m.act = 'menu'; m.actLabel = C.moreLabel || 'خيارات أكثر'; }
    say(m, false, p.extra);
  }
  var cardT;
  function close() {
    card.classList.remove('on'); stopSlides(); setTimeout(syncHook, 320);
    if (DOTM && root && get(SS, 'dotted', false)) { clearTimeout(dotT); dotT = setTimeout(maybeDot, 3500); }
    clearTimeout(cardT);
    cardT = setTimeout(function () { if (!card.classList.contains('on')) { card.style.display = 'none'; card.innerHTML = ''; } }, 260);
  }
  function onCard(e) {
    var dot = e.target.closest('[data-slide]'); if (dot) { slidePaused = true; return goSlide(+dot.dataset.slide); }
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.nav) { slidePaused = true; return goSlide(slideI + (+t.dataset.nav)); }
    if (t.classList.contains('ezz-x')) { close(); clearTimeout(hideT); track('close'); return; }
    if (t.dataset.track) { track(t.dataset.track, t.dataset.id); return; }
    if (t.dataset.q != null) {
      var q = C.quickMenu[+t.dataset.q]; track('menu_pick', q.label);
      if (q.action === 'offers') return showOffers();
      window.open(waLink(q.wa), '_blank', 'noopener'); say(T.afterWa); return;
    }
    if (t.dataset.act === 'minimize') return minimize();
    if (t.dataset.act === 'menu') return openMenu();
  }
  function openMenu() { hidePeek(); track('open'); root.classList.remove('has-badge'); root.querySelector('.ezz-badge').textContent = '1'; var m = Object.assign({}, T.menuTitle, { menu: true, ms: 0 }); say(m); }
  function offers(p) {
    var now = new Date().toISOString().slice(0, 10);
    var norm = function (x) { return String(x).replace(/-/g, '').toLowerCase(); };
    return (C.offers || []).filter(function (o) {
      if (!((o.pages || []).indexOf(p) > -1 || (o.pages || []).indexOf('any') > -1) || !(o.start <= now && now <= o.end)) return false;
      // optional targeting: only on these products / categories
      if (p === 'product' && o.onlyProducts && o.onlyProducts.length) return !!productId && o.onlyProducts.map(norm).indexOf(norm(productId)) > -1;
      if (p === 'category' && o.onlyCategories && o.onlyCategories.length) return o.onlyCategories.map(String).indexOf(categoryId) > -1;
      return true;
    });
  }
  function prep(o) {
    var m = Object.assign({}, o);
    if (page === 'product' && o.productText && offers('product').indexOf(o) > -1) { m.text = o.productText; m.sub = o.productSub || o.sub; }
    return m;
  }
  function pageOffers(p) {
    return offers(p).slice().sort(function (a, b) {
      var ta = (a.onlyProducts || a.onlyCategories) ? 1 : 0, tb = (b.onlyProducts || b.onlyCategories) ? 1 : 0;
      return (tb - ta) || ((b.priority || 0) - (a.priority || 0));
    }).map(prep);
  }
  function showOffers() {
    var n = new Date().toISOString().slice(0, 10), here = pageOffers(page);
    var rest = (C.offers || []).filter(function (o) {
      return o.start <= n && n <= o.end && !here.some(function (h) { return h.id === o.id; });
    }).map(function (o) { return Object.assign({}, o); });
    var all = here.concat(rest);
    if (!all.length) return say({ pose: 'think', text: 'ما فيه عروض الحين', sub: 'تابعنا، العروض تتجدد باستمرار.' });
    if (all.length === 1) return say(Object.assign({ ms: 12000 }, all[0]));
    say({ pose: all[0].pose || 'present', slides: all, ms: 0 });
  }
  function minimize() { close(); hidePeek(); root.classList.add('min'); set(LS, 'snooze', Date.now() + SNOOZE); track('minimize'); }
  function restore() { root.classList.remove('min'); set(LS, 'snooze', 0); track('restore'); setTimeout(function () { say(T.restore); }, 300); }

  /* ---------- page scripts ---------- */
  function later(ms, f) { setTimeout(f, ms); }
  function cartMsg(auto) {
    cart().then(function (c) {
      var goal = C.freeShippingAt || 250, left = goal - c.total;
      if (!c.qty) return say(Object.assign({ id: 'empty' }, T.empty), auto);
      if (c.qty >= (C.wholesaleQty || 10)) {
        var w = Object.assign({ id: 'bulk' }, T.wholesale); w.wa = T.wholesale.wa + ' (' + c.qty + ' قطعة)'; return say(w, auto);
      }
      // v1.3: صفحة السلة فيها شريط الشحن بتاع الموقع، فعز ما بيكررش رسالة الشحن هنا
      if (C.cartPageShipping) {
        if (left <= 0) return say(Object.assign({ id: 'ship-ok', progress: { now: 1, goal: 1, note: 'وصلت للشحن المجاني ✓' } }, T.cartFree), auto);
        say(Object.assign({ id: 'ship-left', progress: { now: c.total, goal: goal, note: c.total.toFixed(2) + ' من ' + goal + ' ريال' } }, T.cartLeft), auto, { left: left });
      }
    });
  }
  // v1.4: رسالة صفحة المنتج حسب القسم (من البريدكرامب) أو اسم المنتج
  function productTip() {
    var name = productName || '', bc = document.querySelector('.breadcrumb, nav[aria-label*="breadcrumb" i], [class*="breadcrumb"]');
    var cat = bc ? (bc.innerText || '').replace(/\s+/g, ' ') : '';
    var has = function (t, ws) { return (ws || []).some(function (w) { return t.indexOf(w) > -1; }); };
    for (var i = 0; i < TIPS.length; i++) {
      var x = TIPS[i];
      if (x.not && has(name, x.not)) continue;
      if (x.notCat && has(cat, x.notCat)) continue;
      var ok = true;
      if (x.name && x.name.length && !has(name, x.name)) ok = false;
      if (ok && x.any && !has(name, x.any)) ok = false;
      if (ok && x.cat && x.cat.length && !has(cat, x.cat) && !(x.orName && has(name, x.orName))) ok = false;
      if (ok) { track('product_tip', x.key || String(i)); return Object.assign({}, T.product, { pose: x.pose || (T.product || {}).pose, text: x.text, sub: x.sub || (T.product || {}).sub }); }
    }
    return T.product;
  }
  function runPage() {
    page = detectPage();
    if (page === 'product') {
      var h = document.querySelector('h1'); productName = h ? h.textContent.trim() : null;
      var mt = document.querySelector('meta[property="product:retailer_item_id"]'); productId = mt ? mt.getAttribute('content') : null;
    }
    var cm = /^\/categories\/(\d+)/.exec(path); categoryId = cm ? cm[1] : null;
    var visits = get(LS, 'visits', 0); if (!get(SS, 'counted', false)) { visits++; set(LS, 'visits', visits); set(SS, 'counted', true); }
    var greeted = get(SS, 'greeted', false);
    if (page === 'notfound') return later(500, function () { say(Object.assign({ id: '404', ms: 0 }, T.notfound), true); });
    if (!greeted && page !== 'cart' && page !== 'product') later(1000, function () { if (say(Object.assign({ id: 'hello' }, visits > 1 ? T.helloBack : T.helloNew), true)) set(SS, 'greeted', true); });
    if (page === 'cart') later(900, function () { cartMsg(true); });
    var list = pageOffers(page);
    if (page === 'product') {
      // every product page gets ONE message ~2s after opening: the offer this product is in, or the product help.
      // It is keyed to this product (not to the visit), and it does not count against the per-visit limit.
      var first = greeted ? 1800 : 2200;
      later(first, function () {
        if (list.length === 1) say(Object.assign({ ms: 10000 }, list[0], { id: 'po:' + path, essential: true }), true);
        else if (list.length > 1) say({ id: 'po:' + path, essential: true, pose: list[0].pose || 'present', slides: list, ms: list.length * 5500 + 2500, badgeAfter: true }, true);
        else say(Object.assign({ id: 'p:' + path, essential: true }, productTip()), true);
        set(SS, 'greeted', true);
      });
      return;
    }
    if (list.length) {
      var f = list[0], d = f.delay != null ? Math.max(f.delay * 1000, greeted ? 0 : 10500) : 14000;
      later(d, function () {
        // keyed to this page, so the same offers can appear again on another category/page
        if (list.length === 1) say(Object.assign({ ms: 10000 }, list[0], { id: list[0].id + ':' + path }), true);
        else say({ id: 'offers:' + path, pose: f.pose || 'present', slides: list, ms: list.length * 5500 + 2500, badgeAfter: true }, true);
      });
    }
  }

  /* ---------- generic triggers ---------- */
  function hooks() {
    // add to cart: Zid calls window.zidAddCartEventTracking on every add (zid.cart itself can't be wrapped)
    var pendingAdd = 0;
    function onAdd() { try { pose('thumbs'); } catch (e) { } if (window.__ezzCheck) window.__ezzCheck(); track('add_to_cart_seen'); justAdded = pendingAdd = Date.now(); sawCart = false; (function poll(n) { if (sideCart()) return renderCartStrip(false); if (n < 30) setTimeout(function () { poll(n + 1); }, 150); })(0); setTimeout(function () { renderCartStrip(true); }, 1200); setTimeout(function () { renderCartStrip(true); }, 2500); setTimeout(flushAdd, 900); }
    var sawCart = false;
    try {
      var origTrack = window.zidAddCartEventTracking;
      if (typeof origTrack === 'function' && !origTrack.__ezz) {
        window.zidAddCartEventTracking = function () { try { onAdd(); } catch (e) { } return origTrack.apply(this, arguments); };
        window.zidAddCartEventTracking.__ezz = true;
      }
    } catch (e) { }
    // the add-to-cart message waits until the side cart / popups are closed, then shows (max 60s later)
    function flushAdd() {
      if (!pendingAdd) return;
      if (Date.now() - pendingAdd > 60000) { pendingAdd = 0; return; }
      if (sideCart()) sawCart = true;
      if (overlayHint() && overlayOpen()) return setTimeout(flushAdd, 700);
      pendingAdd = 0;
      cart().then(function (c) {
        var goal = C.freeShippingAt || 250, left = goal - c.total;
        // v1.3: تذكير الشحن بيظهر بس لما العميل يقرّب (الباقي ≤ shipNearAt)، أو أول مرة يوصل للشحن المجاني.
        // ولو عز سلّم عليه جوه السلة الجانبية، بعد ما تتقفل ما بيقولش «انضاف» تاني.
        var near = left > 0 && left <= SHIP_NEAR, free = left <= 0 && !get(SS, 'freeSaid', false);
        var m = null, prog = true;
        if (near) m = sawCart ? (T.afterCartLeft || T.addedToCart) : (T.addedToCart || T.afterCartLeft);
        else if (free) { m = sawCart ? (T.afterCartFree || T.addedFree) : (T.addedFree || T.afterCartFree); set(SS, 'freeSaid', true); }
        else if (!sawCart) { m = T.addedPlain || { pose: 'thumbs', text: (T.addedToCart || {}).text || 'أبشر بعزّك!', sub: 'انضاف للسلة.' }; prog = false; }
        if (!m) return;
        setTimeout(function () {
          var x = Object.assign({ id: 'added', peek: true }, m);
          if (near) x.pose = 'present';   // v1.4: السلة قرّبت من الشحن المجاني: عز بيعرض
          if (prog) x.progress = { now: Math.min(c.total, goal), goal: goal, note: c.total.toFixed(2) + ' من ' + goal + ' ريال' };
          say(x, false, { left: left });
        }, sawCart ? 700 : 0);
      });
    }
    // idle 25s
    var lastAct = Date.now(), idled = false;
    var idlePosed = false;   // v1.4: العميل واقف من غير ما يعمل حاجة: عز بيفكّر، وأول ما يتحرك يرجع
    (LITE ? ['touchstart'] : ['mousemove', 'scroll', 'touchstart', 'keydown']).forEach(function (ev) { addEventListener(ev, function () { lastAct = Date.now(); if (idlePosed) { idlePosed = false; if (cur === 'think' && !card.classList.contains('on')) pose('hips'); } }, { passive: true }); });
    setInterval(function () { if (!idlePosed && Date.now() - lastAct > 25000 && document.visibilityState === 'visible' && cur !== 'think' && !card.classList.contains('on')) { idlePosed = true; pose('think'); } }, 2000);
    setInterval(function () { if (!idled && Date.now() - lastAct > 25000 && document.visibilityState === 'visible') { idled = true; say(Object.assign({ id: 'idle', act: 'menu' }, T.idle), true); } }, 2000);
    // exit intent (desktop)
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY < 8) say(Object.assign({ id: 'exit' }, T.exit), true); });
  }

  /* keep clear of the theme's loyalty (rewards) button and bottom bar */
  function place() {
    if (!root) return;
    var base = innerWidth < 768 ? 86 : 78;
    // أي زرار عايم بتاع الثيم في نفس الركن (المكافآت، «تواصل معنا»): عز يقف فوقه
    ['.loyalty_button_footer', '.whatsapp-icon'].forEach(function (sel) {
      var b = document.querySelector(sel); if (!b || !b.offsetParent) return;
      var r = b.getBoundingClientRect(); if (!r.width || r.top < innerHeight * .5) return;
      var mine = RIGHT ? r.right > innerWidth - 220 : r.left < 220;
      if (mine) base = Math.max(base, innerHeight - r.top + 6);
    });
    // v1.6: شريط «إضافة للسلة» الثابت تحت (فيه السعر والكمية): عز يقف فوقه بدل ما يغطيه
    (C.stickySelectors || ['.sticky-cart.active', '.sticky-add-to-cart.active', '.product-sticky.active']).forEach(function (sel) {
      var b = document.querySelector(sel); if (!b || !b.offsetParent) return;
      var r = b.getBoundingClientRect(); if (!r.width || !r.height || r.top < innerHeight * .5 || r.top >= innerHeight) return;
      base = Math.max(base, innerHeight - r.top + 18);
    });
    var px = base + 'px'; if (root.style.bottom !== px) root.style.bottom = px;
  }
  /* ---------- Ezz inside the side cart ---------- */
  var justAdded = 0;
  function sideCart() { var sc = document.querySelector('.block-side-cart.show'); return sc && surfaceVisible(sc) ? sc : null; }
  function renderCartStrip(force) {
    var sc = sideCart(); if (!sc) return;
    var body = sc.querySelector('.offcanvas-body') || sc;
    var old = body.querySelector('.ezz-cartstrip');
    if (old && !force) return;
    var CS = C.cartStrip || {};
    function paint(m, c) {
      var el = body.querySelector('.ezz-cartstrip') || document.createElement('div');
      el.className = 'ezz-cartstrip';
      // v1.5.1: لو عز البيّاع حاطط اقتراحات جوه الشريط، بنحتفظ بيها وإحنا بنعيد رسمه (عشان ما ترمشش)
      var keepRecs = el.querySelector('.ezzs'); if (keepRecs) keepRecs.parentNode.removeChild(keepRecs);
      var big = c && c.qty >= (C.wholesaleQty || 10);
      var waText = m.wa ? (m.wa + (big ? ' (' + c.qty + ' قطعة)' : '')) : null;
      el.innerHTML = '<img alt="" src="' + asset('avatar') + '"><div><b>' + esc(m.text) + '</b>' + (m.sub ? '<small>' + esc(m.sub) + '</small>' : '') +
        (waText ? '<a href="' + esc('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(waText)) + '" target="_blank" rel="noopener" data-ezz="cart_whatsapp">' + WA + esc(m.waLabel || 'كلّمني واتساب') + '</a>' : '') + '</div>';
      // v1.8: على الموبايل الشريط بيتحط جوّه قايمة المنتجات (اللي بتعمل سكرول)، عشان ما يضغطهاش ويخفي منتجات العميل
      var host = innerWidth < 768 && body.querySelector('.cart-list') || body;
      if (el.parentNode !== host) host.insertBefore(el, host.firstChild);
      if (keepRecs && el.lastElementChild) el.lastElementChild.appendChild(keepRecs);
      var a = el.querySelector('a'); if (a) a.onclick = function () { track('whatsapp', 'cart_strip'); };
      el.setAttribute('data-m', m === CS.added ? 'added' : m === CS.wholesale ? 'wholesale' : m === CS.empty ? 'empty' : 'open');
    }
    // v1.5.2: بعد الإضافة مباشرة بنرسم «انضاف للسلة» على طول من غير ما نستنى زد يرجّع السلة، وبعدين نصحّحها لو لازم
    var quick = !old && CS.added && Date.now() - justAdded < 60000;
    if (quick) { paint(CS.added, null); track('cart_strip', 'added'); }
    cart().then(function (c) {
      var m;
      if (!c.qty) m = CS.empty;
      else if (c.qty >= (C.wholesaleQty || 10)) m = CS.wholesale;
      else if (Date.now() - justAdded < 60000) m = CS.added;
      else m = CS.open;
      if (!m) return;
      if (quick && m === CS.added) return;   // اللي اترسم صح خلاص
      if (!sideCart()) return;
      paint(m, c);
      if (!old && !quick) track('cart_strip', m === CS.added ? 'added' : m === CS.wholesale ? 'wholesale' : m === CS.empty ? 'empty' : 'open');
    });
  }

  // an overlay counts only if it is really on screen and on top (closed popups often stay in the DOM)
  function shown(el) {
    if (!el || root.contains(el)) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 60 || r.height < 60 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false;
    var x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1);
    var t = document.elementFromPoint(x, y);
    return !!t && (t === el || el.contains(t));
  }
  // Is a real overlay on screen? Looks only at the actual surfaces (cart drawer, popup box, popup backdrop,
  // search, menu, modal), never at the offer's collapsed side tab. Cheap, and only runs on demand / every 0.8s.
  var OVER = '.block-side-cart.show, .offcanvas.show, .modal.show, .mm-menu--opened, .popup-sec .popup-box, .popup-sec .overlay-popup, .search-modal, [class*=quick-view__dialog]';
  function surfaceVisible(el) {
    if (!el || root.contains(el) || !el.offsetWidth || !el.offsetHeight) return false;
    var r = el.getBoundingClientRect();
    return r.width > 60 && r.height > 60 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  }
  function overlayOpen() {
    if (/modal-open|mm-wrapper--opened|open-search|search-open/.test(document.body.className)) return true;
    var o = document.querySelectorAll(OVER);
    for (var i = 0; i < o.length; i++) if (surfaceVisible(o[i])) return true;
    return false;
  }
  function overlayHint() { return overlayOpen(); }
  var lastScroll = 0;
  function watchOverlays() {
    // No MutationObserver and no scroll listener (those ran during the visitor's swipe and made phones stutter).
    function check() {
      var o = overlayOpen();
      root.classList.toggle('away', o);   // always follow the real state, so Ezz can never stay hidden by mistake
      if (o) { close(); hidePeek(); }
      if (o && sideCart()) renderCartStrip(false);
      syncHook();
      place();   // v1.6: الشريط الثابت بيظهر مع الاسكرول، فبنراجع مكان عز كل ٠.٨ ثانية (قراءة مقاسات بس)
    }
    var tt = [];
    function soon() { tt.forEach(clearTimeout); tt = [120, 450, 1200, 2600].map(function (d) { return setTimeout(check, d); }); }
    document.addEventListener('click', soon, true);
    setInterval(function () { if (document.visibilityState === 'visible') check(); }, 800);
    window.__ezzCheck = soon;
    check();
  }

  /* ---------- ?ezz=debug: on-screen state + scroll smoothness, for testing on a real phone ---------- */
  function debugPanel() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:4px;left:4px;z-index:2147483647;background:rgba(0,0,0,.82);color:#fff;font:11px/1.45 monospace;padding:6px 8px;border-radius:8px;direction:ltr;text-align:left;pointer-events:none;max-width:70vw';
    document.body.appendChild(d);
    var frames = [], last = 0, long = 0, worst = 0, scrolling = false, st, lt = 0;
    try { new PerformanceObserver(function (l) { lt += l.getEntries().length; }).observe({ type: 'longtask', buffered: true }); } catch (e) { }
    addEventListener('scroll', function () { scrolling = true; clearTimeout(st); st = setTimeout(function () { scrolling = false; }, 300); }, { passive: true });
    (function f(t) { if (last && scrolling) { var dt = t - last; frames.push(dt); if (dt > 50) long++; if (dt > worst) worst = dt; } last = t; requestAnimationFrame(f); })(0);
    setInterval(function () {
      var r = root, reason = [];
      if (r.classList.contains('min')) reason.push('MINIMIZED(snooze)');
      if (r.classList.contains('away')) reason.push('AWAY:' + (overlayOpen() ? 'overlay' : 'STUCK'));
      var fps = frames.length ? Math.round(1000 / (frames.reduce(function (a, b) { return a + b; }, 0) / frames.length)) : '-';
      var sc = document.querySelector('script[src*="jawarid-ezz@"]'), ver = sc ? sc.src.split('@')[1].split('/')[0] : 'local';
      d.innerHTML = 'ezz ' + ver + ' | page:' + page + (LITE ? ' lite' : '') +
        '<br>state: ' + (reason.join(' ') || 'VISIBLE') + ' | op:' + getComputedStyle(r).opacity +
        '<br>msgs: page ' + pageAuto + ' / visit ' + get(SS, 'auto', 0) + ' | seen ' + seen.length +
        '<br>scroll fps:' + fps + ' long:' + long + ' worst:' + Math.round(worst) + 'ms' +
        '<br>card:' + (card.style.display === 'none' ? 'removed' : (card.classList.contains('on') ? 'shown' : 'HIDDEN-BUT-PRESENT')) + ' | longtasks:' + lt +
        '<br>anims:' + (document.getAnimations ? document.getAnimations().filter(function (a) { return a.playState === 'running'; }).map(function (a) { var t = a.effect && a.effect.target; return (a.animationName || 'tr') + '@' + (t ? String(t.className).split(' ')[0].slice(0, 14) : '?'); }).slice(0, 6).join(',') : '-') +
        '<br>body:' + document.body.className.slice(0, 60);
    }, 500);
  }
  function plainMode() {
    var st = document.createElement('style');
    st.textContent = 'html body .ezz-root.ezz-root .ezz-card{box-shadow:none!important;transition:none!important;transform:none!important;border-radius:10px!important;border-width:1px!important}.ezz-root *{animation:none!important;transition:none!important}';
    document.head.appendChild(st);
  }
  // v1.4 · رمشة كل ٣–٦ ثواني (وأحيانًا رمشتين). بتشتغل بس لما الصفحة ظاهرة وعز ظاهر، ومجرد class بيتشال ويتحط
  /* ---------- v1.6 · دايرة عز على الموبايل ---------- */
  var dotT;
  function maybeDot(n) {
    if (!DOTM || !root || root.classList.contains('dot') || root.classList.contains('min')) return;
    n = n || 0;
    // ما يدخلش الدايرة والعميل فاتح الكارت أو فيه فقاعة ظاهرة؛ يستنى ويجرّب تاني
    if (card.classList.contains('on') || peekEl.classList.contains('on')) { clearTimeout(dotT); if (n < 40) dotT = setTimeout(function () { maybeDot(n + 1); }, 1500); return; }
    root.classList.remove('unfold'); root.classList.add('dot'); set(SS, 'dotted', true); track('dot');
    setTimeout(syncHook, 450);
  }
  /* v1.7 · الترحيب الكبير في نص الشاشة → يصغر ويطير للدايرة */
  var stage = null;
  function heroIn() {
    // عز نفسه بيستنى في الدايرة (مخفي) لحد ما الترحيب يخلص؛ الترحيب الكبير هو رسالة «أهلًا» بتاعة الزيارة
    root.classList.add('dot', 'soft', 'staged');
    var back = get(LS, 'visits', 0) >= 1, h = (back ? T.helloBack : T.helloNew) || {};
    set(SS, 'dotted', true); set(SS, 'greeted', true);
    var title = fill(h.text || '{greeting}! أنا عز 👋'), sub = h.sub ? fill(h.sub) : (C.heroSub || 'من فريق جوارد، وموجود هنا لو احتجت أي مساعدة');
    var e = EYES.wave;
    stage = document.createElement('div'); stage.className = 'ezz-stage'; stage.setAttribute('role', 'dialog'); stage.setAttribute('aria-label', 'ترحيب من عز');
    stage.innerHTML = '<div class="ezz-stage-bg"></div>' +
      '<div class="ezz-stage-say"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div>' +
      '<div class="ezz-stage-fig"><img alt="" src="' + asset('wave_base') + '">' +
      (e ? '<img class="ezz-eyes" alt="" src="' + asset('eyes_wave') + '" style="left:' + e[0] + '%;top:' + e[1] + '%;width:' + e[2] + '%;height:' + e[3] + '%">' : '') +
      '<img class="ezz-arm" alt="" src="' + asset('wave_arm') + '"></div>' +
      '<div class="ezz-stage-av"><img alt="" src="' + asset('avatar') + '"></div>';
    var th = getComputedStyle(root); ['--ezz-ink', '--ezz-soft', '--ezz-hook'].forEach(function (v) { var x = th.getPropertyValue(v); if (x) stage.style.setProperty(v, x.trim()); });
    document.body.appendChild(stage);
    var bg = stage.querySelector('.ezz-stage-bg'), say_ = stage.querySelector('.ezz-stage-say'), fig = stage.querySelector('.ezz-stage-fig'),
      arm = stage.querySelector('.ezz-arm'), eye = stage.querySelector('.ezz-eyes');
    var spring = 'cubic-bezier(.2,1.35,.4,1)', T0 = [];
    bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'both' });
    fig.animate([{ opacity: 0, transform: 'translateY(60px) scale(.55)' }, { opacity: 1, transform: 'none' }], { duration: 750, delay: 120, easing: spring, fill: 'both' });
    say_.animate([{ opacity: 0, transform: 'translateY(14px) scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: 520, easing: spring, fill: 'both' });
    function waveArm(d) { T0.push(setTimeout(function () { arm.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)', offset: .15 }, { transform: 'rotate(6deg)', offset: .32 }, { transform: 'rotate(-9deg)', offset: .5 }, { transform: 'rotate(6deg)', offset: .68 }, { transform: 'rotate(-3deg)', offset: .85 }, { transform: 'rotate(0)' }], { duration: 1700, easing: 'ease-in-out' }); }, d)); }
    waveArm(650); waveArm(2700);
    if (eye) T0.push(setTimeout(function () { eye.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 180 }); }, 2300));
    track('hero');
    var done = false, y0 = scrollY;
    function onScroll() { if (Math.abs(scrollY - y0) > 40) out('scroll'); }
    function out(why, then) {
      if (done) return; done = true; T0.forEach(clearTimeout); removeEventListener('scroll', onScroll);
      if (why !== 'auto') track('hero_skip', why);
      stage.style.pointerEvents = 'none';
      // ١) الفقاعة تختفي
      say_.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(.92)' }], { duration: 220, easing: 'ease-in', fill: 'both' });
      // ٢) حركة واحدة ناعمة: عز كله بيصغر ويتحرك للركن، وفي نفس الوقت بيتقص على شكل دايرة حوالين راسه،
      //    والحلقة البيضا بتظهر حواليه، فيقعد بالظبط مكان دايرة عز
      // بعض الثيمات بتعمل zoom للصفحة على الموبايل (شوفاي ٠٫٩)، فالمقاسات اللي بنقيسها على الشاشة لازم تتحوّل لوحدات الصفحة،
      // وإلا الدايرة اللي بتطير بتقعد جنب دايرة عز مش فوقها
      var dotEl = root.querySelector('.ezz-dot'), ring = stage.querySelector('.ezz-stage-av');
      ring.style.width = '100px'; var zs = (ring.getBoundingClientRect().width / 100) || 1, zd = (dotEl.getBoundingClientRect().width / (dotEl.offsetWidth || 58)) || zs;
      function cssRect(e) { var r = e.getBoundingClientRect(); return { left: r.left / zs, top: r.top / zs, width: r.width / zs, height: r.height / zs }; }
      var fr = cssRect(fig), fw = fr.width, hx = .475, hy = .2, r1 = fw * .27;
      var cx = fr.left + fw * hx, cy = fr.top + fr.height * hy;
      // الحلقة اللي بتطير مقاسها بالظبط زي دايرة عز (٥٨px بإطارها)، فلما توصل ما يبانش أي فرق
      var dr = cssRect(dotEl), sc = dr.width / (2 * r1), bw = 3 * zd / zs / sc, ri = r1 - bw;
      var dx = dr.left + dr.width / 2 - cx, dy = dr.top + dr.height / 2 - cy;
      var disc = document.createElement('i');
      disc.className = 'ezz-stage-disc'; disc.style.cssText = 'left:' + (fw * hx - ri) + 'px;top:' + (fr.height * hy - ri) + 'px;width:' + 2 * ri + 'px;height:' + 2 * ri + 'px';
      fig.insertBefore(disc, fig.firstChild);
      ring.style.cssText = 'left:' + (cx - r1) + 'px;top:' + (cy - r1) + 'px;width:' + 2 * r1 + 'px;height:' + 2 * r1 + 'px;border-width:' + bw + 'px;box-shadow:0 0 0 ' + (2 / sc) + 'px var(--ezz-hook,#E76F51),0 ' + (6 / sc) + 'px ' + (16 / sc) + 'px rgba(43,26,18,.28);background:transparent';
      // صورة الدايرة نفسها بتظهر جوّه الحلقة في آخر الطريق، فبيوصل بنفس شكل الدايرة اللي هيفضل فيها
      var avImg = ring.querySelector('img');
      var ez = 'cubic-bezier(.65,0,.25,1)', D = 780;
      var org = (fw * hx) + 'px ' + (fr.height * hy) + 'px', mv = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
      fig.style.transformOrigin = org;
      fig.animate([
        { transform: 'none' },
        { transform: 'translate(' + dx * .35 + 'px,' + dy * .35 + 'px) scale(' + (1 - (1 - sc) * .45) + ')', offset: .45 },
        { transform: mv }], { duration: D, delay: 120, easing: ez, fill: 'both' });
      // الدايرة بتقفل على راسه بالتدريج من رجليه لفوق (بتبدأ من مسافة رجليه، مش من برّه الشاشة)
      fig.animate([{ clipPath: 'circle(' + fr.height * .86 + 'px at ' + org + ')' }, { clipPath: 'circle(' + ri + 'px at ' + org + ')' }],
        { duration: D * .62, delay: 120, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'both' });
      disc.animate([{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1, offset: .65 }, { opacity: 1 }], { duration: D, delay: 120, easing: ez, fill: 'both' });
      ring.style.transformOrigin = '50% 50%';
      avImg.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .88 }, { opacity: 1 }], { duration: D, delay: 120, easing: 'ease-in-out', fill: 'both' });
      var fly = ring.animate([
        { opacity: 0, transform: 'none' },
        { opacity: .15, transform: 'translate(' + dx * .35 + 'px,' + dy * .35 + 'px) scale(' + (1 - (1 - sc) * .45) + ')', offset: .45 },
        { opacity: .9, offset: .7 },
        { opacity: 1, transform: mv }], { duration: D, delay: 120, easing: ez, fill: 'both' });
      bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 120, easing: 'ease-in-out', fill: 'both' });
      fly.finished.then(function () {
        // ٣) دايرة عز الحقيقية بتظهر تحتها، والنسخة اللي طارت بتختفي بهدوء
        if (!stage) return;
        root.classList.remove('staged', 'soft'); void root.offsetWidth; root.classList.add('soft');
        var f2 = stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'both' });
        f2.finished.then(fin, fin);
      }, fin);
      function fin() {
        if (!stage) return;
        if (root.classList.contains('staged')) { root.classList.remove('staged', 'soft'); void root.offsetWidth; root.classList.add('soft'); }
        stage.remove(); stage = null; syncHook(); if (then) then();
      }
    }
    stage.addEventListener('click', function (ev) {
      // الضغط على عز أو الفقاعة: يصغر ويفتح القايمة؛ الضغط في أي مكان تاني: يصغر بس
      var onEzz = ev.target.closest('.ezz-stage-fig,.ezz-stage-say');
      if (onEzz) { track('hero_tap'); out('tap', function () { setTimeout(tapDot, 120); }); } else out('backdrop');
    });
    addEventListener('scroll', onScroll, { passive: true });
    T0.push(setTimeout(function () { out('auto'); }, HERO_MS));
  }
  function tapDot() {
    track('dot_tap'); clearTimeout(dotT);
    root.classList.remove('dot', 'soft', 'staged'); root.classList.remove('unfold'); void root.offsetWidth; root.classList.add('unfold');
    if (peekMsg && peekEl.classList.contains('on')) return openPeek();
    if (page === 'product') return openProduct();
    if (hook && !hookDone) { track('hook_tap', hook.key); hideHook(true); try { return hook.run(); } catch (e) { } }
    openMenu();
  }

  /* ---------- v1.5 · الطُعم: سبب واضح للضغط على عز ---------- */
  // بيظهر بعد ما الترحيب/الفقاعة تخلص، ويختفي وكارت عز مفتوح. بيهزّ نفسه هزة خفيفة كل ١٥ ثانية (٣ مرات بالكتير في الصفحة).
  var HT = Object.assign({ ship: '🚚 باقي {left} ريال وتشحن ببلاش', recs: '👀 وش يمشي معه؟', tip: '💡 عندي معلومة عنه', offers1: '🎁 عندي عرض لك', offers2: '🎁 عندي عرضين لك', offers: '🎁 عندي {n} عروض لك', quiz: '🛒 أجهّز طلبك في سؤالين', help: '👋 أساعدك تختار؟' }, C.hookTexts || {});
  function openProduct() {
    var m = Object.assign({ id: 'p:' + path, essential: true }, productTip(), { full: true, ms: 0 });
    if (!m.act) { m.act = 'menu'; m.actLabel = C.moreLabel || 'خيارات أكثر'; }
    say(m, false);
  }
  function activeOffers() { var n = new Date().toISOString().slice(0, 10); return (C.offers || []).filter(function (o) { return o.start <= n && n <= o.end; }); }
  function pickHook() {
    var S2 = window.EzzSales;
    return cart().then(function (c) {
      var goal = C.freeShippingAt || 250, left = goal - c.total;
      if (page !== 'cart' && c.qty && left > 0 && left <= SHIP_NEAR && S2 && S2.prefetchCart) { try { S2.prefetchCart(); } catch (e) { } }
      if (page !== 'cart' && c.qty && left > 0 && left <= SHIP_NEAR) return { key: 'ship', label: HT.ship.replace('{left}', Math.ceil(left)), run: function () { say(Object.assign({ id: 'added', pose: 'present', full: true, ms: 0, progress: { now: c.total, goal: goal, note: c.total.toFixed(2) + ' من ' + goal + ' ريال' } }, T.afterCartLeft || T.cartLeft), false, { left: left }); } };
      if (page === 'product' && S2) return { key: 'recs', label: HT.recs, run: openProduct };
      if (page === 'product' && productTip() !== T.product) return { key: 'tip', label: HT.tip, run: openProduct };
      var n = activeOffers().length;
      if (n && page !== 'cart') return { key: 'offers', label: n === 2 ? HT.offers2 : n > 1 ? HT.offers.replace('{n}', n) : HT.offers1, run: showOffers };
      if (S2 && S2.startQuiz && page !== 'cart') return { key: 'quiz', label: HT.quiz, run: function () { S2.startQuiz('hook'); } };
      return { key: 'help', label: HT.help, run: openMenu };
    }).catch(function () { return { key: 'help', label: HT.help, run: openMenu }; });
  }
  function hideHook(forPage) { if (root) root.classList.remove('hook'); if (forPage) hookDone = true; }
  var hookReady = false, wigN = 0;
  function syncHook() {
    if (!hookEl || !hook || hookDone || !hookReady) return;
    var busy = card.classList.contains('on') || peekEl.classList.contains('on') || /\b(min|away)\b/.test(root.className);
    if (busy) { root.classList.remove('hook'); return; }
    if (!root.classList.contains('hook')) { root.classList.add('hook'); track('hook_show', hook.key); }
  }
  function startHook() {
    if (C.hook === false) return;
    setTimeout(function () {
      pickHook().then(function (h) { hook = h; hookEl.innerHTML = '<i></i>' + esc(h.label); hookEl.setAttribute('aria-label', h.label); hookReady = true; syncHook(); });
    }, (C.hookDelay || 9) * 1000);
    setInterval(function () {
      if (!root.classList.contains('hook') || wigN >= 3 || document.visibilityState !== 'visible') return;
      wigN++; root.classList.remove('wig'); void root.offsetWidth; root.classList.add('wig'); setTimeout(function () { root.classList.remove('wig'); }, 950);
    }, 15000);
  }
  function blinkLoop() {
    if (!Object.keys(EYES).length) return;
    (function next() {
      setTimeout(function () {
        if (document.visibilityState === 'visible' && root && EYES[cur] && !/\b(min|away|pop|dot)\b/.test(root.className)) {
          root.classList.add('blink');
          setTimeout(function () { root.classList.remove('blink'); }, 140);
          if (Math.random() < .2) setTimeout(function () { root.classList.add('blink'); setTimeout(function () { root.classList.remove('blink'); }, 120); }, 320);
        }
        next();
      }, 3000 + Math.random() * 3000);
    })();
  }
  function start() { if (MODE === 'plain') plainMode(); build(); blinkLoop(); startHook(); setTimeout(mountRoot, 1500); setTimeout(mountRoot, 5000); place(); setTimeout(place, 1500); var rz; if (LITE) addEventListener('orientationchange', function () { setTimeout(place, 400); }); else addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(place, 250); }); watchOverlays(); runPage(); hooks(); if (MODE === 'debug') debugPanel(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.Ezz = { say: say, track: track, reset: function () { ['visits', 'snooze', 'active', 'mauto', 'mseen'].forEach(function (k) { LS.removeItem('ezz_' + k); }); ['auto', 'last', 'seen', 'greeted', 'counted'].forEach(function (k) { SS.removeItem('ezz_' + k); }); } };
})();
