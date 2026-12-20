// Display the collage only when the photographic layers can be painted together.
(() => {
  const page = document.documentElement;
  page.classList.add('rome-loading');
  const layers = Array.from(document.querySelectorAll('link[data-rome]'), link => {
    const image = new Image();
    image.src = link.href;
    return image.decode();
  });
  const ready = () => page.classList.remove('rome-loading');
  Promise.allSettled(layers).then(ready);
  window.addEventListener('load', ready, {once:true});
})();
