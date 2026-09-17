// Gera um fluxograma SVG (fases em colunas, quebradas em linhas) a partir de um spec JSON.
// Sem dependencias externas. Saidas: SVG vetorial + HTML pronto para impressao + fonte Mermaid.
import { readFileSync, writeFileSync } from 'node:fs';

const FS = 15;
const FS_SMALL = 12;
const FS_PHASE = 15;
const FS_TITLE = 27;
const NODE_W = 262;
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
  return { labelLines, detailLines, h: Math.max(h, 62) };
}

const chunk = (arr, n) => arr.reduce((acc, x, i) => (i % n ? acc[acc.length - 1].push(x) : acc.push([x]), acc), []);

function render(spec) {
  const phases = spec.phases.map((p) => ({ ...p, nodes: p.nodes.map((n) => ({ ...n, ...nodeBox(n) })) }));
  const maxCols = spec.maxCols ?? 4;
  const rows = chunk(phases, maxCols);

  const colH = (p) => PHASE_HEADER_H + HEADER_GAP + p.nodes.reduce((a, n) => a + n.h, 0) + NODE_GAP * (p.nodes.length - 1);
  const rowH = rows.map((r) => Math.max(...r.map(colH)));

  const width = MX * 2 + maxCols * NODE_W + (maxCols - 1) * COL_GAP;
  const bodyH = rowH.reduce((a, h) => a + h, 0) + ROW_GAP * (rows.length - 1);
  const height = MT + TITLE_H + bodyH + LEGEND_H + MT;

  const all = phases.flatMap((p) => p.nodes);
  const total = all.length;
  const by = (s) => all.filter((n) => n.status === s).length;
  const done = by('done');
  const pct = total ? Math.round((done / total) * 100) : 0;

  const s = [];
  s.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Helvetica Neue, Arial, sans-serif">`);
  s.push(`<defs>
  <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0 L 10 5 L 0 10 z" fill="#7b8894"/>
  </marker>
</defs>`);
  s.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);

  s.push(`<text x="${MX}" y="${MT + 34}" font-size="${FS_TITLE}" font-weight="700" fill="#16212b">${esc(spec.title)}</text>`);
  if (spec.subtitle) s.push(`<text x="${MX}" y="${MT + 60}" font-size="14" fill="#5b6874">${esc(spec.subtitle)}</text>`);

  const barX = MX, barY = MT + 82, barW = Math.min(520, width - MX * 2 - 340), barH = 20;
  s.push(`<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="10" fill="#eef1f4"/>`);
  s.push(`<rect x="${barX}" y="${barY}" width="${Math.max(2, (barW * pct) / 100).toFixed(1)}" height="${barH}" rx="10" fill="#1f9d55"/>`);
  s.push(`<text x="${barX + barW + 16}" y="${barY + 14}" font-size="15" font-weight="700" fill="#12502c">${pct}% concluído</text>`);
  s.push(`<text x="${barX + barW + 16}" y="${barY + 32}" font-size="${FS_SMALL}" fill="#5b6874">${done}/${total} ações · ${by('doing')} em andamento · ${by('todo')} pendentes</text>`);

  const legend = [['done', `Concluído (${by('done')})`], ['doing', `Em andamento (${by('doing')})`], ['todo', `Pendente (${by('todo')})`]];
  let lx = width - MX - legend.reduce((a, [, t]) => a + t.length * 7.4 + 46, 0);
  for (const [k, t] of legend) {
    const st = STATUS[k];
    s.push(`<rect x="${lx.toFixed(0)}" y="${MT + 84}" width="15" height="15" rx="4" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>`);
    s.push(`<text x="${(lx + 22).toFixed(0)}" y="${MT + 96}" font-size="${FS_SMALL}" fill="#45525f">${esc(t)}</text>`);
    lx += t.length * 7.4 + 46;
  }

  let rowTop = MT + TITLE_H;
  rows.forEach((row, ri) => {
    row.forEach((p, ci) => {
      const x = MX + ci * (NODE_W + COL_GAP);
      const cx = x + NODE_W / 2;
      const pd = p.nodes.filter((n) => n.status === 'done').length;
      const top = rowTop;

      const counter = `${pd}/${p.nodes.length}`;
      const counterW = counter.length * 14 * 0.62 + 12;
      const avail = NODE_W - PAD * 2 - counterW;
      const fit = (text, base, floor) => Math.max(floor, Math.min(base, avail / Math.max(1, text.length * 0.545)));
      const titleSize = fit(p.name, FS_PHASE, 11);
      const goalSize = fit(p.goal ?? '', FS_SMALL, 9.5);

      s.push(`<rect x="${x}" y="${top}" width="${NODE_W}" height="${PHASE_HEADER_H}" rx="10" fill="#16212b"/>`);
      s.push(`<text x="${x + PAD}" y="${top + 23}" font-size="${titleSize.toFixed(1)}" font-weight="700" fill="#ffffff">${esc(p.name)}</text>`);
      s.push(`<text x="${x + PAD}" y="${top + 43}" font-size="${goalSize.toFixed(1)}" fill="#aebbc8">${esc(p.goal ?? '')}</text>`);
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
      const nextTop = rowTop + rowH[ri] + ROW_GAP;
      const midY = rowTop + rowH[ri] + ROW_GAP / 2;
      const xFirst = MX + NODE_W / 2;
      s.push(`<path d="M ${xLast + NODE_W / 2} ${yBottom + 6} V ${midY} H ${xFirst} V ${nextTop - 6}" fill="none" stroke="#7b8894" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#arw)"/>`);
    }
    rowTop += rowH[ri] + ROW_GAP;
  });

  const ly = height - MT - 24;
  s.push(`<text x="${MX}" y="${ly}" font-size="${FS_SMALL}" fill="#78838f">${esc(spec.footer ?? '')}</text>`);
  s.push('</svg>');
  return { svg: s.join('\n'), width, height, total, done, pct, rows: rows.map((r) => r.length), rowH };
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

function html(svg, w, h, title, pageOverride) {
  const page = pageOverride ?? (h > w * 1.02 ? 'A3 portrait' : 'A3 landscape');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: ${page}; margin: 8mm; }
  html,body { margin:0; padding:0; background:#eef1f4; }
  .sheet { background:#fff; margin:0 auto; padding:0; }
  svg { display:block; width:100%; height:auto; }
  @media print { body { background:#fff; } }
</style></head>
<body><div class="sheet">${svg}</div></body></html>
`;
}

const specPath = process.argv[2];
const outBase = process.argv[3] ?? 'fluxograma';
const pageOverride = process.argv[4];
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const r = render(spec);
writeFileSync(`${outBase}.svg`, r.svg);
writeFileSync(`${outBase}.html`, html(r.svg, r.width, r.height, spec.title, pageOverride));
writeFileSync(`${outBase}.mmd`, mermaid(spec));
console.log(JSON.stringify({ svg: `${outBase}.svg`, width: r.width, height: r.height, acoes: r.total, concluidas: r.done, pct: r.pct, colunasPorLinha: r.rows, alturaLinhas: r.rowH, pagina: pageOverride ?? (r.height > r.width * 1.02 ? 'A3 retrato' : 'A3 paisagem') }, null, 2));
