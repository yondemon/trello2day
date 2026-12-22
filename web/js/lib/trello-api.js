// Acceso a la API de Trello y cachés de tableros/listas.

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
    expiration: "never",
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
  const loadBoardData = (data) => {
    board = data;

    $.each(data, function (index, value) {
      $(".board-" + this.id).text(this.name);
    });
  };

  if (filter.organization) {
    Trello.get(
      `/organizations/${organization}/boards?filter=open`,
      (orgBoards) => {
        organizationBoards = orgBoards.map((item) => item.id);
      }
    );
  }
  Trello.get("/members/me/boards?filter=open", loadBoardData);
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
      `/organizations/${organization}/members/all`,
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
    colorCardByBoard(boardFound);

    return boardFound;
  } else {

    board[idBoard] = { name: "-", loading: true }; // Lo creamos para solo pedirlo una vez
    $.when(Trello.boards.get(idBoard)).then(function (boardFound) {
      board[idBoard] = boardFound;

      colorCardByBoard(boardFound);

      $(`.board-${idBoard}`).text(boardFound.name);

      return board[idBoard];
    });
    return null;
  }
}

function getMyBoards() {
  const dfd = jQuery.Deferred();
  Trello.get(
    "/members/me/boards?fields=all&list=true&list_fields=all&filter=open",
    function (data) {
      board = data;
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

function getNamedListFromBoard(boardId, name, cards = false) {
  const dfd = jQuery.Deferred();

  Trello.get(
    `/boards/${boardId}/lists${cards ? "?cards=open" : ""}`,
    function (data) {
      const found = data.find(
        (item) => item.name.toLowerCase() === name.toLowerCase()
      );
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
