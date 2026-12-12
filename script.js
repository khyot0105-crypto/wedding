/* ===========================================================
   김효태 ♥ 김나경 모바일 청첩장 — interactions
   =========================================================== */
(function () {
  'use strict';

  var WEDDING = new Date('2027-03-27T16:30:00+09:00');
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

  /* ---------------- opening (1단계 Our Wedding Day → 2단계 사진 오프닝) ---------------- */
  var opening = $('#opening');
  var opStage1 = $('#opStage1');
  var opStage2 = $('#opStage2');
  var opSkip = $('#opSkip');
  var opSound = $('#opSound');
  var opTimers = [];

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAGE2_AT = reducedMotion ? 900 : 2800;
  var OPENING_END = reducedMotion ? 2600 : 6100;

  function opLater(fn, ms) { opTimers.push(setTimeout(fn, ms)); }
  function opClear() { opTimers.forEach(clearTimeout); opTimers = []; }

  function endOpening() {
    if (!opening || opening.classList.contains('hide')) return;
    opClear();
    opening.classList.add('hide');
    document.body.classList.remove('is-locked');
    setTimeout(function () {
      if (opening && opening.parentNode) opening.parentNode.removeChild(opening);
    }, 950);
    startAutoplay();
  }

  function toStage2() {
    if (!opStage1 || !opStage2) return;
    opStage1.classList.add('out');
    opStage2.classList.add('in');
    opStage1.setAttribute('aria-hidden', 'true');
    opStage2.setAttribute('aria-hidden', 'false');
  }

  if (opening) {
    document.body.classList.add('is-locked');
    opLater(toStage2, STAGE2_AT);
    opLater(endOpening, OPENING_END);

    // 오프닝 중 ESC 로 건너뛰기
    document.addEventListener('keydown', function (e) {
      if (!opening || opening.classList.contains('hide')) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); endOpening(); }
    });

    if (opSkip) {
      opSkip.addEventListener('click', function (e) {
        e.preventDefault();
        endOpening();
      });
    }

    // 오프닝 음악 토글 (2단계 우상단) — 하단 음악 버튼과 같은 상태
    if (opSound) {
      opSound.addEventListener('click', function (e) {
        e.preventDefault();
        if (musicBtn) musicBtn.click();
      });
    }

    // 오프닝이 이미 지난 뒤 스크롤 잠금이 남지 않도록
    window.addEventListener('pageshow', function () {
      if (opening.classList.contains('hide')) document.body.classList.remove('is-locked');
    });
  }

  /* ---------------- music ---------------- */
  var audio = $('#bgm');
  var musicBtn = $('#musicBtn');
  var userPaused = false;   // 사용자가 직접 정지 → 이후 터치로 재생하지 않음
  var disarmAutoStart = null;

  function setMusicState(playing) {
    if (musicBtn) {
      musicBtn.classList.toggle('is-playing', playing);
      musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      musicBtn.setAttribute('aria-label', playing ? '음악 정지' : '음악 재생');
    }
    if (opSound) {
      opSound.classList.toggle('is-playing', playing);
      opSound.setAttribute('aria-pressed', playing ? 'true' : 'false');
      opSound.setAttribute('aria-label', playing ? '음악 정지' : '음악 재생');
    }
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

  /* ---------------- countdown (오도미터 / 롤링 넘버) ---------------- */
  (function countdown() {
    var dayEl = $('#cdDay'), hourEl = $('#cdHour'), minEl = $('#cdMin'), secEl = $('#cdSec');
    var textEl = $('#ddayText');
    if (!dayEl || !textEl) return;

    var STEP_EM = 1.5;   // .od-digit 높이 = 1.5em (style.css와 같아야 함)
    var INTRO_STAGGER = 60;

    // 12칸 스트립: [9, 0,1,2,…,9, 0]
    //  0번 칸은 9의 복사본, 11번 칸은 0의 복사본이라 9↔0도 한 칸만 움직입니다.
    function buildSlots(el, count) {
      var slots = [];
      el.textContent = '';
      for (var i = 0; i < count; i++) {
        var od = document.createElement('span');
        od.className = 'od';
        var strip = document.createElement('span');
        strip.className = 'od-strip';
        for (var k = 0; k < 12; k++) {
          var dg = document.createElement('span');
          dg.className = 'od-digit';
          dg.textContent = (k === 0) ? '9' : (k === 11 ? '0' : String(k - 1));
          strip.appendChild(dg);
        }
        od.appendChild(strip);
        el.appendChild(od);
        var slot = { od: od, strip: strip, idx: 1, val: 0, n: i };
        strip._slot = slot;
        strip.addEventListener('transitionend', function (e) {
          if (e.propertyName !== 'transform') return;
          var s = this._slot;
          this.style.transitionDelay = '0ms';
          if (s.idx === 0) freeze(s, 10);
          else if (s.idx === 11) freeze(s, 1);
        });
        slots.push(slot);
      }
      return slots;
    }

    function freeze(slot, idx) {
      slot.idx = idx;
      slot.strip.style.transition = 'none';
      slot.strip.style.transitionDelay = '0ms';
      slot.strip.style.transform = 'translateY(' + (-idx * STEP_EM) + 'em)';
      void slot.strip.offsetHeight;
      slot.strip.style.transition = '';
    }

    function move(slot, idx, animate, delay) {
      if (!animate || reducedMotion) { freeze(slot, idx); return; }
      slot.idx = idx;
      slot.strip.style.transitionDelay = (delay || 0) + 'ms';
      slot.strip.style.transform = 'translateY(' + (-idx * STEP_EM) + 'em)';
    }

    function setSlot(slot, digit, delay) {
      if (slot.idx === 0) freeze(slot, 10);
      else if (slot.idx === 11) freeze(slot, 1);
      if (slot.val === digit) return;
      // +1칸 / -1칸으로만 이동 (9→0, 0→9 포함). 크게 건너뛰면 애니메이션 없이.
      var target, step = 1;
      if (digit === (slot.val + 1) % 10) target = (slot.val === 9) ? 11 : slot.idx + 1;
      else if (digit === (slot.val + 9) % 10) target = (slot.val === 0) ? 0 : slot.idx - 1;
      else { target = digit + 1; step = 0; }
      slot.val = digit;
      move(slot, target, !!step, delay);
    }

    var slots = {
      day: buildSlots(dayEl, 3),
      hour: buildSlots(hourEl, 2),
      min: buildSlots(minEl, 2),
      sec: buildSlots(secEl, 2)
    };
    var allSlots = slots.day.concat(slots.hour, slots.min, slots.sec);
    var intro = true;

    function setNumber(list, str, blankLeading, offset) {
      var lead = 0;
      if (blankLeading) {
        while (lead < str.length - 1 && str.charAt(lead) === '0') lead++;
      }
      for (var i = 0; i < list.length; i++) {
        list[i].od.style.display = (i < lead) ? 'none' : '';
        var delay = intro ? (offset + list[i].n) * INTRO_STAGGER : 0;
        setSlot(list[i], parseInt(str.charAt(i), 10), delay);
      }
      return offset + list.length;
    }

    // 첫 화면: 모두 4에서 출발해 왼쪽부터 차례로 제자리 숫자로 맞춰지는 인트로
    allSlots.forEach(function (s) { freeze(s, 5); s.val = 4; });

    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function pad3(n) { return n < 10 ? '00' + n : (n < 100 ? '0' + n : '' + n); }

    function render() {
      var diff = WEDDING.getTime() - Date.now();
      var past = diff < 0;
      var abs = Math.abs(diff);
      var days = Math.floor(abs / 86400000);
      var hours = Math.floor((abs % 86400000) / 3600000);
      var mins = Math.floor((abs % 3600000) / 60000);
      var secs = Math.floor((abs % 60000) / 1000);

      if (past) {
        setNumber(slots.day, '000', false, 0);
        setNumber(slots.hour, '00', false, 3);
        setNumber(slots.min, '00', false, 5);
        setNumber(slots.sec, '00', false, 7);
      } else {
        setNumber(slots.day, pad3(days), true, 0);
        setNumber(slots.hour, pad2(hours), false, 3);
        setNumber(slots.min, pad2(mins), false, 5);
        setNumber(slots.sec, pad2(secs), false, 7);
      }
      intro = false;

      var html = '<span class="groom">' + GROOM + '</span> <span class="heart">♥</span> <span class="bride">' + BRIDE +
        '</span>의 결혼식이 ' + days + '일 ' + (past ? '지났습니다.' : '남았습니다.');
      if (textEl.innerHTML !== html) textEl.innerHTML = html;
    }

    // 첫 숫자는 바로 착착 맞추고, 이후에는 다음 초 경계에 맞춰 1초마다 갱신
    render();
    setTimeout(function () {
      render();
      setInterval(render, 1000);
    }, 1000 - (Date.now() % 1000));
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

  /* ---------------- lightbox (드래그 팔로우 · 스냅 슬라이더) ---------------- */
  var lightbox = $('#lightbox');
  var lbStage = $('#lbStage');
  var lbTrack = $('#lbTrack');
  var lbCount = $('#lbCount');
  var lbIndex = 0;
  var lastFocus = null;
  var lbDrag = { active: false, axis: null, startX: 0, startY: 0, dx: 0, moved: false, suppress: false };
  var lbLastSwipe = 0;
  function lbRecentSwipe() { return Date.now() - lbLastSwipe < 450; }

  (function buildLightboxTrack() {
    if (!lbTrack) return;
    lbTrack.textContent = '';
    GALLERY.forEach(function (item) {
      var slide = document.createElement('div');
      slide.className = 'lb-slide';
      var img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt;
      img.draggable = false;
      slide.appendChild(img);
      lbTrack.appendChild(slide);
    });
  })();

  function lbWidth() { return lbStage ? lbStage.clientWidth : 0; }

  function lbDraw(offset, animate) {
    if (!lbTrack) return;
    var w = lbWidth();
    lbTrack.style.transition = (animate && !reducedMotion)
      ? 'transform .42s cubic-bezier(.22, .61, .36, 1)'
      : 'none';
    lbTrack.style.transform = 'translate3d(' + (-(lbIndex * w) + (offset || 0)) + 'px, 0, 0)';
    if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + GALLERY.length;
  }

  function lbGoTo(next, animate) {
    lbIndex = Math.max(0, Math.min(GALLERY.length - 1, next));
    lbDraw(0, animate !== false);
    if (gallery) gallery.goTo(lbIndex);
  }

  function openLightbox(i) {
    if (!lightbox) return;
    lbIndex = i;
    lastFocus = document.activeElement;
    lightbox.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () {
      lightbox.classList.add('show');
      lbDraw(0, false);
    });
    var closeBtn = $('#lbClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('show');
    document.body.classList.remove('is-locked');
    setTimeout(function () { lightbox.hidden = true; }, 300);
    if (lastFocus && lastFocus.focus && !lightbox.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  if (lightbox && lbStage && lbTrack) {
    $('#lbClose').addEventListener('click', function () {
      if (lbDrag.suppress || lbRecentSwipe()) return;   // 스와이프가 닫기 버튼 위에서 끝나도 닫히지 않게
      closeLightbox();
    });

    lightbox.addEventListener('click', function (e) {
      if (lbDrag.suppress || lbRecentSwipe()) return;
      var t = e.target;
      var onSlide = t && t.classList && (t.classList.contains('lb-slide') || t.classList.contains('lb-track'));
      if (t === lightbox || t === lbStage || onSlide) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') lbGoTo(lbIndex - 1);
      if (e.key === 'ArrowRight') lbGoTo(lbIndex + 1);
    });

    lbStage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      lbDrag.active = true;
      lbDrag.axis = null;
      lbDrag.startX = e.clientX;
      lbDrag.startY = e.clientY;
      lbDrag.dx = 0;
      lbDrag.moved = false;
      try { lbStage.setPointerCapture(e.pointerId); } catch (err) {}
    });

    lbStage.addEventListener('pointermove', function (e) {
      if (!lbDrag.active) return;
      var dx = e.clientX - lbDrag.startX;
      var dy = e.clientY - lbDrag.startY;
      if (!lbDrag.axis) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) lbDrag.axis = 'x';
        else if (Math.abs(dy) > 6) { lbDrag.active = false; return; }
        else return;
      }
      e.preventDefault();
      lbDrag.moved = true;
      // 1장/마지막 장 바깥으로는 저항을 줘 고무줄처럼 늘어나게
      var atStart = lbIndex === 0 && dx > 0;
      var atEnd = lbIndex === GALLERY.length - 1 && dx < 0;
      lbDrag.dx = (atStart || atEnd) ? dx * 0.34 : dx;
      lbTrack.style.transition = 'none';
      lbTrack.style.transform = 'translate3d(' + (-(lbIndex * lbWidth()) + lbDrag.dx) + 'px, 0, 0)';
    });

    function endLbDrag() {
      if (!lbDrag.active) return;
      lbDrag.active = false;
      var dx = lbDrag.dx;
      var w = lbWidth();
      var threshold = Math.max(46, Math.min(96, w * 0.18));
      lbDrag.dx = 0;
      if (lbDrag.axis === 'x' && Math.abs(dx) > threshold) {
        if (dx < 0 && lbIndex < GALLERY.length - 1) { lbGoTo(lbIndex + 1); }
        else if (dx > 0 && lbIndex > 0) { lbGoTo(lbIndex - 1); }
        else { lbDraw(0, true); }
      } else {
        lbDraw(0, true);
      }
      if (lbDrag.moved) {
        lbDrag.suppress = true;
        lbLastSwipe = Date.now();
        setTimeout(function () { lbDrag.suppress = false; }, 450);
      }
      lbDrag.axis = null;
    }

    lbStage.addEventListener('pointerup', endLbDrag);
    lbStage.addEventListener('pointercancel', endLbDrag);
    lbStage.addEventListener('lostpointercapture', function () { if (lbDrag.active) endLbDrag(); });

    window.addEventListener('resize', function () { if (!lightbox.hidden) lbDraw(0, false); });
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

  /* ---------------- 연락처 모달 ---------------- */
  (function contacts() {
    var modal = $('#contactsModal');
    var openBtn = $('#contactsBtn');
    var closeBtn = $('#contactsClose');
    if (!modal || !openBtn) return;

    var cmLastFocus = null;

    function openContacts() {
      cmLastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add('is-locked');
      requestAnimationFrame(function () { modal.classList.add('show'); });
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeContacts() {
      if (modal.hidden) return;
      modal.classList.remove('show');
      document.body.classList.remove('is-locked');
      setTimeout(function () { modal.hidden = true; }, 280);
      if (cmLastFocus && cmLastFocus.focus && !modal.contains(cmLastFocus)) {
        try { cmLastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    openBtn.addEventListener('click', openContacts);
    if (closeBtn) closeBtn.addEventListener('click', closeContacts);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeContacts(); });

    // Esc 닫기 + 모달 안에서 초점 순환
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeContacts(); return; }
      if (e.key !== 'Tab') return;
      var items = $$('a[href], button:not([disabled])', modal).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      var active = document.activeElement;
      var outside = !modal.contains(active);
      if (e.shiftKey && (active === first || outside)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (active === last || outside)) {
        e.preventDefault(); first.focus();
      }
    });
  })();

  /* ---------------- 인터랙티브 지도 ----------------
     지도 제공처 설정은 여기 한 곳만 바꾸면 됩니다.
     · 기본: Leaflet + OpenStreetMap 타일 (키 없이 동작)
     · 네이버 지도 JS API는 도메인별 Client ID(ncpKeyId)가 필요합니다.
       NCP 콘솔 > Maps > Client ID를 naverKeyId에 넣고 provider를 'naver'로 바꾸면
       같은 마커·버튼·위치 복귀가 네이버 지도 위에서 그대로 동작합니다.
       (Web 서비스 URL에 https://khyot0105-crypto.github.io 등록 필요)
     · VWorld 키를 받으면 tiles.url만 VWorld 2D 타일 주소로 교체하면 됩니다. */
  var MAP = {
    provider: 'naver',               // 'leaflet' | 'naver'
    naverKeyId: 'i1zr2ij0ul',       // 네이버 클라우드 플랫폼 Maps Client ID (ncpKeyId) — 공개되어도 되는 식별자
    center: { lat: 36.989297, lng: 127.112250 },
    zoom: 17,
    naverZoom: 16,
    minZoom: 13,
    maxZoom: 19,
    label: '평택 티웨딩홀 본관 5층 투게더홀',
    tiles: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19
    }
  };

  var MAP_PIN_SVG =
    '<svg viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M17 3.2c-6.2 0-11.2 4.9-11.2 11 0 8.2 11.2 19.6 11.2 19.6S28.2 22.4 28.2 14.2c0-6.1-5-11-11.2-11Z" fill="#769C5D"/>' +
      '<circle cx="17" cy="14" r="4.1" fill="#fff"/>' +
    '</svg>';

  function mapPinHtml() {
    return '<div class="map-pin">' + MAP_PIN_SVG +
      '<span class="map-pin-label">' + MAP.label + '</span></div>';
  }

  function createLeafletMap(canvas) {
    if (typeof window.L === 'undefined') return null;
    document.documentElement.setAttribute('data-map-provider', 'leaflet');

    var map = window.L.map(canvas, {
      center: [MAP.center.lat, MAP.center.lng],
      zoom: MAP.zoom,
      minZoom: MAP.minZoom,
      maxZoom: MAP.maxZoom,
      zoomControl: false,
      scrollWheelZoom: false,
      touchZoom: true,
      tap: false,
      keyboard: true
    });

    window.L.tileLayer(MAP.tiles.url, {
      maxZoom: MAP.tiles.maxZoom,
      attribution: MAP.tiles.attribution,
      crossOrigin: true
    }).addTo(map);

    window.L.marker([MAP.center.lat, MAP.center.lng], {
      icon: window.L.divIcon({
        className: 'map-pin-wrap',
        html: mapPinHtml(),
        iconSize: [34, 44],
        iconAnchor: [17, 42]
      }),
      title: MAP.label,
      keyboard: false
    }).addTo(map);

    return {
      zoomIn: function () { map.zoomIn(); },
      zoomOut: function () { map.zoomOut(); },
      reset: function () { map.flyTo([MAP.center.lat, MAP.center.lng], MAP.zoom, { duration: 0.6 }); },
      invalidate: function () { map.invalidateSize(); },
      onInteract: function (fn) {
        map.on('dragstart zoomstart', fn);
      }
    };
  }

  function createNaverMap(canvas) {
    var naver = window.naver;
    if (!naver || !naver.maps) return null;

    var center = new naver.maps.LatLng(MAP.center.lat, MAP.center.lng);
    var map = new naver.maps.Map(canvas, {
      center: center,
      zoom: MAP.naverZoom,
      minZoom: 10,
      maxZoom: 20,
      zoomControl: false,
      scaleControl: false,
      logoControl: true,
      mapDataControl: false
    });

    var marker = new naver.maps.Marker({
      position: center,
      map: map,
      title: MAP.label,
      icon: {
        content: mapPinHtml(),
        size: new naver.maps.Size(34, 44),
        anchor: new naver.maps.Point(17, 42)
      }
    });
    document.documentElement.setAttribute('data-map-provider', 'naver');

    return {
      zoomIn: function () { map.setZoom(map.getZoom() + 1); },
      zoomOut: function () { map.setZoom(map.getZoom() - 1); },
      reset: function () { map.panTo(center); map.setZoom(MAP.naverZoom); },
      invalidate: function () { naver.maps.Event.trigger(map, 'resize'); },
      onInteract: function (fn) {
        naver.maps.Event.addListener(map, 'dragstart', fn);
        naver.maps.Event.addListener(map, 'zoom_changed', fn);
      },
      marker: marker
    };
  }

  function loadNaverSdk(done) {
    var src = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(MAP.naverKeyId);
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = function () {
      var ok = !!(window.naver && window.naver.maps);
      if (!ok) document.documentElement.setAttribute('data-naver-map', 'sdk-no-maps');
      done(ok);
    };
    s.onerror = function () {
      document.documentElement.setAttribute('data-naver-map', 'sdk-error');
      done(false);
    };
    document.head.appendChild(s);
  }

  (function interactiveMap() {
    var canvas = $('#mapCanvas');
    var wrap = $('#mapEmbed');
    if (!canvas || !wrap) return;

    var api = null;

    function ready(instance) {
      api = instance;
      if (!api) { wrap.classList.add('failed'); return; }

      var resetBtn = $('#mapReset');
      var zoomInBtn = $('#mapZoomIn');
      var zoomOutBtn = $('#mapZoomOut');
      var hint = $('#mapHint');

      if (resetBtn) resetBtn.addEventListener('click', function () { api.reset(); });
      if (zoomInBtn) zoomInBtn.addEventListener('click', function () { api.zoomIn(); });
      if (zoomOutBtn) zoomOutBtn.addEventListener('click', function () { api.zoomOut(); });

      if (hint) {
        var hideHint = function () { hint.classList.add('gone'); };
        api.onInteract(hideHint);
        setTimeout(hideHint, 6000);
      }

      // 표지 등 레이아웃 변화 후 지도 크기 재계산
      setTimeout(function () { api.invalidate(); }, 500);
      window.addEventListener('resize', function () { api.invalidate(); });
      window.addEventListener('orientationchange', function () { setTimeout(function () { api.invalidate(); }, 300); });
      if ('IntersectionObserver' in window) {
        var mo = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { api.invalidate(); mo.disconnect(); }
          });
        }, { threshold: 0.15 });
        mo.observe(wrap);
      }
    }

    function naverOrFallback() {
      var inst = null;
      if (window.naver && window.naver.maps) {
        try { inst = createNaverMap(canvas); }
        catch (e) {
          document.documentElement.setAttribute('data-naver-map', 'init-error');
          inst = null;
        }
      }
      ready(inst || createLeafletMap(canvas));
    }

    if (MAP.provider === 'naver' && MAP.naverKeyId) {
      if (window.naver && window.naver.maps) {
        naverOrFallback();
      } else {
        loadNaverSdk(function () { naverOrFallback(); });
      }
      return;
    }

    ready(createLeafletMap(canvas));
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
        text: '2027년 3월 27일 토요일 오후 4시 30분 · 평택 티웨딩홀 본관 5층 투게더홀',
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
  var revealTargets = $$('.sec-head, .verse, .parents, .invite-contact, .date-line, .date-venue, .calendar, .dday, .cal-actions, .gallery-viewport, .gallery-count, .place-info, .map-embed, .map-buttons, .roughmap-row, .directions, .gift-msg, .acc, .wreath-box, .share-btn');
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
