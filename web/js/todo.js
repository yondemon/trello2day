let taskCountTodo = 0;
let taskCountLate = 0;
let taskCountToday = 0;
let taskCountFuture = 0;
let taskCountIteration = 0;

let scrumInit = {
  today: {
    done: 0,
    total: 0,
  },
  iteration: {
    done: 0,
    total: 0,
  },
  total: {
    done: 0,
    total: 0,
  },
};
let scrum;

let listStatus = {};

function registerListStatus(idList, listName) {
  if (typeof listName === "undefined") return "";
  const slug = slugify(listName);
  if (!listStatus[idList]) {
    listStatus[idList] = true;
    if (list[idList] && !list[idList].loading) {
      // Nombre ya conocido: un único filtro por slug (las listas con el mismo
      // nombre en distintos tableros se agrupan, como hace updateListStatus).
      if ($(`li.listStatus-${CSS.escape(slug)}`).length === 0) {
        appendStatusList(slug, slug, listName);
      }
    } else {
      appendStatusList(idList, slug, listName);
    }
  }
  return "list-" + slug;
}

function renderTodoCard(item, board, itemClass, itemDueDate) {
  const listName = getListName(item.idList);
  registerListStatus(item.idList, listName);
  return renderCard(item, board, {
    list: { id: item.idList, name: listName, slug: slugify(listName) },
    itemClass,
    sortKey: itemDueDate.getTime(),
    showCreationDate: false,
    showId: true,
    daysLate: calcDaysLate(itemDueDate),
    postpone: !!enablePostpone,
    append: false,
  });
}

// Cuenta las tarjetas por tablero mientras se pintan, sin consultar el DOM.
function addToBoardCounts(boardCounts, board, itemClass) {
  let entry = boardCounts.get(board.id);
  if (!entry) {
    entry = { board, counts: { total: 0, late: 0, today: 0, future: 0 } };
    boardCounts.set(board.id, entry);
  }
  entry.counts.total++;
  if (itemClass === "latetask") entry.counts.late++;
  else if (itemClass === "todaytask") entry.counts.today++;
  else entry.counts.future++;
}

function printBoardCounts(boardCounts) {
  boardCounts.forEach(({ board, counts }) => {
    printBoardListItem(null, board, counts, { showReload: true });
  });
  sortCardsDOM($("#list-boards").children(), "DESC");
}

function countBoardCards(boardId) {
  const $bb = $(`li.card[data-boardid="${CSS.escape(boardId)}"] .card-body`);
  return {
    total: $bb.length,
    late: $bb.filter(".latetask").length,
    today: $bb.filter(".todaytask").length,
    future: $bb.not(".latetask").not(".todaytask").length,
  };
}

function resetCounters() {
  taskCountTodo = 0;
  taskCountLate = 0;
  taskCountToday = 0;
  taskCountFuture = 0;
  taskCountIteration = 0;
  scrum = JSON.parse(JSON.stringify(scrumInit));
}

function reloadBoard(boardId) {
  const listIds = new Set();
  $(`li.card[data-boardid="${CSS.escape(boardId)}"]`).each(function () {
    listIds.add(String($(this).data("listid")));
  });
  listIds.forEach(function (listId) {
    $(".listStatus-" + listId).remove();
    delete listStatus[listId];
  });
  $(`li.card[data-boardid="${CSS.escape(boardId)}"]`).remove();

  Trello.get(
    "/boards/" + boardId + "/cards/open?fields=" + CARD_FIELDS,
    function (data) {
      const timeWindows = createTimeWindows();
      const board = getBoardInfo(boardId);
      const fragment = document.createDocumentFragment();

      data
        .filter(item => item.due !== null && !item.dueComplete)
        .sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0)
        .forEach(function (item) {
          const itemDueDate = new Date(item.due);
          const { itemClass } = classifyTask(itemDueDate.getTime(), timeWindows);
          fragment.appendChild(renderTodoCard(item, board, itemClass, itemDueDate)[0]);
        });
      $("#list")[0].appendChild(fragment);

      printBoardListItem(null, board, countBoardCards(boardId), { showReload: true });

      sortCardsDOM($("#list").children());
      recalculateCounts();
    },
    function (msg) {
      console.error("Error reloading board:", msg);
    }
  );
}

function accumulateScrumFromTitle(title, isFuture) {
  const scrumData = parseScrumPoints(title);
  if (!scrumData) return;
  if (scrumData.done !== null) scrum.total.done += scrumData.done;
  if (scrumData.total !== null) scrum.total.total += scrumData.total;
  if (!isFuture) {
    if (scrumData.done !== null) scrum.iteration.done += scrumData.done;
    if (scrumData.total !== null) scrum.iteration.total += scrumData.total;
  }
}

function buildTotalTaskHTML() {
  const subs = buildSubCountsHTML({
    late: taskCountLate,
    today: taskCountToday,
    future: taskCountFuture,
  });
  return (
    '<span id="totalTask">' +
      taskCountTodo +
      (subs ? '<span class="sub-counters">' + subs + '</span>' : '') +
    '</span>'
  );
}

