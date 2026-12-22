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
        $.when(getNamedListFromBoard(board.id, colName, true))
          .then((list) => {
            printBoardListItem(list, board, list.cards.length);
            sortCardsDOM($("#list-boards").children(), "DESC");
            $.each(list.cards, (id, card) => renderFn(card, board));
            sortCardsDOM($("#list").children());
            checkComplete();
          })
          .fail((error) => {
            console.warn(`${colName} list not found on board ${board.id}`);
            if (typeof error === "string") {
              missingBoards.push(board);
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
