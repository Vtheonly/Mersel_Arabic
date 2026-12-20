// Loaded by the network-first HTML so even older cached app modules can
// offer an update that finished installing between visits.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const worker = navigator.serviceWorker;
  const toast = document.querySelector('#updateToast');
  const button = document.querySelector('#reloadUpdateBtn');

  function offer(next) {
    if (!next || !worker.controller) return;
    toast.hidden = false;
    button.onclick = () => next.postMessage({type:'SKIP_WAITING'});
  }

  function watch(registration) {
    if (!registration) return;
    const observe = () => {
      const next = registration.installing;
      if (!next) return;
      next.addEventListener('statechange', () => {
        if (next.state === 'installed') offer(next);
      });
    };
    registration.addEventListener('updatefound', observe);
    observe();
    offer(registration.waiting);
  }

  // The main app handles controllerchange and refreshes after approval.
  worker.ready.then(watch);
}
