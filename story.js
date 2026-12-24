/**
 * 《为你留的最后一圈》— V3 电影级丝滑剪辑版交互网页引擎
 * Fixed State Machine:
 * START -> M00 -> C01 -> C02 -> C03 -> C04 -> W01 -> C05 -> C06 -> W02
 *       -> C07 -> C08 -> C09 -> C10 -> W03 -> C11 -> C12 -> W04
 *       -> C13 -> C14 -> C15 -> C16 -> END
 */
(() => {
  const $ = (id) => document.getElementById(id);

  const stage = $('stage');
  const layerA = $('layerA');
  const layerB = $('layerB');
  const imgA = $('imgA');
  const imgB = $('imgB');
  const vidA = $('vidA');
  const vidB = $('vidB');
  const vignette = $('vignette');
  const flashLayer = $('flashLayer');
  const fxCanvas = $('fxCanvas');
  const ctx = fxCanvas.getContext('2d');

  const subtitleWrap = $('subtitleWrap');
  const subtitleText = $('subtitleText');
  const loadingPill = $('loadingPill');
  const loadingText = $('loadingText');
  const btnRetryPlay = $('btnRetryPlay');

  const screenStart = $('screenStart');
  const screenEnd = $('screenEnd');
  const btnStart = $('btnStart');
  const btnMute = $('btnMute');

  const uiW01 = $('uiW01');
  const uiW02 = $('uiW02');
  const uiW03 = $('uiW03');
  const uiW04 = $('uiW04');

  const w01WandHotspot = $('w01WandHotspot');
  const w02ProgressFill = $('w02ProgressFill');
  const w02FallbackBtn = $('w02FallbackBtn');
  const w03Count = $('w03Count');
  const w03FallbackBtn = $('w03FallbackBtn');
  const w04WishPanel = $('w04WishPanel');
  const w04BlowPanel = $('w04BlowPanel');
  const btnWishReady = $('btnWishReady');
  const w04BlowPrompt = $('w04BlowPrompt');
  const breathFill = $('breathFill');
  const w04CandleTouch = $('w04CandleTouch');

  const debugBar = $('debugBar');
  const debugStateLabel = $('debugStateLabel');
  const debugShotLabel = $('debugShotLabel');
  const debugReplay = $('debugReplay');

  const isDebug = new URLSearchParams(window.location.search).get('debug') === '1';
  if (isDebug) debugBar.classList.remove('hidden');

  const V = '?v=2'; // Cache-bust freshly re-edited smooth segments & extracted end frames

  /* ---- Local Assets ---- */
  const STILLS = {
    P02: 'assets/photos/P02.jpeg',
    P01: 'assets/photos/P01.jpg',
    C01A_S: 'assets/stills/C01A_S.png',
    W01: 'assets/stills/W01.png',
    W02: 'assets/stills/W02.jpg' + V,
    W03: 'assets/stills/W03.jpg' + V,
    W04: 'assets/stills/W04.jpg' + V,
    END: 'assets/stills/END.jpg' + V,
  };

  // Calibrated 3 candle flames on C12B_E (W04.jpg)
  const W04_CANDLES = [
    { x: 0.313, y: 0.432, color: '#ff8a73' },
    { x: 0.500, y: 0.388, color: '#ffe194' },
    { x: 0.682, y: 0.368, color: '#fff8e2' },
  ];

  /* ---- Re-edited 16 Smooth Cross-Dissolve Video Segments ---- */
  const VIDEO_SEGMENTS = {
    C01: {
      src: 'assets/videos/C01.mp4' + V,
      mood: 'memory',
      next: 'C02',
      preload: 'C02',
      earlyCrossfade: 0.48,
      label: 'C01A 烟花散场，星光留下 (5.7s)',
      cues: [
        { t: 0.2, sfx: () => window.fairyAudio.sfxStarChime(84, 0.16) },
        { t: 0.55, sub: '后来，烟花散了。可有一颗星星，悄悄留了下来。' },
        { t: 5.0, sub: '' },
      ],
    },
    C02: {
      src: 'assets/videos/C02.mp4' + V,
      mood: 'memory',
      next: 'C03',
      preload: 'C03',
      earlyCrossfade: 0.48,
      softBloomOut: true,
      label: 'C02A–B 星星化为魔法棒 (6.25s)',
      cues: [
        { t: 0.35, sub: '它等了很久，终于在今天找到了你。' },
        { t: 3.6, sub: '', sfx: () => window.fairyAudio.sfxSparkleGliss([77, 81, 84, 89], 0.08) },
      ],
    },
    C03: {
      src: 'assets/videos/C03.mp4' + V,
      mood: 'nightwalk',
      next: 'C04',
      preload: 'C04',
      earlyCrossfade: 0.48,
      label: 'C03A–B 微光穿过夜路 (7.2s)',
      cues: [
        { t: 0.5, sub: '这一年，你一定也走过不少漫长的路。' },
        { t: 4.5, sub: '有时候，连做个梦都要等有空。' },
        { t: 6.7, sub: '' },
      ],
    },
    C04: {
      src: 'assets/videos/C04.mp4' + V,
      mood: 'nightwalk',
      next: 'W01',
      preload: 'C05',
      smoothFadeToStill: true, // Smoothly dissolves F04C close-up into W01 wide A03!
      label: 'C04A–C 湖畔沉睡的木马 (8.35s)',
      cues: [
        { t: 0.45, sub: '可湖畔有一座木马，今晚还没有打烊。' },
        { t: 3.6, sub: '', sfx: () => window.fairyAudio.setDuck(0.68) },
        { t: 5.7, sub: '最后一圈，留给一位特别的女孩。', sfx: () => window.fairyAudio.setDuck(1.0) },
        { t: 7.9, sub: '' },
      ],
    },
    C05: {
      src: 'assets/videos/C05.mp4' + V,
      mood: 'awake',
      next: 'C06',
      preload: 'C06',
      earlyCrossfade: 0.42,
      label: 'C05A–B 挥棒释放魔法，木马点亮 (5.15s)',
      cues: [
        { t: 0.25, sfx: () => window.fairyAudio.sfxStarChime(86, 0.2) },
        { t: 1.5, sfx: () => window.fairyAudio.sfxBulbCascade() },
      ],
    },
    C06: {
      src: 'assets/videos/C06.mp4' + V,
      mood: 'awake',
      next: 'W02',
      preload: 'C07',
      holdLastFrame: true,
      label: 'C06A–B 三匹小马依次醒来 (5.1s)',
      cues: [
        { t: 0.35, sfx: () => window.fairyAudio.sfxPonyWake(0) },
        { t: 1.1, sfx: () => window.fairyAudio.sfxPonyWake(1) },
        { t: 1.85, sfx: () => window.fairyAudio.sfxPonyWake(2) },
        { t: 2.75, sub: '原来，它们一直在等你。' },
        { t: 4.8, sub: '' },
      ],
    },
    C07: {
      src: 'assets/videos/C07.mp4' + V,
      mood: 'waltz',
      next: 'C08',
      preload: 'C08',
      earlyCrossfade: 0.42,
      label: 'C07A–B 为她留的那一圈 (8.05s)',
      cues: [
        { t: 0.65, sub: '游乐园会打烊，烟花会散场。但这一圈，是专门为你留的。' },
        { t: 5.6, sub: '', sfx: () => window.fairyAudio.sfxSparkleGliss([77, 81, 84, 86], 0.08) },
      ],
    },
    C08: {
      src: 'assets/videos/C08.mp4' + V,
      mood: 'waltz',
      next: 'C09',
      preload: 'C09',
      earlyCrossfade: 0.48,
      label: 'C08A–C 木马圆舞曲礼服揭晓 (10.2s)',
      cues: [
        { t: 0.25, sfx: () => window.fairyAudio.sfxSparkleGliss([72, 77, 81, 84], 0.085) },
        { t: 2.35, sfx: () => window.fairyAudio.sfxTransformSwell() },
        { t: 6.2, sub: '你唤醒了童话。童话，也为你准备了一点魔法。' },
        { t: 9.7, sub: '' },
      ],
    },
    C09: {
      src: 'assets/videos/C09.mp4' + V,
      mood: 'playful',
      next: 'C10',
      preload: 'C10',
      earlyCrossfade: 0.52, // Smoothly blends the slight camera shift between F09B and F10A!
      label: 'C09A–B 三匹小马来到身边 (6.2s)',
      cues: [
        { t: 0.55, sfx: () => window.fairyAudio.sfxSparkleGliss([74, 79, 81], 0.08) },
      ],
    },
    C10: {
      src: 'assets/videos/C10.mp4' + V,
      mood: 'playful',
      next: 'W03',
      preload: 'C11',
      holdLastFrame: true,
      label: 'C10A 三位魔法伙伴陪她嬉戏 (4.85s)',
      cues: [
        { t: 0.45, sub: '今天的童话，多了三位小小的伙伴。' },
        { t: 4.5, sub: '' },
      ],
    },
    C11: {
      src: 'assets/videos/C11.mp4' + V,
      mood: 'wish',
      next: 'C12',
      preload: 'C12',
      earlyCrossfade: 0.48,
      softBloomOut: true, // Warm golden glow transition from 3 starlight streams into 3 cake candles!
      label: 'C11A 三匹小马化作生日星光 (4.4s)',
      cues: [
        { t: 0.4, sub: '原来，它们还藏着一个生日秘密。' },
        { t: 2.0, sfx: () => window.fairyAudio.sfxSparkleGliss([74, 77, 81, 84], 0.11) },
        { t: 3.9, sub: '' },
      ],
    },
    C12: {
      src: 'assets/videos/C12.mp4' + V,
      mood: 'wish',
      next: 'W04',
      preload: 'C13',
      holdLastFrame: true,
      label: 'C12A–B 三烛成形，闭眼许愿 (7.1s)',
      cues: [
        { t: 0.9, sfx: () => window.fairyAudio.sfxStarChime(81, 0.16) },
        { t: 3.55, sub: '今晚，把愿望交给星光。', pos: 'top' },
        { t: 6.7, sub: '' },
      ],
    },
    C13: {
      src: 'assets/videos/C13.mp4' + V,
      mood: 'hush',
      next: 'C14',
      preload: 'C14',
      earlyCrossfade: 0.45,
      softBloomOut: true,
      label: 'C13A–B 吹灭蜡烛，愿望升空 (4.65s)',
      cues: [
        { t: 0.05, sfx: () => window.fairyAudio.sfxCandleExtinguish() },
        { t: 2.55, sfx: () => { window.fairyAudio.setMood('climax'); window.fairyAudio.sfxSparkleGliss([77, 81, 84, 89], 0.09); } },
      ],
    },
    C14: {
      src: 'assets/videos/C14.mp4' + V,
      mood: 'climax',
      next: 'C15',
      preload: 'C15',
      earlyCrossfade: 0.48,
      label: 'C14A 星光重组为三匹星马 (5.35s)',
      cues: [
        { t: 2.0, sfx: () => window.fairyAudio.sfxSparkleGliss([81, 84, 89, 93], 0.09) },
      ],
    },
    C15: {
      src: 'assets/videos/C15.mp4' + V,
      mood: 'climax',
      next: 'C16',
      preload: 'C16',
      earlyCrossfade: 0.48,
      label: 'C15A–B 星光与烟花齐放高潮 (8.2s)',
      cues: [
        { t: 2.8, sub: '愿你往后的每一年，都有星星为你亮起。', sfx: () => window.fairyAudio.sfxFireworkBloom() },
        { t: 5.0, sfx: () => window.fairyAudio.sfxFireworkBloom() },
        { t: 7.7, sub: '' },
      ],
    },
    C16: {
      src: 'assets/videos/C16.mp4' + V,
      mood: 'ending',
      next: 'END',
      preload: null,
      holdLastFrame: true,
      label: 'C16A 星光渐远，安静星空 (5.9s)',
      cues: [],
    },
  };

  /* ---- Runtime State ---- */
  let activeStillLayer = 'A';
  let activeVidEl = vidA;
  let standbyVidEl = vidB;
  let preloadedKey = null;

  let currentState = 'START';
  let runToken = 0;
  let transitionLocked = false;
  let loadingTimer = null;

  // FX state
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stageW = 360;
  let stageH = 640;
  let fxMode = 'ambient';
  let fxTime = 0;
  let particles = [];
  let w01Trail = [];
  let w01Progress = 0;
  let w02Progress = 0;
  let carouselSpinAngle = 0;
  let carouselSpinVelocity = 0.01;
  let w03Touched = new Set();
  let flameWind = 0;
  let micStream = null;
  let micRaf = null;
  let breathHoldInterval = null;

  /* ---- Helpers ---- */
  function preloadStills() {
    Object.values(STILLS).forEach((src) => {
      const im = new Image();
      im.src = src;
    });
  }

  function triggerSoftBloom(ms = 420) {
    flashLayer.classList.add('bloom');
    setTimeout(() => flashLayer.classList.remove('bloom'), ms);
  }

  function preloadVideo(segKey) {
    if (!segKey || !VIDEO_SEGMENTS[segKey]) return;
    if (preloadedKey === segKey) return;
    const url = VIDEO_SEGMENTS[segKey].src;
    standbyVidEl.pause();
    standbyVidEl.src = url;
    standbyVidEl.load();
    preloadedKey = segKey;
  }

  function hideAllVideos(smooth = false) {
    [vidA, vidB].forEach((v) => {
      v.onended = null;
      v.ontimeupdate = null;
      v.onerror = null;
      if (smooth) {
        v.classList.add('slow-fade');
        v.classList.remove('visible', 'prev-hold');
        setTimeout(() => {
          v.pause();
          v.classList.remove('slow-fade');
        }, 880);
      } else {
        v.pause();
        v.classList.remove('visible', 'prev-hold', 'slow-fade');
      }
    });
  }

  function showLoadingHint(showRetry = false) {
    loadingPill.classList.remove('hidden');
    loadingText.textContent = showRetry ? '画面等待继续' : '正在点亮下一段星光…';
    btnRetryPlay.classList.toggle('hidden', !showRetry);
  }

  function hideLoadingHint() {
    clearTimeout(loadingTimer);
    loadingPill.classList.add('hidden');
    btnRetryPlay.classList.add('hidden');
  }

  /* ---- Dual-Buffer Seamless Video Player with Pre-Triggered Crossfade ---- */
  async function playVideoSegment(segKey, token) {
    const seg = VIDEO_SEGMENTS[segKey];
    if (!seg) return;

    updateDebug(segKey, seg.label);
    window.fairyAudio.setMood(seg.mood);
    fxMode = 'video_subtle';

    let nextVid;
    let prevVid;
    if (preloadedKey === segKey && standbyVidEl.getAttribute('src') === seg.src) {
      nextVid = standbyVidEl;
      prevVid = activeVidEl;
    } else {
      nextVid = standbyVidEl;
      prevVid = activeVidEl;
      nextVid.pause();
      nextVid.src = seg.src;
      nextVid.load();
    }

    activeVidEl = nextVid;
    standbyVidEl = prevVid;
    preloadedKey = null;

    // Keep previous video alive underneath so CSS crossfade blends two moving frames!
    prevVid.onended = null;
    prevVid.ontimeupdate = null;
    prevVid.classList.remove('visible', 'slow-fade');
    if (prevVid.readyState >= 2) {
      prevVid.classList.add('prev-hold');
    }

    try {
      nextVid.currentTime = 0;
    } catch (_e) { /* ok */ }

    const firedCues = new Set();
    let earlyAdvanced = false;

    nextVid.ontimeupdate = () => {
      if (token !== runToken) return;
      const t = nextVid.currentTime;
      seg.cues.forEach((cue, idx) => {
        if (!firedCues.has(idx) && t >= cue.t) {
          firedCues.add(idx);
          if (typeof cue.sub === 'string') setSubtitle(cue.sub, cue.pos || 'bottom');
          if (typeof cue.sfx === 'function') cue.sfx();
        }
      });

      // Pre-trigger crossfade before current clip finishes (zero pause, zero hard cut!)
      if (!earlyAdvanced && seg.earlyCrossfade && nextVid.duration > 1.5) {
        const remaining = nextVid.duration - t;
        if (remaining <= seg.earlyCrossfade) {
          earlyAdvanced = true;
          if (seg.softBloomOut) triggerSoftBloom(420);
          goToState(seg.next);
        }
      }
    };

    nextVid.onended = () => {
      if (token !== runToken || earlyAdvanced) return;
      earlyAdvanced = true;
      hideLoadingHint();
      goToState(seg.next, {
        keepVideoFrame: Boolean(seg.holdLastFrame),
        smoothFadeFromVideo: Boolean(seg.smoothFadeToStill),
      });
    };

    nextVid.onerror = () => {
      if (token !== runToken) return;
      showLoadingHint(true);
      btnRetryPlay.onclick = () => {
        hideLoadingHint();
        nextVid.load();
        nextVid.play().catch(() => showLoadingHint(true));
      };
    };

    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      if (token === runToken && nextVid.paused) showLoadingHint(false);
    }, 2200);

    try {
      await nextVid.play();
      if (token !== runToken) {
        nextVid.pause();
        return;
      }
      hideLoadingHint();
      nextVid.classList.remove('prev-hold', 'slow-fade');
      nextVid.classList.add('visible');

      // After smooth crossfade completes (520ms), pause old video & preload the upcoming segment
      setTimeout(() => {
        if (token !== runToken) return;
        prevVid.pause();
        prevVid.classList.remove('prev-hold', 'visible');
        if (seg.preload) preloadVideo(seg.preload);
      }, 540);
    } catch (_err) {
      if (token !== runToken) return;
      showLoadingHint(true);
      btnRetryPlay.onclick = async () => {
        hideLoadingHint();
        try {
          await nextVid.play();
          nextVid.classList.add('visible');
          setTimeout(() => {
            prevVid.pause();
            prevVid.classList.remove('prev-hold', 'visible');
            if (seg.preload) preloadVideo(seg.preload);
          }, 520);
        } catch (_e2) {
          showLoadingHint(true);
        }
      };
    }
  }

  /* ---- Still Crossfade ---- */
  function showStill(src, opts = {}) {
    const {
      fromScale = 1.0,
      toScale = 1.0,
      origin = '50% 50%',
      duration = 4000,
      fadeMs = 900,
      filter = 'none',
    } = opts;

    const incomingLayer = activeStillLayer === 'A' ? layerB : layerA;
    const outgoingLayer = activeStillLayer === 'A' ? layerA : layerB;
    const incomingImg = activeStillLayer === 'A' ? imgB : imgA;
    activeStillLayer = activeStillLayer === 'A' ? 'B' : 'A';

    incomingImg.src = src;
    incomingImg.style.transition = 'none';
    incomingImg.style.transformOrigin = origin;
    incomingImg.style.filter = filter;
    incomingImg.style.transform = `scale(${fromScale})`;

    incomingLayer.style.transition = `opacity ${fadeMs}ms ease-in-out`;
    outgoingLayer.style.transition = `opacity ${fadeMs}ms ease-in-out`;
    void incomingImg.offsetWidth;

    incomingLayer.classList.add('visible');
    outgoingLayer.classList.remove('visible');

    requestAnimationFrame(() => {
      incomingImg.style.transition = `transform ${duration}ms cubic-bezier(0.25, 0.1, 0.25, 1), filter ${fadeMs}ms ease`;
      incomingImg.style.transform = `scale(${toScale})`;
    });
  }

  function setSubtitle(text, pos = 'bottom') {
    subtitleWrap.classList.toggle('pos-top', pos === 'top');
    if (!text) {
      subtitleText.classList.remove('show');
      return;
    }
    subtitleText.textContent = text;
    requestAnimationFrame(() => subtitleText.classList.add('show'));
  }

  function hideAllInteractUI() {
    [uiW01, uiW02, uiW03, uiW04].forEach((el) => el.classList.remove('active'));
    screenEnd.classList.remove('active');
    vignette.classList.remove('end-dim');
    hideLoadingHint();
    stopMicrophone();
    clearInterval(breathHoldInterval);
  }

  function sleep(ms, token) {
    return new Promise((resolve) => {
      setTimeout(() => resolve(token === runToken), ms);
    });
  }

  function updateDebug(state, shot = '—') {
    currentState = state;
    if (isDebug) {
      debugStateLabel.textContent = state;
      debugShotLabel.textContent = shot;
    }
  }

  /* ---- Canvas Resize & Particle Helpers ---- */
  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    stageW = rect.width;
    stageH = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(stageW * dpr);
    fxCanvas.height = Math.round(stageH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);

  function spawnStardust(x, y, count = 12, color = '#ffe8a3', speed = 1.4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.9) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 0.35,
        r: 1.2 + Math.random() * 2.5,
        alpha: 0.95,
        decay: 0.013 + Math.random() * 0.018,
        color,
      });
    }
  }

  function drawEightPointStar(x, y, outerR, innerR, alpha, color = '#fff2be') {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR * 2.2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, 'rgba(255, 224, 140, 0.42)');
    grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? (i % 4 === 0 ? outerR : outerR * 0.68) : innerR;
      const a = (i * Math.PI) / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const ambientStars = Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() * 1.6,
    vy: -0.00016 - Math.random() * 0.00024,
    phase: Math.random() * Math.PI * 2,
    gold: Math.random() > 0.35,
  }));

  function renderFX(now) {
    fxTime = now * 0.001;
    ctx.clearRect(0, 0, stageW, stageH);

    const ambientLevel = fxMode === 'video_subtle' ? 0.14 : (fxMode === 'end' ? 0.42 : 0.72);
    for (const s of ambientStars) {
      s.y += s.vy;
      if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
      const pulse = 0.45 + 0.55 * Math.sin(fxTime * 2.1 + s.phase);
      ctx.save();
      ctx.globalAlpha = pulse * ambientLevel * 0.68;
      ctx.fillStyle = s.gold ? '#ffe8a8' : '#e6d8ff';
      ctx.beginPath();
      ctx.arc(s.x * stageW, s.y * stageH, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (fxMode === 'w01_wait') {
      const pulse = 0.68 + 0.32 * Math.sin(fxTime * 3.4);
      drawEightPointStar(stageW * 0.268, stageH * 0.692, 9 * pulse, 2, 0.85);
      if (w01Trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < w01Trail.length; i++) {
          const p0 = w01Trail[i - 1];
          const p1 = w01Trail[i];
          const a = Math.max(0, 1 - (now - p1.t) / 900);
          if (a <= 0) continue;
          ctx.strokeStyle = `rgba(255, 232, 152, ${a * 0.9})`;
          ctx.lineWidth = 4.5 * a;
          ctx.shadowColor = '#ffd87a';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (fxMode === 'w02_wait') {
      carouselSpinAngle += carouselSpinVelocity;
      const cx = stageW * 0.62;
      const cy = stageH * 0.54;
      const rx = stageW * 0.34;
      const ry = stageH * 0.065;
      const ringAlpha = Math.max(0.22, w02Progress * 0.88);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 138, ${ringAlpha * 0.65})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2 * Math.max(0.18, w02Progress));
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = carouselSpinAngle + (i * Math.PI * 2) / 4;
        const ox = cx + Math.cos(a) * rx;
        const oy = cy + Math.sin(a) * ry;
        const depth = 0.6 + 0.4 * Math.sin(a);
        drawEightPointStar(ox, oy, 6.5 * depth, 1.6, ringAlpha * depth);
      }
      ctx.restore();
    }

    if (fxMode === 'w04_wait') {
      W04_CANDLES.forEach((c, idx) => {
        const fx = c.x * stageW;
        const fy = c.y * stageH;
        const sway = Math.sin(fxTime * 11 + idx * 1.9) * (1.8 + flameWind * 6.5) + flameWind * 15;
        const r = 24 + Math.sin(fxTime * 14 + idx) * 2.5;
        ctx.save();
        const halo = ctx.createRadialGradient(fx + sway * 0.5, fy, 1, fx + sway * 0.5, fy, r);
        halo.addColorStop(0, `rgba(255, 240, 178, ${0.42 + flameWind * 0.2})`);
        halo.addColorStop(1, 'rgba(255, 195, 90, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(fx + sway * 0.5, fy, r, 0, Math.PI * 2);
        ctx.fill();
        if (flameWind > 0.12) {
          ctx.fillStyle = `rgba(255, 248, 214, ${Math.min(0.85, flameWind * 0.9)})`;
          ctx.beginPath();
          ctx.moveTo(fx, fy + 8);
          ctx.quadraticCurveTo(fx - 5, fy - 4, fx + sway, fy - 18);
          ctx.quadraticCurveTo(fx + 6 + sway * 0.3, fy - 4, fx, fy + 8);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(renderFX);
  }

  /* =========================================================================
   *  FIXED V3 STATE MACHINE
   * ========================================================================= */
  async function goToState(state, opts = {}) {
    runToken += 1;
    const token = runToken;
    transitionLocked = false;
    hideAllInteractUI();
    setSubtitle('');

    if (VIDEO_SEGMENTS[state]) {
      await playVideoSegment(state, token);
      return;
    }

    switch (state) {
      case 'M00': await runM00(token); break;
      case 'W01': enterW01(opts); break;
      case 'W02': enterW02(opts); break;
      case 'W03': enterW03(opts); break;
      case 'W04': enterW04(opts); break;
      case 'END': runEND(token, opts); break;
      default: break;
    }
  }

  /* M00: Real Memories -> smooth fade into C01 */
  async function runM00(token) {
    hideAllVideos(false);
    window.fairyAudio.setMood('memory');
    fxMode = 'ambient';
    preloadVideo('C01');

    updateDebug('M00', 'P02 真实旋转木马回忆');
    showStill(STILLS.P02, { fromScale: 1.0, toScale: 1.07, duration: 3300, fadeMs: 1100 });
    if (!(await sleep(3000, token))) return;

    updateDebug('M00', 'P01 真实烟花回忆');
    showStill(STILLS.P01, { fromScale: 1.02, toScale: 1.09, duration: 4200, fadeMs: 1200 });
    setSubtitle('还记得，去年那一晚的烟花吗？');
    window.fairyAudio.sfxStarChime(84, 0.16);
    if (!(await sleep(4000, token))) return;

    setSubtitle('');
    goToState('C01');
  }

  /* W01: Smooth 850ms dissolve from C04C close-up into A03 lakeside carousel */
  function enterW01(opts = {}) {
    window.fairyAudio.setMood('awake');
    fxMode = 'w01_wait';
    w01Trail = [];
    w01Progress = 0;
    preloadVideo('C05');
    updateDebug('W01', '互动一：划过星光唤醒木马');

    showStill(STILLS.W01, { fromScale: 1.0, toScale: 1.0, duration: 200, fadeMs: 250 });
    hideAllVideos(Boolean(opts.smoothFadeFromVideo));
    uiW01.classList.add('active');
  }

  function completeW01() {
    if (currentState !== 'W01' || transitionLocked) return;
    transitionLocked = true;
    window.fairyAudio.sfxSparkleGliss([77, 81, 84, 86, 89], 0.055);
    spawnStardust(stageW * 0.56, stageH * 0.24, 28, '#ffe69e', 2.4);
    goToState('C05');
  }

  /* W02: Exact C06 end frame (0-pixel jump!) */
  function enterW02(opts = {}) {
    window.fairyAudio.setMood('waltz');
    fxMode = 'w02_wait';
    carouselSpinVelocity = 0.01;
    w02Progress = 0;
    w02ProgressFill.style.width = '0%';
    w02FallbackBtn.classList.add('hidden');
    preloadVideo('C07');
    updateDebug('W02', '互动二：滑动转动旋转木马');

    showStill(STILLS.W02, { fromScale: 1.0, toScale: 1.0, duration: 150, fadeMs: 250 });
    if (!opts.keepVideoFrame) hideAllVideos(false);
    uiW02.classList.add('active');

    const token = runToken;
    setTimeout(() => {
      if (token === runToken && currentState === 'W02') {
        w02FallbackBtn.classList.remove('hidden');
      }
    }, 5500);
  }

  function advanceW02(delta) {
    if (currentState !== 'W02' || transitionLocked) return;
    w02Progress = Math.min(1, w02Progress + delta);
    w02ProgressFill.style.width = `${Math.round(w02Progress * 100)}%`;
    carouselSpinVelocity = 0.02 + w02Progress * 0.08;
    if (Math.random() < 0.38) {
      spawnStardust(stageW * (0.38 + Math.random() * 0.48), stageH * (0.36 + Math.random() * 0.2), 2, '#ffe59c', 1.4);
    }
    if (w02Progress >= 1) {
      transitionLocked = true;
      window.fairyAudio.sfxSparkleGliss([72, 77, 81, 84, 89], 0.065);
      goToState('C07');
    }
  }

  /* W03: Exact C10 end frame (0-pixel jump!) */
  function enterW03(opts = {}) {
    window.fairyAudio.setMood('playful');
    fxMode = 'ambient';
    w03Touched = new Set();
    w03Count.textContent = '0';
    w03FallbackBtn.classList.add('hidden');
    uiW03.querySelectorAll('.pony-hotspot').forEach((btn) => {
      btn.classList.remove('touched', 'hint-glow');
    });
    preloadVideo('C11');
    updateDebug('W03', '互动三：轻碰三匹小马');

    showStill(STILLS.W03, { fromScale: 1.0, toScale: 1.0, duration: 150, fadeMs: 250 });
    if (!opts.keepVideoFrame) hideAllVideos(false);
    uiW03.classList.add('active');

    const token = runToken;
    setTimeout(() => {
      if (token === runToken && currentState === 'W03') {
        uiW03.querySelectorAll('.pony-hotspot:not(.touched)').forEach((b) => b.classList.add('hint-glow'));
        w03FallbackBtn.classList.remove('hidden');
      }
    }, 7500);
  }

  function touchPony(color, btn) {
    if (currentState !== 'W03' || transitionLocked) return;
    const rect = btn.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2 - sRect.left;
    const cy = rect.top + rect.height / 2 - sRect.top;
    const colorMap = { red: '#ff8a73', black: '#ffd984', white: '#fff9e6' };

    window.fairyAudio.sfxPonyTap(color);
    spawnStardust(cx, cy, 24, colorMap[color] || '#ffe8a3', 2.2);

    if (!w03Touched.has(color)) {
      w03Touched.add(color);
      btn.classList.add('touched');
      w03Count.textContent = String(w03Touched.size);
    }

    if (w03Touched.size >= 3) {
      transitionLocked = true;
      setTimeout(() => goToState('C11'), 580);
    }
  }

  /* W04: Exact C12 end frame (0-pixel jump!) */
  function enterW04(opts = {}) {
    window.fairyAudio.setMood('wish');
    fxMode = 'w04_wait';
    flameWind = 0;
    breathFill.style.width = '0%';
    w04WishPanel.classList.remove('hidden');
    w04BlowPanel.classList.add('hidden');
    w04CandleTouch.classList.add('hidden');
    preloadVideo('C13');
    updateDebug('W04', '互动四：闭眼许愿、吹灭蜡烛');

    showStill(STILLS.W04, { fromScale: 1.0, toScale: 1.0, duration: 150, fadeMs: 250 });
    if (!opts.keepVideoFrame) hideAllVideos(false);
    uiW04.classList.add('active');
  }

  async function startCandleBlowListening() {
    if (currentState !== 'W04') return;
    w04WishPanel.classList.add('hidden');
    w04BlowPanel.classList.remove('hidden');
    window.fairyAudio.setDuck(0.22);

    const token = runToken;
    // Gently show touch fallback after 4s without interrupting real mic listening
    setTimeout(() => {
      if (token === runToken && currentState === 'W04' && !transitionLocked) {
        w04CandleTouch.classList.remove('hidden');
      }
    }, 4000);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showTouchCandleFallback('当前环境不支持麦克风，轻按烛光帮它熄灭。');
      return;
    }

    try {
      w04BlowPrompt.textContent = '正在准备麦克风，请允许访问…';
      // Guard against embedded webviews where getUserMedia silently hangs without resolving/rejecting
      const micPromise = navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('MIC_TIMEOUT')), 4000)
      );
      micStream = await Promise.race([micPromise, timeoutPromise]);
      if (token !== runToken || currentState !== 'W04') {
        stopMicrophone();
        return;
      }

      const audioCtx = window.fairyAudio.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const src = audioCtx.createMediaStreamSource(micStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.45;
      src.connect(analyser);

      const freqBins = new Uint8Array(analyser.frequencyBinCount);
      const timeBins = new Uint8Array(analyser.fftSize);
      const startTs = performance.now();
      let baseline = 0;
      let calibSamples = 0;
      let blowEnergy = 0;

      w04BlowPrompt.textContent = '正在适应环境音…';

      const tickMic = () => {
        if (token !== runToken || currentState !== 'W04' || transitionLocked) {
          stopMicrophone();
          return;
        }
        analyser.getByteFrequencyData(freqBins);
        analyser.getByteTimeDomainData(timeBins);

        // 1. Time-domain RMS (captures close-range mic wind pressure spikes on iPhone & Mac)
        let sumSq = 0;
        for (let i = 0; i < timeBins.length; i++) {
          const v = (timeBins[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / timeBins.length) * 180;

        // 2. Low-frequency wind rumble (bins 1..14) + airy breath hiss (bins 24..96)
        let lowWind = 0;
        for (let i = 1; i <= 14; i++) lowWind += freqBins[i];
        lowWind /= 14;

        let airHiss = 0;
        for (let i = 24; i <= 96; i++) airHiss += freqBins[i];
        airHiss /= 73;

        // Combined breath signal works well for both soft distant puffs and close mic blowing
        const signal = rms * 0.55 + lowWind * 0.3 + airHiss * 0.35;

        const elapsed = performance.now() - startTs;
        if (elapsed < 600) {
          baseline = (baseline * calibSamples + signal) / (calibSamples + 1);
          calibSamples += 1;
        } else {
          if (w04BlowPrompt.textContent === '正在适应环境音…') {
            w04BlowPrompt.textContent = '对着屏幕轻轻吹一口气，吹灭三支蜡烛。';
          }
          // Adaptive room-calibrated threshold (gentle enough for MacBook & iPhone at normal distance)
          const lift = Math.max(4.5, baseline * 0.55);
          const excess = Math.max(0, signal - (baseline + lift));

          if (excess > 0) {
            flameWind = Math.min(1, 0.32 + excess / 16);
            // ~0.6–0.9s of steady gentle blowing completes the wish
            blowEnergy = Math.min(1, blowEnergy + 0.026 + excess * 0.0042);
            if (Math.random() < 0.35) {
              const c = W04_CANDLES[Math.floor(Math.random() * 3)];
              spawnStardust(c.x * stageW + 8, c.y * stageH, 1, '#fff0b8', 1.3);
            }
          } else {
            flameWind = Math.max(0, flameWind - 0.07);
            // Sticky progress: decays very slowly so 1–2 gentle puffs easily succeed
            blowEnergy = Math.max(0, blowEnergy - 0.0025);
          }

          breathFill.style.width = `${Math.round(Math.min(100, blowEnergy * 100))}%`;

          if (blowEnergy >= 1) {
            completeW04();
            return;
          }
        }
        micRaf = requestAnimationFrame(tickMic);
      };
      micRaf = requestAnimationFrame(tickMic);
    } catch (_err) {
      showTouchCandleFallback('未开启麦克风，轻按烛光帮它熄灭。');
    }
  }

  function showTouchCandleFallback(msg = '轻按烛光，帮它熄灭。') {
    w04BlowPrompt.textContent = msg;
    w04CandleTouch.classList.remove('hidden');
  }

  function stopMicrophone() {
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    window.fairyAudio.setDuck(1.0);
  }

  function completeW04() {
    if (currentState !== 'W04' || transitionLocked) return;
    transitionLocked = true;
    stopMicrophone();
    goToState('C13');
  }

  /* END: Quiet starry sky of C16A_E & pure warm birthday blessing */
  function runEND(token, opts = {}) {
    window.fairyAudio.setMood('ending');
    fxMode = 'end';
    updateDebug('END', '生日快乐');
    showStill(STILLS.END, { fromScale: 1.0, toScale: 1.0, duration: 300, fadeMs: 500 });
    if (!opts.keepVideoFrame) hideAllVideos(false);
    vignette.classList.add('end-dim');
    screenEnd.classList.add('active');

    const lines = screenEnd.querySelectorAll('.end-line');
    lines.forEach((line) => {
      line.classList.remove('show');
      const delay = Number(line.dataset.delay || 1000);
      setTimeout(() => {
        if (token === runToken && currentState === 'END') {
          line.classList.add('show');
          if (line.classList.contains('end-highlight')) {
            window.fairyAudio.sfxStarChime(84, 0.16);
          }
        }
      }, delay);
    });
  }

  /* ---- Pointer & Touch Gestures (W01 & W02) ---- */
  let pointerDown = false;
  let lastPt = null;

  function getStagePoint(e) {
    const rect = stage.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  stage.addEventListener('pointerdown', (e) => {
    if (currentState !== 'W01' && currentState !== 'W02') return;
    pointerDown = true;
    lastPt = getStagePoint(e);
    if (currentState === 'W01') {
      w01Trail.push({ x: lastPt.x, y: lastPt.y, t: performance.now() });
      spawnStardust(lastPt.x, lastPt.y, 4, '#ffe79c', 1.2);
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!pointerDown || !lastPt) return;
    if (currentState !== 'W01' && currentState !== 'W02') return;
    const pt = getStagePoint(e);
    const dist = Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y);

    if (currentState === 'W01' && dist > 3) {
      w01Trail.push({ x: pt.x, y: pt.y, t: performance.now() });
      if (w01Trail.length > 36) w01Trail.shift();
      spawnStardust(pt.x, pt.y, 2, '#ffea9f', 1.1);
      w01Progress += dist / (stageW * 0.65);
      const inCarouselZone = pt.x > stageW * 0.42 && pt.y < stageH * 0.56;
      if ((inCarouselZone && w01Progress > 0.35) || w01Progress > 1.05) {
        pointerDown = false;
        completeW01();
      }
    } else if (currentState === 'W02' && dist > 2) {
      advanceW02(dist / (stageW * 1.15));
    }
    lastPt = pt;
  });

  window.addEventListener('pointerup', () => { pointerDown = false; lastPt = null; });
  window.addEventListener('pointercancel', () => { pointerDown = false; lastPt = null; });

  /* ---- Button Bindings ---- */
  btnStart.addEventListener('click', () => {
    window.fairyAudio.unlock();
    window.fairyAudio.sfxStarChime(81, 0.2);
    screenStart.classList.remove('active');
    btnMute.classList.remove('hidden');
    goToState('M00');
  });

  btnMute.addEventListener('click', () => {
    const nextMuted = !window.fairyAudio.isMuted;
    window.fairyAudio.setMuted(nextMuted);
    btnMute.classList.toggle('muted', nextMuted);
  });

  w01WandHotspot.addEventListener('click', (e) => {
    e.stopPropagation();
    completeW01();
  });

  w02FallbackBtn.addEventListener('click', () => advanceW02(0.36));

  uiW03.querySelectorAll('.pony-hotspot').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      touchPony(btn.dataset.pony, btn);
    });
  });

  w03FallbackBtn.addEventListener('click', () => {
    if (currentState === 'W03' && !transitionLocked) {
      transitionLocked = true;
      goToState('C11');
    }
  });

  btnWishReady.addEventListener('click', () => startCandleBlowListening());

  w04CandleTouch.addEventListener('pointerdown', () => {
    if (currentState !== 'W04' || transitionLocked) return;
    let holdProgress = 0;
    clearInterval(breathHoldInterval);
    breathHoldInterval = setInterval(() => {
      holdProgress += 0.09;
      flameWind = Math.min(1, holdProgress);
      breathFill.style.width = `${Math.round(Math.min(1, holdProgress) * 100)}%`;
      if (holdProgress >= 1) {
        clearInterval(breathHoldInterval);
        completeW04();
      }
    }, 55);
  });

  const stopHold = () => {
    clearInterval(breathHoldInterval);
    if (!transitionLocked) flameWind = 0;
  };
  w04CandleTouch.addEventListener('pointerup', stopHold);
  w04CandleTouch.addEventListener('pointerleave', stopHold);
  w04CandleTouch.addEventListener('click', () => {
    if (currentState === 'W04' && !transitionLocked) {
      flameWind = 0.9;
      breathFill.style.width = '100%';
      setTimeout(() => completeW04(), 280);
    }
  });

  debugBar.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.fairyAudio.unlock();
      screenStart.classList.remove('active');
      btnMute.classList.remove('hidden');
      goToState(btn.dataset.jump);
    });
  });

  debugReplay.addEventListener('click', () => {
    window.fairyAudio.unlock();
    screenStart.classList.remove('active');
    goToState('M00');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMicrophone();
  });

  /* ---- Boot ---- */
  preloadStills();
  resizeCanvas();
  showStill(STILLS.C01A_S, { fromScale: 1.02, toScale: 1.05, duration: 8000, fadeMs: 700 });
  requestAnimationFrame(renderFX);
})();
