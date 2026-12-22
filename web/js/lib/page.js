// Arranque común de las páginas: carga el cliente de Trello, autoriza y
// engancha el botón de recarga.
function initPage({ onReady, onReload } = {}) {
  // ?mock=1 usa js/mock/trello-mock.js en vez del cliente real de Trello.
  const clientUrl = new URLSearchParams(location.search).has("mock")
    ? "js/mock/trello-mock.js"
    : "https://trello.com/1/client.js?key=" + trellokey;

  $.getScript(clientUrl, function () {
    console.log("Trello Client Script loaded.");

    authorizeTrello();

    if (onReady) onReady();
  });

  if (onReload) $("#reloadCards").click(onReload);
}
