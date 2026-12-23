// The last reveal. Each phone shows half; a shared clock lights both at the same moment.
const STAR = 'M100 4l23 66 70 1-55 43 20 67-58-39-58 39 20-67L7 71l70-1z';
export function show(el, { h, btn, p, sfx, wait }, reveal, side, back) {
  const half = side === 0 || side === 1, box = `${side === 1 ? 165 : 0} 0 ${half ? 165 : 330} 420`, fit = ['xMaxYMid', 'xMinYMid'][side] ?? 'xMidYMid';
  const lines = reveal.spot.toUpperCase().split('\n');
  const text = lines.map((t, i) => `<text x="165" y="${312 + i * 44}" text-anchor="middle" textLength="${Math.min(312, t.length * 24)}" lengthAdjust="spacingAndGlyphs">${t.replace(/[<&]/g, '')}</text>`).join('');
  const stage = h('div', { className: 'finale', innerHTML: `<svg style="overflow:visible" viewBox="${box}" preserveAspectRatio="${fit}" role="img" aria-label="${reveal.spot.replace(/"/g, '')}"><defs><clipPath id="wipe"><rect class="wipe" x="0" y="268" width="330" height="150"/></clipPath></defs><g transform="translate(30 6) scale(1.35)"><circle class="glow" cx="100" cy="98" r="92" fill="#ffd76a"/><path class="star" d="${STAR}"/></g><g clip-path="url(#wipe)" font-family="Kalam" font-size="37" fill="#eefaff">${text}</g></svg>` });
  const start = async (whole) => {
    if (whole) { stage.querySelector('svg').setAttribute('viewBox', '0 0 330 420'); stage.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMid'); }
    document.body.append(stage);
    const now = Date.now();
    if (!whole) await wait(Math.ceil((now + 1500) / 6000) * 6000 - now);
    stage.classList.add('go'); sfx.win(); await wait(700); sfx.win();
  };
  stage.append(h('div', { className: 'finale-end' }, btn('Done', () => { stage.remove(); intro(true); }, 'btn')));
  const photo = reveal.photo ? btn('Show us the picture', () => photo.replaceWith(h('img', { className: 'photo', src: reveal.photo, alt: '' })), 'btn plain') : '';
  const intro = (seen) => el.replaceChildren(h('h2', { textContent: seen ? 'Go. Run.' : 'You did it' }), h('div', { className: 'card' }, p(reveal.note)),
    ...(half ? [p('Hold your phones side by side, left and right, screens level. Then both tap within a couple of seconds of each other. The star lights on both at once.'), btn(`Light the star (this is the ${side ? 'right' : 'left'} half)`, () => start(false)), btn('Show the whole thing on this phone', () => start(true), 'btn plain')] : [btn('Light the star', () => start(true))]), seen ? photo : '', btn('Back to the vault', back, 'btn plain'));
  intro(false);
}
