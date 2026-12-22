let organization;

initPage({
  onReady: loadTeam,
  onReload: function () {
    var person = $("#opt-member").val();
    loadCards("RELOAD " + $("#opt-member option:selected").text(), person);
  },
});

$("#opt-organization").change(function () {
  organization = this.value;
  loadTeam();
  loadBoards({ organization });
});

$("#opt-member").change(function () {
  loadCards("LOAD " + $("#opt-member option:selected").text(), this.value);
});

function loadCards(strMsg, personId) {
  Trello.get(
    "/members/" + personId + "?fields=id&cards=open&card_fields=" + CARD_FIELDS,
    function (data) {
      $("#msg").text(strMsg + " OK");
      $("#list").html("");

      var todoTasks = [];
      $.each(data.cards, function (id, item) {
        if (
          item.due !== null &&
          item.dueComplete == false &&
          organizationBoards.includes(item.idBoard)
        ) {
          todoTasks.push(item);
        }
      });

      todoTasks.sort(function (a, b) {
        return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
      });

      $("#msg").append(": " + todoTasks.length + " tasks");
      var timeWindows = createTimeWindows();

      $.each(todoTasks, function (id, item) {
        var itemDueDate = new Date(item.due);
        var itemClass = classifyTask(itemDueDate.getTime(), timeWindows).itemClass;

        var listName = getListName(item.idList);
        var list = {
          id: item.idList,
          name: listName,
          slug: typeof listName !== "undefined" ? slugify(listName) : "-",
        };

        var boardObj = getBoardInfo(item.idBoard);

        renderCard(item, boardObj, { list, itemClass, showCreationDate: false });
      });

      $("#msg").append(": LOADED " + $("#list").children().length + " tasks");
    },
    function (error) {
      console.error("Error loading cards:", error);
      $("#msg").text(describeError(error));
      setStatus("KO", describeError(error));
    }
  );
}
