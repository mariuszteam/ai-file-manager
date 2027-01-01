document.documentElement.classList.add('js');
addEventListener('DOMContentLoaded', () => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = (q, f) => document.querySelectorAll(q).forEach(f);
  const ease = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
  const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

  // Raz, gdy element wejdzie na ekran.
  const once = (query, run, margin = '0px 0px -8% 0px') => {
    const seen = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { seen.unobserve(e.target); run(e.target); }
    }), { rootMargin: margin });
    all(query, e => seen.observe(e));
  };
  once('.rise,.keys', e => e.classList.add('in'));
  all('.keys .key', e => e.style.setProperty('--n', [...e.parentElement.children].indexOf(e)));

  // Liczniki. Tekst w HTML jest wartością końcową, więc wyszukiwarki i czytniki ekranu widzą prawdziwą liczbę.
  if (!calm) once('[data-from]', e => {
    const text = e.textContent, found = text.match(/[\d.,]+/);
    if (!found) return;
    const digits = (found[0].split(/[.,]/)[1] || '').length, comma = found[0].includes(',');
    const to = parseFloat(found[0].replace(',', '.')), from = +e.dataset.from, start = performance.now();
    e.setAttribute('aria-label', text);
    const step = now => {
      const k = Math.min(1, (now - start) / 2200), v = from + (to - from) * (1 - (1 - k) ** 4);
      e.textContent = k === 1 ? text : text.replace(found[0], comma ? v.toFixed(digits).replace('.', ',') : v.toFixed(digits));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, '0px 0px -15% 0px');

  // Porównanie wyglądów: uchwyt raz przejeżdża sam, żeby było widać, że można go przesunąć.
  all('.compare', box => {
    const input = box.querySelector('input'), set = v => box.style.setProperty('--x', v + '%');
    let touched = calm;
    input.addEventListener('input', () => { touched = true; set(input.value); });
    input.addEventListener('pointerdown', () => touched = true);
    if (!calm) once('.compare', () => {
      const start = performance.now() + 500;
      const step = now => {
        const k = Math.min(1, Math.max(0, (now - start) / 2600));
        if (touched) return;
        set(50 + 34 * Math.sin(k * Math.PI * 2) * (1 - k * .3));
        if (k < 1) requestAnimationFrame(step); else set(50);
      };
      requestAnimationFrame(step);
    }, '0px 0px -35% 0px');
  });
  if (calm) return;

  // Asystent: przybliżenie do rozmowy, plan, oddalenie na posprzątany folder.
  const story = document.querySelector('.story'), hero = document.querySelector('.hero .shot img');
  if (story) story.classList.add('live');
  const screen = story && story.querySelector('.screen'), shade = story && story.querySelector('.shade');
  const says = story ? [0, 1, 2, 3].map(n => story.querySelector('.s' + n)) : [];
  // Obraz dogania przewijanie, więc także skokowe kółko myszy daje płynny ruch.
  let at = scrollY, last = 0;
  const draw = () => {
    const w = document.documentElement.clientWidth, h = innerHeight;
    if (hero) {
      const k = Math.min(1, at / (h * .9));
      hero.style.transform = `perspective(1600px) rotateX(${9 * (1 - k)}deg) scale(${.94 + .06 * k})`;
    }
    if (!story) return;
    const box = story.getBoundingClientRect(), p = part(at - scrollY - box.top, 0, box.height - h);
    if (screen.style.width && (box.top > h * 1.5 || box.bottom < 0)) return;
    const small = w <= 760;
    // Rozmiar okna na początku; rozmowa zajmuje w nim prawą część (środek 88,4% i 63%, szerokość 23,5%, wysokość 74%).
    const wide = Math.min(1120, w * .93, (h * .5) * 1.6 + (small ? 999 : 0)), high = wide / 1.6;
    const most = small ? Math.min(w * .96 / (.235 * wide), h * .6 / (.74 * high)) : Math.min(w * .44 / (.235 * wide), h * .84 / (.74 * high));
    const near = ease(part(p, .08, .3)) - ease(part(p, .7, .88)), scale = 1 + (most - 1) * near;
    const mix = (a, b) => a + (b - a) * near;
    const rest = { x: w / 2 - wide / 2, y: small ? h * .6 - high / 2 : h * .97 - high };
    const x = mix(rest.x + .884 * wide, small ? w / 2 : w * .71), y = mix(rest.y + .63 * high, small ? h * .4 : h * .53);
    // Układ ma wielkość największego powiększenia i jest pomniejszany, więc tekst zostaje ostry.
    screen.style.width = wide * most + 'px';
    screen.style.height = high * most + 'px';
    screen.style.transform = `translate(${x - .884 * wide * scale}px,${y - .63 * high * scale}px) scale(${scale / most})`;
    shade.style.opacity = part(near, .6, 1);
    story.dataset.f = p < .46 ? 0 : p < .68 ? 1 : 2;
    const now = p < .1 ? 0 : p > .27 && p < .46 ? 1 : p >= .46 && p < .7 ? 2 : p > .84 ? 3 : -1;
    says.forEach((e, n) => e.classList.toggle('on', n === now));
  };
  let waiting = false;
  const frame = now => {
    const gap = scrollY - at;
    at = Math.abs(gap) < .5 ? scrollY : at + gap * (1 - Math.exp(-Math.min(50, now - last) / 110));
    last = now;
    draw();
    if (at === scrollY) waiting = false; else requestAnimationFrame(frame);
  };
  const ask = () => { if (!waiting) { waiting = true; last = performance.now() - 16; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  draw();
});
