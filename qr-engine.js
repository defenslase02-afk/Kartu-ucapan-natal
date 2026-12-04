/**
 * FestiveQR — Self-contained ISO/IEC 18004 QR Code Generator & Artistic Renderer
 * Supports UTF-8 Byte Mode, Reed-Solomon GF(256), Versions 1–20, ECC L/M/Q/H,
 * automatic best-mask selection, Canvas styling, and SVG vector export.
 */
(function (global) {
  'use strict';

  // GF(256) log/exp tables with primitive polynomial 0x11d (285)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGaloisField() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function buildGeneratorPoly(ecLength) {
    let poly = [1];
    for (let i = 0; i < ecLength; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function computeReedSolomon(dataBytes, ecLength) {
    const gen = buildGeneratorPoly(ecLength);
    const res = new Uint8Array(dataBytes.length + ecLength);
    res.set(dataBytes, 0);
    for (let i = 0; i < dataBytes.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(dataBytes.length);
  }

  // Alignment pattern coordinates for Versions 1..20
  const ALIGNMENT_COORDS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90]
  ];

  // Remainder bits per Version 1..20
  const REMAINDER_BITS = [
    0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3
  ];

  // ISO/IEC 18004 EC Blocks: [ecPerBlock, g1Count, g1Data, g2Count, g2Data]
  const ECC_TABLE = {
    L: [
      null,
      [7, 1, 19, 0, 0],
      [10, 1, 34, 0, 0],
      [15, 1, 55, 0, 0],
      [20, 1, 80, 0, 0],
      [26, 1, 108, 0, 0],
      [18, 2, 68, 0, 0],
      [20, 2, 78, 0, 0],
      [24, 2, 97, 0, 0],
      [30, 2, 116, 0, 0],
      [18, 2, 68, 2, 69],
      [20, 4, 81, 0, 0],
      [24, 2, 92, 2, 93],
      [26, 4, 107, 0, 0],
      [30, 3, 115, 1, 116],
      [22, 5, 87, 1, 88],
      [24, 5, 98, 1, 99],
      [28, 1, 107, 5, 108],
      [30, 5, 120, 1, 121],
      [28, 3, 113, 4, 114],
      [28, 3, 107, 5, 108]
    ],
    M: [
      null,
      [10, 1, 16, 0, 0],
      [16, 1, 28, 0, 0],
      [26, 1, 44, 0, 0],
      [18, 2, 32, 0, 0],
      [24, 2, 43, 0, 0],
      [16, 4, 27, 0, 0],
      [18, 4, 31, 0, 0],
      [22, 2, 38, 2, 39],
      [22, 3, 36, 2, 37],
      [26, 4, 43, 1, 44],
      [30, 1, 50, 4, 51],
      [22, 6, 36, 2, 37],
      [22, 8, 37, 1, 38],
      [24, 4, 40, 5, 41],
      [24, 5, 41, 5, 42],
      [28, 7, 45, 3, 46],
      [28, 10, 46, 1, 47],
      [26, 9, 43, 4, 44],
      [26, 3, 44, 11, 45],
      [26, 3, 41, 13, 42]
    ],
    Q: [
      null,
      [13, 1, 13, 0, 0],
      [22, 1, 22, 0, 0],
      [18, 2, 17, 0, 0],
      [26, 2, 24, 0, 0],
      [18, 2, 15, 2, 16],
      [24, 4, 19, 0, 0],
      [18, 2, 14, 4, 15],
      [22, 4, 18, 2, 19],
      [20, 4, 16, 4, 17],
      [24, 6, 19, 2, 20],
      [28, 4, 22, 4, 23],
      [26, 4, 20, 6, 21],
      [24, 8, 20, 4, 21],
      [20, 11, 16, 5, 17],
      [30, 5, 24, 7, 25],
      [24, 15, 19, 2, 20],
      [28, 1, 22, 15, 23],
      [28, 17, 22, 1, 23],
      [26, 17, 21, 4, 22],
      [30, 15, 24, 5, 25]
    ],
    H: [
      null,
      [17, 1, 9, 0, 0],
      [28, 1, 16, 0, 0],
      [22, 2, 13, 0, 0],
      [16, 4, 9, 0, 0],
      [22, 2, 11, 2, 12],
      [28, 4, 15, 0, 0],
      [26, 4, 13, 1, 14],
      [26, 4, 14, 2, 15],
      [24, 4, 12, 4, 13],
      [28, 6, 15, 2, 16],
      [24, 3, 12, 8, 13],
      [28, 7, 14, 4, 15],
      [22, 12, 11, 4, 12],
      [24, 11, 12, 5, 13],
      [24, 11, 12, 7, 13],
      [30, 3, 15, 13, 16],
      [28, 2, 14, 17, 15],
      [28, 2, 14, 19, 15],
      [26, 9, 13, 16, 14],
      [28, 15, 15, 10, 16]
    ]
  };

  const ECC_FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const encoded = unescape(encodeURIComponent(str));
    const bytes = new Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) {
      bytes[i] = encoded.charCodeAt(i);
    }
    return bytes;
  }

  function totalDataCodewordsFor(version, ecc) {
    const [, g1c, g1d, g2c, g2d] = ECC_TABLE[ecc][version];
    return g1c * g1d + g2c * g2d;
  }

  function selectVersionAndEcc(byteLength, preferredEcc) {
    const fallbackOrder = {
      H: ['H', 'Q', 'M', 'L'],
      Q: ['Q', 'M', 'L'],
      M: ['M', 'L'],
      L: ['L']
    };
    const levels = fallbackOrder[preferredEcc] || ['H', 'Q', 'M', 'L'];

    for (const ecc of levels) {
      for (let v = 1; v <= 20; v++) {
        const countBits = v >= 10 ? 16 : 8;
        const neededBits = 4 + countBits + byteLength * 8;
        const capacityBits = totalDataCodewordsFor(v, ecc) * 8;
        if (neededBits <= capacityBits) {
          return { version: v, ecc, dataCapacityBytes: Math.floor((capacityBits - 4 - countBits) / 8) };
        }
      }
    }
    throw new Error('Data terlalu panjang untuk QR Code (maks 858 byte).');
  }

  function buildDataCodewords(bytes, version, ecc) {
    const totalDataCw = totalDataCodewordsFor(version, ecc);
    const totalBits = totalDataCw * 8;
    const countBits = version >= 10 ? 16 : 8;
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    }

    // Mode 0100 (Byte)
    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (let i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    // Terminator (up to 4 zero bits)
    const terminatorLen = Math.min(4, totalBits - bits.length);
    pushBits(0, terminatorLen);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    // Convert to codewords and pad with 0xEC, 0x11
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) {
        b = (b << 1) | bits[i + j];
      }
      codewords.push(b);
    }

    let padToggle = 0;
    while (codewords.length < totalDataCw) {
      codewords.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }
    return codewords;
  }

  function buildInterleavedBitStream(dataCw, version, ecc) {
    const [ecPerBlock, g1Count, g1Data, g2Count, g2Data] = ECC_TABLE[ecc][version];
    const blocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const slice = Uint8Array.from(dataCw.slice(offset, offset + g1Data));
      offset += g1Data;
      blocks.push({ data: slice, ec: computeReedSolomon(slice, ecPerBlock) });
    }
    for (let i = 0; i < g2Count; i++) {
      const slice = Uint8Array.from(dataCw.slice(offset, offset + g2Data));
      offset += g2Data;
      blocks.push({ data: slice, ec: computeReedSolomon(slice, ecPerBlock) });
    }

    const interleaved = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < blocks.length; b++) {
        if (i < blocks[b].data.length) {
          interleaved.push(blocks[b].data[i]);
        }
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < blocks.length; b++) {
        interleaved.push(blocks[b].ec[i]);
      }
    }

    const bitStream = [];
    for (let i = 0; i < interleaved.length; i++) {
      const cw = interleaved[i];
      for (let b = 7; b >= 0; b--) {
        bitStream.push((cw >> b) & 1);
      }
    }
    const rem = REMAINDER_BITS[version];
    for (let i = 0; i < rem; i++) {
      bitStream.push(0);
    }
    return bitStream;
  }

  function createEmptyMatrix(size) {
    return Array.from({ length: size }, () => new Uint8Array(size));
  }

  function setFinderPattern(matrix, isFunc, top, left) {
    const size = matrix.length;
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        isFunc[rr][cc] = 1;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          matrix[rr][cc] = 0;
        } else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          matrix[rr][cc] = 1;
        } else {
          matrix[rr][cc] = 0;
        }
      }
    }
  }

  function setAlignmentPattern(matrix, isFunc, centerR, centerC) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const rr = centerR + r;
        const cc = centerC + c;
        isFunc[rr][cc] = 1;
        const dist = Math.max(Math.abs(r), Math.abs(c));
        matrix[rr][cc] = dist === 2 || dist === 0 ? 1 : 0;
      }
    }
  }

  function setupFunctionPatterns(version) {
    const size = 17 + 4 * version;
    const matrix = createEmptyMatrix(size);
    const isFunc = createEmptyMatrix(size);

    // 3 Finder patterns + separators
    setFinderPattern(matrix, isFunc, 0, 0);
    setFinderPattern(matrix, isFunc, 0, size - 7);
    setFinderPattern(matrix, isFunc, size - 7, 0);

    // Alignment patterns
    const coords = ALIGNMENT_COORDS[version];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const r = coords[i];
        const c = coords[j];
        const overlapsFinder =
          (r <= 8 && c <= 8) ||
          (r <= 8 && c >= size - 9) ||
          (r >= size - 9 && c <= 8);
        if (!overlapsFinder) {
          setAlignmentPattern(matrix, isFunc, r, c);
        }
      }
    }

    // Timing patterns (row 6 and col 6)
    for (let i = 8; i < size - 8; i++) {
      const bit = i % 2 === 0 ? 1 : 0;
      if (!isFunc[6][i]) {
        matrix[6][i] = bit;
        isFunc[6][i] = 1;
      }
      if (!isFunc[i][6]) {
        matrix[i][6] = bit;
        isFunc[i][6] = 1;
      }
    }

    // Dark module + reserve format info areas
    matrix[size - 8][8] = 1;
    isFunc[size - 8][8] = 1;

    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      isFunc[8][i] = 1;
    }
    for (let i = size - 7; i < size; i++) {
      isFunc[i][8] = 1;
    }

    // Reserve & write Version info if version >= 7
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) {
        rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      }
      const verWord = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (verWord >> i) & 1;
        const r = size - 11 + (i % 3);
        const c = Math.floor(i / 3);
        matrix[r][c] = bit;
        isFunc[r][c] = 1;
        matrix[c][r] = bit;
        isFunc[c][r] = 1;
      }
    }

    return { matrix, isFunc, size };
  }

  function writeFormatBits(matrix, ecc, maskId) {
    const size = matrix.length;
    const data = (ECC_FORMAT_BITS[ecc] << 3) | maskId;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    const formatWord = ((data << 10) | rem) ^ 0x5412;

    // Top-left copy
    for (let i = 0; i <= 5; i++) matrix[8][i] = (formatWord >> (14 - i)) & 1;
    matrix[8][7] = (formatWord >> 8) & 1;
    matrix[8][8] = (formatWord >> 7) & 1;
    matrix[7][8] = (formatWord >> 6) & 1;
    for (let i = 0; i <= 5; i++) matrix[5 - i][8] = (formatWord >> (5 - i)) & 1;

    // Bottom-left & top-right copy
    for (let i = 0; i < 7; i++) {
      matrix[size - 1 - i][8] = (formatWord >> (14 - i)) & 1;
    }
    for (let i = 0; i < 8; i++) {
      matrix[8][size - 8 + i] = (formatWord >> (7 - i)) & 1;
    }
  }

  const MASK_FNS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  function placeDataWithMask(baseMatrix, isFunc, bitStream, ecc, maskId) {
    const size = baseMatrix.length;
    const matrix = baseMatrix.map((row) => new Uint8Array(row));
    const maskFn = MASK_FNS[maskId];

    let bitIdx = 0;
    let dir = -1; // Start going upward
    let col = size - 1;

    while (col > 0) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = dir === -1 ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[row][c]) {
            const rawBit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
            matrix[row][c] = maskFn(row, c) ? rawBit ^ 1 : rawBit;
          }
        }
      }
      dir = -dir;
      col -= 2;
    }

    writeFormatBits(matrix, ecc, maskId);
    return matrix;
  }

  function computePenaltyScore(matrix) {
    const size = matrix.length;
    let penalty = 0;

    // N1: 5+ consecutive same-color modules in rows & columns
    for (let r = 0; r < size; r++) {
      let runVal = matrix[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (matrix[r][c] === runVal) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runVal = matrix[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    for (let c = 0; c < size; c++) {
      let runVal = matrix[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (matrix[r][c] === runVal) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runVal = matrix[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // N2: 2x2 blocks of same color
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = matrix[r][c];
        if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // N3: 1:1:3:1:1 finder-like sequence with 4 white modules on either side
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c <= size - 11; c++) {
        let m1 = true, m2 = true, c1 = true, c2 = true;
        for (let k = 0; k < 11; k++) {
          if (matrix[r][c + k] !== p1[k]) m1 = false;
          if (matrix[r][c + k] !== p2[k]) m2 = false;
          if (matrix[c + k][r] !== p1[k]) c1 = false;
          if (matrix[c + k][r] !== p2[k]) c2 = false;
        }
        if (m1 || m2) penalty += 40;
        if (c1 || c2) penalty += 40;
      }
    }

    // N4: Dark module balance
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) dark++;
      }
    }
    const pct = (dark * 100) / (size * size);
    const k = Math.floor(Math.abs(pct - 50) / 5);
    penalty += k * 10;

    return penalty;
  }

  function encode(text, preferredEcc = 'H') {
    const bytes = toUtf8Bytes(String(text || ''));
    const { version, ecc, dataCapacityBytes } = selectVersionAndEcc(bytes.length, preferredEcc);
    const dataCw = buildDataCodewords(bytes, version, ecc);
    const bitStream = buildInterleavedBitStream(dataCw, version, ecc);
    const { matrix: baseMatrix, isFunc, size } = setupFunctionPatterns(version);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMatrix = null;

    for (let m = 0; m < 8; m++) {
      const candidate = placeDataWithMask(baseMatrix, isFunc, bitStream, ecc, m);
      const score = computePenaltyScore(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMask = m;
        bestMatrix = candidate;
      }
    }

    return {
      version,
      size,
      ecc,
      mask: bestMask,
      matrix: bestMatrix,
      byteLength: bytes.length,
      dataCapacity: dataCapacityBytes
    };
  }

  // High-contrast festive palettes safe for smartphone scanners
  const QR_PALETTES = {
    'crimson-gold': { darkStart: '#6E0C20', darkEnd: '#A61732', eye: '#7E0E24', eyeCenter: '#C98F24', bg: '#FFFFFF' },
    'midnight-sapphire': { darkStart: '#0B2347', darkEnd: '#174A7E', eye: '#0C2C59', eyeCenter: '#1E82B5', bg: '#FFFFFF' },
    'pine-emerald': { darkStart: '#0D3827', darkEnd: '#1A5E42', eye: '#0F4430', eyeCenter: '#C8922A', bg: '#FFFFFF' },
    'gala-obsidian': { darkStart: '#17141E', darkEnd: '#352A42', eye: '#1A1622', eyeCenter: '#C5902B', bg: '#FFFFFF' },
    'classic-ink': { darkStart: '#121215', darkEnd: '#121215', eye: '#121215', eyeCenter: '#121215', bg: '#FFFFFF' }
  };

  function isFinderArea(r, c, size) {
    return (
      (r < 7 && c < 7) ||
      (r < 7 && c >= size - 7) ||
      (r >= size - 7 && c < 7)
    );
  }

  function isInEmblemCutout(r, c, size, emblem, ecc) {
    if (!emblem || emblem === 'none') return false;
    // Keep cutout compact so ECC recovers 100% effortlessly
    const ratio = ecc === 'H' ? 0.145 : ecc === 'Q' ? 0.115 : 0.0;
    if (ratio === 0) return false;
    const center = (size - 1) / 2;
    const radius = size * ratio;
    return Math.abs(r - center) <= radius && Math.abs(c - center) <= radius;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawFinderEye(ctx, x, y, cell, eyeStyle, outerColor, innerColor, bgColor) {
    const outerSize = cell * 7;
    const midOffset = cell;
    const midSize = cell * 5;
    const innerOffset = cell * 2;
    const innerSize = cell * 3;

    if (eyeStyle === 'circle') {
      const cx = x + outerSize / 2;
      const cy = y + outerSize / 2;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.arc(cx, cy, outerSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, midSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = innerColor;
      ctx.beginPath();
      ctx.arc(cx, cy, innerSize / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const rOuter = eyeStyle === 'rounded' ? cell * 1.55 : 0;
    const rMid = eyeStyle === 'rounded' ? cell * 1.05 : 0;
    const rInner = eyeStyle === 'rounded' ? cell * 0.72 : 0;

    ctx.fillStyle = outerColor;
    drawRoundedRectPath(ctx, x, y, outerSize, outerSize, rOuter);
    ctx.fill();

    ctx.fillStyle = bgColor;
    drawRoundedRectPath(ctx, x + midOffset, y + midOffset, midSize, midSize, rMid);
    ctx.fill();

    ctx.fillStyle = innerColor;
    drawRoundedRectPath(ctx, x + innerOffset, y + innerOffset, innerSize, innerSize, rInner);
    ctx.fill();
  }

  function drawCenterEmblem(ctx, cx, cy, badgeRadius, emblem, palette) {
    // Crisp white medallion backdrop with subtle gold ring
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, badgeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.eyeCenter;
    ctx.lineWidth = Math.max(2, badgeRadius * 0.1);
    ctx.beginPath();
    ctx.arc(cx, cy, badgeRadius * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    const s = badgeRadius * 0.56;
    ctx.translate(cx, cy);

    if (emblem === 'tree') {
      ctx.fillStyle = '#12633F';
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.05);
      ctx.lineTo(s * 0.62, -s * 0.25);
      ctx.lineTo(s * 0.34, -s * 0.25);
      ctx.lineTo(s * 0.8, s * 0.28);
      ctx.lineTo(s * 0.45, s * 0.28);
      ctx.lineTo(s * 0.95, s * 0.78);
      ctx.lineTo(-s * 0.95, s * 0.78);
      ctx.lineTo(-s * 0.45, s * 0.28);
      ctx.lineTo(-s * 0.8, s * 0.28);
      ctx.lineTo(-s * 0.34, -s * 0.25);
      ctx.lineTo(-s * 0.62, -s * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#73441D';
      ctx.fillRect(-s * 0.18, s * 0.78, s * 0.36, s * 0.28);

      ctx.fillStyle = '#E0A82E';
      ctx.beginPath();
      ctx.arc(0, -s * 1.08, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'snowflake') {
      ctx.strokeStyle = palette.eye;
      ctx.lineWidth = Math.max(2, s * 0.18);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s);
        ctx.moveTo(0, -s * 0.55);
        ctx.lineTo(-s * 0.24, -s * 0.76);
        ctx.moveTo(0, -s * 0.55);
        ctx.lineTo(s * 0.24, -s * 0.76);
        ctx.stroke();
        ctx.restore();
      }
    } else if (emblem === 'star') {
      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? s : s * 0.44;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (emblem === 'gift') {
      ctx.fillStyle = '#B81D36';
      drawRoundedRectPath(ctx, -s * 0.78, -s * 0.42, s * 1.56, s * 1.25, s * 0.16);
      ctx.fill();
      ctx.fillStyle = '#8F1227';
      drawRoundedRectPath(ctx, -s * 0.88, -s * 0.65, s * 1.76, s * 0.34, s * 0.12);
      ctx.fill();
      ctx.fillStyle = '#F0C05A';
      ctx.fillRect(-s * 0.15, -s * 0.65, s * 0.3, s * 1.48);
      ctx.fillRect(-s * 0.78, s * 0.08, s * 1.56, s * 0.24);
      ctx.beginPath();
      ctx.arc(-s * 0.24, -s * 0.82, s * 0.22, 0, Math.PI * 2);
      ctx.arc(s * 0.24, -s * 0.82, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'firework') {
      const rays = 10;
      for (let i = 0; i < rays; i++) {
        const ang = (Math.PI * 2 * i) / rays;
        ctx.strokeStyle = i % 2 === 0 ? palette.eye : '#D49424';
        ctx.lineWidth = Math.max(2, s * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * s * 0.26, Math.sin(ang) * s * 0.26);
        ctx.lineTo(Math.cos(ang) * s * 0.95, Math.sin(ang) * s * 0.95);
        ctx.stroke();
      }
      ctx.fillStyle = '#D49424';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderToCanvas(canvas, qrData, options = {}) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const size = qrData.size;
    const quietZone = 4;
    const totalCells = size + quietZone * 2;
    const cell = Math.min(width, height) / totalCells;
    const offsetX = (width - totalCells * cell) / 2;
    const offsetY = (height - totalCells * cell) / 2;

    const palette = QR_PALETTES[options.palette] || QR_PALETTES['crimson-gold'];
    const shape = options.shape || 'rounded';
    const eyeStyle = options.eyeStyle || 'rounded';
    const emblem = options.emblem || 'none';
    const canShowEmblem = emblem !== 'none' && (qrData.ecc === 'H' || qrData.ecc === 'Q');

    // Solid white background with full quiet zone
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    // Gradient fill for data modules
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, palette.darkStart);
    grad.addColorStop(1, palette.darkEnd);
    ctx.fillStyle = grad;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!qrData.matrix[r][c]) continue;
        if (isFinderArea(r, c, size)) continue;
        if (canShowEmblem && isInEmblemCutout(r, c, size, emblem, qrData.ecc)) continue;

        const x = offsetX + (c + quietZone) * cell;
        const y = offsetY + (r + quietZone) * cell;

        if (shape === 'dots') {
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, cell * 0.43, 0, Math.PI * 2);
          ctx.fill();
        } else if (shape === 'diamond') {
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          const half = cell * 0.48;
          ctx.beginPath();
          ctx.moveTo(cx, cy - half);
          ctx.lineTo(cx + half, cy);
          ctx.lineTo(cx, cy + half);
          ctx.lineTo(cx - half, cy);
          ctx.closePath();
          ctx.fill();
        } else if (shape === 'rounded') {
          const pad = cell * 0.06;
          drawRoundedRectPath(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.28);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    // Draw the 3 Finder Eyes crisply
    const finderCoords = [
      [0, 0],
      [0, size - 7],
      [size - 7, 0]
    ];
    for (const [fr, fc] of finderCoords) {
      drawFinderEye(
        ctx,
        offsetX + (fc + quietZone) * cell,
        offsetY + (fr + quietZone) * cell,
        cell,
        eyeStyle,
        palette.eye,
        palette.eyeCenter,
        palette.bg
      );
    }

    // Draw safe center emblem if active
    if (canShowEmblem) {
      const ratio = qrData.ecc === 'H' ? 0.145 : 0.115;
      const badgeRadius = size * cell * ratio;
      drawCenterEmblem(ctx, width / 2, height / 2, badgeRadius, emblem, palette);
    }
  }

  function renderToSvg(qrData, options = {}) {
    const size = qrData.size;
    const quietZone = 4;
    const total = size + quietZone * 2;
    const unit = 10;
    const dim = total * unit;
    const palette = QR_PALETTES[options.palette] || QR_PALETTES['crimson-gold'];
    const shape = options.shape || 'rounded';
    const emblem = options.emblem || 'none';
    const canShowEmblem = emblem !== 'none' && (qrData.ecc === 'H' || qrData.ecc === 'Q');

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim}" height="${dim}">`);
    parts.push(`<defs><linearGradient id="qrGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${palette.darkStart}"/><stop offset="100%" stop-color="${palette.darkEnd}"/></linearGradient></defs>`);
    parts.push(`<rect width="${dim}" height="${dim}" fill="${palette.bg}"/>`);

    parts.push('<g fill="url(#qrGrad)">');
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!qrData.matrix[r][c]) continue;
        if (isFinderArea(r, c, size)) continue;
        if (canShowEmblem && isInEmblemCutout(r, c, size, emblem, qrData.ecc)) continue;

        const x = (c + quietZone) * unit;
        const y = (r + quietZone) * unit;

        if (shape === 'dots') {
          parts.push(`<circle cx="${x + unit / 2}" cy="${y + unit / 2}" r="${(unit * 0.43).toFixed(2)}"/>`);
        } else if (shape === 'diamond') {
          const cx = x + unit / 2;
          const cy = y + unit / 2;
          const h = unit * 0.48;
          parts.push(`<polygon points="${cx},${cy - h} ${cx + h},${cy} ${cx},${cy + h} ${cx - h},${cy}"/>`);
        } else if (shape === 'rounded') {
          parts.push(`<rect x="${x + 0.6}" y="${y + 0.6}" width="${unit - 1.2}" height="${unit - 1.2}" rx="2.6"/>`);
        } else {
          parts.push(`<rect x="${x}" y="${y}" width="${unit}" height="${unit}"/>`);
        }
      }
    }
    parts.push('</g>');

    // Finder patterns
    const eyeStyle = options.eyeStyle || 'rounded';
    const finders = [[0, 0], [0, size - 7], [size - 7, 0]];
    for (const [fr, fc] of finders) {
      const fx = (fc + quietZone) * unit;
      const fy = (fr + quietZone) * unit;
      if (eyeStyle === 'circle') {
        const cx = fx + 3.5 * unit;
        const cy = fy + 3.5 * unit;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${3.5 * unit}" fill="${palette.eye}"/>`);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${2.5 * unit}" fill="${palette.bg}"/>`);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${1.5 * unit}" fill="${palette.eyeCenter}"/>`);
      } else {
        const ro = eyeStyle === 'rounded' ? 15 : 0;
        const rm = eyeStyle === 'rounded' ? 10 : 0;
        const ri = eyeStyle === 'rounded' ? 7 : 0;
        parts.push(`<rect x="${fx}" y="${fy}" width="${7 * unit}" height="${7 * unit}" rx="${ro}" fill="${palette.eye}"/>`);
        parts.push(`<rect x="${fx + unit}" y="${fy + unit}" width="${5 * unit}" height="${5 * unit}" rx="${rm}" fill="${palette.bg}"/>`);
        parts.push(`<rect x="${fx + 2 * unit}" y="${fy + 2 * unit}" width="${3 * unit}" height="${3 * unit}" rx="${ri}" fill="${palette.eyeCenter}"/>`);
      }
    }

    if (canShowEmblem) {
      const ratio = qrData.ecc === 'H' ? 0.145 : 0.115;
      const rad = size * unit * ratio;
      const c = dim / 2;
      parts.push(`<circle cx="${c}" cy="${c}" r="${rad.toFixed(1)}" fill="#FFFFFF"/>`);
      parts.push(`<circle cx="${c}" cy="${c}" r="${(rad * 0.88).toFixed(1)}" fill="none" stroke="${palette.eyeCenter}" stroke-width="${Math.max(2, rad * 0.1).toFixed(1)}"/>`);
      const s = rad * 0.56;
      if (emblem === 'tree') {
        parts.push(
          `<polygon points="${c},${c - s * 1.05} ${c + s * 0.62},${c - s * 0.25} ${c + s * 0.34},${c - s * 0.25} ${c + s * 0.8},${c + s * 0.28} ${c + s * 0.45},${c + s * 0.28} ${c + s * 0.95},${c + s * 0.78} ${c - s * 0.95},${c + s * 0.78} ${c - s * 0.45},${c + s * 0.28} ${c - s * 0.8},${c + s * 0.28} ${c - s * 0.34},${c - s * 0.25} ${c - s * 0.62},${c - s * 0.25}" fill="#12633F"/>`
        );
        parts.push(`<rect x="${c - s * 0.18}" y="${c + s * 0.78}" width="${s * 0.36}" height="${s * 0.28}" fill="#73441D"/>`);
        parts.push(`<circle cx="${c}" cy="${c - s * 1.08}" r="${(s * 0.18).toFixed(1)}" fill="#E0A82E"/>`);
      } else if (emblem === 'snowflake') {
        for (let i = 0; i < 6; i++) {
          const deg = i * 60;
          parts.push(
            `<g transform="translate(${c},${c}) rotate(${deg})" stroke="${palette.eye}" stroke-width="${Math.max(2, s * 0.18).toFixed(1)}" stroke-linecap="round">` +
            `<line x1="0" y1="0" x2="0" y2="${-s.toFixed(1)}"/>` +
            `<line x1="0" y1="${(-s * 0.55).toFixed(1)}" x2="${(-s * 0.24).toFixed(1)}" y2="${(-s * 0.76).toFixed(1)}"/>` +
            `<line x1="0" y1="${(-s * 0.55).toFixed(1)}" x2="${(s * 0.24).toFixed(1)}" y2="${(-s * 0.76).toFixed(1)}"/>` +
            `</g>`
          );
        }
      } else if (emblem === 'star') {
        const starPts = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? s : s * 0.44;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          starPts.push(`${(c + Math.cos(a) * r).toFixed(1)},${(c + Math.sin(a) * r).toFixed(1)}`);
        }
        parts.push(`<polygon points="${starPts.join(' ')}" fill="#D99B26"/>`);
      } else if (emblem === 'gift') {
        parts.push(`<rect x="${(c - s * 0.78).toFixed(1)}" y="${(c - s * 0.42).toFixed(1)}" width="${(s * 1.56).toFixed(1)}" height="${(s * 1.25).toFixed(1)}" rx="${(s * 0.16).toFixed(1)}" fill="#B81D36"/>`);
        parts.push(`<rect x="${(c - s * 0.88).toFixed(1)}" y="${(c - s * 0.65).toFixed(1)}" width="${(s * 1.76).toFixed(1)}" height="${(s * 0.34).toFixed(1)}" rx="${(s * 0.12).toFixed(1)}" fill="#8F1227"/>`);
        parts.push(`<rect x="${(c - s * 0.15).toFixed(1)}" y="${(c - s * 0.65).toFixed(1)}" width="${(s * 0.3).toFixed(1)}" height="${(s * 1.48).toFixed(1)}" fill="#F0C05A"/>`);
        parts.push(`<rect x="${(c - s * 0.78).toFixed(1)}" y="${(c + s * 0.08).toFixed(1)}" width="${(s * 1.56).toFixed(1)}" height="${(s * 0.24).toFixed(1)}" fill="#F0C05A"/>`);
      } else if (emblem === 'firework') {
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10;
          const stroke = i % 2 === 0 ? palette.eye : '#D49424';
          parts.push(
            `<line x1="${(c + Math.cos(ang) * s * 0.26).toFixed(1)}" y1="${(c + Math.sin(ang) * s * 0.26).toFixed(1)}" ` +
            `x2="${(c + Math.cos(ang) * s * 0.95).toFixed(1)}" y2="${(c + Math.sin(ang) * s * 0.95).toFixed(1)}" ` +
            `stroke="${stroke}" stroke-width="${Math.max(2, s * 0.16).toFixed(1)}" stroke-linecap="round"/>`
          );
        }
        parts.push(`<circle cx="${c}" cy="${c}" r="${(s * 0.2).toFixed(1)}" fill="#D49424"/>`);
      }
    }

    parts.push('</svg>');
    return parts.join('');
  }

  global.FestiveQR = {
    encode,
    renderToCanvas,
    renderToSvg,
    PALETTES: QR_PALETTES
  };
})(window);
