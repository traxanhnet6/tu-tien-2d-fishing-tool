// raf-shim-preload.js (v5) — tiêm shim bóp requestAnimationFrame vào thế giới
// chính của trang ngay từ đầu tài liệu (trước khi mã game chạy), để main process
// điều khiển nhịp vẽ từng khung: khung đang chọn chạy đủ tốc độ, khung chưa chọn
// ~10fps, khi ẩn nền (nút tròn/thu nhỏ) ~5fps. Timer (setTimeout/setInterval) của
// game + tool KHÔNG bị bóp — acc vẫn chạy nền, chỉ giảm số khung hình vẽ ra.
// Main process còn tiêm lại shim ở dom-ready bằng executeJavaScript (phòng khi
// CSP của trang chặn script inline ở đây); shim tự chống tiêm trùng.
(function () {
  var SHIM = [
    '(function () {',
    '  if (window.__ttpxRafShim) return;',
    '  window.__ttpxRafShim = true;',
    '  var nativeRaf = window.requestAnimationFrame.bind(window);',
    '  var nativeCancel = window.cancelAnimationFrame.bind(window);',
    '  var intervalMs = 0;',
    '  var nextId = 1;',
    '  var pending = {};',
    '  var timer = null;',
    '  var lastFire = 0;',
    '  function fire() {',
    '    timer = null;',
    '    lastFire = performance.now();',
    '    var ids = Object.keys(pending);',
    '    var ts = performance.now();',
    '    for (var i = 0; i < ids.length; i++) {',
    '      var cb = pending[ids[i]];',
    '      delete pending[ids[i]];',
    '      if (cb) { try { cb(ts); } catch (e) {} }',
    '    }',
    '  }',
    '  function schedule() {',
    '    if (timer != null) return;',
    '    var wait = Math.max(0, intervalMs - (performance.now() - lastFire));',
    '    timer = setTimeout(fire, wait);',
    '  }',
    '  window.requestAnimationFrame = function (cb) {',
    '    if (!intervalMs) return nativeRaf(cb);',
    '    var id = nextId++;',
    '    pending[id] = cb;',
    '    schedule();',
    '    return id;',
    '  };',
    '  window.cancelAnimationFrame = function (id) {',
    '    if (!intervalMs) { nativeCancel(id); return; }',
    '    delete pending[id];',
    '  };',
    '  window.__ttpxSetRafRate = function (ms) {',
    '    intervalMs = Math.max(0, ms | 0);',
    '    if (!intervalMs && timer != null) {',
    '      clearTimeout(timer); timer = null;',
    '      var ids = Object.keys(pending);',
    '      for (var i = 0; i < ids.length; i++) { var cb = pending[ids[i]]; delete pending[ids[i]]; if (cb) nativeRaf(cb); }',
    '    }',
    '    return intervalMs;',
    '  };',
    '  window.__ttpxGetRafRate = function () { return intervalMs; };',
    '})();',
  ].join('\n');
  try {
    var s = document.createElement('script');
    s.textContent = SHIM;
    (document.documentElement || document.head || document.body).appendChild(s);
    s.remove();
  } catch (e) { /* main process tiêm lại ở dom-ready */ }
})();
