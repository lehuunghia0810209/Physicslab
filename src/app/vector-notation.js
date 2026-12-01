/** Windows' Segoe UI has no glyph for the combining arrow U+20D7, so "F⃗" shows as "F□".
 * Content keeps the Unicode notation; on display each "X⃗" in HTML text becomes <span class="vec">X</span>
 * and CSS draws the arrow. SVG text and attributes are left untouched. */
const ARROW = '⃗';

function convert(node) {
  const text = node.nodeValue;
  if (!text.includes(ARROW) || !(node.parentElement instanceof HTMLElement) || node.parentElement.closest('svg, textarea, input')) return;
  const fragment = document.createDocumentFragment();
  let last = 0;
  for (const match of text.matchAll(/(.)⃗/gu)) {
    if (match.index > last) fragment.append(text.slice(last, match.index));
    const span = document.createElement('span');
    span.className = 'vec';
    span.textContent = match[1];
    fragment.append(span);
    last = match.index + match[0].length;
  }
  if (last < text.length) fragment.append(text.slice(last).replaceAll(ARROW, ''));
  node.replaceWith(fragment);
}

function scan(root) {
  if (root.nodeType === Node.TEXT_NODE) { convert(root); return; }
  if (!root.textContent?.includes(ARROW)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.includes(ARROW)) nodes.push(walker.currentNode);
  nodes.forEach(convert);
}

export function installVectorNotation(root) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  scan(root);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') convert(record.target);
      else record.addedNodes.forEach(scan);
    }
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  return () => observer.disconnect();
}
