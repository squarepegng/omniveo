/* Mission: the two hands drift a little towards each other. They rest off screen, and for people who ask for less motion. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var band = document.querySelector('.mission');
  new IntersectionObserver(function (es) { band.classList.toggle('is-moving', es[es.length - 1].isIntersecting); }).observe(band);
})();
