// Arranque común de las páginas: carga el cliente de Trello, autoriza y
// engancha el botón de recarga.
function initPage({ onReady, onReload } = {}) {
  $.getScript("https://trello.com/1/client.js?key=" + trellokey, function () {
    console.log("Trello Client Script loaded.");

    authorizeTrello();

    if (onReady) onReady();
  });

  if (onReload) $("#reloadCards").click(onReload);
}
