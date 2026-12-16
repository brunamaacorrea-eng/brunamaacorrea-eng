'use strict';
/*
  Gera a faixa verde alien do topo do perfil, em pixel art.
  Usa as mesmas cores do gato-alien-nave_2026-12-16.gif.

  Uso:   node gerar-faixa-verde_2026-12-16.js
  Saida: faixa-verde-alien_2026-12-16.svg (na mesma pasta do script)

  Sem nenhuma biblioteca de fora e sem nada carregado de outro site:
  o SVG so tem quadradinhos e um brilho que pisca nas estrelinhas.
*/
const fs = require('fs');
const path = require('path');

const W = 192, H = 20;     // grade pequena: 1 quadradinho = 1 pixel
const ESCALA = 3;          // 576 x 60 no final (mesma largura da nave)
const SAIDA = path.join(__dirname, 'faixa-verde-alien_2026-12-16.svg');

// ---------- cores (iguais as da nave) ----------
const COR = {
  FUNDO: '#070912',
  GATO: '#4eaa54', GATO_S: '#2c6c3e', GATO_L: '#8ae4b0',
  CASCO: '#96a2c4', VIDRO_L: '#aaebfa', FAROL: '#ffd65c',
};

// ---------- letras 5 x 7 ----------
const LETRAS = {
  B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'],
  R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'],
  U: ['1...1', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'],
  N: ['1...1', '11..1', '1.1.1', '1..11', '1...1', '1...1', '1...1'],
  A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'],
};
const NOME = 'BRUNA';
const TAM = 2;             // cada ponto da letra vira 2 x 2 quadradinhos
const VAO = 2;             // espaco entre letras (em pontos de letra)

// ---------- navezinha (k = escuro, b = vidro, c = casco, y = farol) ----------
const NAVINHA = [
  '....kkk....',
  '...kbbbk...',
  '.kkkkkkkkk.',
  'kcycccccyck',
  '.kkkkkkkkk.',
];
const CORES_NAVINHA = { k: COR.FUNDO, b: COR.VIDRO_L, c: COR.CASCO, y: COR.FAROL };

// ---------- grade ----------
const grade = Array.from({ length: H }, () => new Array(W).fill(null));
const ocupado = Array.from({ length: H }, () => new Array(W).fill(false));
function pinta(x, y, cor) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  grade[y][x] = cor; ocupado[y][x] = true;
}

// nome no meio, com sombra verde escura 1 quadradinho para baixo e para a direita
const largNome = NOME.length * 5 * TAM + (NOME.length - 1) * VAO * TAM;
const x0 = Math.floor((W - largNome) / 2);
const y0 = Math.floor((H - 7 * TAM) / 2);
for (const [camada, dx, cor] of [['sombra', 1, COR.GATO_S], ['letra', 0, COR.FUNDO]]) {
  [...NOME].forEach((ch, i) => {
    const lx = x0 + i * (5 + VAO) * TAM;
    LETRAS[ch].forEach((linha, ly) => [...linha].forEach((p, px) => {
      if (p !== '1') return;
      for (let a = 0; a < TAM; a++) for (let b = 0; b < TAM; b++) {
        pinta(lx + px * TAM + b + dx, y0 + ly * TAM + a + dx, cor);
      }
    }));
  });
}

// duas navezinhas, uma de cada lado do nome
const navY = Math.floor((H - NAVINHA.length) / 2);
for (const nx of [x0 - 11 - 14, x0 + largNome + 14]) {
  NAVINHA.forEach((linha, y) => [...linha].forEach((p, x) => {
    if (p !== '.') pinta(nx + x, navY + y, CORES_NAVINHA[p]);
  }));
}

// estrelinhas verde-claras em lugares fixos (sempre as mesmas a cada vez que gera)
let semente = 20261216;
function sorteio() { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; }
const estrelas = [];
for (let t = 0; estrelas.length < 22 && t < 2000; t++) {
  const x = 2 + Math.floor(sorteio() * (W - 4));
  const y = 3 + Math.floor(sorteio() * (H - 6));
  let livre = true;
  for (let a = -2; a <= 2 && livre; a++) for (let b = -3; b <= 3; b++) {
    const yy = y + a, xx = x + b;
    if (yy >= 0 && yy < H && xx >= 0 && xx < W && ocupado[yy][xx]) { livre = false; break; }
  }
  if (!livre) continue;
  const grande = sorteio() < 0.3;
  estrelas.push({ x, y, grande, grupo: estrelas.length % 3 });
  ocupado[y][x] = true;
  if (grande) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ocupado[y + a][x + b] = true;
}

// ---------- SVG ----------
function corridas(cor) {
  // junta quadradinhos vizinhos da mesma cor numa linha so (arquivo menor)
  const r = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (grade[y][x] !== cor) { x++; continue; }
      let fim = x; while (fim + 1 < W && grade[y][fim + 1] === cor) fim++;
      r.push(`<rect x="${x}" y="${y}" width="${fim - x + 1}" height="1"/>`);
      x = fim + 1;
    }
  }
  return r.join('');
}
const usadas = [...new Set(grade.flat().filter(Boolean))];
const desenho = usadas.map((c) => `<g fill="${c}">${corridas(c)}</g>`).join('\n  ');
const estrelasSvg = [0, 1, 2].map((g) => `<g class="e e${g}" fill="${COR.GATO_L}">` + estrelas
  .filter((e) => e.grupo === g)
  .map((e) => e.grande
    ? `<rect x="${e.x - 1}" y="${e.y}" width="3" height="1"/><rect x="${e.x}" y="${e.y - 1}" width="1" height="3"/>`
    : `<rect x="${e.x}" y="${e.y}" width="1" height="1"/>`)
  .join('') + '</g>').join('\n  ');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * ESCALA}" height="${H * ESCALA}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="Faixa verde alien com o nome BRUNA em pixel art">
  <title>Faixa verde alien com o nome BRUNA</title>
  <style>
    .e { animation: piscar 2.4s steps(1) infinite; }
    .e1 { animation-delay: -0.8s; }
    .e2 { animation-delay: -1.6s; }
    @keyframes piscar { 0% { opacity: 1; } 66% { opacity: 0.25; } }
    @media (prefers-reduced-motion: reduce) { .e { animation: none; } }
  </style>
  <rect width="${W}" height="${H}" fill="${COR.GATO}"/>
  <rect width="${W}" height="2" fill="${COR.GATO_L}"/>
  <rect y="${H - 2}" width="${W}" height="2" fill="${COR.GATO_S}"/>
  <rect y="${H - 1}" width="${W}" height="1" fill="${COR.FUNDO}"/>
  ${estrelasSvg}
  ${desenho}
</svg>
`;
fs.writeFileSync(SAIDA, svg);
console.log(`ok: ${path.basename(SAIDA)} (${Buffer.byteLength(svg)} bytes, ${estrelas.length} estrelinhas, nome em x=${x0})`);
