// Gera um fluxograma SVG (fases em colunas, quebradas em linhas) a partir de um spec JSON.
// Suporta paginacao: quebra as linhas de fases em varias paginas, cada uma com seu proprio SVG.
// Sem dependencias externas. Saidas: SVG vetorial + HTML pronto para impressao + fonte Mermaid.
import { readFileSync, writeFileSync } from 'node:fs';

const FS = 15;
const FS_SMALL = 12;
const FS_PHASE = 15;
const FS_TITLE = 27;
const PAD = 15;
const LINE_H = 20;
const DETAIL_LH = 16;
const COL_GAP = 92;
const NODE_GAP = 30;
const PHASE_HEADER_H = 56;
const HEADER_GAP = 34;
const MX = 56;
const MT = 36;
const TITLE_H = 150;
const LEGEND_H = 74;
const ROW_GAP = 96;
const CONT_H = 56; // cabecalho compacto das paginas de continuacao

let NODE_W = 262;

const PAGE_MM = {
  'A4 portrait': [210, 297], 'A4 landscape': [297, 210],
  'A3 portrait': [297, 420], 'A3 landscape': [420, 297],
  'A2 portrait': [420, 594], 'A2 landscape': [594, 420],
};

const STATUS = {
  done:  { fill: '#e9f8ef', stroke: '#1f9d55', text: '#12502c', dash: '' },
  doing: { fill: '#fff8e8', stroke: '#d98207', text: '#6f4302', dash: '' },
  todo:  { fill: '#f4f6f9', stroke: '#95a3b1', text: '#333f4c', dash: '7 6' },
  block: { fill: '#fdecec', stroke: '#d13438', text: '#7a1a1d', dash: '' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const maxChars = (px) => Math.max(8, Math.floor(px / (FS * 0.545)));

function wrap(text, limit) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const probe = cur ? `${cur} ${w}` : w;
    if (probe.length <= limit) { cur = probe; continue; }
    if (cur) lines.push(cur);
    if (w.length > limit) {
      let rest = w;
      while (rest.length > limit) { lines.push(rest.slice(0, limit - 1) + '-'); rest = rest.slice(limit - 1); }
      cur = rest;
    } else cur = w;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

function nodeBox(node) {
  const labelLines = wrap(node.label, maxChars(NODE_W - PAD * 2 - 6));
  const detailLines = node.detail ? wrap(node.detail, maxChars(NODE_W - PAD * 2 - 6) * 1.14) : [];
  const h = PAD * 2 + labelLines.length * LINE_H + (detailLines.length ? 7 + detailLines.length * DETAIL_LH : 0);
  return { ...node, labelLines, detailLines, h: Math.max(h, 62) };
}

const chunk = (arr, n) => arr.reduce((acc, x, i) => (i % n ? acc[acc.length - 1].push(x) : acc.push([x]), acc), []);
const colH = (p) => PHASE_HEADER_H + HEADER_GAP + p.nodes.reduce((a, n) => a + n.h, 0) + NODE_GAP * (p.nodes.length - 1);

function pageSizeMm(spec) {
  const s = spec.pageSize ?? 'A3 portrait';
  if (PAGE_MM[s]) return PAGE_MM[s];
  const m = /^([\d.]+)mm\s+([\d.]+)mm$/.exec(s);
  return m ? [parseFloat(m[1]), parseFloat(m[2])] : PAGE_MM['A3 portrait'];
}

/** Escala de impressao: quanto cada unidade do canvas vale em mm, e o corpo de texto resultante em pt. */
function escala(spec, w, h) {
  const mm = pageSizeMm(spec);
  const marg = spec.printMarginMm ?? 8;
  const mmPerPx = Math.min((mm[0] - 2 * marg) / w, (mm[1] - 2 * marg) / h);
  return { mmPerPx, pt: +(FS * mmPerPx * 72 / 25.4).toFixed(1), wmm: +(w * mmPerPx).toFixed(1), hmm: +(h * mmPerPx).toFixed(1), limite: mmPerPx === (mm[1] - 2 * marg) / h ? 'altura' : 'largura' };
}

function renderPage(spec, phases, maxCols, opts) {
  const rows = chunk(phases, maxCols);
  const stats = spec.__stats;
  const width = MX * 2 + maxCols * NODE_W + (maxCols - 1) * COL_GAP;
  const bodyH = rows.reduce((a, r) => a + Math.max(...r.map(colH)), 0) + ROW_GAP * (rows.length - 1);
  const topo = MT + (opts.withHeader ? TITLE_H : CONT_H);
  const base = opts.withFooter ? LEGEND_H : 0;
  const height = topo + bodyH + base + MT;

  const s = [];
  s.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Helvetica Neue, Arial, sans-serif">`);
  s.push(`<defs>
  <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0 L 10 5 L 0 10 z" fill="#7b8894"/>
  </marker>
</defs>`);
  s.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);

  if (opts.withHeader) {
    s.push(`<text x="${MX}" y="${MT + 34}" class="chrome" font-size="${FS_TITLE}" font-weight="700" fill="#16212b">${esc(spec.title)}</text>`);
    if (spec.subtitle) s.push(`<text x="${MX}" y="${MT + 60}" class="chrome" font-size="14" fill="#5b6874">${esc(spec.subtitle)}</text>`);
    const barX = MX, barY = MT + 82, barW = Math.min(520, width - MX * 2 - 340), barH = 20;
    s.push(`<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="10" fill="#eef1f4"/>`);
    s.push(`<rect x="${barX}" y="${barY}" width="${Math.max(2, (barW * stats.pct) / 100).toFixed(1)}" height="${barH}" rx="10" fill="#1f9d55"/>`);
    s.push(`<text x="${barX + barW + 16}" y="${barY + 14}" class="chrome" font-size="15" font-weight="700" fill="#12502c">${stats.pct}% concluído</text>`);
    s.push(`<text x="${barX + barW + 16}" y="${barY + 32}" class="chrome" font-size="${FS_SMALL}" fill="#5b6874">${stats.done}/${stats.total} ações · ${stats.doing} em andamento · ${stats.todo} pendentes</text>`);
    const legend = [['done', `Concluído (${stats.done})`], ['doing', `Em andamento (${stats.doing})`], ['todo', `Pendente (${stats.todo})`]];
    let lx = width - MX - legend.reduce((a, [, t]) => a + t.length * 7.4 + 46, 0);
    for (const [k, t] of legend) {
      const st = STATUS[k];
      s.push(`<rect x="${lx.toFixed(0)}" y="${MT + 84}" width="15" height="15" rx="4" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>`);
      s.push(`<text x="${(lx + 22).toFixed(0)}" y="${MT + 96}" class="chrome" font-size="${FS_SMALL}" fill="#45525f">${esc(t)}</text>`);
      lx += t.length * 7.4 + 46;
    }
  } else {
    s.push(`<text x="${MX}" y="${MT + 24}" class="chrome" font-size="17" font-weight="700" fill="#16212b">${esc(spec.title)} — continuação (parte ${opts.part} de ${opts.parts})</text>`);
    s.push(`<line x1="${MX}" y1="${MT + 38}" x2="${width - MX}" y2="${MT + 38}" stroke="#d7dde3" stroke-width="2"/>`);
  }

  let rowTop = topo;
  rows.forEach((row, ri) => {
    row.forEach((p, ci) => {
      const x = MX + ci * (NODE_W + COL_GAP);
      const cx = x + NODE_W / 2;
      const pd = p.nodes.filter((n) => n.status === 'done').length;
      const top = rowTop;
      const counter = `${pd}/${p.nodes.length}`;
      const counterW = counter.length * 14 * 0.62 + 12;
      const avail = NODE_W - PAD * 2 - counterW;
      const fit = (text, b, floor) => Math.max(floor, Math.min(b, avail / Math.max(1, text.length * 0.545)));

      s.push(`<rect x="${x}" y="${top}" width="${NODE_W}" height="${PHASE_HEADER_H}" rx="10" fill="#16212b"/>`);
      s.push(`<text x="${x + PAD}" y="${top + 23}" font-size="${fit(p.name, FS_PHASE, 11).toFixed(1)}" font-weight="700" fill="#ffffff">${esc(p.name)}</text>`);
      s.push(`<text x="${x + PAD}" y="${top + 43}" font-size="${fit(p.goal ?? '', FS_SMALL, 9.5).toFixed(1)}" fill="#aebbc8">${esc(p.goal ?? '')}</text>`);
      s.push(`<text x="${x + NODE_W - PAD}" y="${top + 33}" font-size="14" font-weight="700" fill="#7ee0a4" text-anchor="end">${counter}</text>`);

      let y = top + PHASE_HEADER_H + HEADER_GAP;
      const tops = [];
      for (const n of p.nodes) { tops.push(y); y += n.h + NODE_GAP; }

      p.nodes.forEach((n, ni) => {
        const ny = tops[ni];
        const st = STATUS[n.status] ?? STATUS.todo;
        s.push(`<rect x="${x}" y="${ny}" width="${NODE_W}" height="${n.h}" rx="10" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`);
        s.push(`<rect x="${x}" y="${ny}" width="6" height="${n.h}" rx="3" fill="${st.stroke}"/>`);
        let ty = ny + PAD + FS - 2;
        for (const ln of n.labelLines) { s.push(`<text x="${x + PAD + 6}" y="${ty}" font-size="${FS}" font-weight="600" fill="${st.text}">${esc(ln)}</text>`); ty += LINE_H; }
        if (n.detailLines.length) {
          ty += 4;
          for (const ln of n.detailLines) { s.push(`<text x="${x + PAD + 6}" y="${ty}" font-size="${FS_SMALL}" fill="#5f6c79">${esc(ln)}</text>`); ty += DETAIL_LH; }
        }
        if (ni < p.nodes.length - 1) {
          const y1 = ny + n.h, y2 = tops[ni + 1];
          s.push(`<line x1="${cx}" y1="${y1 + 4}" x2="${cx}" y2="${y2 - 5}" stroke="#7b8894" stroke-width="2" marker-end="url(#arw)"/>`);
        }
      });

      if (ci < row.length - 1) {
        const fromY = tops[tops.length - 1] + p.nodes[p.nodes.length - 1].h / 2;
        const nextX = MX + (ci + 1) * (NODE_W + COL_GAP);
        const toY = top + PHASE_HEADER_H / 2;
        const midX = x + NODE_W + COL_GAP / 2;
        s.push(`<path d="M ${x + NODE_W} ${fromY} H ${midX} V ${toY} H ${nextX - 4}" fill="none" stroke="#7b8894" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#arw)"/>`);
      }
    });

    if (ri < rows.length - 1) {
      const last = row[row.length - 1];
      const li = row.length - 1;
      const xLast = MX + li * (NODE_W + COL_GAP);
      const yBottom = rowTop + colH(last);
      const nextTop = rowTop + Math.max(...row.map(colH)) + ROW_GAP;
      const midY = rowTop + Math.max(...row.map(colH)) + ROW_GAP / 2;
      const xFirst = MX + NODE_W / 2;
      s.push(`<path d="M ${xLast + NODE_W / 2} ${yBottom + 6} V ${midY} H ${xFirst} V ${nextTop - 6}" fill="none" stroke="#7b8894" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#arw)"/>`);
    }
    rowTop += Math.max(...row.map(colH)) + ROW_GAP;
  });

  if (opts.withFooter) s.push(`<text x="${MX}" y="${height - MT - 24}" class="chrome" font-size="${FS_SMALL}" fill="#78838f">${esc(spec.footer ?? '')}</text>`);
  s.push('</svg>');
  return { svg: s.join('\n'), width, height };
}

function mermaid(spec) {
  const id = (i, j) => `P${i + 1}A${j + 1}`;
  const out = ['flowchart LR'];
  spec.phases.forEach((p, i) => {
    out.push(`  subgraph P${i + 1}["${p.name}"]`);
    out.push('    direction TB');
    p.nodes.forEach((n, j) => out.push(`    ${id(i, j)}["${n.label}"]:::${n.status}`));
    out.push('  end');
  });
  spec.phases.forEach((p, i) => {
    p.nodes.forEach((_, j) => { if (j < p.nodes.length - 1) out.push(`  ${id(i, j)} --> ${id(i, j + 1)}`); });
    if (i < spec.phases.length - 1) out.push(`  ${id(i, p.nodes.length - 1)} -.-> ${id(i + 1, 0)}`);
  });
  out.push('  classDef done fill:#e9f8ef,stroke:#1f9d55,color:#12502c');
  out.push('  classDef doing fill:#fff8e8,stroke:#d98207,color:#6f4302');
  out.push('  classDef todo fill:#f4f6f9,stroke:#95a3b1,color:#333f4c');
  out.push('  classDef block fill:#fdecec,stroke:#d13438,color:#7a1a1d');
  return out.join('\n') + '\n';
}

/** HTML de varias paginas: cada SVG recebe tamanho explicito em mm, garantindo uma folha por pagina. */
function htmlMulti(pages, spec) {
  const mm = pageSizeMm(spec);
  const nome = (mm[0] === 210 && mm[1] === 297) ? 'A4 portrait' : `${mm[0]}mm ${mm[1]}mm`;
  const corpo = pages.map((p, i) => `<div class="pg"${i ? ' style="break-before:page"' : ''}>${p.svgComTamanho}</div>`).join('\n');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(spec.title)}</title>
<style>
  @page { size: ${nome}; margin: ${spec.printMarginMm ?? 8}mm; }
  html,body { margin:0; padding:0; background:#eef1f4; }
  svg { display:block; }
  @media print { body { background:#fff; } .pg { break-inside: avoid; } }
</style></head>
<body>
${corpo}
</body></html>
`;
}

const specPath = process.argv[2];
const outBase = process.argv[3] ?? 'fluxograma';
if (process.argv[4]) { const m = /^(\d+)mm\s+(\d+)mm$/.exec(process.argv[4]); if (m) PAGE_MM[process.argv[4]] = [ +m[1], +m[2] ]; }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
if (process.argv[4]) spec.pageSize = process.argv[4];
if (process.argv[5]) NODE_W = parseInt(process.argv[5], 10);

const prepared = spec.phases.map((p) => ({ ...p, nodes: p.nodes.map(nodeBox) }));
const all = prepared.flatMap((p) => p.nodes);
const stats = {
  total: all.length,
  done: all.filter((n) => n.status === 'done').length,
  doing: all.filter((n) => n.status === 'doing').length,
  todo: all.filter((n) => n.status === 'todo').length,
};
stats.pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
spec.__stats = stats;

const maxCols = spec.maxCols ?? 4;
const rows = chunk(prepared, maxCols);

/** Distribui as linhas de fases entre paginas. Numero = fixo por pagina; lista = por pagina, repetindo o ultimo. */
function groupRows(linhas, pattern) {
  if (!pattern) return [linhas];
  const seq = Array.isArray(pattern) ? pattern : [pattern];
  const out = [];
  let i = 0, k = 0;
  while (i < linhas.length) {
    const n = Math.max(1, seq[Math.min(k, seq.length - 1)]);
    out.push(linhas.slice(i, i + n));
    i += n; k++;
  }
  return out;
}

const grupos = groupRows(rows, spec.paginas?.linhasPorPagina);
const defs = grupos.map((g, i) => ({
  phases: g.flat(),
  withHeader: i === 0,
  withFooter: i === grupos.length - 1,
}));

const pages = defs.map((d, i) => {
  const r = renderPage(spec, d.phases, maxCols, { ...d, parts: defs.length, part: i + 1 });
  return { ...r, ...escala(spec, r.width, r.height), faseDe: d.phases[0]?.name, faseAte: d.phases[d.phases.length - 1]?.name };
});

pages.forEach((p, i) => {
  const nome = defs.length > 1 ? `${outBase}-p${i + 1}.svg` : `${outBase}.svg`;
  writeFileSync(nome, p.svg);
  p.svgComTamanho = p.svg.replace(/width="\d+" height="\d+"/, `width="${p.wmm}mm" height="${p.hmm}mm"`);
});
writeFileSync(`${outBase}.html`, defs.length > 1 ? htmlMulti(pages, spec) : `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(spec.title)}</title>
<style>
  @page { size: ${spec.pageSize ?? 'A3 portrait'}; margin: ${spec.printMarginMm ?? 8}mm; }
  html,body { margin:0; padding:0; background:#eef1f4; }
  .sheet { background:#fff; margin:0 auto; }
  svg { display:block; width:100%; height:auto; }
  @media print { body { background:#fff; } }
</style></head>
<body><div class="sheet">${pages[0].svg}</div></body></html>
`);
writeFileSync(`${outBase}.mmd`, mermaid(spec));

const mm = pageSizeMm(spec);
console.log(JSON.stringify({
  paginas: pages.length,
  folha: `${mm[0]}x${mm[1]}mm`,
  nodeW: NODE_W,
  colunasPorLinha: maxCols,
  acoes: stats.total, concluidas: stats.done, pct: stats.pct,
  detalhe: pages.map((p) => ({
    pagina: `${p.faseDe} .. ${p.faseAte}`,
    canvas: `${p.width}x${p.height}`,
    imprime: `${p.wmm}x${p.hmm}mm`,
    limitadoPor: p.limite,
    corpoTexto: `${p.pt}pt`,
  })),
  piorCorpoTexto: `${Math.min(...pages.map((p) => p.pt))}pt`,
}, null, 2));