function recalculateCounts() {
  resetCounters();

  // Una sola pasada por las tarjetas visibles: contadores globales, por
  // tablero y puntos scrum, leyendo cada tarjeta una vez.
  const boardCounts = new Map();
  document.querySelectorAll("li.card.show").forEach((card) => {
    const body = card.querySelector(".card-body");
    const isLate = body.classList.contains("latetask");
    const isToday = body.classList.contains("todaytask");
    const isFuture = body.classList.contains("futuretask");

    if (isLate) {
      taskCountTodo++;
      taskCountLate++;
      taskCountIteration++;
    } else if (isToday) {
      taskCountTodo++;
      taskCountToday++;
      taskCountIteration++;
    } else if (isFuture) {
      taskCountFuture++;
    } else {
      taskCountFuture++;
      taskCountIteration++;
    }

    let counts = boardCounts.get(card.dataset.boardid);
    if (!counts) {
      counts = { total: 0, late: 0, today: 0, future: 0 };
      boardCounts.set(card.dataset.boardid, counts);
    }
    counts.total++;
    if (isLate) counts.late++;
    else if (isToday) counts.today++;
    else counts.future++;

    if (scrumPoints) {
      const title = card.querySelector("h2 a");
      if (title) accumulateScrumFromTitle(title.textContent, isFuture);
    }
  });

  $("#totalTask").replaceWith(buildTotalTaskHTML());

  $("#list-boards li").each(function () {
    const boardId = String($(this).find("input[type=checkbox]").data("id"));
    printBoardListItem(
      null,
      { id: boardId },
      boardCounts.get(boardId) || { total: 0, late: 0, today: 0, future: 0 }
    );
  });
  sortCardsDOM($("#list-boards").children(), "DESC");

  if (scrumPoints) updateScrumDisplay();
}

function updateScrumDisplay() {
  $("#scrumIteration").html(
    "Scrum Iteration: (" + scrum.iteration.done + "/" + scrum.iteration.total + ")"
  );
  $("#scrumTotal").html(
    "Scrum: (" + scrum.total.done + "/" + scrum.total.total + ")"
  );
}

function promptWriteReauth() {
  if (confirm("Trello2Day necesita permiso de escritura para posponer tarjetas. ¿Re-autorizar ahora?")) {
    Trello.deauthorize();
    Trello.authorize({
      type: "popup",
      name: "Trello2Day",
      scope: { read: true, write: true },
      expiration: "30days",
      authenticationSuccess: function () {},
      authenticationFailure: function () {
        alert("Autorización fallida. La función de posponer no estará disponible.");
      },
    });
  }
}

function checkWritePermission() {
  const token = Trello.token();
  if (!token) return;

  Trello.get(
    "/tokens/" + token,
    { fields: "permissions" },
    function (data) {
      const hasWrite = data.permissions && data.permissions.some((p) => p.write === true);
      if (!hasWrite) promptWriteReauth();
    },
    function () {}
  );
}

initPage({
  onReady: onTodoReady,
  onReload: function () {
    loadCards("RELOAD");
  },
});

function onTodoReady() {
  loadCards("LOAD", loadBoards());

  $("#msg").append('<div id="scrumBoard" class=""></div>');
  $("#list-status").on("click", "input[type=checkbox]", function (event) {
    selectedStatus(event);
    recalculateCounts();
  });
  $("#list-boards").on("click", "input[type=checkbox]", function (event) {
    selectedBoard(event);
    recalculateCounts();
  });
  $("#list-boards").on("click", ".btn-board-reload", function (e) {
    e.stopPropagation();
    reloadBoard($(this).data("boardid"));
  });

  if (enablePostpone) {
    checkWritePermission();

    $("#list").on("click", ".btn-postpone", function () {
      const $btn = $(this);
      const cardId = $btn.data("cardid");
      const newDue = new Date(new Date($btn.data("due")).getTime() + 7 * 86400000);

      $btn.prop("disabled", true).text("...");

      Trello.put(
        "/cards/" + cardId,
        { due: newDue.toISOString() },
        function () {
          const daysLate = calcDaysLate(newDue);
          $btn.data("due", newDue.toISOString()).text("+7d").prop("disabled", false);
          $btn.siblings(".badge.date").text(formatDate(newDue) + "   [" + daysLate + "]");
          const $body = $btn.closest(".card-body");
          const { itemClass } = classifyTask(newDue.getTime(), createTimeWindows());
          $body.removeClass("latetask todaytask futuretask").addClass(itemClass);
          recalculateCounts();
        },
        function (xhr) {
          $btn.text("+7d").prop("disabled", false);
          if (xhr && xhr.status === 401) {
            promptWriteReauth();
          } else {
            console.error("Error updating card due date:", xhr);
          }
        }
      );
    });
  }
}

