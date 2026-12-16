'use strict';
/*
  Gera o GIF em pixel art do gatinho alien verde pilotando uma nave,
  desviando de planetas e asteroides. O GIF repete para sempre e a volta
  emenda certinho (o ultimo quadro encaixa no primeiro).

  Uso:   node gerar-gato-nave_2026-12-16.js
  Saida: gato-alien-nave_2026-12-16.gif (na mesma pasta do script)
  Extra: node gerar-gato-nave_2026-12-16.js --previa
         tambem salva 2 PNGs de conferencia (quadros lado a lado e a nave grande)

  Sem nenhuma biblioteca de fora: o desenho, o GIF e o PNG sao feitos aqui.
  O gatinho usa as mesmas cores do gato-alien-digitando_2026-12-14.gif.
*/
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const W = 192, H = 96;   // grade pequena: 1 quadradinho = 1 pixel do joguinho
const ESCALA = 6;        // ampliacao sem borrar (1152 x 576 no final: ocupa a largura toda do perfil)
const N = 96;            // quadros na volta completa
const ATRASO = 6;        // centesimos de segundo por quadro (96 x 0,06 = 5,76 s)
const VEL = 5;           // velocidade de planetas e asteroides (pixels por quadro)
const NAVE_X = 26;       // canto esquerdo da nave
const SAIDA = path.join(__dirname, 'gato-alien-nave_2026-12-16.gif');

// ---------- paleta ----------
const PALETA = [
  ['FUNDO', [7, 9, 18]],
  ['EST1', [52, 60, 96]], ['EST2', [120, 132, 182]], ['EST3', [236, 240, 255]],
  ['K', [14, 16, 30]],
  ['CASCO_L', [218, 224, 240]], ['CASCO', [150, 162, 196]], ['CASCO_S', [86, 94, 136]],
  ['VERMELHO', [232, 72, 104]],
  ['VIDRO', [46, 104, 140]], ['VIDRO_L', [170, 235, 250]],
  ['GATO', [78, 170, 84]], ['GATO_S', [44, 108, 62]], ['GATO_L', [138, 228, 176]],
  ['OLHO', [8, 10, 20]], ['BRILHO', [214, 255, 240]],
  ['FOGO_BR', [255, 250, 220]], ['FOGO_AM', [255, 222, 96]], ['FOGO_LA', [255, 146, 52]], ['FOGO_VM', [214, 62, 48]],
  ['FAROL', [255, 214, 92]],
  ['PL_L', [246, 186, 104]], ['PL', [222, 140, 70]], ['PL_F', [196, 112, 58]], ['PL_S', [140, 78, 48]],
  ['AN_L', [240, 214, 150]], ['AN', [190, 160, 110]], ['AN_S', [120, 100, 76]],
  ['PR_L', [190, 140, 236]], ['PR', [146, 94, 200]], ['PR_S', [88, 56, 136]], ['PR_C', [112, 70, 166]],
  ['PA_L', [120, 180, 250]], ['PA', [64, 124, 214]], ['PA_S', [36, 70, 140]],
  ['PV_L', [130, 220, 150]], ['PV', [86, 176, 112]], ['PV_S', [48, 112, 84]],
  ['GELO', [230, 240, 255]], ['GELO_S', [150, 170, 210]],
  ['AS_L', [168, 158, 146]], ['AS', [116, 106, 98]], ['AS_S', [70, 64, 62]], ['AS_C', [88, 80, 76]],
];
const C = {};
PALETA.forEach(([nome], i) => { C[nome] = i; });

