/** The home still life: a render (scripts/blender/render-hero.py) with one live part, a mass on a spring you can pull. */
import { apparatusMarkup } from '../engines/apparatus.js';

const MASS = 1, STIFFNESS = 40;                       // kg, N/m
const OMEGA = Math.sqrt(STIFFNESS / MASS);
const DAMPING = 0.12;                                 // 1/s, air drag: the swing fades, the period stays
const HOOK = { x: 1429, y: 213 }, PX = 1.49;          // measured by render-hero.py
const REST = 236, LIMIT = 105;                        // picture px
export const HERO_PERIOD = 2 * Math.PI / OMEGA;

export const heroScene = () => `<svg class="hero-scene" viewBox="0 0 2200 1000" preserveAspectRatio="xMaxYMid slice" role="group" aria-label="Bàn thí nghiệm: thấu kính, giá treo lò xo, xe lăn, nam châm và cuộn dây">
  <image class="hero-light" href="/kit/hero-light.webp" width="2200" height="1000"/><image class="hero-dark" href="/kit/hero-dark.webp" width="2200" height="1000"/>
  <g data-spring></g>
  <g class="hero-mass" data-mass tabindex="0" role="button" aria-label="Quả nặng 1 kg treo ở lò xo. Kéo xuống rồi thả, hoặc bấm Enter">${apparatusMarkup('mass-1000', HOOK.x, 0, { scale: PX })}<rect x="${HOOK.x - 90}" y="0" width="180" height="160" fill="transparent"/></g>
  </svg>`;

export function mountHeroSpring(root) {
  const scene = root.querySelector('.hero-scene'), spring = scene.querySelector('[data-spring]'), mass = scene.querySelector('[data-mass]');
  spring.innerHTML = apparatusMarkup('spring-soft', 0, 0);
  const coil = spring.firstElementChild;
  let amplitude = 0, started = 0, offset = 0, frame = 0, grab = null, visible = true;
  const draw = () => {
    const length = REST + offset, stretch = length / 252;  // 252 sprite px between the two end rings
    coil.setAttribute('transform', `translate(${HOOK.x} ${HOOK.y + 6 * stretch}) rotate(90) scale(${stretch} ${PX})`);
    mass.setAttribute('transform', `translate(0 ${HOOK.y + length})`);
  };
  const tick = now => {
    const t = (now - started) / 1000, envelope = amplitude * Math.exp(-DAMPING * t);
    offset = envelope * Math.cos(OMEGA * t);
    draw();
    if (envelope < 0.8) { offset = 0; draw(); frame = 0; return; }
    frame = visible ? requestAnimationFrame(tick) : 0;
  };
  const release = () => { cancelAnimationFrame(frame); amplitude = offset; started = performance.now(); if (Math.abs(offset) > 1) frame = requestAnimationFrame(tick); };
  const pull = distance => { offset = distance; draw(); release(); };
  const pictureY = event => new DOMPoint(event.clientX, event.clientY).matrixTransform(scene.getScreenCTM().inverse()).y;
  const down = event => { cancelAnimationFrame(frame); mass.setPointerCapture(event.pointerId); grab = pictureY(event) - offset; mass.classList.add('is-held'); };
  const move = event => { if (grab === null) return; offset = Math.max(-LIMIT, Math.min(LIMIT, pictureY(event) - grab)); draw(); };
  const up = () => { if (grab === null) return; grab = null; mass.classList.remove('is-held'); release(); };
  mass.addEventListener('pointerdown', down); mass.addEventListener('pointermove', move);
  mass.addEventListener('pointerup', up); mass.addEventListener('pointercancel', up);
  mass.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pull(LIMIT * 0.8); } });
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame && grab === null && Math.abs(offset) > 0.8) frame = requestAnimationFrame(tick);
  });
  watch.observe(scene);
  draw();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) pull(46);
  return () => { cancelAnimationFrame(frame); watch.disconnect(); };
}
