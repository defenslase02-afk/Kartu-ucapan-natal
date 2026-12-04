/**
 * Noël & New Year QR Greeting Studio — Application Controller
 */
(function (global) {
  'use strict';

  const THEMES = ['royal-crimson', 'winter-aurora', 'midnight-gala', 'nordic-pine'];
  const TRACKS = ['we-wish', 'jingle-bells', 'silent-night', 'auld-lang-syne', 'none'];

  const THEME_EXPORT_COLORS = {
    'royal-crimson': { bg1: '#5a0b1d', bg2: '#23040b', gold: '#f5cc6c', ink: '#fffaf0', sub: '#e7cfca' },
    'winter-aurora': { bg1: '#10325c', bg2: '#06152b', gold: '#8be6ff', ink: '#f4fbff', sub: '#c4deef' },
    'midnight-gala': { bg1: '#231e2c', bg2: '#0c0b10', gold: '#f4cc78', ink: '#fffaf0', sub: '#d6cfc2' },
    'nordic-pine': { bg1: '#164733', bg2: '#081d14', gold: '#ecc474', ink: '#faf7ef', sub: '#c8d9ce' }
  };

  const THEME_TO_QR_PALETTE = {
    'royal-crimson': 'crimson-gold',
    'winter-aurora': 'midnight-sapphire',
    'midnight-gala': 'gala-obsidian',
    'nordic-pine': 'pine-emerald'
  };

  const PRESETS = {
    family: {
      to: 'Keluarga Besar Tercinta',
      from: 'Dengan Kasih, Keluarga Kami',
      headline: 'Selamat Hari Natal & Tahun Baru',
      message:
        'Semoga damai dan kehangatan Natal memenuhi rumah kita dengan tawa, cinta, dan rasa syukur. Selamat menyongsong Tahun Baru dengan kesehatan, harapan segar, serta langkah yang selalu diberkati.',
      wishes: [
        'Kesehatan prima & kebahagiaan untuk seluruh keluarga sepanjang tahun',
        'Setiap rencana dan cita-cita di tahun baru dimudahkan jalannya',
        'Rumah selalu hangat dengan tawa, kebersamaan, dan kasih sayang'
      ],
      theme: 'royal-crimson',
      music: 'we-wish'
    },
    professional: {
      to: 'Rekan Kerja & Mitra Terhormat',
      from: 'Tim & Manajemen',
      headline: 'Season’s Greetings & Happy New Year',
      message:
        'Terima kasih atas kepercayaan, kolaborasi, dan dedikasi luar biasa sepanjang tahun ini. Semoga sukacita Natal membawa ketenangan, dan Tahun Baru menghadirkan peluang gemilang serta kesuksesan bersama.',
      wishes: [
        'Kolaborasi yang semakin solid & proyek penuh terobosan baru',
        'Pertumbuhan karier, bisnis, dan inovasi yang berkelanjutan',
        'Keseimbangan hidup, kesehatan, dan semangat baru di tahun mendatang'
      ],
      theme: 'midnight-gala',
      music: 'auld-lang-syne'
    },
    friends: {
      to: 'Sahabat Terbaikku',
      from: 'Dari Teman Seperjuanganmu',
      headline: 'Merry Christmas & Happy New Year!',
      message:
        'Satu tahun lagi penuh cerita seru sudah kita lewati! Semoga Natal ini penuh cokelat hangat dan tawa, serta Tahun Baru membawa petualangan baru, rezeki lancar, dan impian yang terwujud.',
      wishes: [
        'Rezeki mengalir deras dan peluang seru datang tak terduga',
        'Lebih banyak momen kumpul, liburan, dan tawa bersama',
        'Semua target tahun baru tercapai tanpa drama!'
      ],
      theme: 'winter-aurora',
      music: 'jingle-bells'
    },
    blessing: {
      to: 'Saudara & Sahabat Terkasih',
      from: 'Salam Damai & Doa',
      headline: 'Damai Natal & Berkah Tahun Baru',
      message:
        'Kiranya terang Natal menerangi hati dengan pengharapan yang tak pernah padam. Melangkah ke tahun yang baru dengan iman yang teguh, hati yang lapang, dan sukacita yang melimpah setiap hari.',
      wishes: [
        'Kedamaian hati dan keteguhan langkah di setiap musim kehidupan',
        'Perlindungan Tuhan menyertai keluarga dari awal hingga akhir tahun',
        'Berkat berlimpah untuk menjadi saluran kebaikan bagi sesama'
      ],
      theme: 'nordic-pine',
      music: 'silent-night'
    }
  };

  const FORTUNES_2027 = [
    '✨ Tahun baru membawa pintu peluang tak terduga yang tepat untuk bakatmu!',
    '🌟 Ketenangan hati dan kesehatan yang prima akan menjadi kekuatan terbesarmu.',
    '🎄 Kebaikan kecil yang kamu tabur tahun ini akan kembali berlipat ganda.',
    '🎆 Ide berani yang sempat tertunda akhirnya menemukan waktu terbaiknya!',
    '💫 Pertemuan hangat dengan orang-orang baik akan mewarnai perjalananmu.',
    '🍀 Setiap langkah kecil yang konsisten akan membuahkan hasil membanggakan.'
  ];

  function getDefaultYearRange() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-indexed
    if (m >= 9) return `${y} — ${y + 1}`;
    if (m <= 1) return `${y - 1} — ${y}`;
    return `${y} — ${y + 1}`;
  }

  function detectDefaultBaseUrl() {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return `${location.origin}${location.pathname}`;
    }
    return 'https://kartu-natal.example.com/';
  }

  const state = {
    to: PRESETS.family.to,
    from: PRESETS.family.from,
    headline: PRESETS.family.headline,
    year: getDefaultYearRange(),
    message: PRESETS.family.message,
    wishes: [...PRESETS.family.wishes],
    theme: 'royal-crimson',
    music: 'we-wish',
    snow: true,
    fireworks: true,
    lights: true,
    envelope: true,
    qrMode: 'url', // 'url' | 'text'
    baseUrl: detectDefaultBaseUrl(),
    qrShape: 'rounded',
    qrEye: 'rounded',
    qrPalette: 'theme',
    qrEmblem: 'tree'
  };

  let currentQrData = null;
  let fxEngine = null;
  let fortuneIdx = 0;
  let qrRenderSeq = 0;

  // Helpers: UTF-8 + Deflate-Raw + URL-safe Base64
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(token) {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function buildPayloadArray(s) {
    const flags =
      (s.snow ? 1 : 0) |
      (s.fireworks ? 2 : 0) |
      (s.lights ? 4 : 0) |
      (s.envelope ? 8 : 0);

    return [
      1, // schema version
      s.to,
      s.from,
      s.headline,
      s.year,
      s.message,
      Math.max(0, THEMES.indexOf(s.theme)),
      Math.max(0, TRACKS.indexOf(s.music)),
      s.wishes[0] || '',
      s.wishes[1] || '',
      s.wishes[2] || '',
      flags
    ];
  }

  function parsePayloadArray(arr) {
    if (!Array.isArray(arr) || arr[0] !== 1) return null;
    const flags = typeof arr[11] === 'number' ? arr[11] : 15;
    return {
      to: String(arr[1] || 'Sahabat'),
      from: String(arr[2] || 'Pengirim'),
      headline: String(arr[3] || 'Selamat Hari Natal & Tahun Baru'),
      year: String(arr[4] || getDefaultYearRange()),
      message: String(arr[5] || ''),
      theme: THEMES[arr[6]] || 'royal-crimson',
      music: TRACKS[arr[7]] || 'we-wish',
      wishes: [
        String(arr[8] || PRESETS.family.wishes[0]),
        String(arr[9] || PRESETS.family.wishes[1]),
        String(arr[10] || PRESETS.family.wishes[2])
      ],
      snow: Boolean(flags & 1),
      fireworks: Boolean(flags & 2),
      lights: Boolean(flags & 4),
      envelope: Boolean(flags & 8)
    };
  }

  async function encodePayloadAsync(s) {
    const json = JSON.stringify(buildPayloadArray(s));
    const bytes = new TextEncoder().encode(json);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
        if (compressed.length < bytes.length) {
          return 'z' + bytesToBase64Url(compressed);
        }
      } catch {
        // Fallback to uncompressed UTF-8 base64url
      }
    }
    return 'u' + bytesToBase64Url(bytes);
  }

  async function decodePayloadAsync(token) {
    try {
      let bytes;
      if (token.startsWith('z') && typeof DecompressionStream !== 'undefined') {
        const compressed = base64UrlToBytes(token.slice(1));
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        bytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      } else {
        const raw = token.startsWith('u') ? token.slice(1) : token;
        bytes = base64UrlToBytes(raw);
      }
      const json = new TextDecoder().decode(bytes);
      return parsePayloadArray(JSON.parse(json));
    } catch {
      return null;
    }
  }

  async function buildGreetingUrlAsync() {
    const cleanBase = (state.baseUrl || detectDefaultBaseUrl()).split('#')[0].split('?')[0].trim();
    const token = await encodePayloadAsync(state);
    return `${cleanBase}#g=${token}`;
  }

  function buildOfflineTextPayload() {
    const wishesBlock = state.wishes.filter(Boolean).map((w, i) => `${i + 1}. ${w}`).join('\n');
    return [
      `🎄 ${state.headline} (${state.year})`,
      `Untuk: ${state.to}`,
      '',
      state.message,
      wishesBlock ? `\nHarapan:\n${wishesBlock}` : '',
      `\nSalam hangat,\n${state.from}`
    ].join('\n');
  }

  // DOM Cache
  const el = {
    fairyLights: document.getElementById('fairyLights'),
    toastContainer: document.getElementById('toastContainer'),
    studioView: document.getElementById('studioView'),
    greetingView: document.getElementById('greetingView'),
    headerCountdownText: document.getElementById('headerCountdownText'),
    studioAudioToggle: document.getElementById('studioAudioToggle'),
    studioAudioLabel: document.getElementById('studioAudioLabel'),
    previewScanBtn: document.getElementById('previewScanBtn'),

    inputTo: document.getElementById('inputTo'),
    inputFrom: document.getElementById('inputFrom'),
    inputHeadline: document.getElementById('inputHeadline'),
    inputYear: document.getElementById('inputYear'),
    inputMessage: document.getElementById('inputMessage'),
    msgCharCount: document.getElementById('msgCharCount'),
    inputWish1: document.getElementById('inputWish1'),
    inputWish2: document.getElementById('inputWish2'),
    inputWish3: document.getElementById('inputWish3'),

    selectMusic: document.getElementById('selectMusic'),
    testMusicBtn: document.getElementById('testMusicBtn'),
    toggleSnow: document.getElementById('toggleSnow'),
    toggleFireworks: document.getElementById('toggleFireworks'),
    toggleLights: document.getElementById('toggleLights'),
    toggleEnvelope: document.getElementById('toggleEnvelope'),

    qrModeHint: document.getElementById('qrModeHint'),
    baseUrlGroup: document.getElementById('baseUrlGroup'),
    inputBaseUrl: document.getElementById('inputBaseUrl'),
    resetBaseUrlBtn: document.getElementById('resetBaseUrlBtn'),
    localFileNotice: document.getElementById('localFileNotice'),
    selectQrShape: document.getElementById('selectQrShape'),
    selectQrEye: document.getElementById('selectQrEye'),
    selectQrPalette: document.getElementById('selectQrPalette'),
    selectQrEmblem: document.getElementById('selectQrEmblem'),
    qrTechMeta: document.getElementById('qrTechMeta'),

    cardYearBadge: document.getElementById('cardYearBadge'),
    cardHeadline: document.getElementById('cardHeadline'),
    cardToText: document.getElementById('cardToText'),
    cardSnippet: document.getElementById('cardSnippet'),
    cardFromText: document.getElementById('cardFromText'),
    qrCanvas: document.getElementById('qrCanvas'),

    downloadPosterBtn: document.getElementById('downloadPosterBtn'),
    downloadQrPngBtn: document.getElementById('downloadQrPngBtn'),
    downloadQrSvgBtn: document.getElementById('downloadQrSvgBtn'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    shareWaBtn: document.getElementById('shareWaBtn'),
    printCardBtn: document.getElementById('printCardBtn'),

    // Greeting view elements
    greetingPlayBtn: document.getElementById('greetingPlayBtn'),
    eqBars: document.getElementById('eqBars'),
    musicTrackLabel: document.getElementById('musicTrackLabel'),
    launchFireworksBtn: document.getElementById('launchFireworksBtn'),
    backToStudioBtn: document.getElementById('backToStudioBtn'),

    envelopeStage: document.getElementById('envelopeStage'),
    envelopeBox: document.getElementById('envelopeBox'),
    openEnvelopeBtn: document.getElementById('openEnvelopeBtn'),
    openCardCta: document.getElementById('openCardCta'),
    envRecipientName: document.getElementById('envRecipientName'),
    envSenderName: document.getElementById('envSenderName'),

    revealedStage: document.getElementById('revealedStage'),
    interactiveCard: document.getElementById('interactiveCard'),
    greetingYearBadge: document.getElementById('greetingYearBadge'),
    greetingHeadline: document.getElementById('greetingHeadline'),
    greetingToName: document.getElementById('greetingToName'),
    greetingMessage: document.getElementById('greetingMessage'),
    greetingFromName: document.getElementById('greetingFromName'),
    ornamentGrid: document.getElementById('ornamentGrid'),
    wishRevealBox: document.getElementById('wishRevealBox'),
    fortuneBtn: document.getElementById('fortuneBtn'),

    christmasCountdownCard: document.getElementById('christmasCountdownCard'),
    xmasTimer: document.getElementById('xmasTimer'),
    newYearCountdownCard: document.getElementById('newYearCountdownCard'),
    nyTimer: document.getElementById('nyTimer'),

    saveKeepsakeBtn: document.getElementById('saveKeepsakeBtn'),
    replayEnvelopeBtn: document.getElementById('replayEnvelopeBtn'),
    createOwnBtn: document.getElementById('createOwnBtn')
  };

  function showToast(msg) {
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = msg;
    el.toastContainer.appendChild(node);
    setTimeout(() => node.remove(), 3200);
  }

  function resolveQrPalette() {
    if (state.qrPalette === 'theme') {
      return THEME_TO_QR_PALETTE[state.theme] || 'crimson-gold';
    }
    return state.qrPalette;
  }

  function applyThemeAndAtmosphere(isGreetingMode = false) {
    document.documentElement.setAttribute('data-theme', state.theme);
    el.fairyLights.classList.toggle('is-off', !state.lights);
    if (state.lights) {
      global.FestiveEffects.buildFairyLights(el.fairyLights, state.theme);
    }
    if (fxEngine) {
      fxEngine.setOptions({
        snow: state.snow,
        fireworks: state.fireworks,
        theme: state.theme,
        autoShow: isGreetingMode
      });
    }

    document.querySelectorAll('#themeSelector .theme-card').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === state.theme);
    });
    document.querySelectorAll('#greetingThemeSwitch .dot-theme').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === state.theme);
    });
  }

  async function renderQrAndCard() {
    el.cardYearBadge.textContent = state.year || getDefaultYearRange();
    el.cardHeadline.textContent = state.headline || 'Selamat Hari Natal & Tahun Baru';
    el.cardToText.textContent = state.to || 'Keluarga & Sahabat';
    el.cardSnippet.textContent = state.message || '';
    el.cardFromText.textContent = state.from || 'Pengirim';
    el.msgCharCount.textContent = `${state.message.length} / 320`;

    const seq = ++qrRenderSeq;
    const payload = state.qrMode === 'url' ? await buildGreetingUrlAsync() : buildOfflineTextPayload();
    if (seq !== qrRenderSeq) return;

    const preferredEcc = state.qrEmblem !== 'none' ? 'H' : 'M';

    try {
      currentQrData = global.FestiveQR.encode(payload, preferredEcc);
      global.FestiveQR.renderToCanvas(el.qrCanvas, currentQrData, {
        shape: state.qrShape,
        eyeStyle: state.qrEye,
        palette: resolveQrPalette(),
        emblem: state.qrEmblem
      });

      const emblemNote =
        state.qrEmblem !== 'none' && currentQrData.ecc !== 'H' && currentQrData.ecc !== 'Q'
          ? ' (Ikon disembunyikan otomatis agar mudah di-scan)'
          : '';
      el.qrTechMeta.innerHTML = `
        <span>Versi QR: <strong>V${currentQrData.version}</strong> (${currentQrData.size}×${currentQrData.size})</span>
        <span>ECC: <strong>${currentQrData.ecc}</strong>${emblemNote}</span>
        <span>Data: <strong>${currentQrData.byteLength}</strong> / ${currentQrData.dataCapacity} byte</span>
      `;
    } catch (err) {
      showToast(err.message || 'Pesan terlalu panjang untuk QR Code.');
    }
  }

  function syncInputsFromState() {
    el.inputTo.value = state.to;
    el.inputFrom.value = state.from;
    el.inputHeadline.value = state.headline;
    el.inputYear.value = state.year;
    el.inputMessage.value = state.message;
    el.inputWish1.value = state.wishes[0] || '';
    el.inputWish2.value = state.wishes[1] || '';
    el.inputWish3.value = state.wishes[2] || '';
    el.selectMusic.value = state.music;
    el.toggleSnow.checked = state.snow;
    el.toggleFireworks.checked = state.fireworks;
    el.toggleLights.checked = state.lights;
    el.toggleEnvelope.checked = state.envelope;
    el.inputBaseUrl.value = state.baseUrl;
    el.selectQrShape.value = state.qrShape;
    el.selectQrEye.value = state.qrEye;
    el.selectQrPalette.value = state.qrPalette;
    el.selectQrEmblem.value = state.qrEmblem;

    const isFile = location.protocol === 'file:';
    el.localFileNotice.hidden = !(isFile && state.qrMode === 'url');
    el.baseUrlGroup.style.display = state.qrMode === 'url' ? 'flex' : 'none';
  }

  // Countdown Logic
  function getTargetDates(now) {
    const y = now.getFullYear();
    const xmasThisYear = new Date(y, 11, 25, 0, 0, 0);
    const xmasEnd = new Date(y, 11, 26, 0, 0, 0);
    const xmasTarget = now < xmasEnd ? xmasThisYear : new Date(y + 1, 11, 25, 0, 0, 0);

    const nyNextYear = new Date(y + 1, 0, 1, 0, 0, 0);
    const isNewYearDay = now.getMonth() === 0 && now.getDate() <= 3;

    return { xmasTarget, nyNextYear, isChristmasDay: now >= xmasThisYear && now < xmasEnd, isNewYearDay };
  }

  function formatDiff(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return {
      days: String(days).padStart(2, '0'),
      hours: String(hours).padStart(2, '0'),
      mins: String(mins).padStart(2, '0'),
      secs: String(secs).padStart(2, '0')
    };
  }

  function updateCountdowns() {
    const now = new Date();
    const { xmasTarget, nyNextYear, isChristmasDay, isNewYearDay } = getTargetDates(now);
    const xDiff = formatDiff(xmasTarget - now);
    const nyDiff = formatDiff(nyNextYear - now);

    // Header summary pill
    if (isChristmasDay) {
      el.headerCountdownText.textContent = `🎄 Selamat Natal! • Tahun Baru ${nyDiff.days}h lagi`;
    } else if (isNewYearDay) {
      el.headerCountdownText.textContent = `🎆 Selamat Tahun Baru ${now.getFullYear()}!`;
    } else {
      el.headerCountdownText.textContent = `Natal ${Number(xDiff.days)}h • Tahun Baru ${Number(nyDiff.days)}h`;
    }

    // Greeting countdown cards
    if (isChristmasDay) {
      el.xmasTimer.innerHTML = '<div class="cd-celebrate" style="grid-column:1/-1">🎄 Selamat Hari Natal! Damai di Bumi</div>';
    } else {
      ['days', 'hours', 'mins', 'secs'].forEach((part) => {
        const node = el.xmasTimer.querySelector(`[data-part="${part}"]`);
        if (node) node.textContent = xDiff[part];
      });
    }

    if (isNewYearDay) {
      el.nyTimer.innerHTML = `<div class="cd-celebrate" style="grid-column:1/-1">🎆 Selamat Tahun Baru ${now.getFullYear()}!</div>`;
    } else {
      ['days', 'hours', 'mins', 'secs'].forEach((part) => {
        const node = el.nyTimer.querySelector(`[data-part="${part}"]`);
        if (node) node.textContent = nyDiff[part];
      });
    }
  }

  // Greeting Interactive Experience Mode
  function enterGreetingMode(customState) {
    if (customState) {
      Object.assign(state, customState);
    }

    document.body.classList.remove('mode-studio');
    document.body.classList.add('mode-greeting');
    el.studioView.hidden = true;
    el.greetingView.hidden = false;

    applyThemeAndAtmosphere(true);
    global.FestiveAudio.setTrack(state.music, false);
    el.musicTrackLabel.textContent = global.FESTIVE_TRACK_LABELS[state.music] || 'Musik Natal';

    el.envRecipientName.textContent = state.to;
    el.envSenderName.textContent = state.from;

    el.greetingYearBadge.textContent = state.year;
    el.greetingHeadline.textContent = state.headline;
    el.greetingToName.textContent = state.to;
    el.greetingMessage.textContent = state.message;
    el.greetingFromName.textContent = state.from;

    // Reset ornaments
    document.querySelectorAll('.ornament-bauble').forEach((b) => b.classList.remove('active'));
    el.wishRevealBox.textContent = 'Ketuk salah satu ornamen di atas atau klik tombol kejutan di bawah!';

    if (state.envelope) {
      el.envelopeBox.classList.remove('opening');
      el.envelopeStage.hidden = false;
      el.revealedStage.hidden = true;
    } else {
      el.envelopeStage.hidden = true;
      el.revealedStage.hidden = false;
      fxEngine?.launchSalvo(4);
    }
  }

  function openEnvelope() {
    if (el.envelopeBox.classList.contains('opening')) return;
    el.envelopeBox.classList.add('opening');
    global.FestiveAudio.playChime();
    if (state.music !== 'none') {
      global.FestiveAudio.play(state.music);
    }

    const rect = el.envelopeBox.getBoundingClientRect();
    fxEngine?.burstConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);

    setTimeout(() => {
      el.envelopeStage.hidden = true;
      el.revealedStage.hidden = false;
      fxEngine?.launchSalvo(5);
    }, 560);
  }

  function exitGreetingMode() {
    document.body.classList.remove('mode-greeting');
    document.body.classList.add('mode-studio');
    el.greetingView.hidden = true;
    el.studioView.hidden = false;
    applyThemeAndAtmosphere(false);
    syncInputsFromState();
    renderQrAndCard();
  }

  // Canvas Word Wrap Utility for HD Poster & Keepsake Exports
  function wrapTextLines(ctx, text, maxWidth, maxLines) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = `${current} ${words[i]}`;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          current = words[i];
          if (maxLines && lines.length >= maxLines) break;
        }
      }
      if (!maxLines || lines.length < maxLines) {
        lines.push(current);
      }
      if (maxLines && lines.length >= maxLines) break;
    }
    return lines;
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function exportPosterPng(includeQr = true) {
    const W = 1200;
    const H = 1600;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const pal = THEME_EXPORT_COLORS[state.theme] || THEME_EXPORT_COLORS['royal-crimson'];

    // Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, pal.bg1);
    bgGrad.addColorStop(1, pal.bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle festive glow
    const rad = ctx.createRadialGradient(W / 2, H * 0.44, 40, W / 2, H * 0.44, 580);
    rad.addColorStop(0, 'rgba(255, 236, 180, 0.16)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Decorative snowfall dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 193) % (W - 80)) + 40;
      const sy = ((i * 271) % (H - 80)) + 40;
      const sr = (i % 4) + 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Double Metallic Border
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    // Eyebrow
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.gold;
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`SEASON'S GREETINGS  •  ${state.year}`, W / 2, 136);

    // Headline
    ctx.fillStyle = pal.ink;
    ctx.font = '700 54px "Cinzel", Georgia, serif';
    const headLines = wrapTextLines(ctx, state.headline, W - 210, 2);
    headLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 214 + idx * 66);
    });

    const headBottom = 214 + headLines.length * 66;
    ctx.fillStyle = pal.sub;
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Untuk: ${state.to}`, W / 2, headBottom + 24);

    if (includeQr && currentQrData) {
      // High-Res QR Canvas Medallion
      const qrSize = 580;
      const qrTemp = document.createElement('canvas');
      qrTemp.width = qrSize;
      qrTemp.height = qrSize;
      global.FestiveQR.renderToCanvas(qrTemp, currentQrData, {
        shape: state.qrShape,
        eyeStyle: state.qrEye,
        palette: resolveQrPalette(),
        emblem: state.qrEmblem
      });

      const boxSize = 640;
      const bx = (W - boxSize) / 2;
      const by = headBottom + 78;

      const drawRoundedBox = (rx, ry, rw, rh, rad) => {
        ctx.beginPath();
        ctx.moveTo(rx + rad, ry);
        ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rad);
        ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rad);
        ctx.arcTo(rx, ry + rh, rx, ry, rad);
        ctx.arcTo(rx, ry, rx + rw, ry, rad);
        ctx.closePath();
      };

      ctx.fillStyle = pal.gold;
      drawRoundedBox(bx - 8, by - 8, boxSize + 16, boxSize + 16, 42);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      drawRoundedBox(bx, by, boxSize, boxSize, 36);
      ctx.fill();

      ctx.drawImage(qrTemp, bx + 30, by + 30, qrSize, qrSize);

      ctx.fillStyle = pal.gold;
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('📷  Scan QR Code untuk membuka kartu interaktif', W / 2, by + boxSize + 56);

      // Message excerpt
      ctx.fillStyle = pal.ink;
      ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
      const msgLines = wrapTextLines(ctx, state.message, W - 230, 4);
      msgLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, by + boxSize + 122 + idx * 42);
      });
    } else {
      // Keepsake Poster (Message Focus without QR)
      ctx.fillStyle = pal.gold;
      ctx.font = '600 34px Georgia, serif';
      ctx.fillText('✦   ❄   ✦', W / 2, headBottom + 96);

      ctx.fillStyle = pal.ink;
      ctx.font = '400 36px "Plus Jakarta Sans", sans-serif';
      const msgLines = wrapTextLines(ctx, state.message, W - 220, 9);
      msgLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, headBottom + 186 + idx * 54);
      });

      const wishesStart = headBottom + 230 + msgLines.length * 54;
      ctx.fillStyle = pal.gold;
      ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Harapan Tahun Baru:', W / 2, wishesStart);

      ctx.fillStyle = pal.sub;
      ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
      state.wishes.filter(Boolean).slice(0, 3).forEach((w, idx) => {
        ctx.fillText(`• ${w}`, W / 2, wishesStart + 48 + idx * 42);
      });
    }

    // Sender signature
    ctx.fillStyle = pal.sub;
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Dengan hangat,', W / 2, H - 150);

    ctx.fillStyle = pal.gold;
    ctx.font = '700 36px "Cinzel", Georgia, serif';
    ctx.fillText(state.from, W / 2, H - 102);

    const slug = includeQr ? 'kartu-qr-natal-tahun-baru.png' : 'kartu-ucapan-natal-2027.png';
    downloadDataUrl(canvas.toDataURL('image/png'), slug);
    showToast('Kartu PNG resolusi tinggi berhasil diunduh!');
  }

  function exportQrOnlyPng() {
    if (!currentQrData) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    global.FestiveQR.renderToCanvas(canvas, currentQrData, {
      shape: state.qrShape,
      eyeStyle: state.qrEye,
      palette: resolveQrPalette(),
      emblem: state.qrEmblem
    });
    downloadDataUrl(canvas.toDataURL('image/png'), 'qr-natal-tahun-baru.png');
    showToast('QR Code PNG (1024×1024) diunduh!');
  }

  function exportQrOnlySvg() {
    if (!currentQrData) return;
    const svg = global.FestiveQR.renderToSvg(currentQrData, {
      shape: state.qrShape,
      eyeStyle: state.qrEye,
      palette: resolveQrPalette(),
      emblem: state.qrEmblem
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, 'qr-natal-tahun-baru.svg');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('QR Code Vector SVG diunduh!');
  }

  async function copyCardLink() {
    const url = await buildGreetingUrlAsync();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = url;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      showToast('Link kartu ucapan berhasil disalin!');
    } catch {
      showToast('Gagal menyalin otomatis. Salin dari kolom URL.');
    }
  }

  // Event Bindings
  function bindStudioEvents() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach((p) => {
          p.classList.toggle('active', p.id === `tab-${target}`);
        });
      });
    });

    // Quick presets
    document.querySelectorAll('#presetChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const p = PRESETS[chip.dataset.preset];
        if (!p) return;
        document.querySelectorAll('#presetChips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.to = p.to;
        state.from = p.from;
        state.headline = p.headline;
        state.message = p.message;
        state.wishes = [...p.wishes];
        state.theme = p.theme;
        state.music = p.music;
        syncInputsFromState();
        applyThemeAndAtmosphere(false);
        renderQrAndCard();
        global.FestiveAudio.setTrack(state.music, true);
      });
    });

    // Live text inputs
    const textBindings = [
      [el.inputTo, 'to'],
      [el.inputFrom, 'from'],
      [el.inputHeadline, 'headline'],
      [el.inputYear, 'year'],
      [el.inputMessage, 'message'],
      [el.inputBaseUrl, 'baseUrl']
    ];
    textBindings.forEach(([input, key]) => {
      input.addEventListener('input', () => {
        state[key] = input.value;
        renderQrAndCard();
      });
    });

    [el.inputWish1, el.inputWish2, el.inputWish3].forEach((input, idx) => {
      input.addEventListener('input', () => {
        state.wishes[idx] = input.value;
        renderQrAndCard();
      });
    });

    // Theme selectors (Studio + Greeting)
    document.querySelectorAll('#themeSelector .theme-card, #greetingThemeSwitch .dot-theme').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.theme;
        applyThemeAndAtmosphere(document.body.classList.contains('mode-greeting'));
        renderQrAndCard();
      });
    });

    // Audio controls
    el.selectMusic.addEventListener('change', () => {
      state.music = el.selectMusic.value;
      global.FestiveAudio.setTrack(state.music, true);
      el.musicTrackLabel.textContent = global.FESTIVE_TRACK_LABELS[state.music] || 'Musik Natal';
    });

    el.testMusicBtn.addEventListener('click', () => {
      if (state.music === 'none') {
        state.music = 'we-wish';
        el.selectMusic.value = 'we-wish';
      }
      global.FestiveAudio.toggle();
    });

    el.studioAudioToggle.addEventListener('click', () => {
      if (state.music === 'none') {
        state.music = 'we-wish';
        el.selectMusic.value = 'we-wish';
      }
      global.FestiveAudio.toggle();
    });

    el.greetingPlayBtn.addEventListener('click', () => {
      global.FestiveAudio.toggle();
    });

    global.FestiveAudio.onChange(({ isPlaying, label }) => {
      el.studioAudioLabel.textContent = isPlaying ? 'Musik: On' : 'Musik: Off';
      el.testMusicBtn.textContent = isPlaying ? 'Jeda' : 'Dengar';
      el.greetingPlayBtn.textContent = isPlaying ? '⏸' : '▶';
      el.eqBars.classList.toggle('playing', isPlaying);
      el.musicTrackLabel.textContent = label;
    });

    // Effect toggles
    el.toggleSnow.addEventListener('change', () => {
      state.snow = el.toggleSnow.checked;
      applyThemeAndAtmosphere(false);
      renderQrAndCard();
    });
    el.toggleFireworks.addEventListener('change', () => {
      state.fireworks = el.toggleFireworks.checked;
      applyThemeAndAtmosphere(false);
      renderQrAndCard();
    });
    el.toggleLights.addEventListener('change', () => {
      state.lights = el.toggleLights.checked;
      applyThemeAndAtmosphere(false);
      renderQrAndCard();
    });
    el.toggleEnvelope.addEventListener('change', () => {
      state.envelope = el.toggleEnvelope.checked;
      renderQrAndCard();
    });

    // QR mode segmented control
    document.querySelectorAll('#qrModeSelector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.qrMode = btn.dataset.qrmode;
        document.querySelectorAll('#qrModeSelector .seg-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        el.qrModeHint.textContent =
          state.qrMode === 'url'
            ? 'Saat di-scan, kamera HP langsung membuka animasi kartu Natal & Tahun Baru ini (membutuhkan halaman di-host online / LAN).'
            : 'Mode 100% Offline: isi ucapan ditulis langsung di dalam QR Code agar langsung terbaca di kamera HP tanpa koneksi internet.';
        syncInputsFromState();
        renderQrAndCard();
      });
    });

    el.resetBaseUrlBtn.addEventListener('click', () => {
      state.baseUrl = detectDefaultBaseUrl();
      el.inputBaseUrl.value = state.baseUrl;
      renderQrAndCard();
      showToast('URL dasar diperbarui.');
    });

    // QR visual style selects
    [
      [el.selectQrShape, 'qrShape'],
      [el.selectQrEye, 'qrEye'],
      [el.selectQrPalette, 'qrPalette'],
      [el.selectQrEmblem, 'qrEmblem']
    ].forEach(([select, key]) => {
      select.addEventListener('change', () => {
        state[key] = select.value;
        renderQrAndCard();
      });
    });

    // Export & Action buttons
    el.downloadPosterBtn.addEventListener('click', () => exportPosterPng(true));
    el.downloadQrPngBtn.addEventListener('click', exportQrOnlyPng);
    el.downloadQrSvgBtn.addEventListener('click', exportQrOnlySvg);
    el.copyLinkBtn.addEventListener('click', copyCardLink);
    el.printCardBtn.addEventListener('click', () => window.print());

    el.shareWaBtn.addEventListener('click', async () => {
      const url = await buildGreetingUrlAsync();
      const text =
        state.qrMode === 'url'
          ? `🎄 *${state.headline}*\nUntuk: ${state.to}\n\nBuka kartu ucapan interaktif Natal & Tahun Baru di sini:\n${url}`
          : buildOfflineTextPayload();
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });

    // Switch between Studio & Interactive Greeting Reveal
    el.previewScanBtn.addEventListener('click', () => enterGreetingMode());
    el.backToStudioBtn.addEventListener('click', exitGreetingMode);
    el.createOwnBtn.addEventListener('click', exitGreetingMode);

    // Envelope & Interactive Greeting actions
    el.envelopeBox.addEventListener('click', openEnvelope);
    el.openEnvelopeBtn.addEventListener('click', openEnvelope);
    el.openCardCta.addEventListener('click', openEnvelope);
    el.replayEnvelopeBtn.addEventListener('click', () => enterGreetingMode());
    el.launchFireworksBtn.addEventListener('click', () => {
      if (!state.fireworks) {
        state.fireworks = true;
        fxEngine?.setOptions({ fireworks: true });
      }
      fxEngine?.launchSalvo(5);
    });
    el.saveKeepsakeBtn.addEventListener('click', () => exportPosterPng(false));

    // Interactive Ornaments
    document.querySelectorAll('.ornament-bauble').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.index);
        document.querySelectorAll('.ornament-bauble').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const wish = state.wishes[idx] || PRESETS.family.wishes[idx];
        el.wishRevealBox.textContent = `✨ ${wish}`;
        global.FestiveAudio.playChime();
        const r = btn.getBoundingClientRect();
        fxEngine?.burstConfetti(r.left + r.width / 2, r.top + r.height / 2);
      });
    });

    el.fortuneBtn.addEventListener('click', () => {
      document.querySelectorAll('.ornament-bauble').forEach((b) => b.classList.remove('active'));
      el.wishRevealBox.textContent = FORTUNES_2027[fortuneIdx % FORTUNES_2027.length];
      fortuneIdx++;
      global.FestiveAudio.playChime();
    });

    // Subtle 3D tilt parallax on Interactive Card
    el.interactiveCard.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = el.interactiveCard.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      el.interactiveCard.style.transform = `perspective(1100px) rotateY(${(nx * 6).toFixed(2)}deg) rotateX(${(-ny * 6).toFixed(2)}deg)`;
    });
    el.interactiveCard.addEventListener('pointerleave', () => {
      el.interactiveCard.style.transform = '';
    });
  }

  // Parse incoming URL hash (#g=...) or query params (?to=...)
  async function checkIncomingGreetingUrl() {
    const hash = location.hash || '';
    const match = hash.match(/g=([A-Za-z0-9\-_]+)/);
    if (match) {
      const decoded = await decodePayloadAsync(match[1]);
      if (decoded) return decoded;
    }

    const params = new URLSearchParams(location.search);
    if (params.has('to') || params.has('msg')) {
      return {
        to: params.get('to') || state.to,
        from: params.get('from') || state.from,
        headline: params.get('title') || state.headline,
        year: params.get('year') || state.year,
        message: params.get('msg') || state.message,
        theme: THEMES.includes(params.get('theme')) ? params.get('theme') : state.theme,
        music: TRACKS.includes(params.get('music')) ? params.get('music') : state.music
      };
    }
    return null;
  }

  async function init() {
    fxEngine = global.FestiveEffects.init(document.getElementById('fxCanvas'));
    bindStudioEvents();
    updateCountdowns();
    setInterval(updateCountdowns, 1000);

    const incoming = await checkIncomingGreetingUrl();
    if (incoming) {
      enterGreetingMode(incoming);
    } else {
      syncInputsFromState();
      applyThemeAndAtmosphere(false);
      renderQrAndCard();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