// ---------- nave com o gatinho (desenhada pixel a pixel, olhando para a direita) ----------
const NAVE = [
  '..............kkkkk...........',
  '............kksGGgckk.........',
  '...........kGssggccggk........',
  '...k......kgscccccccggk.......',
  '...kk.....kgscebcebclgk.......',
  '...krk...kggsceeceeclggk......',
  '...krrk..kgsscccscsclggk......',
  '...krrrk.kgsccccccccclgk......',
  '...' + 'k'.repeat(23) + '....',
  '...k' + 'w'.repeat(22) + 'k...',
  '.kdk' + 'w'.repeat(20) + 'hyyk..',
  'kddk' + 'h'.repeat(22) + 'yhk.',
  'kddk' + 'r'.repeat(24) + 'k.',
  '.kdk' + 'h'.repeat(23) + 'k..',
  '...k' + 'd'.repeat(22) + 'k...',
  '...' + 'k'.repeat(23) + '....',
  '...krrrk' + '.'.repeat(22),
  '...krrk' + '.'.repeat(23),
  '...krk' + '.'.repeat(24),
  '...kk' + '.'.repeat(25),
];
const NAVE_L = 30, NAVE_A = NAVE.length;
NAVE.forEach((linha, i) => {
  if (linha.length !== NAVE_L) throw new Error(`linha ${i} da nave tem ${linha.length} em vez de ${NAVE_L}`);
});

// fogo do motor: 3 jeitos, um por quadro (fica tremendo)
const FOGOS = [
  ['....ROOY', '.RROOYYB', '..RROYYB', '.....ROY'],
  ['...RROOY', 'RROOYYYB', '.RROOYYB', '....RROY'],
  ['.....ROY', '..RROYYB', 'RRROOYYB', '...RROOY'],
];

const LETRA = {
  k: C.K, g: C.VIDRO, G: C.VIDRO_L, c: C.GATO, s: C.GATO_S, l: C.GATO_L, e: C.OLHO, b: C.BRILHO,
  w: C.CASCO_L, h: C.CASCO, d: C.CASCO_S, r: C.VERMELHO, y: C.FAROL,
  B: C.FOGO_BR, Y: C.FOGO_AM, O: C.FOGO_LA, R: C.FOGO_VM,
};

// ---------- ajudantes ----------
const mod = (a, n) => ((a % n) + n) % n;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function novoQuadro() {
  return { img: new Uint8Array(W * H).fill(C.FUNDO), obst: new Uint8Array(W * H), nave: new Uint8Array(W * H) };
}
function pinta(q, x, y, cor, camada) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x;
  q.img[i] = cor;
  if (camada) q[camada][i] = 1;
}

// ---------- estrelas (3 camadas, cada uma numa velocidade) ----------
const rnd = mulberry32(20261216);
const ESTRELAS_LONGE = Array.from({ length: 22 }, () => ({ x: Math.floor(rnd() * 96), y: Math.floor(rnd() * H), fase: Math.floor(rnd() * 16) }));
const ESTRELAS_MEIO = Array.from({ length: 16 }, () => ({ x: Math.floor(rnd() * 192), y: Math.floor(rnd() * H) }));
const ESTRELAS_PERTO = Array.from({ length: 7 }, () => ({ x: Math.floor(rnd() * 384), y: Math.floor(rnd() * H) }));

function estrelas(q, t) {
  for (const e of ESTRELAS_LONGE) {          // 1 pixel por quadro, repete a cada 96
    for (const rep of [0, 96]) {
      const x = mod(e.x - t, 96) + rep;
      pinta(q, x, e.y, mod(t + e.fase, 16) < 3 ? C.EST2 : C.EST1);
    }
  }
  for (const e of ESTRELAS_MEIO) pinta(q, mod(e.x - 2 * t, 192), e.y, C.EST2);
  for (const e of ESTRELAS_PERTO) {          // rapidinhas, com rastro
    const x = mod(e.x - 4 * t, 384);
    pinta(q, x, e.y, C.EST3);
    pinta(q, x + 1, e.y, C.EST2);
    pinta(q, x + 2, e.y, C.EST1);
  }
}

// ---------- caminho da nave (sobe e desce para desviar) ----------
// [quadro, altura do meio da nave]; o ultimo e o primeiro + 96 (volta emendada)
const ROTA = [[4, 24], [14, 24], [27, 48], [38, 48], [50, 70], [62, 70], [75, 38], [86, 38], [100, 24]];
function alturaNave(t) {
  let tt = mod(t, N);
  if (tt < ROTA[0][0]) tt += N;
  for (let i = 0; i < ROTA.length - 1; i++) {
    const [t0, y0] = ROTA[i], [t1, y1] = ROTA[i + 1];
    if (tt >= t0 && tt <= t1) {
      const s = (tt - t0) / (t1 - t0);
      return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * s)) / 2;
    }
  }
  throw new Error('rota sem trecho para ' + t);
}
function topoNave(t) {
  const balanco = Math.round(Math.sin(2 * Math.PI * 4 * mod(t, N) / N));   // balancinho de 1 pixel
  return Math.round(alturaNave(t)) - 10 + balanco;
}
function inclinacao(t) {
  const dy = alturaNave(t + 1) - alturaNave(t - 1);
  return dy > 1.6 ? 1 : dy < -1.6 ? -1 : 0;                         // 1 = bico para baixo
}
const piscando = (t) => [20, 21, 68, 69].includes(mod(t, N));

