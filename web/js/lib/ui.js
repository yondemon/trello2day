// Pintado del DOM: tarjetas, listas de tableros, filtros y estado.

function updateListStatus(idList, slug, name) {
  const check = $(`li.listStatus-${slug}`);
  if (check.length > 0) {
    $(`li.listStatus-${idList}`).remove();
  } else {
    $(`li.listStatus-${idList}`)
      .addClass(`listStatus-${slug}`)
      .removeClass(`listStatus-${idList}`);

    $(`li.listStatus-${slug} input[type="checkbox"]`).data("slug", slug);
    $(`li.listStatus-${slug} .list-name`).text(name);
  }
}

function updateCardsList(idList, slug, name) {
  $(`li.card[data-listid="${idList}"]`)
    .data("listslug", slug)
    .attr("data-listslug", slug);
}

function colorCardByBoard(board) {
  if (board.prefs.backgroundTopColor) {
    $(`.card[data-boardid=${board.id}]`).css({
      backgroundColor: board.prefs.backgroundTopColor,
      color: getCorrectTextColor(board.prefs.backgroundTopColor),
    });
  }
}

const selectedBoard = (event) => {
  const boardCheck = $(event.target);
  const boardId = $(event.target).data("id");

  if (boardCheck.prop("checked")) {
    $(`li.card[data-boardid="${boardId}"]`).addClass("show").show();
    $("#totalTask").html($("li.card.show").length);
  } else {
    $(`li.card[data-boardid="${boardId}"]`).removeClass("show").hide();
    $("#totalTask").html($("li.card.show").length);
  }
};

const selectedStatus = (event) => {
  const statusCheckbox = $(event.target);
  const slug = $(event.target).data("slug");

  if (statusCheckbox.prop("checked")) {
    $(`li.card[data-listslug="${slug}"]`).addClass("show").show();
    $("#totalTask").html($("li.card.show").length);
  } else {
    $(`li.card[data-listslug="${slug}"]`).removeClass("show").hide();
    $("#totalTask").html($("li.card.show").length);
  }
};

jQuery.fn.sortDomElements = (function () {
  return function (comparator) {
    return Array.prototype.sort.call(this, comparator).each(function (i) {
      this.parentNode.appendChild(this);
    });
  };
})();

const sortCards = (cards) => {
  cards.sort((a, b) => {
    const dateA = new Date(a.dateLastActivity);
    const dateB = new Date(b.dateLastActivity);
    return dateA < dateB ? -1 : dateA > dateB ? 1 : 0;
  });
};

const sortCardsDOM = (cardsList, order = "ASC") => {
  cardsList.sortDomElements(function (a, b) {
    const dataA = parseInt($(a).data("sortkey"));
    const dataB = parseInt($(b).data("sortkey"));
    switch (order) {
      case "DESC":
        return dataA > dataB ? -1 : dataA < dataB ? 1 : 0;
      case "ASC":
      default:
        return dataA < dataB ? -1 : dataA > dataB ? 1 : 0;
    }
  });
};

const buildBoardCountHTML = (counts) => {
  const subs = [
    counts.late  > 0 ? '<span class="sub-count count-late">'   + counts.late   + '</span>' : '',
    counts.today > 0 ? '<span class="sub-count count-today">'  + counts.today  + '</span>' : '',
    counts.future> 0 ? '<span class="sub-count count-future">' + counts.future + '</span>' : '',
  ].join('');
  return '<strong>' + counts.total + '</strong>' +
    (subs ? '<span class="board-sub-counts">' + subs + '</span>' : '');
};

