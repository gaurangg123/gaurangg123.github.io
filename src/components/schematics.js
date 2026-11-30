// Project schematics: a line drawing for each project, drawn in SVG from what the project
// page says it does (no screenshots, no figures, no scores). They take the theme's colours
// and the card's tone, and move only while on screen and when motion is allowed (styled by
// src/styles/schematics.css, started by src/scripts/schematics.js).
// Coordinates are in a 400 × 225 box (16:9).

const f = (n) => Math.round(n * 10) / 10;
const t = (x, y, s, cls = '', anchor = 'start') => `<text x="${x}" y="${y}"${cls ? ` class="${cls}"` : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${s}</text>`;
const flow = (d, delay = 0, extra = '') => `<path class="w" d="${d}"/><path class="flow sk-flow" d="${d}" style="--d:${delay}s"${extra}/>`;
const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k + Math.PI / 6; return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`; }).join(' ');
const check = (x, y) => `<path class="acc" d="M${x - 3.5} ${y} l2.6 2.8 4.8 -5.6"/>`;

// an agent: a hexagon with a turning ring (the two AI-agent experiments)
const agent = (cx, cy) => `<g class="sk-agent">
    <polygon class="b acc" points="${hex(cx, cy, 25)}"/>
    <circle class="acc dash sk-spin" cx="${cx}" cy="${cy}" r="13"/>
    <circle class="accf" cx="${cx}" cy="${cy}" r="3.5"/>
    ${t(cx, cy + 42, 'AGENT', 't-s', 'middle')}
  </g>`;

const S = {};

// one platform, six capabilities, used in any order
S['knowledge-portal'] = () => {
  const left = [['SEARCH', 44, 0.2], ['REQUESTS', 112, 1.1], ['APPROVALS', 180, 0.6]];
  const right = [['CHATBOT', 44, 0.9], ['LEADERBOARD', 112, 0.1], ['SHARING', 180, 1.4]];
  const pill = (x, [label, y, d]) => `<g><rect class="b" x="${x}" y="${y - 13}" width="104" height="26" rx="13"/><circle class="accf sk-blink" cx="${x + 14}" cy="${y}" r="3" style="--d:${d}s"/>${t(x + 25, y + 3.5, label, 't-ink t-p')}</g>`;
  return `
  ${left.map(([, y], i) => flow(`M200 112 C166 112 162 ${y} 128 ${y}`, i * 0.3)).join('')}
  ${right.map(([, y], i) => flow(`M200 112 C234 112 238 ${y} 272 ${y}`, 0.15 + i * 0.3)).join('')}
  ${left.map((p) => pill(24, p)).join('')}
  ${right.map((p) => pill(272, p)).join('')}
  <circle class="acc dash sk-spin" cx="200" cy="112" r="47"/>
  <circle class="acc sk-pulse" cx="200" cy="112" r="33"/>
  <circle class="b acc" cx="200" cy="112" r="33"/>
  ${t(200, 109, 'ONE', 't-s', 'middle')}${t(200, 123, 'PORTAL', 't-ink t-p', 'middle')}
  ${t(200, 216, '4 ROLES · ROLE-BASED ACCESS', 't-s', 'middle')}`;
};

// Excel in, charts out, with a chatbot that explains the metrics
S['business-sheet'] = () => {
  const cols = [52, 84, 116];
  const rows = [62, 80, 98, 116, 134, 152];
  const cells = [[0, 24, 18], [1, 56, 20], [2, 88, 14], [3, 120, 22], [0, 24, 14], [1, 56, 22], [2, 88, 18], [3, 120, 12], [0, 24, 20], [1, 56, 14], [2, 88, 22], [3, 120, 18], [0, 24, 12], [1, 56, 18], [2, 88, 16], [3, 120, 20]];
  const bars = [36, 58, 44, 76, 52, 66];
  const tops = bars.map((h, i) => [222 + i * 24 + 7, 158 - h]);
  return `
  ${t(20, 32, 'EXCEL', 't-s')}
  <rect class="b" x="20" y="42" width="128" height="128" rx="6"/>
  <rect class="soft" x="20.5" y="42.5" width="127" height="19.5" rx="5.5"/>
  ${cols.map((x) => `<path class="w" d="M${x} 42 V170"/>`).join('')}
  ${rows.map((y) => `<path class="w" d="M20 ${y} H148"/>`).join('')}
  ${cells.map(([, x, len], i) => { const y = 89 + Math.floor(i / 4) * 18; return `<path class="txt" d="M${x + 4} ${y} h${len}"/>`; }).join('')}
  ${flow('M156 106 H196', 0)}<path class="ln" d="M190 100.5 l6 5.5 -6 5.5"/>
  ${t(204, 32, 'CHARTS · COMPARISONS', 't-s')}
  <rect class="b" x="204" y="42" width="176" height="128" rx="8"/>
  ${[['ORG', 214, 38], ['LOB', 258, 38], ['FY', 302, 30]].map(([s, x, w]) => `<rect class="chip" x="${x}" y="52" width="${w}" height="16" rx="8"/>${t(x + w / 2, 63, s, 't-tone t-xs', 'middle')}`).join('')}
  <path class="w" d="M214 158 H370"/>
  ${bars.map((h, i) => `<rect class="bar sk-grow" x="${222 + i * 24}" y="${158 - h}" width="14" height="${h}" rx="2" style="--d:${(i * 0.18).toFixed(2)}s"/>`).join('')}
  <polyline class="acc trend sk-draw" pathLength="1" points="${tops.map(([x, y]) => `${x},${y - 8}`).join(' ')}"/>
  ${t(204, 197, 'CHATBOT', 't-s')}
  <rect class="b acc" x="292" y="180" width="88" height="28" rx="14"/>
  ${[318, 331, 344].map((x, i) => `<circle class="accf sk-dots" cx="${x}" cy="194" r="3" style="--d:${i * 0.18}s"/>`).join('')}`;
};

// a contract is read; clauses, obligations and key details come out as a summary
S['contract-intelligence'] = () => {
  const lens = [92, 80, 96, 70, 88, 94, 62, 90, 84, 50];
  const out = [['CLAUSES', 36, 92], ['OBLIGATIONS', 90, 112], ['KEY DETAILS', 144, 72]];
  return `
  <path class="b" d="M36 24 H136 L156 44 V194 H36 Z"/>
  <path class="ln" d="M136 24 V44 H156"/>
  <path class="txt strong" d="M50 44 h56"/>
  <rect class="mark" x="47" y="71" width="64" height="12" rx="3"/>
  <rect class="mark" x="68" y="110" width="74" height="12" rx="3"/>
  <rect class="mark" x="47" y="149" width="48" height="12" rx="3"/>
  ${lens.map((l, i) => `<path class="txt" d="M50 ${64 + i * 13} h${l}"/>`).join('')}
  <g class="sk-scan"><rect class="scan" x="37" y="88" width="118" height="16"/><path class="acc" d="M37 104 H155"/></g>
  ${t(36, 214, 'CONTRACT', 't-s')}
  ${flow('M164 112 H204', 0.2)}<path class="ln" d="M198 106.5 l6 5.5 -6 5.5"/>
  ${out.map(([s, y, len], i) => `<g class="sk-in" style="--d:${(i * 0.55).toFixed(2)}s">
    <rect class="b" x="214" y="${y}" width="166" height="42" rx="7"/><rect class="accf" x="214" y="${y + 9}" width="3" height="24" rx="1.5"/>
    ${t(228, y + 17, s, 't-ink t-p')}<path class="txt" d="M228 ${y + 29} h${len}"/>
    <circle class="acc" cx="362" cy="${y + 21}" r="8"/>${check(362, y + 21)}
  </g>`).join('')}
  ${t(214, 206, 'A STRUCTURED SUMMARY', 't-s')}`;
};

// requirements set beside the evidence in a profile; a person decides
S['resume-matching'] = () => {
  const ys = [80, 108, 136, 164];
  const lensL = [80, 64, 74, 56];
  const lensR = [76, 60, 84, 50];
  const links = [[80, 108], [108, 80], [136, 136]];
  return `
  ${t(200, 20, 'SKILLS · EXPERIENCE', 't-s', 'middle')}
  <rect class="b" x="24" y="30" width="128" height="160" rx="8"/>
  ${t(38, 51, 'ROLE', 't-tone t-p')}<path class="w" d="M24 61 H152"/>
  ${ys.map((y, i) => `<circle class="accf" cx="40" cy="${y}" r="3"/><path class="txt" d="M50 ${y} h${lensL[i]}"/>`).join('')}
  <rect class="b" x="248" y="30" width="128" height="160" rx="8"/>
  <circle class="ln" cx="263" cy="46" r="7"/>${t(277, 51, 'PROFILE', 't-tone t-p')}<path class="w" d="M248 61 H376"/>
  ${ys.map((y, i) => `<path class="txt" d="M262 ${y} h${lensR[i]}"/><circle class="accf" cx="360" cy="${y}" r="3"/>`).join('')}
  ${links.map(([a, b], i) => `<path class="acc sk-draw" pathLength="1" d="M152 ${a} C200 ${a} 200 ${b} 248 ${b}" style="--d:${(i * 0.4).toFixed(1)}s"/><circle class="accf" cx="152" cy="${a}" r="2.5"/><circle class="accf" cx="248" cy="${b}" r="2.5"/>`).join('')}
  <g transform="translate(146 0)"><circle class="ln" cx="6" cy="203" r="4"/><path class="ln" d="M-1 215 q7 -8 14 0"/></g>
  ${t(168, 213, 'A PERSON DECIDES', 't-s')}`;
};

// SQL Server through extract, transform, validate and load into Snowflake
S['data-migration'] = () => {
  const stages = [['E', 'EXTRACT'], ['T', 'TRANSFORM'], ['V', 'VALIDATE'], ['L', 'LOAD']];
  const xs = [92, 150, 208, 266];
  return `
  ${t(205, 66, 'DATA · DASHBOARDS · DATA SOURCES', 't-s', 'middle')}
  ${flow('M76 112 H336', 0)}
  <path class="b" d="M24 86 v52 a26 8 0 0 0 52 0 v-52"/><ellipse class="b" cx="50" cy="86" rx="26" ry="8"/>
  <path class="ln" d="M24 104 a26 8 0 0 0 52 0 M24 121 a26 8 0 0 0 52 0"/>
  ${t(50, 170, 'SQL SERVER', 't-s', 'middle')}
  ${stages.map(([l, name], i) => `<rect class="b${l === 'V' ? ' acc' : ''}" x="${xs[i]}" y="88" width="52" height="48" rx="8"/>${t(xs[i] + 26, 118, l, 't-ink t-big', 'middle')}${t(xs[i] + 26, 152, name, 't-s t-xs', 'middle')}<path class="w dash" d="M${xs[i] + 26} 158 V184"/>`).join('')}
  <circle class="acc sk-pulse" cx="258" cy="90" r="8"/><circle class="b acc" cx="258" cy="90" r="8"/>${check(258, 90)}
  <polygon class="b acc" points="${hex(362, 112, 26)}"/>
  <path class="acc" d="M362 99 V125 M350.7 105.5 L373.3 118.5 M350.7 118.5 L373.3 105.5"/>
  <circle class="acc dash sk-spin" cx="362" cy="112" r="34"/>
  ${t(362, 170, 'SNOWFLAKE', 't-s', 'middle')}
  <rect class="w dash" x="92" y="184" width="226" height="20" rx="10"/>${t(205, 198, 'AZURE DATA FACTORY', 't-s', 'middle')}`;
};

// a screenshot and a short description in; a structured bug report out
S['bug-detailer'] = () => {
  const rows = [['TITLE', 82, 100], ['STEPS', 108, 88], ['EXPECTED', 134, 96], ['ACTUAL', 160, 70]];
  return `
  <rect class="b" x="20" y="34" width="140" height="104" rx="8"/>
  <path class="w" d="M20 52 H160"/>${[32, 42, 52].map((x) => `<circle class="pip" cx="${x}" cy="43" r="2.5"/>`).join('')}
  <rect class="w" x="34" y="64" width="112" height="12" rx="3"/><rect class="w" x="34" y="84" width="84" height="12" rx="3"/>
  <rect class="chip" x="34" y="108" width="48" height="18" rx="4"/>${t(58, 120.5, 'SAVE', 't-tone t-xs', 'middle')}
  <circle class="acc sk-pulse" cx="58" cy="117" r="17"/><circle class="acc dash" cx="58" cy="117" r="17"/>
  <rect class="b" x="20" y="150" width="140" height="36" rx="8"/>${t(90, 171.5, '“SAVE DOES NOTHING”', 't-ink t-q', 'middle')}
  ${flow('M160 86 C172 86 168 104 178 106', 0)}${flow('M160 168 C172 168 168 120 178 118', 0.3)}
  ${agent(200, 112)}
  ${flow('M225 112 H244', 0.15)}
  <rect class="b" x="244" y="34" width="136" height="152" rx="8"/>
  ${t(256, 54, 'BUG REPORT', 't-tone t-p')}<path class="w" d="M244 64 H380"/>
  ${rows.map(([s, y, len], i) => `${t(256, y, s, 't-s t-xs')}<path class="txt strong sk-type" d="M256 ${y + 10} h${len}" style="--d:${(i * 0.45).toFixed(2)}s"/>`).join('')}`;
};

// code and the logic it should follow in; proposed changes out, for a developer to review
S['web-app-builder'] = () => {
  const code = [[42, 62, 1], [52, 84, 0], [52, 44, 1], [42, 14, 0], [42, 0, 0]];
  return `
  <rect class="b" x="20" y="34" width="140" height="104" rx="8"/>
  ${t(32, 49, 'CODE', 't-s t-xs')}<path class="w" d="M20 56 H160"/>
  ${code.map(([x, len, tone], i) => `${t(30, 71 + i * 14, String(i + 1), 't-s t-xs t-dim')}${len ? `<path class="${tone ? 'txt tone' : 'txt'}" d="M${x} ${68 + i * 14} h${len}"/>` : ''}`).join('')}
  <rect class="b" x="20" y="150" width="140" height="36" rx="8"/>${t(90, 171.5, '“MEMBERS GET 10% OFF”', 't-ink t-q', 'middle')}
  ${flow('M160 86 C172 86 168 104 178 106', 0)}${flow('M160 168 C172 168 168 120 178 118', 0.3)}
  ${agent(200, 112)}
  ${flow('M225 112 H244', 0.15)}
  <rect class="b" x="244" y="34" width="136" height="152" rx="8"/>
  ${t(256, 54, 'PROPOSED CHANGES', 't-tone t-p')}<path class="w" d="M244 64 H380"/>
  <rect class="del" x="250" y="72" width="124" height="18" rx="3"/>${t(256, 85, '−', 't-del')}<path class="txt del-l" d="M270 81 h70"/>
  ${[[96, 0], [80, 0.45], [56, 0.9]].map(([len, d], i) => `<g class="sk-in" style="--d:${d}s"><rect class="add" x="250" y="${94 + i * 22}" width="124" height="18" rx="3"/>${t(256, 107 + i * 22, '+', 't-add')}<path class="txt add-l" d="M270 ${103 + i * 22} h${len}"/></g>`).join('')}
  <rect class="accf sk-blink" x="330" y="141" width="2" height="12"/>
  <rect class="w" x="256" y="162" width="112" height="16" rx="8"/>${t(312, 173.5, 'DEVELOPER REVIEWS', 't-s t-xs', 'middle')}`;
};

/**
 * The schematic for a project, as an inline SVG (decorative: aria-hidden).
 * @param {string} slug
 * @param {string} [cls] extra classes for the wrapper
 */
const schematic = (slug, cls = '') => {
  const draw = S[slug];
  if (!draw) throw new Error(`no schematic for ${slug}`);
  return `<span class="sk-wrap${cls ? ' ' + cls : ''}" data-sk aria-hidden="true"><svg class="sk sk--${slug}" viewBox="0 0 400 225" focusable="false">${draw().replace(/\n\s*/g, '')}</svg></span>`;
};

module.exports = { schematic, SCHEMATICS: Object.keys(S) };
