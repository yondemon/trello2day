// Página que lista las tarjetas de la columna con nombre `colName` de todos
// los tableros (Inbox, Waiting...). `label` se usa en los mensajes de estado.
function initByListPage({ colName, label }) {
  const printCard = (card, board) => {
    const today = new Date();
    const itemDueDate = card.due ? new Date(card.due) : null;
    const itemClass = itemDueDate && itemDueDate <= today ? "todaytask" : "";
    renderCard(card, board, { itemClass });
  };

  const loadByList = () => {
    setStatus("WARN", `Loading ${label}...`);
    loadCardsFromNamedList(colName, printCard, (success) => {
      if (success) {
        setStatus("OK", `${label.charAt(0).toUpperCase() + label.slice(1)} loaded`);
      }
    });
  };

  initPage({
    onReady: function () {
      loadByList();

      $("#msg").append('<div id="scrumBoard" class=""></div>');
      $("#scrumBoard").append('<span id="totalTask">0</span>');
      $("#list-boards").on("click", "input[type=checkbox]", selectedBoard);
    },
    onReload: function () {
      setStatus("WARN", "Loading...");
      loadByList();
    },
  });
}

// Las páginas inbox y waiting cargan este fichero con data-page="inbox" o
// data-page="waiting" (sin script inline, para poder usar una CSP estricta).
(function () {
  const page = document.currentScript && document.currentScript.dataset.page;
  const pages = {
    inbox: () => ({ colName: COL_INBOX, label: "inbox" }),
    waiting: () => ({ colName: COL_WAITING, label: "waiting list" }),
  };
  if (pages[page]) initByListPage(pages[page]());
})();
