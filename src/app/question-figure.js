import { escapeHtml } from './icons.js';

export const questionFigure = q => q.figure ? `<figure class="lesson-q-figure"><img src="${escapeHtml(q.figure.src)}" alt="${escapeHtml(q.figure.alt)}"></figure>` : '';