function nave(q, t) {
  const topo = topoNave(t), inc = inclinacao(t);
  const desloca = (sx) => (sx >= 24 ? inc : sx <= 5 ? -inc : 0);
  // fumacinha que fica para tras
  for (let a = 2 + mod(t, 2); a <= 10; a += 2) {
    const tn = t - a;
    const tremido = Math.floor(mulberry32(mod(tn, N) + 7)() * 3) - 1;
    const x = NAVE_X - 9 - 2 * a, y = topoNave(tn) + 11 + tremido;
    const cor = a <= 3 ? C.FOGO_AM : a <= 5 ? C.FOGO_LA : a <= 7 ? C.FOGO_VM : C.EST1;
    pinta(q, x, y, cor);
    if (a <= 5) pinta(q, x + 1, y, cor);
  }
  // fogo
  const fogo = FOGOS[mod(t, 3)];
  fogo.forEach((linha, fy) => {
    [...linha].forEach((ch, fx) => {
      if (ch !== '.') pinta(q, NAVE_X - 8 + fx, topo + 10 + fy - inc, LETRA[ch]);
    });
  });
  // nave + gatinho
  NAVE.forEach((linha, sy) => {
    [...linha].forEach((ch, sx) => {
      if (ch === '.') return;
      if (piscando(t) && (ch === 'e' || ch === 'b')) ch = sy === 5 ? 's' : 'c';
      pinta(q, NAVE_X + sx, topo + sy + desloca(sx), LETRA[ch], 'nave');
    });
  });
}

// ---------- planetas e asteroides ----------
function nivel(lum, x, y) {          // 2 = claro, 1 = meio, 0 = sombra (com xadrez na divisa)
  const xadrez = (x + y) & 1;
  if (lum > 0.62) return 2;
  if (lum > 0.5) return xadrez ? 2 : 1;
  if (lum > 0.02) return 1;
  if (lum > -0.14) return xadrez ? 1 : 0;
  return 0;
}
const luz = (nx, ny, nz) => -0.55 * nx - 0.6 * ny + 0.58 * nz;   // sol em cima, a esquerda
const voltaPi = (a) => mod(a + Math.PI, 2 * Math.PI) - Math.PI;

function esfera(q, cx, cy, r, cor) {
  const r2 = (r + 0.5) * (r + 0.5);
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
    for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy > r2) continue;
      const nx = Math.max(-1, Math.min(1, dx / (r + 0.5)));
      const ny = Math.max(-1, Math.min(1, dy / (r + 0.5)));
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      pinta(q, x, y, cor(nx, ny, nz, x, y), 'obst');
    }
  }
}

function planetaAnel(q, cx, cy, r) {
  const rx = 21, ry = 5, ang = -0.25, ca = Math.cos(ang), sa = Math.sin(ang);
  const anel = (frente) => {
    for (let y = cy - 10; y <= cy + 10; y++) {
      for (let x = cx - 23; x <= cx + 23; x++) {
        const dx = x - cx, dy = y - cy;
        const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        const e = (u / rx) ** 2 + (v / ry) ** 2;
        if (e > 1 || e < 0.55 || (v >= 0) !== frente) continue;
        const cor = e < 0.68 ? C.AN : e < 0.76 ? C.AN_S : e < 0.9 ? C.AN_L : C.AN;
        pinta(q, x, y, cor, 'obst');
      }
    }
  };
  anel(false);
  esfera(q, cx, cy, r, (nx, ny, nz, x, y) => {
    const n = nivel(luz(nx, ny, nz), x, y);
    const faixa = Math.floor((Math.asin(ny) + 2) * 2.6) % 2;
    return n === 2 ? C.PL_L : n === 1 ? (faixa ? C.PL_F : C.PL) : C.PL_S;
  });
  anel(true);
}

