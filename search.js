/* تحليل الفكرة + البحث في جيتهاب + التقييم */
window.Idea = (function () {

  var CAPS = [
    {
      id: 'money', name: 'مصروفاتي', emoji: '💸', color: '#16a34a', slug: 'expense-tracker',
      tagline: 'سجّل مصاريفك وشوف بتصرف فين',
      keys: ['مصروف', 'مصاريف', 'مصاريفى', 'ميزانيه', 'ميزانية', 'ايراد', 'دخل', 'صرفت', 'حساب الفلوس', 'expense', 'budget', 'spending'],
      en: ['expense tracker', 'budget app', 'money tracker'], topic: 'expense-tracker',
      section: {
        id: 'money', type: 'records', title: 'المصروفات', icon: '💸', groupByMonth: 'date', search: true,
        fields: [
          { k: 'title', label: 'البيان', type: 'text' },
          { k: 'amount', label: 'المبلغ', type: 'number', money: true },
          { k: 'cat', label: 'النوع', type: 'select', options: ['مصروف', 'دخل'] },
          { k: 'date', label: 'التاريخ', type: 'date' }
        ],
        total: { op: 'sum', expr: "r.cat==='دخل' ? Number(r.amount||0) : -Number(r.amount||0)", label: 'الصافي', money: true },
        emptyText: 'سجّل أول مصروف وهتشوف الإجمالي هنا.'
      }
    },
    {
      id: 'tasks', name: 'مهامي', emoji: '✅', color: '#2563eb', slug: 'todo',
      tagline: 'قائمة مهامك اليومية',
      keys: ['مهام', 'مهمه', 'مهمة', 'تاسك', 'todo', 'to do', 'قائمة مهام', 'انجز'],
      en: ['todo app', 'task manager', 'todo list'], topic: 'todo-list',
      section: { id: 'tasks', type: 'checklist', title: 'المهام', icon: '✅' }
    },
    {
      id: 'habits', name: 'عاداتي', emoji: '🔥', color: '#ea580c', slug: 'habits',
      tagline: 'تابع عاداتك يوم بيوم',
      keys: ['عادات', 'عاده', 'عادة', 'روتين', 'habit', 'streak'],
      en: ['habit tracker', 'habits app'], topic: 'habit-tracker',
      section: { id: 'habits', type: 'habits', title: 'العادات', icon: '🔥' }
    },
    {
      id: 'notes', name: 'ملاحظاتي', emoji: '📝', color: '#7c3aed', slug: 'notes',
      tagline: 'كل ملاحظاتك في مكان واحد',
      keys: ['ملاحظات', 'ملاحظه', 'ملاحظة', 'مذكرات', 'نوتس', 'note', 'يوميات'],
      en: ['notes app', 'note taking'], topic: 'notes-app',
      section: {
        id: 'notes', type: 'records', title: 'الملاحظات', icon: '📝', search: true,
        fields: [
          { k: 'title', label: 'العنوان', type: 'text' },
          { k: 'body', label: 'التفاصيل', type: 'textarea' },
          { k: 'date', label: 'التاريخ', type: 'date' }
        ],
        emptyText: 'اكتب أول ملاحظة.'
      }
    },
    {
      id: 'debts', name: 'ديوني', emoji: '🧾', color: '#dc2626', slug: 'debts',
      tagline: 'مين عليه فلوس ومين ليه',
      keys: ['دين', 'ديون', 'اقساط', 'قسط', 'عليه فلوس', 'debt', 'loan'],
      en: ['debt tracker', 'loan tracker'], topic: 'debt-tracker',
      section: {
        id: 'debts', type: 'records', title: 'الديون', icon: '🧾',
        fields: [
          { k: 'person', label: 'الاسم', type: 'text' },
          { k: 'amount', label: 'المبلغ', type: 'number', money: true },
          { k: 'paid', label: 'اتدفع', type: 'number', money: true },
          { k: 'date', label: 'التاريخ', type: 'date' }
        ],
        total: { op: 'sum', expr: "Number(r.amount||0)-Number(r.paid||0)", label: 'الباقي', money: true },
        emptyText: 'ضيف أول دين.'
      }
    },
    {
      id: 'stock', name: 'مخزوني', emoji: '📦', color: '#0891b2', slug: 'inventory',
      tagline: 'أصنافك وكمياتها وأسعارها',
      keys: ['مخزون', 'مخزن', 'بضاعه', 'بضاعة', 'اصناف', 'أصناف', 'ستوك', 'inventory', 'stock'],
      en: ['inventory manager', 'stock manager'], topic: 'inventory-management',
      section: {
        id: 'stock', type: 'records', title: 'المخزون', icon: '📦', view: 'table', search: true,
        fields: [
          { k: 'item', label: 'الصنف', type: 'text' },
          { k: 'qty', label: 'الكمية', type: 'number' },
          { k: 'price', label: 'السعر', type: 'number', money: true }
        ],
        total: { op: 'sum', expr: "Number(r.qty||0)*Number(r.price||0)", label: 'قيمة المخزون', money: true },
        emptyText: 'ضيف أول صنف.'
      }
    },
    {
      id: 'contacts', name: 'عملائي', emoji: '📞', color: '#0f766e', slug: 'contacts',
      tagline: 'أرقام وبيانات الناس اللي بتتعامل معاهم',
      keys: ['عملاء', 'كونتكت', 'ارقام', 'أرقام', 'تليفونات', 'دفتر عناوين', 'contacts', 'crm'],
      en: ['contacts app', 'crm app'], topic: 'contacts',
      section: {
        id: 'contacts', type: 'records', title: 'الأرقام', icon: '📞', search: true,
        fields: [
          { k: 'name', label: 'الاسم', type: 'text' },
          { k: 'phone', label: 'التليفون', type: 'tel' },
          { k: 'note', label: 'ملاحظة', type: 'text' }
        ],
        emptyText: 'ضيف أول رقم.'
      }
    },
    {
      id: 'orders', name: 'طلباتي', emoji: '🚚', color: '#1d4ed8', slug: 'orders',
      tagline: 'تابع طلباتك وحالة كل واحد',
      keys: ['طلبات', 'اوردرات', 'أوردرات', 'شحنات', 'شحنه', 'شحنة', 'اوردر', 'orders'],
      en: ['order management', 'orders tracker'], topic: 'order-management',
      section: {
        id: 'orders', type: 'records', title: 'الطلبات', icon: '🚚', search: true,
        fields: [
          { k: 'title', label: 'العميل / الطلب', type: 'text' },
          { k: 'phone', label: 'التليفون', type: 'tel' },
          { k: 'amount', label: 'المبلغ', type: 'number', money: true },
          { k: 'status', label: 'الحالة', type: 'select', options: ['جديد', 'تحت التنفيذ', 'اتسلّم', 'مرتجع'] },
          { k: 'date', label: 'التاريخ', type: 'date' }
        ],
        total: { field: 'amount', op: 'sum', label: 'إجمالي الطلبات', money: true },
        emptyText: 'ضيف أول طلب.'
      }
    },
    {
      id: 'dates', name: 'مناسباتي', emoji: '📅', color: '#9333ea', slug: 'dates',
      tagline: 'مواعيدك ومناسباتك والباقي عليها',
      keys: ['مناسبات', 'مواعيد', 'ميعاد', 'عيد ميلاد', 'اعياد', 'أعياد', 'تنبيه', 'birthday'],
      en: ['countdown app', 'events reminder'], topic: 'countdown',
      section: {
        id: 'dates', type: 'records', title: 'المناسبات', icon: '📅', countdown: true,
        fields: [
          { k: 'title', label: 'المناسبة', type: 'text' },
          { k: 'date', label: 'التاريخ', type: 'date' },
          { k: 'note', label: 'ملاحظة', type: 'text' }
        ],
        emptyText: 'ضيف أول مناسبة.'
      }
    },
    {
      id: 'counter', name: 'عدادي', emoji: '🔢', color: '#c2410c', slug: 'counter',
      tagline: 'عدّ أي حاجة بضغطة',
      keys: ['عداد', 'تسبيح', 'عد', 'counter', 'tally'],
      en: ['counter app', 'tally counter'], topic: 'counter',
      section: { id: 'counter', type: 'counter', title: 'العداد', icon: '🔢', target: 0 }
    },
    {
      id: 'timer', name: 'مؤقتي', emoji: '⏱️', color: '#0f172a', slug: 'timer',
      tagline: 'مؤقت وستوب ووتش',
      keys: ['مؤقت', 'موقت', 'ستوب', 'stopwatch', 'بومودورو', 'pomodoro', 'عد تنازلي', 'timer'],
      en: ['pomodoro timer', 'stopwatch app'], topic: 'pomodoro',
      section: { id: 'timer', type: 'timer', title: 'المؤقت', icon: '⏱️', minutes: 25 }
    },
    {
      id: 'calc', name: 'حاسبتي', emoji: '🧮', color: '#334155', slug: 'calculator',
      tagline: 'حاسبة سريعة',
      keys: ['حاسبه', 'حاسبة', 'الة حاسبة', 'calculator', 'احسب'],
      en: ['calculator app', 'calculator'], topic: 'calculator',
      section: { id: 'calc', type: 'calc', title: 'الحاسبة', icon: '🧮' }
    },
    {
      id: 'cards', name: 'كروت المراجعة', emoji: '🃏', color: '#be123c', slug: 'flashcards',
      tagline: 'اسأل نفسك واتأكد من الإجابة',
      keys: ['فلاش', 'كروت', 'بطاقات', 'مراجعه', 'مراجعة', 'مذاكره', 'مذاكرة', 'flashcard'],
      en: ['flashcards app', 'flashcards'], topic: 'flashcards',
      section: { id: 'cards', type: 'flashcards', title: 'الكروت', icon: '🃏' }
    },
    {
      id: 'water', name: 'مياهي', emoji: '💧', color: '#0284c7', slug: 'water',
      tagline: 'اشرب مية كفاية كل يوم',
      keys: ['ميه', 'مية', 'ماء', 'شرب', 'water'],
      en: ['water tracker', 'water reminder'], topic: 'water-tracker',
      section: { id: 'water', type: 'counter', title: 'أكواب المية', icon: '💧', target: 8 }
    }
  ];

  function norm(s) {
    return (s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  var COLORS = [
    [/احمر|أحمر|red/, '#dc2626'], [/ازرق|أزرق|blue/, '#2563eb'], [/اخضر|أخضر|green/, '#16a34a'],
    [/بنفسج|موف|purple/, '#7c3aed'], [/برتقال|orange/, '#ea580c'], [/اسود|أسود|black/, '#111827'],
    [/وردي|بينك|pink/, '#db2777'], [/تركواز|سماوي|teal/, '#0891b2'], [/اصفر|أصفر|yellow/, '#ca8a04']
  ];

  function wordsOf(n) {
    var out = [];
    n.split(' ').forEach(function (w) {
      if (!w) return;
      out.push(w);
      ['وال', 'بال', 'كال', 'فال', 'ال', 'لل', 'و', 'ف', 'ب', 'ل'].forEach(function (p) {
        if (w.indexOf(p) === 0 && w.length > p.length + 1) out.push(w.slice(p.length));
      });
    });
    return out;
  }

  function hitIndex(words, key, n) {
    var k = norm(key);
    if (!k) return -1;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w === k || (k.length >= 3 && w.indexOf(k) === 0)) {
        var pos = n.indexOf(k);
        return pos < 0 ? 999 : pos;
      }
    }
    return -1;
  }

  function parse(text) {
    var n = norm(text);
    var words = wordsOf(n);
    var matched = [];
    CAPS.forEach(function (c) {
      var best = -1;
      c.keys.forEach(function (k) {
        var pos = hitIndex(words, k, n);
        if (pos > -1 && (best === -1 || pos < best)) best = pos;
      });
      if (best > -1) { c._pos = best; matched.push(c); }
    });
    matched.sort(function (a, b) { return a._pos - b._pos; });

    var name = null;
    var m = text.match(/(?:اسمه|اسمها|اسم التطبيق|اسم البرنامج|باسم|يتسمى|هيتسمى)\s*[:：]?\s*["«']?([^\n"»',،.]{2,30})/);
    if (m) name = m[1].trim();
    if (!name) {
      var q = text.match(/["«]([^"»]{2,28})["»]/);
      if (q) name = q[1].trim();
    }

    var color = null;
    for (var i = 0; i < COLORS.length; i++) { if (COLORS[i][0].test(text)) { color = COLORS[i][1]; break; } }

    var primary = matched[0];
    var sections = [];
    var used = {};
    matched.slice(0, 4).forEach(function (c) {
      if (used[c.section.type + '|' + c.section.title]) return;
      used[c.section.type + '|' + c.section.title] = 1;
      sections.push(JSON.parse(JSON.stringify(c.section)));
    });
    if (!sections.length) {
      sections = [JSON.parse(JSON.stringify(CAPS[3].section)), { id: 'tasks2', type: 'checklist', title: 'قائمة', icon: '✅' }];
    }

    var queries = [];
    matched.slice(0, 3).forEach(function (c) { c.en.forEach(function (q) { queries.push({ q: q, topic: c.topic, cap: c.id }); }); });
    if (!queries.length) {
      var en = text.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(function (w) { return /^[a-zA-Z]{3,}$/.test(w); }).slice(0, 3).join(' ');
      queries.push({ q: en || 'small web app', topic: '', cap: null });
    }

    return {
      name: name || (primary ? primary.name : 'تطبيقي'),
      emoji: primary ? primary.emoji : '🧩',
      color: color || (primary ? primary.color : '#ff7a1a'),
      slug: primary ? primary.slug : 'app',
      tagline: primary ? primary.tagline : 'تطبيق بسيط بيشتغل من غير نت',
      sections: sections,
      queries: queries,
      matched: matched.map(function (c) { return c.id; }),
      nothingMatched: matched.length === 0
    };
  }

  /* ---------------- github search ---------------- */
  function api(path, token) {
    var h = { 'Accept': 'application/vnd.github+json' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    return fetch('https://api.github.com' + path, { headers: h }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
    });
  }

  function searchRepos(query, token) {
    var q = encodeURIComponent(query + ' archived:false fork:false');
    return api('/search/repositories?q=' + q + '&sort=stars&order=desc&per_page=20', token);
  }

  var GOOD = ['app', 'tracker', 'manager', 'dashboard', 'tool', 'list', 'planner', 'timer', 'notes', 'budget', 'inventory', 'calculator', 'game', 'cli', 'web', 'pwa', 'offline'];
  var BAD = ['awesome', 'tutorial', 'curated', 'course', 'book', 'paper', 'docs', 'documentation', 'cheat', 'interview', 'roadmap', 'template collection', 'example'];

  function score(r, cap) {
    var s = 0;
    var stars = r.stargazers_count || 0;
    s += Math.min(30, Math.log10(stars + 1) * 11);
    var push = r.pushed_at ? new Date(r.pushed_at) : null;
    if (push) {
      var days = (Date.now() - push.getTime()) / 86400000;
      s += days < 180 ? 12 : days < 400 ? 8 : days < 900 ? 3 : -4;
    }
    if (r.homepage) s += 7;
    var lic = r.license && r.license.spdx_id;
    if (lic && /MIT|Apache|BSD|Unlicense|0BSD/i.test(lic)) s += 9;
    else if (lic && /GPL|MPL|ISC/i.test(lic)) s += 3;
    else s -= 4;
    var lang = r.language || '';
    if (/HTML|JavaScript|TypeScript|CSS|Vue|Svelte/i.test(lang)) s += 8;
    else if (/Python|Go|Rust|Java|Kotlin|Swift|C#|C\+\+/i.test(lang)) s -= 3;
    var txt = ((r.name || '') + ' ' + (r.description || '') + ' ' + ((r.topics || []).join(' '))).toLowerCase();
    GOOD.forEach(function (w) { if (txt.indexOf(w) > -1) s += 3; });
    BAD.forEach(function (w) { if (txt.indexOf(w) > -1) s -= 12; });
    if (r.size > 300000) s -= 10;
    if (r.archived) s -= 30;
    if (r.fork) s -= 15;
    if (/\.github\.io$/.test(r.name || '')) s -= 20;
    return s;
  }

  function search(idea, token) {
    var jobs = idea.queries.slice(0, 3).map(function (q) {
      var qq = q.q + ' in:name,description';
      if (!/stars:/.test(qq)) qq += ' stars:>10';
      return searchRepos(qq, token).then(function (res) { return { q: q, res: res }; });
    });
    return Promise.all(jobs).then(function (all) {
      var seen = {}, out = [];
      all.forEach(function (x) {
        if (!x.res.ok) { out.error = (x.res.data && x.res.data.message) || ('HTTP ' + x.res.status); return; }
        (x.res.data.items || []).forEach(function (r) {
          if (seen[r.full_name]) return;
          seen[r.full_name] = 1;
          r._score = score(r, x.q.cap);
          r._q = x.q.q;
          out.push(r);
        });
      });
      out.sort(function (a, b) { return b._score - a._score; });
      return out.slice(0, 12);
    });
  }

  function checkStatic(repo, token) {
    var base = '/repos/' + repo.full_name;
    var branch = repo.default_branch || 'main';
    function done(pages) { repo.pages = pages; repo.static = !!pages; return repo; }
    return api(base + '/contents/index.html', token).then(function (r) {
      if (r.ok) return done({ branch: branch, path: '/' });
      if (!token) return done(null);
      return api(base + '/contents/docs/index.html', token).then(function (r2) {
        if (r2.ok) return done({ branch: branch, path: '/docs' });
        return api(base + '/branches/gh-pages', token).then(function (r3) {
          if (r3.ok) return done({ branch: 'gh-pages', path: '/' });
          return done(null);
        }).catch(function () { return done(null); });
      }).catch(function () { return done(null); });
    }).catch(function () { return done(null); });
  }

  return { parse: parse, search: search, checkStatic: checkStatic, CAPS: CAPS, norm: norm };
})();
