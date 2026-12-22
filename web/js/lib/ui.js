// Pintado del DOM: tarjetas, listas de tableros, filtros y estado.

function updateListStatus(idList, slug, name) {
  const check = $(`li.listStatus-${CSS.escape(slug)}`);
  if (check.length > 0) {
    $(`li.listStatus-${CSS.escape(idList)}`).remove();
  } else {
    $(`li.listStatus-${CSS.escape(idList)}`)
      .addClass(`listStatus-${slug}`)
      .removeClass(`listStatus-${idList}`);

    $(`li.listStatus-${CSS.escape(slug)} input[type="checkbox"]`).data("slug", slug);
    $(`li.listStatus-${CSS.escape(slug)} .list-name`).text(name);
  }
}

function updateCardsList(idList, slug, name) {
  $(`li.card[data-listid="${CSS.escape(idList)}"]`)
    .data("listslug", slug)
    .attr("data-listslug", slug);
}

function applyBoardColor($cards, prefs) {
  if (prefs && prefs.backgroundTopColor) {
    $cards.css({
      backgroundColor: prefs.backgroundTopColor,
      color: getCorrectTextColor(prefs.backgroundTopColor),
    });
  }
}

function colorCardByBoard(board) {
  applyBoardColor($(`.card[data-boardid="${CSS.escape(board.id)}"]`), board.prefs);
}

// Mostrar/ocultar con la propiedad hidden y la clase show. No se usa
// .toggle() de jQuery: lee estilos calculados elemento a elemento y fuerza un
// recálculo de layout por tarjeta.
const applyFilter = (attr, value, checked) => {
  document.querySelectorAll(`li.card[${attr}="${value}"]`).forEach((li) => {
    li.hidden = !checked;
    li.classList.toggle("show", checked);
  });
  $("#totalTask").html($("li.card.show").length);
};

const selectedBoard = (event) => {
  const $check = $(event.target);
  applyFilter("data-boardid", $check.data("id"), $check.prop("checked"));
};

const selectedStatus = (event) => {
  const $check = $(event.target);
  applyFilter("data-listslug", $check.data("slug"), $check.prop("checked"));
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

const buildSubCountsHTML = (counts) =>
  [
    counts.late > 0 ? '<span class="sub-count count-late">' + counts.late + '</span>' : '',
    counts.today > 0 ? '<span class="sub-count count-today">' + counts.today + '</span>' : '',
    counts.future > 0 ? '<span class="sub-count count-future">' + counts.future + '</span>' : '',
  ].join('');

const buildBoardCountHTML = (counts) => {
  const subs = buildSubCountsHTML(counts);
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
  const {
    list = null,
    itemClass = "",
    sortKey = null,
    showCreationDate = true,
    showId = false,
    daysLate = null,
    postpone = false,
    updateTotal = true,
    append = true,
  } = options;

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
    $card.attr("data-listslug", list.slug);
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
        .addClass(`list-${list.slug}`)
        .text(list.name)
    );
  }

  if (showId) {
    $header.append($("<span>").addClass("id").text(`#${card.idShort}`));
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
        .attr("rel", "noopener")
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
        .text(
          formatDate(itemDueDate) +
            (daysLate !== null ? `   [${daysLate}]` : "")
        )
    );
  }

  if (postpone && itemDueDate) {
    $badges.append(
      $("<button>")
        .addClass("btn-postpone")
        .attr("data-cardid", card.id)
        .attr("data-due", card.due)
        .text("+7d")
    );
  }

  $body.append($badges);

  // Assemble card
  $card.append($header);
  $card.append($body);

  // El color se aplica a esta tarjeta; con append: false el llamador la
  // inserta (p. ej. todas juntas en un DocumentFragment) y la tarjeta se devuelve.
  applyBoardColor($card, board.prefs);

  if (append) {
    $("#list").append($card);
    if (updateTotal) $("#totalTask").html($("#list li").length);
  }
  return $card;
}

// Turns what a Trello error returns (a jqXHR, a string or another object) into
// readable text. Always plain text: use it with .text().
const describeError = (err) => {
  if (typeof err === "string" && err) return err;
  if (err && typeof err === "object" && "status" in err) {
    const status = Number(err.status);
    if (status === 0) return "Cannot connect to Trello.";
    if (status === 401)
      return "Trello does not recognize you: the token has expired (it lasts 30 days) or lacks permission. Reload the page and authorize again.";
    if (status === 404) return "Trello cannot find the resource (was a board or list deleted?).";
    if (status === 429) return "Too many requests to Trello. Wait a few seconds and press ↻.";
    if (status >= 500) return `Trello is unavailable right now (error ${status}).`;
    const detail = String(err.responseText || err.statusText || "").slice(0, 120);
    return detail ? `Error ${status}: ${detail}` : `Trello error ${status}.`;
  }
  if (err && err.message) return String(err.message);
  return "Unknown Trello error.";
};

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
