/* ===========================================================
   김효태 ♥ 김나경 모바일 청첩장 — interactions
   =========================================================== */
(function () {
  'use strict';

  var WEDDING = new Date('2027-03-27T16:00:00+09:00');
  var GROOM = '김효태';
  var BRIDE = '김나경';
  var GALLERY = [
    { src: 'assets/gallery-1.jpg', alt: '아치 아래에서 꽃다발을 높이 든 신랑과 웃고 있는 신부' },
    { src: 'assets/gallery-2.jpg', alt: '파란 하늘을 배경으로 베일을 함께 들어 올린 두 사람' },
    { src: 'assets/gallery-3.jpg', alt: '필름 카메라를 든 신랑 옆에 기댄 신부' },
    { src: 'assets/gallery-4.jpg', alt: '핑크 드레스 자락에 나란히 앉은 두 사람' }
  ];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- toast ---------------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------------- clipboard ---------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject();
      } catch (e) { reject(e); }
    });
  }

  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var value = btn.getAttribute('data-copy');
      var message = btn.getAttribute('data-toast') || '주소가 복사되었습니다';
      copyText(value)
        .then(function () { toast(message); })
        .catch(function () { toast('복사가 되지 않았습니다'); });
    });
  });

  /* ---------------- opening ---------------- */
  var opening = $('#opening');
  var openingTimer = null;

  function closeOpening() {
    if (!opening || opening.classList.contains('hide')) return;
    opening.classList.add('hide');
    document.body.classList.remove('is-locked');
    clearTimeout(openingTimer);
    setTimeout(function () { if (opening && opening.parentNode) opening.parentNode.removeChild(opening); }, 900);
    startAutoplay();
  }

  if (opening) {
    document.body.classList.add('is-locked');
    openingTimer = setTimeout(closeOpening, 2900);
    opening.addEventListener('click', closeOpening);
    opening.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); closeOpening(); }
    });
    // 오프닝이 이미 지난 뒤 스크롤 잠금이 남지 않도록
    window.addEventListener('pageshow', function () { if (opening.classList.contains('hide')) document.body.classList.remove('is-locked'); });
  }

  /* ---------------- music ---------------- */
  var audio = $('#bgm');
  var musicBtn = $('#musicBtn');
  var userPaused = false;   // 사용자가 직접 정지 → 이후 터치로 재생하지 않음
  var disarmAutoStart = null;

  function setMusicState(playing) {
    if (!musicBtn) return;
    musicBtn.classList.toggle('is-playing', playing);
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? '음악 정지' : '음악 재생');
  }

  function playMusic() {
    if (!audio) return null;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { setMusicState(false); });
    return p;
  }

  function clearAutoStart() {
    if (disarmAutoStart) { disarmAutoStart(); disarmAutoStart = null; }
  }

  // 자동재생이 막혔을 때: 첫 사용자 제스처에서 한 번 재생
  function armAutoStart() {
    if (disarmAutoStart || userPaused || !audio) return;
    var events = ['pointerdown', 'touchstart', 'click', 'keydown'];
    function handler(e) {
      // 음악 버튼은 자체 클릭 처리에 맡김 (제스처로 재생 후 바로 정지되는 것 방지)
      if (e && e.target && e.target.closest && e.target.closest('#musicBtn')) return;
      if (userPaused) { clearAutoStart(); return; }
      var p = playMusic();
      if (p && p.then) p.then(clearAutoStart, function () { /* 다음 제스처에서 다시 시도 */ });
    }
    events.forEach(function (ev) {
      document.addEventListener(ev, handler, { passive: true, capture: true });
    });
    disarmAutoStart = function () {
      events.forEach(function (ev) { document.removeEventListener(ev, handler, true); });
    };
  }

  function startAutoplay() {
    if (!audio || userPaused) return;
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { setMusicState(true); clearAutoStart(); })
        .catch(function () { setMusicState(false); armAutoStart(); });
    } else {
      armAutoStart();
    }
  }

  if (audio && musicBtn) {
    audio.volume = 0.35;

    musicBtn.addEventListener('click', function () {
      if (audio.paused) {
        userPaused = false;
        clearAutoStart();
        playMusic();
      } else {
        userPaused = true;
        clearAutoStart();
        audio.pause();
        setMusicState(false);
      }
    });

    audio.addEventListener('play', function () { setMusicState(true); clearAutoStart(); });
    audio.addEventListener('pause', function () { setMusicState(false); });

    // 1) 페이지 로드 즉시 자동재생 시도 → 2) 막히면 첫 제스처에서 재생
    startAutoplay();
  }

  /* ---------------- calendar (2027.03) ---------------- */
  (function buildCalendar() {
    var grid = $('#calGrid');
    if (!grid) return;
    var year = 2027, month = 2; // 3월
    var firstDay = new Date(year, month, 1).getDay();
    var lastDate = new Date(year, month + 1, 0).getDate();
    var weddingDate = 27;
    var frag = document.createDocumentFragment();

    for (var i = 0; i < firstDay; i++) {
      var empty = document.createElement('div');
      empty.className = 'cal-cell empty';
      frag.appendChild(empty);
    }
    for (var d = 1; d <= lastDate; d++) {
      var cell = document.createElement('div');
      var weekday = new Date(year, month, d).getDay();
      cell.className = 'cal-cell' + (weekday === 0 ? ' sun' : weekday === 6 ? ' sat' : '');
      var span = document.createElement('span');
      span.textContent = d;
      if (d === weddingDate) {
        cell.classList.add('wedding');
        cell.setAttribute('aria-label', '3월 27일 토요일, 예식일');
      }
      cell.appendChild(span);
      frag.appendChild(cell);
    }
    grid.appendChild(frag);
  })();

  /* ---------------- countdown ---------------- */
  (function countdown() {
    var dayEl = $('#cdDay'), hourEl = $('#cdHour'), minEl = $('#cdMin'), secEl = $('#cdSec');
    var textEl = $('#ddayText');
    if (!dayEl || !textEl) return;

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function render() {
      var diff = WEDDING.getTime() - Date.now();
      var past = diff < 0;
      var abs = Math.abs(diff);
      var days = Math.floor(abs / 86400000);
      var hours = Math.floor((abs % 86400000) / 3600000);
      var mins = Math.floor((abs % 3600000) / 60000);
      var secs = Math.floor((abs % 60000) / 1000);

      dayEl.textContent = past ? '00' : days;
      hourEl.textContent = past ? '00' : pad(hours);
      minEl.textContent = past ? '00' : pad(mins);
      secEl.textContent = past ? '00' : pad(secs);

      if (past) {
        textEl.innerHTML = '<span class="groom">' + GROOM + '</span> <span class="heart">♥</span> <span class="bride">' + BRIDE +
          '</span>의 결혼식이 ' + days + '일 지났습니다.';
      } else {
        textEl.innerHTML = '<span class="groom">' + GROOM + '</span> <span class="heart">♥</span> <span class="bride">' + BRIDE +
          '</span>의 결혼식이 ' + days + '일 남았습니다.';
      }
    }

    render();
    setInterval(render, 1000);
  })();

  /* ---------------- gallery ---------------- */
  var gallery = (function () {
    var viewport = $('#galleryViewport');
    var track = $('#galleryTrack');
    if (!viewport || !track) return null;

    var items = $$('.gallery-item', track);
    var prevBtn = $('#galPrev');
    var nextBtn = $('#galNext');
    var countEl = $('#galleryCount');
    var index = 0;

    function maxIndex() { return items.length - 1; }

    function layout() {
      if (!items.length) return;
      var item = items[index];
      var offset = item.offsetLeft - (viewport.clientWidth - item.offsetWidth) / 2;
      if (offset < 0) offset = 0;
      track.style.transform = 'translateX(' + (-offset) + 'px)';
      if (countEl) countEl.textContent = (index + 1) + ' / ' + items.length;
      if (prevBtn) prevBtn.hidden = index === 0;
      if (nextBtn) nextBtn.hidden = index === maxIndex();
    }

    function goTo(next) {
      index = Math.max(0, Math.min(maxIndex(), next));
      layout();
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(index + 1); });

    // drag / swipe
    var startX = 0, startY = 0, deltaX = 0, dragging = false, moved = false, suppressClick = false;

    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      deltaX = 0;
      track.classList.add('dragging');
    });

    viewport.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      deltaX = e.clientX - startX;
      var deltaY = e.clientY - startY;
      if (!moved && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) moved = true;
      if (moved) {
        var item = items[index];
        var base = -(item.offsetLeft - (viewport.clientWidth - item.offsetWidth) / 2);
        track.style.transform = 'translateX(' + (base + deltaX * 0.85) + 'px)';
      }
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('dragging');
      if (moved) {
        suppressClick = true;
        if (deltaX < -40) goTo(index + 1);
        else if (deltaX > 40) goTo(index - 1);
        else layout();
      }
      setTimeout(function () { moved = false; suppressClick = false; deltaX = 0; }, 80);
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('pointerleave', function () { if (dragging) endDrag(); });

    items.forEach(function (item, i) {
      item.addEventListener('click', function (e) {
        if (suppressClick) { e.preventDefault(); return; }
        openLightbox(i);
      });
    });

    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    layout();

    return { goTo: goTo, items: items, getIndex: function () { return index; } };
  })();

  /* ---------------- lightbox ---------------- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCount = $('#lbCount');
  var lbStage = $('#lbStage');
  var lbIndex = 0;
  var lastFocus = null;

  function renderLightbox() {
    if (!lbImg) return;
    var item = GALLERY[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + GALLERY.length;
  }

  function openLightbox(i) {
    if (!lightbox) return;
    lbIndex = i;
    lastFocus = document.activeElement;
    renderLightbox();
    lightbox.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () { lightbox.classList.add('show'); });
    var closeBtn = $('#lbClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('show');
    document.body.classList.remove('is-locked');
    setTimeout(function () { lightbox.hidden = true; if (lbImg) lbImg.removeAttribute('src'); }, 300);
    if (lightbox.contains(lastFocus) === false && lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function stepLightbox(delta) {
    lbIndex = (lbIndex + delta + GALLERY.length) % GALLERY.length;
    renderLightbox();
    if (gallery) gallery.goTo(lbIndex);
  }

  if (lightbox) {
    $('#lbClose').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target === lbStage) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });

    var lbStartX = 0, lbStartY = 0, lbTracking = false;
    lbStage.addEventListener('pointerdown', function (e) { lbTracking = true; lbStartX = e.clientX; lbStartY = e.clientY; });
    lbStage.addEventListener('pointerup', function (e) {
      if (!lbTracking) return;
      lbTracking = false;
      var dx = e.clientX - lbStartX;
      var dy = e.clientY - lbStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
    });
  }

  /* ---------------- 약도 모달 ---------------- */
  (function roughmap() {
    var modal = $('#roughmapModal');
    var openBtn = $('#roughmapBtn');
    var closeBtn = $('#roughmapClose');
    var stage = $('#rmStage');
    if (!modal || !openBtn) return;

    var rmLastFocus = null;

    function openRoughmap() {
      rmLastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add('is-locked');
      requestAnimationFrame(function () { modal.classList.add('show'); });
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeRoughmap() {
      if (modal.hidden) return;
      modal.classList.remove('show');
      document.body.classList.remove('is-locked');
      setTimeout(function () {
        modal.hidden = true;
        if (stage) { stage.classList.remove('zoomed'); stage.scrollTop = 0; stage.scrollLeft = 0; }
      }, 300);
      if (rmLastFocus && rmLastFocus.focus && !modal.contains(rmLastFocus)) {
        try { rmLastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    openBtn.addEventListener('click', openRoughmap);
    if (closeBtn) closeBtn.addEventListener('click', closeRoughmap);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeRoughmap(); });
    document.addEventListener('keydown', function (e) {
      if (!modal.hidden && e.key === 'Escape') closeRoughmap();
    });

    if (stage) {
      stage.addEventListener('click', function () {
        var zoomed = stage.classList.toggle('zoomed');
        if (zoomed) {
          stage.scrollLeft = Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2);
          stage.scrollTop = Math.max(0, (stage.scrollHeight - stage.clientHeight) / 2);
        } else {
          stage.scrollTop = 0;
          stage.scrollLeft = 0;
        }
      });
    }
  })();

  /* ---------------- accordion ---------------- */
  $$('.acc-head').forEach(function (head) {
    head.addEventListener('click', function () {
      var item = head.closest('.acc-item');
      var open = item.classList.toggle('open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------------- share ---------------- */
  var shareBtn = $('#shareBtn');
  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var url = window.location.href;
      var payload = {
        title: GROOM + ' ♥ ' + BRIDE + ' 결혼합니다',
        text: '2027년 3월 27일 토요일 오후 4시 · 평택 티웨딩홀',
        url: url
      };
      if (navigator.share) {
        navigator.share(payload).catch(function () { /* 사용자가 취소 */ });
      } else {
        copyText(url).then(function () { toast('링크가 복사되었습니다'); })
          .catch(function () { toast('주소창의 링크를 복사해 주세요'); });
      }
    });
  }

  /* ---------------- 티맵 앱 미설치 안내 ---------------- */
  var tmapBtn = $('#tmapBtn');
  if (tmapBtn) {
    tmapBtn.addEventListener('click', function () {
      var started = Date.now();
      setTimeout(function () {
        if (document.visibilityState === 'visible' && Date.now() - started < 2500) {
          toast('티맵 앱이 없으면 앱스토어에서 설치해 주세요');
        }
      }, 1500);
    });
  }

  /* ---------------- scroll reveal ---------------- */
  var revealTargets = $$('.title, .verse, .parents, .date-line, .calendar, .dday, .gallery-viewport, .gallery-count, .place-head, .place-info, .map-view, .map-buttons, .roughmap-row, .directions, .gift-msg, .acc, .wreath-box, .share-btn');
  revealTargets.forEach(function (el) { el.classList.add('reveal'); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
  }
})();
