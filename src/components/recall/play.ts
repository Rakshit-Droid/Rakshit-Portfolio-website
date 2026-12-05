// Plays a figure's animation once, when most of it is on screen. Without JavaScript, or with
// reduced motion, the figure simply shows its finished state.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver((list) => {
    for (const e of list) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('play');
      seen.unobserve(e.target);
    }
  }, { threshold: 0.4 });
  document.querySelectorAll('.anim').forEach((el) => { el.classList.add('wait'); seen.observe(el); });
}
