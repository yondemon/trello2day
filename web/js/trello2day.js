function loadCardsFromNamedList(colName, renderFn, onComplete) {
  $("#list").html("");
  $("#list-boards").html("");

  $.when(getMyBoards())
    .then(function (data) {
      let pendingLists = data.length;
      let completedLists = 0;
      let missingBoards = [];

      if (pendingLists === 0) {
        if (onComplete) onComplete(true);
        return;
      }

      const checkComplete = () => {
        completedLists++;
        if (completedLists === pendingLists) {
          if (missingBoards.length > 0) {
            $("#list-boards").append(
              $('<li class="no-list-separator">').text("— sin " + colName + " —")
            );
            missingBoards.forEach((b) => {
              $("#list-boards").append(
                $('<li class="no-list-board">').append(
                  $("<a>").attr("href", "https://trello.com/b/" + b.id + "/").text(b.name)
                )
              );
            });
          }
          if (onComplete) onComplete(true);
        }
      };

      $.each(data, function (id, board) {
        $.when(getNamedListFromBoard(board, colName, true))
          .then((list) => {
            printBoardListItem(list, board, list.cards.length);
            sortCardsDOM($("#list-boards").children(), "DESC");
            $.each(list.cards, (id, card) => renderFn(card, board));
            sortCardsDOM($("#list").children());
            checkComplete();
          })
          .fail((error) => {
            if (typeof error === "string") {
              // Lista no encontrada: es normal, se muestra en "— sin … —".
              missingBoards.push(board);
            } else {
              console.error(`Error loading ${colName} from board ${board.id}:`, error);
            }
            checkComplete();
          });
      });
    })
    .fail(function (error) {
      console.error("Error loading boards:", error);
      setStatus("KO", "Error loading boards: " + describeError(error));
      $("#msg").text("Error loading boards");
      if (onComplete) onComplete(false);
    });
}