const CRATERAS = [[0.3, -0.3, 0.35], [2.0, 0.4, 0.45], [3.6, -0.1, 0.3], [4.9, 0.5, 0.25], [1.2, 0.8, 0.22], [5.6, -0.6, 0.3]];
function planetaRoxo(q, cx, cy, r, t) {
  const giro = 2 * Math.PI * t / N;
  esfera(q, cx, cy, r, (nx, ny, nz, x, y) => {
    const n = nivel(luz(nx, ny, nz), x, y);
    const lon = Math.atan2(nx, nz) + giro, lat = Math.asin(ny);
    for (const [lon0, lat0, tam] of CRATERAS) {
      const dl = voltaPi(lon - lon0);
      if (Math.hypot(dl * Math.cos(lat), lat - lat0) < tam) return n === 0 ? C.PR_S : C.PR_C;
    }
    return n === 2 ? C.PR_L : n === 1 ? C.PR : C.PR_S;
  });
}

function planetaAzul(q, cx, cy, r, t) {
  const giro = 2 * Math.PI * t / N;
  esfera(q, cx, cy, r, (nx, ny, nz, x, y) => {
    const n = nivel(luz(nx, ny, nz), x, y);
    const lon = Math.atan2(nx, nz) + giro, lat = Math.asin(ny);
    if (Math.abs(lat) > 1.15) return n === 0 ? C.GELO_S : C.GELO;
    const terra = Math.sin(2 * lon + 1.3) * 0.6 + Math.sin(3 * lon - 0.7 + 2 * lat) * 0.5 + Math.cos(5 * lat + lon) * 0.35;
    if (terra > 0.45) return n === 2 ? C.PV_L : n === 1 ? C.PV : C.PV_S;
    return n === 2 ? C.PA_L : n === 1 ? C.PA : C.PA_S;
  });
}

function asteroide(q, cx, cy, r, voltas, semente, t) {
  const giro = 2 * Math.PI * voltas * t / N;
  const cg = Math.cos(-giro), sg = Math.sin(-giro);
  const buracos = [[0.35, -0.2, 0.28], [-0.3, 0.3, 0.22], [0.1, 0.45, 0.16]];
  const lim = Math.ceil(r * 1.45);
  for (let y = cy - lim; y <= cy + lim; y++) {
    for (let x = cx - lim; x <= cx + lim; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      const th = Math.atan2(dy, dx) - giro;
      const rr = r * (1 + 0.2 * Math.sin(3 * th + semente * 1.7) + 0.12 * Math.sin(5 * th + semente * 2.3) + 0.06 * Math.sin(7 * th));
      if (d > rr + 0.3) continue;
      const qd = Math.min(1, d / rr);
      const nx = dx / rr, ny = dy / rr, nz = Math.sqrt(Math.max(0, 1 - qd * qd));
      const n = nivel(luz(nx, ny, nz), x, y);
      const lx = (dx * cg - dy * sg) / r, ly = (dx * sg + dy * cg) / r;
      const buraco = buracos.some(([bx, by, br]) => Math.hypot(lx - bx, ly - by) < br);
      const cor = buraco && n > 0 ? C.AS_C : n === 2 ? C.AS_L : n === 1 ? C.AS : C.AS_S;
      pinta(q, x, y, cor, 'obst');
    }
  }
}

// Cada obstaculo passa pela nave (x = 40) no quadro "tp" e da 1 volta por GIF.
const xObst = (tp, t) => mod(104 + VEL * (tp - t), VEL * N) - 64;
const OBSTACULOS = [
  { tp: 8, desenha: (q, x, t) => planetaAnel(q, x, 50, 12) },
  { tp: 32, desenha: (q, x, t) => asteroide(q, x, 24, 7, 1, 1, t) },
  { tp: 33, desenha: (q, x, t) => asteroide(q, x, 74, 8, -1, 2, t) },
  { tp: 56, desenha: (q, x, t) => planetaRoxo(q, x, 41, 14, t) },
  { tp: 78, desenha: (q, x, t) => asteroide(q, x, 16, 5, 2, 3, t) },
  { tp: 80, desenha: (q, x, t) => planetaAzul(q, x, 64, 11, t) },
];

