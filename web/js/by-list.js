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
