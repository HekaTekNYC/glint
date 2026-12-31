// Opens and closes a box by gliding its height, in every browser (the CSS-only way does nothing in Safari).
// show() reveals the contents, hide() puts them away once the box has closed.
const running = new WeakMap();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function slide(box, open, show, hide) {
  const from = box.offsetHeight; // where it is now, even halfway through
  running.get(box)?.cancel();
  if (calm.matches || !box.animate) return open ? show() : hide();
  hide();
  const shut = box.offsetHeight;
  show();
  const to = open ? box.offsetHeight : shut;
  const glide = box.animate(
    [{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }],
    { duration: open ? 480 : 360, easing: 'cubic-bezier(.3, 0, .1, 1)' },
  );
  running.set(box, glide);
  glide.onfinish = () => { running.delete(box); if (!open) hide(); };
}

// Every <details> on the page: the optional questions and the FAQ
export function glideDetails() {
  for (const box of document.querySelectorAll('details')) {
    box.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      const open = !box.open || box.classList.contains('shutting');
      slide(box, open, () => { box.open = true; }, () => { box.open = false; box.classList.remove('shutting'); });
      box.classList.toggle('shutting', !open && box.open); // fades the words and turns the plus back while it closes
    });
  }
}
