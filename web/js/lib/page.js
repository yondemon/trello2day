// Arranque común de las páginas: carga el cliente de Trello, autoriza y
// engancha el botón de recarga.
function initPage({ onReady, onReload } = {}) {
  // ?mock=1 usa js/mock/trello-mock.js en vez del cliente real de Trello.
  // Con mockOnlyLocalhost = 1 en config.js, el mock solo se activa en localhost.
  const mockRequested = new URLSearchParams(location.search).has("mock");
  const isLocalHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const onlyLocal = typeof mockOnlyLocalhost !== "undefined" && mockOnlyLocalhost;
  const useMock = mockRequested && (isLocalHost || !onlyLocal);
  if (mockRequested && !useMock) {
    console.warn("?mock ignored: mockOnlyLocalhost is set and this is not localhost.");
  }

  const clientUrl = useMock
    ? "js/mock/trello-mock.js"
    : "https://trello.com/1/client.js?key=" + trellokey;

  $.getScript(clientUrl, function () {
    console.log("Trello Client Script loaded.");

    authorizeTrello();

    if (onReady) onReady();
  });

  if (onReload) $("#reloadCards").click(onReload);
}
