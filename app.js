/* مصنع التطبيقات — الواجهة والتنفيذ */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('fac.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('fac.' + k, JSON.stringify(v)); } catch (e) {} }
  };

  var S = {
    tab: 'home',
    idea: '',
    plan: null,
    candidates: null,
    searching: false,
    searchErr: '',
    build: null,
    apps: LS.get('apps', []),
    token: LS.get('token', ''),
    login: LS.get('login', ''),
    connected: false
  };

  if (S.token) GH.setToken(S.token);

  /* ---------------- helpers ---------------- */
  function go(tab) { S.tab = tab; render(); window.scrollTo(0, 0); }
  function ago(iso) {
    if (!iso) return '';
    var d = Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
    return d <= 0 ? 'النهاردة' : d === 1 ? 'امبارح' : 'من ' + d + ' يوم';
  }
  function saveApps() { LS.set('apps', S.apps); }

  function iconB64(emoji, color) {
    return new Promise(function (res) {
      try {
        var c = document.createElement('canvas'); c.width = c.height = 192;
        var x = c.getContext('2d');
        var g = x.createLinearGradient(0, 0, 192, 192);
        g.addColorStop(0, color); g.addColorStop(1, '#111827');
        x.fillStyle = g; x.fillRect(0, 0, 192, 192);
        x.font = '110px "Segoe UI Emoji","Apple Color Emoji",sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(emoji || '🧩', 96, 104);
        res(c.toDataURL('image/png').split(',')[1]);
      } catch (e) { res(''); }
    });
  }

  /* ---------------- build runner ---------------- */
  function Build(title, subtitle) {
    this.title = title; this.subtitle = subtitle || '';
    this.steps = []; this.done = false; this.result = null; this.error = '';
    this._i = 0;
  }
  Build.prototype.add = function (label) { this.steps.push({ label: label, state: 'idle', detail: '' }); return this.steps.length - 1; };
  Build.prototype.set = function (i, state, detail) {
    var s = this.steps[i]; if (!s) return;
    s.state = state; if (detail !== undefined) s.detail = detail;
    render();
  };
  Build.prototype.log = function (i, detail) { this.steps[i].detail = detail; render(); };
  Build.prototype.progress = function () {
    var done = this.steps.filter(function (s) { return s.state === 'ok' || s.state === 'err'; }).length;
    return Math.round(done / Math.max(1, this.steps.length) * 100);
  };

  function startBuild(title, sub) {
    S.build = new Build(title, sub);
    go('build');
    return S.build;
  }

  function fail(b, i, msg) {
    b.set(i, 'err', msg);
    b.error = msg;
    b.done = true;
    render();
  }

  /* ---------------- actions ---------------- */
  function ensureLogin() {
    if (!S.token) throw new Error('محتاج توكن جيتهاب الأول — افتح الإعدادات.');
    return GH.user().then(function (r) {
      if (!r.ok) throw new Error(r.msg || 'التوكن مش شغال');
      S.login = r.data.login;
      S.connected = true;
      LS.set('login', S.login);
      return S.login;
    });
  }

  function doSearch(text) {
    var idea = Idea.parse(text);
    S.plan = idea;
    S.idea = text;
    S.candidates = null;
    S.searchErr = '';
    S.searching = true;
    go('search');
    Idea.search(idea, S.token).then(function (list) {
      var top = list.slice(0, 6);
      return Promise.all(top.map(function (r) { return Idea.checkStatic(r, S.token); })).then(function (withStatic) {
        S.candidates = withStatic;
        S.searching = false;
        render();
      });
    }).catch(function (e) {
      S.searching = false;
      S.searchErr = e.message || 'البحث فشل';
      render();
    });
  }

  function doRawSearch(q) {
    S.candidates = null;
    S.searchErr = '';
    S.searching = true;
    if (S.plan) S.plan.queries = [{ q: q, topic: '', cap: null }];
    render();
    Idea.search({ queries: [{ q: q, topic: '', cap: null }] }, S.token).then(function (list) {
      var top = list.slice(0, 6);
      return Promise.all(top.map(function (r) { return Idea.checkStatic(r, S.token); })).then(function (w) {
        S.candidates = w; S.searching = false; render();
      });
    }).catch(function (e) { S.searching = false; S.searchErr = e.message || 'البحث فشل'; render(); });
  }

  function buildOwn(plan, basedOn, fixedSlug) {
    var b = startBuild((fixedSlug ? 'تحديث: ' : 'بناء: ') + plan.name, basedOn ? ('مبني على ' + basedOn) : 'من مكتبة المصنع');
    var iAuth = b.add('التأكد من حساب جيتهاب');
    var iFiles = b.add('تجهيز ملفات التطبيق');
    var iRepo = b.add('إنشاء المستودع');
    var iPush = b.add('رفع الملفات');
    var iPages = b.add('تشغيل النشر (GitHub Pages)');
    var iWait = b.add('استنى لينك التطبيق');
    var apk = !!LS.get('apk', true);
    var iApk = apk ? b.add('تشغيل بناء نسخة أندرويد') : -1;

    var cfg = JSON.parse(JSON.stringify(plan));
    delete cfg.queries; delete cfg.matched; delete cfg.nothingMatched;
    cfg.slug = fixedSlug || Factory.slugify(cfg);
    var seen = {};
    cfg.sections.forEach(function (s, idx) { if (!s.id || seen[s.id]) s.id = (s.id || 's') + idx; seen[s.id] = 1; });

    var login, repoName = cfg.slug;

    ensureLogin().then(function (l) {
      login = l; b.set(iAuth, 'ok', '@' + l);
      return iconB64(cfg.emoji, cfg.color);
    }).then(function (icon) {
      var src = window.SELF_SOURCE || {};
      var files = Factory.generate(cfg, {
        runtime: src['runtime/runtime.js'] || '',
        style: src['runtime/style.css'] || '',
        iconB64: icon || (src['icon-192.png'] && src['icon-192.png'].b64) || '',
        apk: apk,
        idea: S.idea,
        basedOn: basedOn || '',
        url: 'https://' + login + '.github.io/' + repoName + '/'
      });
      b.set(iFiles, 'ok', Object.keys(files).length + ' ملف');
      return files;
    }).then(function (files) {
      return GH.createRepo(repoName, (cfg.name || '') + ' — ' + (cfg.tagline || ''), false).then(function (r) {
        if (!r.ok && r.status !== 422) throw new Error(r.msg);
        b.set(iRepo, 'ok', login + '/' + repoName);
        return files;
      });
    }).then(function (files) {
      b.set(iPush, 'run', '0%');
      return GH.putFiles(login, repoName, files, function (p, r, i, n) {
        b.log(iPush, Math.round(i / n * 100) + '% · ' + p);
      });
    }).then(function (res) {
      if (!res.ok) {
        var f = res.failed[0];
        if (/workflow/.test(f.path)) {
          b.set(iPush, 'ok', 'اترفع كله ما عدا ملف الأندرويد (التوكن مش معاه صلاحية workflow)');
        } else {
          throw new Error('فشل رفع ' + f.path + ': ' + f.msg);
        }
      } else {
        b.set(iPush, 'ok', 'خلص');
      }
      return GH.repo(login, repoName);
    }).then(function (r) {
      var branch = (r.data && r.data.default_branch) || 'main';
      b.set(iPages, 'run', branch);
      return GH.enablePages(login, repoName, branch);
    }).then(function (r) {
      if (!r.ok) throw new Error(r.msg || 'الصفحات مش اشتغلت');
      b.set(iPages, 'ok', 'متشغّل');
      b.set(iWait, 'run', 'بيتبني على جيتهاب…');
      return GH.waitPages(login, repoName, 12);
    }).then(function (r) {
      var url = (r.data && r.data.html_url) || ('https://' + login + '.github.io/' + repoName + '/');
      b.set(iWait, 'ok', url);
      if (iApk > -1) {
        b.set(iApk, 'run', 'بيبني على سيرفرات جيتهاب');
        pollApk(b, iApk, login, repoName, cfg.slug);
      }
      b.done = true;
      b.result = { url: url, repo: 'https://github.com/' + login + '/' + repoName, apk: iApk > -1 ? 'https://github.com/' + login + '/' + repoName + '/releases/latest/download/' + cfg.slug + '.apk' : '' };
      var rec = {
        id: cfg.slug, slug: cfg.slug, name: cfg.name, emoji: cfg.emoji, color: cfg.color, tagline: cfg.tagline,
        url: url, repo: b.result.repo, apk: b.result.apk, at: Date.now(), idea: S.idea, basedOn: basedOn || '',
        plan: { name: cfg.name, emoji: cfg.emoji, color: cfg.color, tagline: cfg.tagline, sections: cfg.sections, slug: cfg.slug }
      };
      var old = -1;
      S.apps.forEach(function (a, i) { if (a.slug === cfg.slug) old = i; });
      if (old > -1) S.apps.splice(old, 1);
      S.apps.unshift(rec);
      saveApps(); render();
    }).catch(function (e) {
      var cur = b.steps.map(function (s) { return s.state; }).lastIndexOf('run');
      fail(b, cur > -1 ? cur : iPush, e.message || 'حصل خطأ');
    });
  }

  function pollApk(b, idx, login, repo, slug) {
    var tries = 40;
    function tick() {
      GH.latestRun(login, repo).then(function (r) {
        var run = r.ok && r.data && r.data.workflow_runs && r.data.workflow_runs[0];
        if (!run) {
          if (tries-- > 0) return setTimeout(tick, 8000);
          b.set(idx, 'err', 'ملف الأندرويد مش اشتغل');
          return;
        }
        if (run.status === 'completed') {
          if (run.conclusion === 'success') b.set(idx, 'ok', 'APK جاهز');
          else b.set(idx, 'err', 'بناء الأندرويد فشل — ' + run.html_url);
          render();
          return;
        }
        b.set(idx, 'run', run.status === 'in_progress' ? 'بيتبني… (' + (run.run_started_at ? ago(run.run_started_at) : '') + ')' : 'في الطابور…');
        if (tries-- > 0) setTimeout(tick, 8000);
      });
    }
    setTimeout(tick, 10000);
  }

  function buildFromRepo(repo) {
    var b = startBuild('نسخة من ' + repo.full_name, 'بنعمل fork على حسابك ونشغّله على Pages');
    var iAuth = b.add('التأكد من حساب جيتهاب');
    var iFork = b.add('عمل نسخة في حسابك');
    var iWait = b.add('استنى النسخة تظهر');
    var iPages = b.add('تشغيل النشر');
    var iUrl = b.add('استنى لينك التطبيق');
    var login;
    ensureLogin().then(function (l) {
      login = l; b.set(iAuth, 'ok', '@' + l);
      b.set(iFork, 'run', repo.full_name);
      return GH.fork(repo.owner.login, repo.name);
    }).then(function (r) {
      if (!r.ok && r.status !== 422) throw new Error(r.msg);
      b.set(iFork, 'ok', login + '/' + repo.name);
      b.set(iWait, 'run', '…');
      return GH.waitRepo(login, repo.name, 14);
    }).then(function (r) {
      if (!r.ok) throw new Error('النسخة مظهرتش — جرّب تاني');
      b.set(iWait, 'ok', 'ظهرت');
      var branch = (repo.pages && repo.pages.branch) || (r.data && r.data.default_branch) || 'main';
      var ppath = (repo.pages && repo.pages.path) || '/';
      b.set(iPages, 'run', branch + ppath);
      return GH.enablePages(login, repo.name, branch, ppath);
    }).then(function (r) {
      if (!r.ok) throw new Error(r.msg || 'النشر مش اشتغل');
      b.set(iPages, 'ok', 'متشغّل');
      b.set(iUrl, 'run', 'بيتبني…');
      return GH.waitPages(login, repo.name, 12);
    }).then(function (r) {
      var url = (r.data && r.data.html_url) || ('https://' + login + '.github.io/' + repo.name + '/');
      b.set(iUrl, 'ok', url);
      b.done = true;
      b.result = { url: url, repo: 'https://github.com/' + login + '/' + repo.name };
      S.apps.unshift({
        id: repo.name + '-' + Date.now().toString(36), name: repo.name, emoji: '📦', color: '#ff7a1a',
        tagline: repo.description || '', url: url, repo: b.result.repo, at: Date.now(),
        idea: S.idea, basedOn: repo.full_name
      });
      saveApps(); render();
    }).catch(function (e) {
      var cur = b.steps.map(function (s) { return s.state; }).lastIndexOf('run');
      fail(b, cur > -1 ? cur : iFork, e.message || 'حصل خطأ');
    });
  }

  function installFactory() {
    var b = startBuild('تنزيل المصنع على جيتهاب', 'عشان يبقى شغال على حسابك للأبد');
    var iAuth = b.add('التأكد من الحساب');
    var iPrep = b.add('تجهيز ملفات المصنع');
    var iRepo = b.add('إنشاء المستودع');
    var iPush = b.add('رفع الملفات');
    var iPages = b.add('تشغيل النشر');
    var iUrl = b.add('استنى اللينك');
    var login, name = 'app-factory';
    ensureLogin().then(function (l) {
      login = l; b.set(iAuth, 'ok', '@' + l);
      var src = window.SELF_SOURCE || {};
      var files = {};
      Object.keys(src).forEach(function (k) { files[k] = src[k]; });
      return fetch('embed.js').then(function (r) { return r.text(); }).then(function (t) { files['embed.js'] = t; return files; })
        .catch(function () { files['embed.js'] = 'window.SELF_SOURCE=window.SELF_SOURCE||{};'; return files; });
    }).then(function (files) {
      b.set(iPrep, 'ok', Object.keys(files).length + ' ملف');
      return GH.createRepo(name, 'مصنع التطبيقات — نسخة جيتهاب', false).then(function (r) {
        if (!r.ok && r.status !== 422) throw new Error(r.msg);
        b.set(iRepo, 'ok', login + '/' + name);
        return files;
      });
    }).then(function (files) {
      b.set(iPush, 'run', '0%');
      return GH.putFiles(login, name, files, function (p, r, i, n) { b.log(iPush, Math.round(i / n * 100) + '% · ' + p); });
    }).then(function (res) {
      if (!res.ok) throw new Error('فشل رفع ' + res.failed[0].path + ': ' + res.failed[0].msg);
      b.set(iPush, 'ok', 'خلص');
      return GH.repo(login, name);
    }).then(function (r) {
      var branch = (r.data && r.data.default_branch) || 'main';
      b.set(iPages, 'run', branch);
      return GH.enablePages(login, name, branch);
    }).then(function (r) {
      if (!r.ok) throw new Error(r.msg || 'النشر مش اشتغل');
      b.set(iPages, 'ok', 'متشغّل');
      b.set(iUrl, 'run', '…');
      return GH.waitPages(login, name, 12);
    }).then(function (r) {
      var url = (r.data && r.data.html_url) || ('https://' + login + '.github.io/' + name + '/');
      b.set(iUrl, 'ok', url);
      b.done = true;
      b.result = { url: url, repo: 'https://github.com/' + login + '/' + name, note: 'خزّن اللينك ده — المصنع بقى على حسابك.' };
      LS.set('home', url);
      render();
    }).catch(function (e) {
      var cur = b.steps.map(function (s) { return s.state; }).lastIndexOf('run');
      fail(b, cur > -1 ? cur : iPush, e.message || 'حصل خطأ');
    });
  }

  /* ---------------- views ---------------- */
  function homeView() {
    var examples = ['تطبيق مصاريفي أسجّل فيه كل مصروف وأشوف إجمالي الشهر', 'تطبيق مهامي اليومية', 'دفتر ديون للناس اللي عليهم فلوس', 'مخزون بضاعة بالكميات والأسعار', 'تطبيق عادات أعلّم فيها كل يوم'];
    var recent = S.apps.slice(0, 3);
    return '' +
      (S.connected ? '' : '<div class="warnbox">لسه مش مربوط بجيتهاب. حط التوكن الأول — من غيره المصنع يقدر يدوّر بس مش يقدر يبني.' +
        '<div class="row"><button class="btn primary sm" id="ctaConnect">اربط جيتهاب دلوقتي</button></div></div>') +
      '<div class="card">' +
      '<h2>فكرة جديدة</h2>' +
      '<p class="hint">اكتب فكرتك بالعامية. المصنع يفهمها، يدوّر في جيتهاب على أقرب مشروع جاهز، ويبنيلك التطبيق على حسابك.</p>' +
      '<textarea id="ideaBox" placeholder="مثال: عايز تطبيق أسجّل فيه مصاريف البيت وأشوف بصرف كام في الشهر">' + esc(S.idea) + '</textarea>' +
      '<div class="chips">' + examples.map(function (e) { return '<button class="tag" data-ex="' + esc(e) + '">' + esc(e.split(' ').slice(0, 3).join(' ')) + '</button>'; }).join('') + '</div>' +
      '<div class="row"><button class="btn primary" id="goSearch">دوّر في جيتهاب وابنِ</button></div>' +
      '<div class="row"><button class="btn ghost sm" id="goOwn">ابنِ على طول من مكتبة المصنع</button></div>' +
      '<div class="note">المكتبة عندها: مصروفات · مهام · عادات · ملاحظات · ديون · مخزون · أرقام · طلبات · مناسبات · عداد · مؤقت · حاسبة · كروت مراجعة · مياه.</div>' +
      '</div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + S.apps.length + '</b><span>تطبيق اتبنى</span></div>' +
      '<div class="stat"><b>' + (S.connected ? '✔' : '—') + '</b><span>جيتهاب</span></div>' +
      '<div class="stat"><b>' + (LS.get('home', '') ? '✔' : '—') + '</b><span>نسخة جيتهاب</span></div>' +
      '</div>' +
      (recent.length ? '<div class="sec-t"><h3>آخر التطبيقات</h3><i></i></div>' + recent.map(appCard).join('') : '');
  }

  function appCard(a) {
    return '<div class="app">' +
      '<div class="em" style="border-color:' + esc(a.color || '#ff7a1a') + '">' + esc(a.emoji || '📦') + '</div>' +
      '<div class="in"><b>' + esc(a.name) + '</b><small>' + esc(a.tagline || a.basedOn || '') + ' · ' + ago(new Date(a.at).toISOString()) + '</small>' +
      (a.url ? '<a class="link" href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.url) + '</a>' : '') +
      '</div>' +
      (a.apk ? '<a class="btn sm" href="' + esc(a.apk) + '" target="_blank" rel="noopener">APK</a>' : '') +
      '</div>';
  }

  function searchView() {
    var p = S.plan;
    if (!p) return '<div class="empty">اكتب فكرة الأول.</div>';
    var secs = p.sections.map(function (s) { return '<span class="pill">' + esc(s.icon || '') + ' ' + esc(s.title) + '</span>'; }).join('');
    var head = '<div class="card">' +
      '<h2>فهمت من فكرتك</h2>' +
      '<div class="kv"><span>اسم التطبيق</span><b>' + esc(p.emoji + ' ' + p.name) + '</b></div>' +
      '<div class="kv"><span>الأقسام</span><b style="direction:rtl">' + (secs || '—') + '</b></div>' +
      '<div class="kv"><span>بحث جيتهاب بـ</span><b>' + esc(p.queries.map(function (q) { return q.q; }).join(' · ')) + '</b></div>' +
      (p.nothingMatched ? '<div class="note">الفكرة دي مش في مكتبتي بالكامل — هدوّر على أقرب حاجة في جيتهاب، وتقدر كمان تبنيها من المكتبة بأقسام عامة.</div>' : '') +
      '</div>';

    var body;
    if (S.searching) {
      body = '<div class="empty"><span class="spin"></span> بدوّر في جيتهاب…</div>';
    } else if (S.searchErr) {
      body = '<div class="result err"><h3>البحث وقف</h3><p class="note">' + esc(S.searchErr) + '</p></div>';
    } else if (!S.candidates || !S.candidates.length) {
      body = '<div class="empty">مالقيتش مشروع قريب في جيتهاب.<br>تقدر تبنيها من مكتبة المصنع.</div>';
    } else {
      body = S.candidates.map(function (r, i) {
        var lic = (r.license && r.license.spdx_id) || 'بدون ترخيص';
        return '<div class="repo' + (i === 0 ? ' best' : '') + '">' +
          '<div class="repo-h"><div class="nm"><b>' + esc(r.full_name) + '</b><small>' + esc(r.owner.login) + '</small></div>' +
          '<span class="pill star">★ ' + (r.stargazers_count || 0) + '</span></div>' +
          (r.description ? '<p>' + esc(r.description) + '</p>' : '') +
          '<div class="meta">' +
          '<span class="pill">' + esc(r.language || '—') + '</span>' +
          '<span class="pill">' + esc(lic) + '</span>' +
          '<span class="pill">' + esc(ago(r.pushed_at)) + '</span>' +
          (r.static ? '<span class="pill ok">جاهز يتنشر</span>' : '<span class="pill no">محتاج بناء</span>') +
          '</div>' +
          '<div class="row">' +
          (r.static
            ? '<button class="btn primary sm" data-fork="' + i + '">ابنِ عليه (نسخة على حسابك)</button>'
            : '<button class="btn sm" data-own="' + i + '">ابنِ نسخة من عندنا</button>') +
          '<a class="btn ghost sm" style="text-align:center" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">شوف الكود</a>' +
          '</div>' +
          (r.static ? '<div class="row"><button class="btn ghost sm" data-own="' + i + '">أو ابنِ نسخة من مكتبة المصنع</button></div>' : '') +
          '</div>';
      }).join('');
    }

    var refine = '<div class="card"><h2>مش لاقي اللي في دماغك؟</h2>' +
      '<p class="hint">غيّر كلمات البحث في جيتهاب (بالإنجليزي أفضل) ودوّر تاني.</p>' +
      '<input id="refineQ" value="' + esc(p.queries.map(function (q) { return q.q; }).join(' ')) + '" dir="ltr" style="text-align:left">' +
      '<div class="row"><button class="btn primary sm" id="refineGo">دوّر تاني</button></div></div>';

    return head +
      '<div class="sec-t"><h3>نتايج جيتهاب</h3><i></i></div>' + body + refine +
      '<div class="row"><button class="btn ghost" id="backHome">رجوع</button>' +
      '<button class="btn" id="ownBuild">ابنِ من مكتبة المصنع</button></div>';
  }

  function buildView() {
    var b = S.build;
    if (!b) return '<div class="empty">مفيش بناء شغال.</div>';
    var steps = b.steps.map(function (s) {
      var ic = s.state === 'ok' ? '✓' : s.state === 'err' ? '✕' : s.state === 'run' ? '•' : '';
      return '<div class="step ' + s.state + '"><div class="dot">' + ic + '</div><div class="txt"><b>' + esc(s.label) + '</b>' +
        (s.detail ? '<small>' + esc(s.detail) + '</small>' : '') + '</div></div>';
    }).join('');
    var res = '';
    if (b.result) {
      res = '<div class="result"><h3>تم ✅ ' + esc(b.title) + '</h3>' +
        '<div class="note">التطبيق اتنشر. لو اللينك لسه بيدّي صفحة فاضية استنى دقيقة وجرّب تاني — جيتهاب بيبني الموقع أول مرة.</div>' +
        '<a class="link" href="' + esc(b.result.url) + '" target="_blank" rel="noopener">' + esc(b.result.url) + '</a>' +
        '<a class="link" href="' + esc(b.result.repo) + '" target="_blank" rel="noopener">' + esc(b.result.repo) + '</a>' +
        (b.result.apk ? '<div class="note">نسخة الأندرويد هتبقى هنا لما البناء يخلص: <a class="link" href="' + esc(b.result.apk) + '" target="_blank" rel="noopener">' + esc(b.result.apk) + '</a></div>' : '') +
        (b.result.note ? '<div class="note">' + esc(b.result.note) + '</div>' : '') +
        '<div class="row"><a class="btn primary" style="text-align:center" href="' + esc(b.result.url) + '" target="_blank" rel="noopener">افتح التطبيق</a>' +
        '<button class="btn" id="toApps">تطبيقاتي</button></div>' +
        '</div>';
    }
    if (b.error) {
      res = '<div class="result err"><h3>البناء وقف</h3><p class="note">' + esc(b.error) + '</p>' +
        '<div class="row"><button class="btn" id="backHome">رجوع</button></div></div>';
    }
    return '<div class="card"><h2>' + esc(b.title) + '</h2>' +
      (b.subtitle ? '<p class="hint">' + esc(b.subtitle) + '</p>' : '') +
      '<div class="bar"><i style="width:' + b.progress() + '%"></i></div>' +
      '<div class="steps">' + steps + '</div></div>' + res;
  }

  function appsView() {
    if (!S.apps.length) return '<div class="empty">لسه مبنيتش حاجة.<br>ارجع للمصنع واكتب فكرة.</div>';
    return S.apps.map(function (a) {
      return '<div class="app">' +
        '<div class="em" style="border-color:' + esc(a.color || '#ff7a1a') + '">' + esc(a.emoji || '📦') + '</div>' +
        '<div class="in"><b>' + esc(a.name) + '</b><small>' + esc(a.tagline || '') + '</small>' +
        '<a class="link" href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.url) + '</a>' +
        (a.repo ? '<a class="link" href="' + esc(a.repo) + '" target="_blank" rel="noopener" style="color:#8ea0c2">' + esc(a.repo) + '</a>' : '') +
        (a.plan ? '<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-upd="' + esc(a.slug) + '">حدّث</button>' +
          (a.apk ? '<a class="btn ghost sm" style="text-align:center" href="' + esc(a.apk) + '" target="_blank" rel="noopener">APK</a>' : '') + '</div>' : '') +
        '</div>' +
        '</div>';
    }).join('');
  }

  function settingsView() {
    var scopes = GH._scopes;
    return '<div class="card">' +
      '<h2>حساب جيتهاب</h2>' +
      '<p class="hint">التوكن بيتخزن على جهازك بس، ومش بيتبعت لأي مكان غير جيتهاب نفسه.</p>' +
      '<input id="tok" type="password" placeholder="ghp_… أو github_pat_…" value="' + esc(S.token) + '" autocomplete="off">' +
      '<div class="row"><button class="btn primary" id="saveTok">حفظ واختبار</button>' +
      '<button class="btn" id="mkTok">إزاي أعمل توكن؟</button></div>' +
      '<div class="row"><a class="btn ghost sm" style="text-align:center" target="_blank" rel="noopener" href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=app-factory">افتح صفحة عمل التوكن على جيتهاب</a></div>' +
      (S.connected ? '<div class="kv" style="margin-top:10px"><span>متوصل بـ</span><b>@' + esc(S.login) + '</b></div>' : '') +
      (scopes ? '<div class="kv"><span>صلاحيات التوكن</span><b>' + esc(scopes || '—') + '</b></div>' : '') +
      '<div id="tokHelp" style="display:none" class="note">' +
      '١) افتح github.com/settings/tokens<br>٢) Generate new token (classic)<br>٣) علّم على <b>repo</b> و <b>workflow</b><br>٤) انسخ التوكن وحطه هنا.' +
      '</div>' +
      '</div>' +
      '<div class="card">' +
      '<h2>المصنع نفسه على جيتهاب</h2>' +
      '<p class="hint">ينزّل نسخة من المصنع على حسابك، فتبقى شغالة من غير ما تعتمد على أي حد.</p>' +
      (LS.get('home', '') ? '<a class="link" href="' + esc(LS.get('home', '')) + '" target="_blank" rel="noopener">' + esc(LS.get('home', '')) + '</a>' : '') +
      '<div class="row"><button class="btn" id="installFac">' + (LS.get('home', '') ? 'حدّث نسخة جيتهاب' : 'نزّل المصنع على جيتهاب') + '</button></div>' +
      '</div>' +
      '<div class="card">' +
      '<h2>خيارات</h2>' +
      '<div class="kv"><span>يعمل نسخة أندرويد (APK) مع كل تطبيق</span><b><input type="checkbox" id="apkOpt" ' + (LS.get('apk', true) ? 'checked' : '') + ' style="width:auto"></b></div>' +
      '<div class="kv"><span>التطبيقات المبنية</span><b>' + S.apps.length + '</b></div>' +
      '<div class="row"><button class="btn ghost sm" id="clearApps">امسح لستة تطبيقاتي</button></div>' +
      '<div class="note">مسح اللستة مش بيمسح المستودعات من جيتهاب.</div>' +
      '</div>' +
      '<div class="card"><h2>عن المصنع</h2><p class="hint">يدوّر في جيتهاب على أقرب مشروع لفكرتك، ياخد نسخة على حسابك ويشغّلها، أو يبني تطبيق جديد من مكتبة الأقسام. كل تطبيق بيشتغل من غير نت وبيحفظ بياناته على الجهاز.</p></div>';
  }

  /* ---------------- render ---------------- */
  function render() {
    var v = $('#view');
    var html = S.tab === 'home' ? homeView() : S.tab === 'search' ? searchView() : S.tab === 'build' ? buildView() : S.tab === 'apps' ? appsView() : settingsView();
    v.innerHTML = html;
    $$('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === S.tab); });
    var chip = $('#connChip');
    if (S.connected) { chip.textContent = 'جيتهاب: @' + S.login; chip.classList.add('on'); }
    else { chip.textContent = 'جيتهاب: مش متوصل'; chip.classList.remove('on'); }

    // wiring
    var box = $('#ideaBox');
    if (box) box.oninput = function () { S.idea = box.value; };
    $$('[data-ex]').forEach(function (b) {
      b.onclick = function () { S.idea = b.dataset.ex; render(); };
    });
    var cta = $('#ctaConnect');
    if (cta) cta.onclick = function () { go('settings'); };
    var gs = $('#goSearch');
    if (gs) gs.onclick = function () {
      var t = ($('#ideaBox') || {}).value || S.idea;
      if (!t.trim()) return alert('اكتب الفكرة الأول');
      doSearch(t.trim());
    };
    var go_ = $('#goOwn');
    if (go_) go_.onclick = function () {
      var t = ($('#ideaBox') || {}).value || S.idea;
      if (!t.trim()) return alert('اكتب الفكرة الأول');
      if (!S.token) { alert('محتاج تحط توكن جيتهاب الأول — من الإعدادات.'); return go('settings'); }
      var plan = Idea.parse(t.trim()); S.idea = t.trim(); buildOwn(plan);
    };
    var bh = $('#backHome');
    if (bh) bh.onclick = function () { go('home'); };
    var rg = $('#refineGo');
    if (rg) rg.onclick = function () {
      var q = ($('#refineQ') || {}).value || '';
      if (!q.trim()) return;
      doRawSearch(q.trim());
    };
    var ob = $('#ownBuild');
    if (ob) ob.onclick = function () {
      if (!S.plan) return;
      if (!S.token) { alert('محتاج تحط توكن جيتهاب الأول — من الإعدادات.'); return go('settings'); }
      buildOwn(S.plan);
    };
    var needToken = function () {
      if (S.token) return false;
      alert('محتاج تحط توكن جيتهاب الأول — من الإعدادات.');
      go('settings');
      return true;
    };
    $$('[data-fork]').forEach(function (b) {
      b.onclick = function () { if (needToken()) return; buildFromRepo(S.candidates[+b.dataset.fork]); };
    });
    $$('[data-own]').forEach(function (b) {
      b.onclick = function () { if (needToken()) return; var r = S.candidates[+b.dataset.own]; buildOwn(S.plan, r.full_name); };
    });
    $$('[data-upd]').forEach(function (btn) {
      btn.onclick = function () {
        var a = null;
        S.apps.forEach(function (x) { if (x.slug === btn.dataset.upd) a = x; });
        if (!a || !a.plan) return;
        if (!S.token) { alert('محتاج توكن جيتهاب الأول — من الإعدادات.'); return go('settings'); }
        buildOwn(a.plan, a.basedOn, a.slug);
      };
    });
    var ta = $('#toApps');
    if (ta) ta.onclick = function () { go('apps'); };
    var st = $('#saveTok');
    if (st) st.onclick = function () {
      var t = $('#tok').value.trim();
      if (!t) return;
      S.token = t; LS.set('token', t); GH.setToken(t);
      st.disabled = true; st.textContent = 'بيختبر…';
      GH.user().then(function (r) {
        if (r.ok) { S.login = r.data.login; S.connected = true; LS.set('login', S.login); }
        else { S.connected = false; alert(r.msg || 'التوكن مش شغال'); }
        render();
      });
    };
    var mt = $('#mkTok');
    if (mt) mt.onclick = function () { var h = $('#tokHelp'); h.style.display = h.style.display === 'none' ? 'block' : 'none'; };
    var inf = $('#installFac');
    if (inf) inf.onclick = installFactory;
    var ao = $('#apkOpt');
    if (ao) ao.onchange = function () { LS.set('apk', ao.checked); };
    var ca = $('#clearApps');
    if (ca) ca.onclick = function () { if (confirm('تمسح لستة التطبيقات؟')) { S.apps = []; saveApps(); render(); } };
  }

  $$('.tabbar button').forEach(function (b) {
    b.onclick = function () { go(b.dataset.tab); };
  });
  $('#connChip').onclick = function () { go('settings'); };

  // استرجاع الحساب لو التوكن محفوظ
  if (S.token) {
    GH.user().then(function (r) {
      if (r.ok) { S.login = r.data.login; S.connected = true; LS.set('login', S.login); }
      render();
    });
  }
  render();
})();
