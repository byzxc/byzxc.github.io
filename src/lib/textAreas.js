// Where the words and other content sit on the page, so the flying mascots can
// keep out of them. The boxes are measured in page coordinates and refreshed
// now and then (content moves as it reveals and as the page resizes), then
// shifted by the scroll on each check, so no layout is read every frame.

const CONTENT =
  "main h1, main h2, main h3, main h4, main p, main li, main dl, main figure, main img, main .card, main .btn, main .stats, .nav__inner > *";
const REFRESH_MS = 800;
const PAD = 10; // px of clear space kept around the words

export function createTextAreas() {
  let boxes = [];
  let measured = -Infinity;

  const measure = (now) => {
    measured = now;
    const sy = window.scrollY;
    const vh = window.innerHeight;
    boxes = [];
    document.querySelectorAll(CONTENT).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      // only what is on screen or near it
      if (r.bottom < -vh || r.top > vh * 2) return;
      const fixed = el.closest(".nav");
      boxes.push({
        left: r.left - PAD,
        right: r.right + PAD,
        top: r.top - PAD + (fixed ? 0 : sy),
        bottom: r.bottom + PAD + (fixed ? 0 : sy),
        fixed: !!fixed,
      });
    });
  };

  // true when a box (in screen pixels) would cover any content
  const covers = (left, top, right, bottom, now) => {
    if (now - measured > REFRESH_MS) measure(now);
    const sy = window.scrollY;
    return boxes.some((b) => {
      const off = b.fixed ? 0 : sy;
      return left < b.right && right > b.left && top < b.bottom - off && bottom > b.top - off;
    });
  };

  return { covers, refresh: () => { measured = -Infinity; } };
}