const printBoardListItem = (list, board, rawCounts, options = {}) => {
  const counts = typeof rawCounts === 'number'
    ? { total: rawCounts, late: 0, today: 0, future: 0 }
    : rawCounts;
  const reloadBtn = options.showReload
    ? `<button class="btn-board-reload" data-boardid="${board.id}">↻</button>`
    : '';
  const $placeholder = $(".board-" + board.id + "-count");
  if ($placeholder.length == 0) {
    const boardName = truncateName(board.name);
    const $label = $("<label>")
      .attr("for", `board-list-${board.id}`)
      .addClass(`board-${board.id}`)
      .text(boardName.text);
    if (boardName.title) $label.attr("title", boardName.title);
    const $item = $("<li>").append(
      $("<input>", { type: "checkbox", id: `board-list-${board.id}`, checked: true })
        .attr("data-id", board.id),
      $("<a>", { href: `https://trello.com/b/${board.id}/` }).append($label),
      "[",
      $("<span>").addClass(`board-${board.id}-count`),
      "]",
      reloadBtn
    );
    $item.data("sortkey", counts.total);
    if (counts.total > ALERT_THRESHOLD) $item.addClass("alert");
    $item.find(".board-" + board.id + "-count").html(buildBoardCountHTML(counts));
    $("#list-boards").append($item);
  } else {
    const $li = $placeholder.closest("li");
    $li.data("sortkey", counts.total);
    $li.toggleClass("alert", counts.total > ALERT_THRESHOLD);
    $placeholder.html(buildBoardCountHTML(counts));
  }
};

function renderCard(card, board, options = {}) {
  const { list = null, itemClass = "", sortKey = null, showCreationDate = true } = options;

  const itemCreationDate = new Date(1000 * parseInt(card.id.substring(0, 8), 16));
  const itemDueDate = card.due ? new Date(card.due) : null;
  const effectiveSortKey = sortKey !== null ? sortKey : itemCreationDate.getTime() / 1000;

  // Build card element
  const $card = $("<li>")
    .addClass("card show")
    .attr("data-sortkey", effectiveSortKey)
    .attr("data-boardid", board.id);

  // Add list slug class if applicable
  if (list) {
    $card.addClass(`list-${list.slug}`);
    $card.attr("data-listid", list.id);
  }

  // Build header
  const boardName = truncateName(board.name);
  const $header = $("<div>").addClass("card-header");
  const $boardLink = $("<span>")
    .addClass(`board board-${board.id}`)
    .append(
      $("<a>")
        .attr("href", `https://trello.com/b/${board.id}/`)
        .attr("title", boardName.title)
        .text(boardName.text)
    );
  $header.append($boardLink);

  // Add list badge if applicable
  if (list) {
    $header.append(
      $("<span>")
        .addClass("badge list")
        .addClass(`list-${list.id}`)
        .text(list.name)
    );
  }

  // Build body
  const $body = $("<div>")
    .addClass("card-body")
    .addClass(itemClass);

  // Add card title
  $body.append(
    $("<h2>").append(
      $("<a>")
        .attr("href", `https://trello.com/c/${card.id}`)
        .attr("target", "_blank")
        .text(card.name)
    )
  );

  // Build badges section
  const $badges = $("<div>").addClass("badges");

  if (showCreationDate) {
    $badges.append(
      $("<span>")
        .addClass("badge date creation-date")
        .text(formatDate(itemCreationDate))
    );
  }

  if (itemDueDate) {
    $badges.append(
      $("<span>")
        .addClass("badge date due-date")
        .text(formatDate(itemDueDate))
    );
  }

  $body.append($badges);

  // Assemble card
  $card.append($header);
  $card.append($body);

  // Append to DOM and update
  $("#list").append($card);
  if (board.prefs) colorCardByBoard(board);

  $("#totalTask").html($("#list li").length);
}

let setStatus = (status, msg = "") => {
  const statusElement = document.getElementById("status");
  switch (status) {
    case "OK":
      statusElement.textContent = `OK: ${msg}`;
      statusElement.className = "status status-ok";
      break;
    case "KO":
      statusElement.textContent = `KO: ${msg}`;
      statusElement.className = "status status-ko";
      break;
    case "WARN":
      statusElement.textContent = `WARNING: ${msg}`;
      statusElement.className = "status status-warn";
      break;
    default:
      statusElement.textContent = `ERROR: ${status}`;
      statusElement.className = "status status-error";
      break;
  }
};