function quadro(t) {
  const q = novoQuadro();
  estrelas(q, t);
  for (const o of OBSTACULOS) {
    const x = xObst(o.tp, t);
    if (x > -40 && x < W + 40) o.desenha(q, x, t);
  }
  nave(q, t);
  return q;
}

// ---------- conferencia: a nave encosta em algo? ----------
function conferir(quadros) {
  let encostos = 0, menor = Infinity;
  quadros.forEach((q) => {
    const navePx = [], obstPx = [];
    for (let i = 0; i < W * H; i++) {
      if (q.nave[i]) navePx.push(i);
      if (q.obst[i]) obstPx.push(i);
    }
    for (const a of navePx) {
      const ax = a % W, ay = (a / W) | 0;
      for (const b of obstPx) {
        const d = Math.hypot(ax - b % W, ay - ((b / W) | 0));
        if (d < menor) menor = d;
        if (d < 1.5) encostos++;
      }
    }
  });
  return { encostos, menor };
}

// ---------- GIF (feito a mao, sem biblioteca) ----------
function lzw(indices, minBits) {
  const limpa = 1 << minBits, fim = limpa + 1;
  const tabela = new Int32Array(4096 * 256), geracao = new Int32Array(4096 * 256);
  let ger = 1, proximo = fim + 1, bits = minBits + 1;
  const saida = [];
  let acc = 0, nAcc = 0;
  const escreve = (codigo) => {
    acc |= codigo << nAcc; nAcc += bits;
    while (nAcc >= 8) { saida.push(acc & 255); acc >>>= 8; nAcc -= 8; }
  };
  escreve(limpa);
  let atual = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i], chave = (atual << 8) | k;
    if (geracao[chave] === ger) { atual = tabela[chave]; continue; }
    escreve(atual);
    if (proximo === 4096) {
      escreve(limpa);
      ger++; proximo = fim + 1; bits = minBits + 1;
    } else {
      if (proximo >= (1 << bits)) bits++;
      tabela[chave] = proximo++; geracao[chave] = ger;
    }
    atual = k;
  }
  escreve(atual);
  escreve(fim);
  if (nAcc > 0) saida.push(acc & 255);
  return saida;
}

function ampliar(img) {
  const L = W * ESCALA, A = H * ESCALA, out = new Uint8Array(L * A);
  for (let y = 0; y < A; y++) {
    const yo = ((y / ESCALA) | 0) * W;
    for (let x = 0; x < L; x++) out[y * L + x] = img[yo + ((x / ESCALA) | 0)];
  }
  return out;
}

function salvarGif(quadros, arquivo) {
  const L = W * ESCALA, A = H * ESCALA, bitsCor = 6, nCores = 1 << bitsCor;
  if (PALETA.length > nCores) throw new Error('cores demais');
  const b = [];
  const u16 = (v) => b.push(v & 255, (v >> 8) & 255);
  b.push(...Buffer.from('GIF89a'));
  u16(L); u16(A); b.push(0x80 | ((bitsCor - 1) << 4) | (bitsCor - 1), 0, 0);
  for (let i = 0; i < nCores; i++) b.push(...(PALETA[i] ? PALETA[i][1] : [0, 0, 0]));
  // repetir para sempre
  b.push(0x21, 0xFF, 0x0B, ...Buffer.from('NETSCAPE2.0'), 0x03, 0x01); u16(0); b.push(0x00);
  const partes = [Buffer.from(b)];
  for (const q of quadros) {
    const c = [0x21, 0xF9, 0x04, 0x04, ATRASO & 255, ATRASO >> 8, 0x00, 0x00,
      0x2C, 0, 0, 0, 0, L & 255, L >> 8, A & 255, A >> 8, 0x00, bitsCor];
    const dados = lzw(ampliar(q.img), bitsCor);
    for (let i = 0; i < dados.length; i += 255) {
      const pedaco = dados.slice(i, i + 255);
      c.push(pedaco.length);
      for (const v of pedaco) c.push(v);
    }
    c.push(0x00);
    partes.push(Buffer.from(c));
  }
  partes.push(Buffer.from([0x3B]));
  fs.writeFileSync(arquivo, Buffer.concat(partes));
}

