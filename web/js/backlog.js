initPage({
  onReady: loadBacklogs,
  onReload: function () {
    setStatus("WARN", "Loading...");
    loadBacklogs();
  },
});

function loadBacklogs() {
  setStatus("WARN", "Loading backlogs...");
  $("#list").html("");
  $("#list-backlogs").html("");

  $.when(getMyBoards())
    .then(function (data) {
      let pendingBoards = data.length;
      let completedBoards = 0;

      if (pendingBoards === 0) {
        setStatus("OK", "Backlogs loaded");
        return;
      }

      $.each(data, function (id, board) {
        $.when(getNamedListFromBoard(board, COL_BACKLOG, true, "id"))
          .then(function (list) {
            printBacklogList(list, board);
            completedBoards++;
            if (completedBoards === pendingBoards) {
              setStatus("OK", "Backlogs loaded");
            }
          })
          .fail((error) => {
            // Backlog list not found on this board (normal): skip and continue.
            // Any other failure is a real error and is logged.
            if (typeof error !== "string") {
              console.error(`Error loading ${COL_BACKLOG} from board ${board.id}:`, error);
            }
            completedBoards++;
            if (completedBoards === pendingBoards) {
              setStatus("OK", "Backlogs loaded");
            }
          });
      });
    })
    .fail(function (error) {
      console.error("Error loading boards:", error);
      setStatus("KO", "Error loading backlogs: " + describeError(error));
    });
}

function printBacklogList(list, board) {
  var count = list.cards.length;
  var boardName = truncateName(board.name);

  var itemStr =
    `<li data-count="${count}" class="${count > BACKLOG_ALERT_THRESHOLD ? "alert" : ""}">` +
    `<a href="https://trello.com/b/${board.id}/"${titleAttr(boardName.title)}>${escapeHtml(boardName.text)}</a>` +
    ` [<span class="board-${board.id}-count">${count}</span>]</li>`;

  $("#list-backlogs").append(itemStr);
}
