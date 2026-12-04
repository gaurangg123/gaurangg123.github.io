// Small shared pieces used by the home screen and the panels.
const { icon } = require('./icons.js');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// "opens in a new tab", for screen readers
const newTab = '<span class="visually-hidden"> (opens in a new tab)</span>';
const ext = (href, inner, cls = '', extra = '') =>
  `<a${cls ? ` class="${cls}"` : ''} href="${href}" target="_blank" rel="noopener noreferrer"${extra}>${inner}${newTab}</a>`;

const tags = (list, cls = 'tag') => `<ul class="tags">${list.map((t) => `<li class="${cls}">${esc(t)}</li>`).join('')}</ul>`;

module.exports = { esc, ext, newTab, tags, icon };
