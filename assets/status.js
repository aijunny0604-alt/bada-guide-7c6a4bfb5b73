/* 서버 상태 알림. 서버 PC 의 status-pusher.py 가 비밀 Gist 에 올린 status.json 을 60초마다 읽는다(옛 화면과 같은 주소, 같은 기준).
   내용은 open, online, dist, updated_at 뿐(주소와 계정 없음). 6분 넘게 안 바뀐 자료는 "확인 안 됨".
   주소 원본: tools/guide-status.json (raw_url). 바꾸면 여기도 같이. */
(function () {
  'use strict';
  var URL = 'https://gist.githubusercontent.com/aijunny0604-alt/4d05ebee5f7f4115bd968c81f44b3612/raw/status.json';
  var POLL = 60000, STALE = 360000;
  var last = null;   // { s: 'open'|'closed'|'stale', n, dist, at }

  function ago(ms) { var m = Math.round(ms / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 2880 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function view() {
    var st = last || { s: 'wait' };
    return { cls: 'srv-' + st.s, label: st.s === 'open' ? '서버 열림' : st.s === 'closed' ? '서버 닫힘' : st.s === 'stale' ? '서버 확인 안 됨' : '서버 확인 중', count: st.s === 'open' ? st.n + '명' : '', st: st };
  }
  function paintPill() {
    var box = document.querySelector('.top-r'), p = document.getElementById('srvPill'); if (!box) return;
    if (!p) { p = document.createElement('a'); p.id = 'srvPill'; p.href = '#/'; box.insertBefore(p, box.firstChild); }
    var v = view();
    p.className = 'srv-pill ' + v.cls;
    p.innerHTML = '<i class="srv-dot" aria-hidden="true"></i><span>' + v.label + '</span>' + (v.count ? ' <b>' + v.count + '</b>' : '');
    p.setAttribute('aria-label', v.label + (v.count ? ', 접속 ' + v.count : ''));
    p.title = v.st.at ? ago(Date.now() - v.st.at) + ' 확인' : '';
  }
  function paintLine() {
    var c = document.getElementById('srvLine'); if (!c) return;
    var v = view(), st = v.st;
    var sub = st.s === 'open' ? '지금 바로 들어올 수 있어요. 접속 ' + v.count : st.s === 'closed' ? '서버가 쉬는 중이에요.' : st.s === 'stale' ? '한동안 소식이 없어요. 꺼져 있을 수 있어요.' : '';
    c.className = 'srv-line ' + v.cls;
    c.innerHTML = '<i class="srv-dot" aria-hidden="true"></i><b>' + v.label + '</b><span>' + sub + (st.at ? ' <em>' + ago(Date.now() - st.at) + ' 확인</em>' : '') + '</span>';
  }
  function paint() { try { paintPill(); paintLine(); } catch (e) { } }
  function poll() {
    var x = new XMLHttpRequest();
    x.open('GET', URL + '?t=' + Date.now(), true);
    x.timeout = 15000;
    x.onload = function () {
      try {
        if (x.status !== 200) throw 0;
        var d = JSON.parse(x.responseText), at = Date.parse(d.updated_at);
        if (isNaN(at)) throw 0;
        last = { s: Date.now() - at > STALE ? 'stale' : d.open ? 'open' : 'closed', n: Math.max(0, d.online | 0), dist: d.dist, at: at };
      } catch (e) { last = { s: last && last.at && Date.now() - last.at <= STALE ? last.s : 'stale', n: last ? last.n : 0, dist: last && last.dist, at: last && last.at }; }
      paint();
    };
    x.onerror = x.ontimeout = function () { if (!last || !last.at || Date.now() - last.at > STALE) last = { s: 'stale', n: 0, at: last && last.at }; paint(); };
    try { x.send(); } catch (e) { }
  }
  // 홈은 app.js 가 #app 을 새로 그릴 때마다 지워지므로 다시 채운다
  var app = document.getElementById('app');
  if (app && window.MutationObserver) new MutationObserver(function () { var c = document.getElementById('srvLine'); if (c && !c.firstChild) paintLine(); }).observe(app, { childList: true });
  window.addEventListener('hashchange', paint);
  paint(); poll();
  setInterval(function () { if (!document.hidden) poll(); }, POLL);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
})();
