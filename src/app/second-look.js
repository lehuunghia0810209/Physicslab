/** Point at an instrument, or reach it with the keyboard, and the same bench appears after one change, with the change named.
 * The second picture is fetched only when asked for. Touch opens the page at once, so it never waits for this. */
export function installSecondLook(root = document) {
  const show = event => {
    if (event.pointerType === 'touch') return;
    const card = event.target.closest?.('a, button'), first = card?.querySelector('img[data-then]');
    if (!first) return;
    let look = card.querySelector('.second-look');
    if (!look) {
      look = document.createElement('span'); look.className = 'second-look'; look.setAttribute('aria-hidden', 'true');
      const image = first.cloneNode(), note = document.createElement('b');
      image.removeAttribute('data-then'); image.loading = 'eager'; image.src = first.src.replace('.webp', '-then.webp'); note.textContent = first.dataset.then;
      look.append(image, note); first.after(look);
      image.decode().then(() => card.classList.add('has-look'), () => {});
    }
    for (const [side, value] of [['left', first.offsetLeft], ['top', first.offsetTop], ['width', first.offsetWidth], ['height', first.offsetHeight]]) look.style[side] = `${value}px`;
  };
  root.addEventListener('pointerover', show, { passive: true }); root.addEventListener('focusin', show);
}