function appendStatusList(idList, listNameSlug, listName) {
  const itemStr =
    '<li class="listStatus-' +
    idList +
    '"><input type="checkbox" data-slug="' +
    listNameSlug +
    '" checked/><span class="list-name">' +
    escapeHtml(listName) +
    "</span></li>";
  $("#list-status").append(itemStr);
}

/**
 * Accumulate task counts and scrum points.
 * Updates global counters and scrum object.
 */
function accumulateCounts(countsToAdd, scrumData, timeWindows, itemDueDateTime) {
  taskCountTodo += countsToAdd.todo;
  taskCountLate += countsToAdd.late;
  taskCountToday += countsToAdd.today;
  taskCountFuture += countsToAdd.future;
  taskCountIteration += countsToAdd.iteration;

  if (scrumPoints && scrumData) {
    if (scrumData.done !== null) {
      scrum.total.done += scrumData.done;
    }
    if (scrumData.total !== null) {
      scrum.total.total += scrumData.total;
    }

    // Include in iteration scrum if task is within iteration window
    if (itemDueDateTime < timeWindows.futureStarts) {
      if (scrumData.done !== null) {
        scrum.iteration.done += scrumData.done;
      }
      if (scrumData.total !== null) {
        scrum.iteration.total += scrumData.total;
      }
    }
  }
}

/**
 * Update DOM with task counts and scrum display.
 */
function updateStatusDisplay() {
  $("#msg #text").append(
    "[<span id='taskCountTodo'>T:" +
      taskCountTodo +
      "  I:" +
      taskCountIteration +
      "  F:" +
      taskCountFuture +
      "</span>] "
  );

  $("#scrumBoard").remove("#totalTask");
  $("#scrumBoard").append(buildTotalTaskHTML());

  if (scrumPoints) {
    $("#scrumBoard").append(
      '<span id="scrumIteration" class="">' +
        "Scrum Iteration: (" +
        scrum.iteration.done +
        "/" +
        scrum.iteration.total +
        ")</span> "
    );
    $("#scrumBoard").append(
      '<span id="scrumTotal" class="">' +
        "Scrum: (" +
        scrum.total.done +
        "/" +
        scrum.total.total +
        ")</span> "
    );
  }
}

// boardsReady (opcional): promesa de loadBoards(). La petición de tarjetas sale
// de inmediato y se pinta cuando han llegado las tarjetas y los tableros (aunque
// estos fallen), porque aportan nombres, colores y listas.
function loadCards(strMsg, boardsReady) {
  // Reset counters and state
  resetCounters();
  listStatus = {};
  $("#list").html("");
  $("#list-status").html("");
  $("#list-boards").html("");
  $("#scrumBoard").html("");

  setStatus("WARN", "Fetching Cards");

  const cardsLoaded = $.Deferred();
  Trello.get(
    "/members/me/cards/visible?fields=" + CARD_FIELDS,
    (data) => cardsLoaded.resolve(data),
    (msg) => cardsLoaded.reject(msg)
  );

  const boardsDone = $.Deferred();
  if (boardsReady) boardsReady.always(() => boardsDone.resolve());
  else boardsDone.resolve();

  $.when(cardsLoaded, boardsDone).then(
    function (data) {
      setStatus("OK", strMsg);
      $("#msg #text").text(strMsg + " OK");

      // Filter and sort tasks
      var todoTasks = [];
      $.each(data, function (id, item) {
        if (item.due !== null && item.dueComplete == false) {
          todoTasks.push(item);
        }
      });

      todoTasks.sort((a, b) =>
        a.due < b.due ? -1 : a.due > b.due ? 1 : 0
      );

      $("#msg #text").append(": " + todoTasks.length + " tasks");

      // Create time windows for classification
      const timeWindows = createTimeWindows();

      // Las tarjetas se crean sin tocar el DOM y se insertan todas juntas; los
      // contadores por tablero se acumulan aquí y se pintan una sola vez.
      const fragment = document.createDocumentFragment();
      const boardCounts = new Map();

      // Process each task
      $.each(todoTasks, function (id, item) {
        const itemDueDate = new Date(item.due);
        const itemDueDateTime = itemDueDate.getTime();

        // Classify task and get count increments
        const { itemClass, countsToAdd } = classifyTask(
          itemDueDateTime,
          timeWindows
        );

        // Parse scrum points if enabled
        const scrumData = scrumPoints ? parseScrumPoints(item.name) : null;
        accumulateCounts(countsToAdd, scrumData, timeWindows, itemDueDateTime);

        var board = getBoardInfo(item.idBoard);

        fragment.appendChild(renderTodoCard(item, board, itemClass, itemDueDate)[0]);
        addToBoardCounts(boardCounts, board, itemClass);
      });

      $("#list")[0].appendChild(fragment);
      printBoardCounts(boardCounts);

      // Update UI
      updateStatusDisplay();
    },
    function (error) {
      console.error("Error loading cards:", error);
      $("#msg #text").text(describeError(error));
      setStatus("KO", describeError(error));
    }
  );
}
