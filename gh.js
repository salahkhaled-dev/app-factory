/* عميل GitHub API */
window.GH = (function () {
  var BASE = 'https://api.github.com';
  var token = '';

  function setToken(t) { token = (t || '').trim(); }
  function getToken() { return token; }

  var MSG = {
    401: 'التوكن غلط أو انتهت صلاحيته — اعمل واحد جديد من جيتهاب.',
    403: 'التوكن مش معاه صلاحية كفاية، أو عدّيت حد الطلبات. جرّب بعد شوية أو اعمل توكن بصلاحيات repo + workflow.',
    404: 'مش لاقي الحاجة دي — يا إما التوكن مش معاه الصلاحية، يا إما المستودع اتمسح.',
    422: 'جيتهاب رفض الطلب (بيانات ناقصة أو المستودع موجود بالفعل).'
  };

  function call(path, opts) {
    opts = opts || {};
    var h = { 'Accept': 'application/vnd.github+json' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    if (opts.body) h['Content-Type'] = 'application/json';
    var init = { method: opts.method || 'GET', headers: h };
    if (opts.body) init.body = JSON.stringify(opts.body);
    return fetch(BASE + path, init).then(function (r) {
      var scopes = r.headers.get('x-oauth-scopes');
      if (scopes !== null) window.GH._scopes = scopes;
      if (r.status === 204) return { ok: true, status: 204, data: {} };
      return r.text().then(function (t) {
        var d = {};
        try { d = JSON.parse(t); } catch (e) { d = { raw: t }; }
        return { ok: r.ok, status: r.status, data: d, msg: r.ok ? '' : (d.message || MSG[r.status] || ('خطأ ' + r.status)) };
      });
    }).catch(function (e) {
      return { ok: false, status: 0, data: {}, msg: 'مش قادر أوصل لجيتهاب — اتأكد من النت.' };
    });
  }

  function b64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  function user() { return call('/user'); }

  function repo(owner, name) { return call('/repos/' + owner + '/' + name); }

  function createRepo(name, desc, isPrivate) {
    return call('/user/repos', { method: 'POST', body: { name: name, description: desc || '', private: !!isPrivate, auto_init: true, has_issues: false, has_wiki: false, has_projects: false } });
  }

  function getFileSha(owner, repoName, path) {
    return call('/repos/' + owner + '/' + repoName + '/contents/' + path).then(function (r) {
      return r.ok && r.data && r.data.sha ? r.data.sha : null;
    });
  }

  function putFile(owner, repoName, path, content, message, isBinary) {
    return getFileSha(owner, repoName, path).then(function (sha) {
      var body = { message: message || ('update ' + path), content: isBinary ? content : b64(content) };
      if (sha) body.sha = sha;
      return call('/repos/' + owner + '/' + repoName + '/contents/' + path, { method: 'PUT', body: body });
    });
  }

  function putFiles(owner, repoName, files, onEach) {
    var paths = Object.keys(files);
    var i = 0;
    function step() {
      if (i >= paths.length) return Promise.resolve({ ok: true, failed: [] });
      var p = paths[i++];
      var v = files[p];
      var isBin = v && typeof v === 'object' && v.b64;
      var content = isBin ? v.b64 : v;
      return putFile(owner, repoName, p, content, 'factory: ' + p, isBin).then(function (r) {
        if (onEach) onEach(p, r, i, paths.length);
        if (!r.ok) return { ok: false, failed: [{ path: p, msg: r.msg, status: r.status }] };
        return step();
      });
    }
    return step();
  }

  function enablePages(owner, repoName, branch, path) {
    var src = { source: { branch: branch || 'main', path: path || '/' } };
    return call('/repos/' + owner + '/' + repoName + '/pages', { method: 'POST', body: src }).then(function (r) {
      if (r.ok) return r;
      if (r.status === 409) return call('/repos/' + owner + '/' + repoName + '/pages', { method: 'PUT', body: src });
      return r;
    });
  }

  function pagesInfo(owner, repoName) { return call('/repos/' + owner + '/' + repoName + '/pages'); }

  function fork(owner, repoName) { return call('/repos/' + owner + '/' + repoName + '/forks', { method: 'POST', body: {} }); }

  function latestRun(owner, repoName) { return call('/repos/' + owner + '/' + repoName + '/actions/runs?per_page=1'); }

  function waitRepo(owner, repoName, tries) {
    tries = tries || 12;
    return repo(owner, repoName).then(function (r) {
      if (r.ok) return r;
      if (tries <= 0) return r;
      return new Promise(function (res) { setTimeout(res, 2500); }).then(function () { return waitRepo(owner, repoName, tries - 1); });
    });
  }

  function waitPages(owner, repoName, tries) {
    tries = tries === undefined ? 10 : tries;
    return pagesInfo(owner, repoName).then(function (r) {
      if (r.ok && r.data && r.data.html_url) return r;
      if (tries <= 0) return r;
      return new Promise(function (res) { setTimeout(res, 4000); }).then(function () { return waitPages(owner, repoName, tries - 1); });
    });
  }

  return {
    setToken: setToken, getToken: getToken, call: call, user: user, repo: repo, createRepo: createRepo,
    putFile: putFile, putFiles: putFiles, enablePages: enablePages, pagesInfo: pagesInfo, fork: fork,
    latestRun: latestRun, waitRepo: waitRepo, waitPages: waitPages, b64: b64
  };
})();
