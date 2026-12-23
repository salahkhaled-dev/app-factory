/* بناء ملفات التطبيقات — يتنفّذ جوّه المتصفح */
window.Factory = (function () {
  var KEYSTORE_B64 = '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';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function slugify(cfg) {
    var base = (cfg.slug || cfg.name || 'app').toString().toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 28);
    if (!base) base = 'app';
    var r = Math.random().toString(36).slice(2, 5);
    return base + '-' + r;
  }

  function indexHtml(cfg) {
    return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n' +
      '<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
      '<title>' + esc(cfg.name) + '</title>\n' +
      '<meta name="theme-color" content="' + esc(cfg.color) + '">\n' +
      '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
      '<meta name="apple-mobile-web-app-title" content="' + esc(cfg.name) + '">\n' +
      '<link rel="manifest" href="manifest.webmanifest">\n' +
      '<link rel="stylesheet" href="styles.css">\n' +
      '</head>\n<body>\n<div id="app"></div>\n<script src="app.js"></script>\n</body>\n</html>\n';
  }

  function appJs(cfg, runtime) {
    return 'window.APP_CONFIG = ' + JSON.stringify(cfg, null, 2) + ';\n\n' + runtime;
  }

  function manifest(cfg) {
    return JSON.stringify({
      name: cfg.name, short_name: cfg.name, start_url: './', display: 'standalone',
      background_color: '#f6f7f9', theme_color: cfg.color, dir: 'rtl', lang: 'ar',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }]
    }, null, 2);
  }

  function sw() {
    return "var C='app-cache';\n" +
      "self.addEventListener('install',function(){self.skipWaiting()});\n" +
      "self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});\n" +
      "self.addEventListener('fetch',function(e){\n" +
      "  if(e.request.method!=='GET')return;\n" +
      "  e.respondWith(fetch(e.request).then(function(res){var c2=res.clone();caches.open(C).then(function(c){c.put(e.request,c2)});return res;}).catch(function(){\n" +
      "    return caches.match(e.request).then(function(r){return r||caches.match('index.html')});\n" +
      "  }));\n" +
      "});\n";
  }

  function readme(cfg, info) {
    return '# ' + cfg.name + '\n\n' + (cfg.tagline || '') + '\n\n' +
      'اتعمل بـ «مصنع التطبيقات» — ' + new Date().toISOString().slice(0, 10) + '\n\n' +
      '- التطبيق: ' + (info.url || '—') + '\n' +
      '- الفكرة: ' + (info.idea || '—') + '\n' +
      (info.basedOn ? '- مبني على: https://github.com/' + info.basedOn + '\n' : '') +
      '\nالبيانات بتتخزن على الجهاز نفسه (localStorage) — مفيش سيرفر.\n';
  }

  /* ---------- android ---------- */
  function androidFiles(cfg, pkg, keystoreB64) {
    var f = {};
    f['android/settings.gradle'] = "pluginManagement {\n  repositories { google(); mavenCentral(); gradlePluginPortal() }\n}\ndependencyResolutionManagement {\n  repositories { google(); mavenCentral() }\n}\nrootProject.name = '" + (cfg.slug || 'app') + "'\ninclude ':app'\n";
    f['android/build.gradle'] = "plugins {\n  id 'com.android.application' version '8.5.2' apply false\n}\n";
    f['android/gradle.properties'] = "org.gradle.jvmargs=-Xmx2048m\nandroid.useAndroidX=false\n";
    f['android/app/build.gradle'] =
      "plugins { id 'com.android.application' }\n\n" +
      "android {\n" +
      "  namespace '" + pkg + "'\n" +
      "  compileSdk 34\n" +
      "  defaultConfig {\n" +
      "    applicationId \"" + pkg + "\"\n" +
      "    minSdk 23\n    targetSdk 34\n    versionCode 1\n    versionName \"1.0\"\n  }\n" +
      "  signingConfigs {\n" +
      "    debug {\n" +
      "      storeFile file('../../keystore.jks')\n" +
      "      storePassword 'android'\n      keyAlias 'androiddebugkey'\n      keyPassword 'android'\n    }\n  }\n" +
      "  buildTypes {\n    debug { signingConfig signingConfigs.debug }\n    release { minifyEnabled false; signingConfig signingConfigs.debug }\n  }\n" +
      "  compileOptions { sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 }\n" +
      "}\n";
    f['android/app/src/main/AndroidManifest.xml'] =
      '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n' +
      '  <uses-permission android:name="android.permission.INTERNET"/>\n' +
      '  <application android:label="' + esc(cfg.name) + '" android:icon="@mipmap/ic_launcher" android:allowBackup="true" android:theme="@android:style/Theme.DeviceDefault.NoActionBar">\n' +
      '    <activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden">\n' +
      '      <intent-filter>\n        <action android:name="android.intent.action.MAIN"/>\n        <category android:name="android.intent.category.LAUNCHER"/>\n      </intent-filter>\n' +
      '    </activity>\n  </application>\n</manifest>\n';
    f['android/app/src/main/java/' + pkg.replace(/\./g, '/') + '/MainActivity.java'] =
      'package ' + pkg + ';\n\n' +
      'import android.app.Activity;\nimport android.os.Bundle;\nimport android.webkit.WebView;\nimport android.webkit.WebViewClient;\nimport android.webkit.WebSettings;\n\n' +
      'public class MainActivity extends Activity {\n' +
      '  private WebView w;\n' +
      '  @Override protected void onCreate(Bundle b) {\n' +
      '    super.onCreate(b);\n' +
      '    w = new WebView(this);\n' +
      '    WebSettings s = w.getSettings();\n' +
      '    s.setJavaScriptEnabled(true);\n' +
      '    s.setDomStorageEnabled(true);\n' +
      '    s.setDatabaseEnabled(true);\n' +
      '    s.setAllowFileAccess(true);\n' +
      '    s.setAllowContentAccess(true);\n' +
      '    w.setWebViewClient(new WebViewClient());\n' +
      '    w.loadUrl("file:///android_asset/www/index.html");\n' +
      '    setContentView(w);\n' +
      '  }\n' +
      '  @Override public void onBackPressed() { if (w != null && w.canGoBack()) w.goBack(); else super.onBackPressed(); }\n' +
      '}\n';
    if (keystoreB64) f['keystore.jks'] = { b64: keystoreB64 };
    return f;
  }

  function apkWorkflow(cfg, apkName) {
    return 'name: Build APK\n' +
      'on:\n  push:\n    branches: [ main ]\n  workflow_dispatch:\n' +
      'permissions:\n  contents: write\n' +
      'jobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n' +
      '      - uses: actions/checkout@v4\n' +
      "      - uses: actions/setup-java@v4\n        with:\n          distribution: temurin\n          java-version: '17'\n" +
      "      - uses: gradle/actions/setup-gradle@v4\n        with:\n          gradle-version: '8.7'\n" +
      '      - name: Copy web app into assets\n' +
      '        run: |\n          mkdir -p android/app/src/main/assets/www\n          cp index.html app.js styles.css manifest.webmanifest icon-192.png android/app/src/main/assets/www/\n' +
      '      - name: Build debug APK\n' +
      '        working-directory: android\n        run: gradle assembleDebug --no-daemon --stacktrace\n' +
      '      - name: Collect APK\n' +
      '        run: cp android/app/build/outputs/apk/debug/app-debug.apk ' + apkName + '.apk\n' +
      '      - name: Publish release\n' +
      '        env:\n          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}\n' +
      '        run: |\n          gh release delete latest --yes --cleanup-tag || true\n          gh release create latest ' + apkName + '.apk --title "' + apkName + '" --notes "آخر نسخة" --latest\n';
  }

  /* ---------- public ---------- */
  function generate(cfg, opts) {
    opts = opts || {};
    var files = {};
    files['index.html'] = indexHtml(cfg);
    files['app.js'] = appJs(cfg, opts.runtime || '');
    files['styles.css'] = opts.style || '';
    files['manifest.webmanifest'] = manifest(cfg);
    files['sw.js'] = sw();
    files['.nojekyll'] = '';
    files['README.md'] = readme(cfg, opts);
    if (opts.iconB64) files['icon-192.png'] = { b64: opts.iconB64 };
    if (opts.apk) {
      var pkg = 'com.factory.' + (cfg.slug || 'app').replace(/[^a-z0-9]/g, '').slice(0, 20);
      Object.assign(files, androidFiles(cfg, pkg, opts.keystoreB64 || KEYSTORE_B64));
      var iconData = opts.iconB64 || (window.SELF_SOURCE && window.SELF_SOURCE['icon-192.png'] && window.SELF_SOURCE['icon-192.png'].b64) || '';
      if (iconData) {
        files['android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'] = { b64: iconData };
        files['android/app/src/main/res/mipmap-hdpi/ic_launcher.png'] = { b64: iconData };
      }
      files['.github/workflows/apk.yml'] = apkWorkflow(cfg, cfg.slug || 'app');
    }
    return files;
  }

  return { generate: generate, slugify: slugify, indexHtml: indexHtml, readme: readme, esc: esc };
})();
