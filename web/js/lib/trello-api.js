// Acceso a la API de Trello y cachés de tableros/listas.

// Campos de tarjeta que usa la app; se piden solo estos en vez de fields=all.
const CARD_FIELDS = "id,idShort,name,due,dueComplete,idList,idBoard";

let board = {};
let list = {};

let organizationBoards = [];

function authorizeTrello() {
  Trello.authorize({
    type: "redirect",
    name: "Trello2Day",
    scope: {
      read: true,
      write: !!enablePostpone,
    },
    expiration: "30days",
    authenticationSuccess,
    authenticationFailure,
  });
}

let authenticationSuccess = () => {
  console.log("Successful authentication");
};
let authenticationFailure = () => {
  console.log("Failed authentication");
};

function getListName(idList) {
  if (typeof list[idList] != "undefined") {
    return list[idList].name;
  } else {

    list[idList] = { name: "-", loading: true }; // Lo creamos para solo pedirlo una vez
    $.when(Trello.lists.get(idList)).then(function (data) {

      list[idList] = data;
      const slug = slugify(data.name);

      $(".list-" + idList)
        .text(data.name)
        .addClass(`list-${slug}`);

      updateCardsList(idList, slug, data.name);

      updateListStatus(idList, slug, data.name);

      return list[idList].name;
    });
    return list[idList].name;
  }
}

function loadBoards(filter = {}) {
  if (filter.organization) {
    Trello.get(
      `/organizations/${filter.organization}/boards?filter=open&fields=id`,
      (orgBoards) => {
        organizationBoards = orgBoards.map((item) => item.id);
      }
    );
  }

  return getMyBoards().then((data) => {
    $.each(data, function () {
      $(".board-" + this.id).text(this.name);
    });
    return data;
  });
}

function loadOrganizations() {
  Trello.get(
    "/members/me/organizations",
    { fields: "id,name,displayName,activeBillableMemberCount" },
    function (data) {

      const optOrganization = $("#opt-organization");
      optOrganization.find("option").remove();
      optOrganization.append($("<option />").text("-SELECT-"));

      $.each(data, function (id, item) {
        optOrganization.append(
          $("<option />").val(item.id).text(item.displayName)
        );
      });
    }
  );
}

function loadTeam() {
  $("#msg").text("LOAD TEAM");

  //https://api.trello.com/1/organizations/publicorg?members=all&member_fields=username,fullName&fields=name,desc&key=[application_key]&token=[optional_auth_token]
  if (typeof organization !== "undefined") {
    Trello.get(
      `/organizations/${organization}/members/all?fields=id,fullName`,
      function (data) {

        const optmember = $("#opt-member");
        optmember.find("option").remove();

        optmember.append($("<option />").text("-SELECT-"));

        $.each(data, function (id, item) {
          optmember.append($("<option />").val(item.id).text(item.fullName));
        });
      }
    );
  } else {
    $("#msg").text("NO TEAM (organization undefined)");
    loadOrganizations();
  }
}

// Datos del tablero para pintar sus tarjetas: { id, name, prefs }.
// prefs es undefined mientras el tablero se está cargando (getBoardData pinta
// entonces las tarjetas ya creadas cuando llega la respuesta).
function getBoardInfo(idBoard) {
  const data = getBoardData(idBoard);
  return {
    id: idBoard,
    name: data ? data.name : "-",
    prefs: data ? data.prefs : undefined,
  };
}

function getBoardName(idBoard) {
  const data = getBoardData(idBoard);
  if (data != null) {
    return data.name;
  }
  return "-";
}

function getBoardData(idBoard) {
  const cached = board[idBoard];
  if (cached && cached.loading) return null;
  const boardFound = cached || findObjectByAttribute(board, "id", idBoard);
  if (boardFound !== false) {
    return boardFound;
  } else {

    board[idBoard] = { name: "-", loading: true }; // Lo creamos para solo pedirlo una vez
    $.when(Trello.boards.get(idBoard)).then(function (boardFound) {
      board[idBoard] = boardFound;

      colorCardByBoard(boardFound);

      $(`.board-${CSS.escape(idBoard)}`).text(boardFound.name);

      return board[idBoard];
    });
    return null;
  }
}

// Las listas vienen dentro de cada tablero: se guardan en la caché de listas
// para no pedirlas una a una con getListName().
function cacheListsFromBoards(boards) {
  boards.forEach((b) => {
    (b.lists || []).forEach((l) => {
      if (!list[l.id] || list[l.id].loading) list[l.id] = { id: l.id, name: l.name };
    });
  });
}

function getMyBoards() {
  const dfd = jQuery.Deferred();
  Trello.get(
    "/members/me/boards?fields=id,name,prefs&lists=open&list_fields=id,name&filter=open",
    function (data) {
      board = data;
      cacheListsFromBoards(data);
      dfd.resolve(data);
    },
    function (error) {
      console.error("Error fetching boards:", error);
      dfd.reject(error);
    }
  );

  return dfd;
}

function getCardsFromList(listId) {
  const dfd = jQuery.Deferred();

  Trello.get(
    `/lists/${listId}/cards`,
    function (data) {
      const cards = data.slice();
      sortCards(cards);
      dfd.resolve(cards);
    },
    function (error) {
      console.error("Error fetching cards from list:", error);
      dfd.reject(error);
    }
  );

  return dfd;
}

// Busca en un tablero la lista con ese nombre (sin distinguir mayúsculas).
// Las listas ya vienen dentro del tablero (getMyBoards), así que no hace falta
// ninguna petición para localizarla; con cards=true solo se piden las tarjetas
// de esa lista, con los campos de cardFields. Si el tablero no trae sus listas,
// se piden a /boards/ID/lists como antes.
function getNamedListFromBoard(boardObj, name, cards = false, cardFields = CARD_FIELDS) {
  const dfd = jQuery.Deferred();
  const boardId = boardObj.id;
  const lowerName = name.toLowerCase();

  if (Array.isArray(boardObj.lists)) {
    const found = boardObj.lists.find((item) => item.name.toLowerCase() === lowerName);
    if (!found) {
      dfd.reject("List '" + name + "' not found on board " + boardId);
    } else if (!cards) {
      dfd.resolve(found);
    } else {
      Trello.get(
        `/lists/${found.id}/cards?fields=${cardFields}`,
        function (data) {
          dfd.resolve({ ...found, cards: data });
        },
        function (error) {
          console.error("Error fetching cards from list:", error);
          dfd.reject(error);
        }
      );
    }
    return dfd;
  }

  Trello.get(
    `/boards/${boardId}/lists?fields=id,name${cards ? "&cards=open&card_fields=" + cardFields : ""}`,
    function (data) {
      const found = data.find((item) => item.name.toLowerCase() === lowerName);
      if (found) {
        dfd.resolve(found);
      } else {
        dfd.reject("List '" + name + "' not found on board " + boardId);
      }
    },
    function (error) {
      console.error("Error fetching lists from board:", error);
      dfd.reject(error);
    }
  );

  return dfd;
}