// ---------- PNG de conferencia ----------
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const v of buf) c = CRC[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function salvarPng(rgb, L, A, arquivo) {
  const bloco = (tipo, dados) => {
    const t = Buffer.from(tipo), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(dados.length); crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
    return Buffer.concat([len, t, dados, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(L, 0); ihdr.writeUInt32BE(A, 4); ihdr[8] = 8; ihdr[9] = 2;
  const cru = Buffer.alloc((L * 3 + 1) * A);
  for (let y = 0; y < A; y++) rgb.copy(cru, y * (L * 3 + 1) + 1, y * L * 3, (y + 1) * L * 3);
  fs.writeFileSync(arquivo, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr),
    bloco('IDAT', zlib.deflateSync(cru)), bloco('IEND', Buffer.alloc(0)),
  ]));
}
function folha(imgs, colunas, esc, gap) {
  const linhas = Math.ceil(imgs.length / colunas);
  const L = colunas * (W * esc + gap) + gap, A = linhas * (H * esc + gap) + gap;
  const rgb = Buffer.alloc(L * A * 3, 40);
  imgs.forEach((img, n) => {
    const ox = gap + (n % colunas) * (W * esc + gap), oy = gap + ((n / colunas) | 0) * (H * esc + gap);
    for (let y = 0; y < H * esc; y++) for (let x = 0; x < W * esc; x++) {
      const cor = PALETA[img[((y / esc) | 0) * W + ((x / esc) | 0)]][1];
      const p = ((oy + y) * L + ox + x) * 3;
      rgb[p] = cor[0]; rgb[p + 1] = cor[1]; rgb[p + 2] = cor[2];
    }
  });
  return { rgb, L, A };
}

// ---------- principal ----------
function main() {
  const quadros = Array.from({ length: N }, (_, t) => quadro(t));
  salvarGif(quadros, SAIDA);
  const { encostos, menor } = conferir(quadros);
  // a volta emenda? o quadro 96 tem que ser igual ao quadro 0
  const q96 = quadro(N), emenda = Buffer.compare(Buffer.from(q96.img), Buffer.from(quadros[0].img)) === 0;
  const tam = fs.statSync(SAIDA).size;
  console.log(`Salvo: ${path.basename(SAIDA)}`);
  console.log(`Tamanho: ${W * ESCALA} x ${H * ESCALA} pixels, ${N} quadros, ${(N * ATRASO / 100).toFixed(2)} s por volta, ${(tam / 1024).toFixed(0)} KB`);
  console.log(`Volta emendada (quadro 96 = quadro 0): ${emenda ? 'sim' : 'NAO'}`);
  console.log(`Encostos da nave em planeta ou asteroide: ${encostos}; menor distancia: ${menor.toFixed(1)} pixels do joguinho`);
  if (process.argv.includes('--previa')) {
    const escolhidos = [0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88].map((t) => quadros[t].img);
    const f = folha(escolhidos, 3, 2, 6);
    salvarPng(f.rgb, f.L, f.A, path.join(__dirname, 'previa-quadros.png'));
    // a nave grande, sozinha
    const q = novoQuadro();
    q.img.fill(C.FUNDO);
    const so = { img: new Uint8Array(W * H).fill(C.FUNDO), obst: new Uint8Array(W * H), nave: new Uint8Array(W * H) };
    nave(so, 0);
    const recorte = new Uint8Array(W * H).fill(C.FUNDO);
    const topo = topoNave(0);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 48; x++) {
      const sx = NAVE_X - 12 + x, sy = topo - 2 + y;
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) recorte[y * W + x] = so.img[sy * W + sx];
    }
    const esc = 12, L = 48 * esc, A = 26 * esc, rgb = Buffer.alloc(L * A * 3);
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      const cor = PALETA[recorte[((y / esc) | 0) * W + ((x / esc) | 0)]][1];
      const p = (y * L + x) * 3;
      rgb[p] = cor[0]; rgb[p + 1] = cor[1]; rgb[p + 2] = cor[2];
    }
    salvarPng(rgb, L, A, path.join(__dirname, 'previa-nave.png'));
    console.log('Previas: previa-quadros.png e previa-nave.png');
  }
}

main();
