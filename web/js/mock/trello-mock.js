// Simulación mínima del cliente de Trello (window.Trello) para desarrollo y
// pruebas sin cuenta ni red. Se activa añadiendo ?mock=1 a la URL de cualquier
// página (ver lib/page.js). Los datos viven en memoria: recargar la página los
// restaura, pero `put` sí modifica las tarjetas durante la sesión.
(function () {
  const DAY = 86400000;
  const iso = (days) => new Date(Date.now() + days * DAY).toISOString();

  const mockParam = new URLSearchParams(location.search).get("mock");
  const failStatus = mockParam !== null && mockParam !== "" && mockParam !== "1" && !isNaN(mockParam) ? Number(mockParam) : null;

  const boards = [
    { id: "b1", name: 'Proyecto <b>"X"</b> & Co', prefs: { backgroundTopColor: "#0079bf" } },
    { id: "b2", name: "Otro tablero", prefs: { backgroundTopColor: "#d29034" } },
    { id: "b3", name: "Sin listas con un nombre larguísimo que se trunca seguro", prefs: { backgroundTopColor: "#ffffff" } },
  ];

  const lists = {
    l1: { id: "l1", name: "Doing <i>now</i>" },
    l2: { id: "l2", name: "Next" },
    l3: { id: "l3", name: typeof COL_INBOX !== "undefined" ? COL_INBOX : "Inbox" },
    l4: { id: "l4", name: typeof COL_WAITING !== "undefined" ? COL_WAITING : "Waiting" },
    l5: { id: "l5", name: typeof COL_BACKLOG !== "undefined" ? COL_BACKLOG : "Backlog" },
    // Los ids de lista son únicos por tablero, como en Trello: b2 tiene sus propias Inbox y Waiting.
    l7: { id: "l7", name: typeof COL_INBOX !== "undefined" ? COL_INBOX : "Inbox" },
    l8: { id: "l8", name: typeof COL_WAITING !== "undefined" ? COL_WAITING : "Waiting" },
    l6: { id: "l6", name: "Fuera de tableros" }, // no sale en boards: se pide con /lists/ID
  };

  // id de 24 hex: los 8 primeros son la fecha de creación (segundos).
  const cards = [];
  const card = (n, idList, idBoard, due, name) => {
    const c = {
      id: (Math.floor(Date.now() / 1000) - n * 86400).toString(16).padStart(8, "0") + String(n).padStart(16, "0"),
      idShort: n, name, idList, idBoard, due, dueComplete: false,
      // Campos que la app no usa: con fields=... no deben llegar.
      desc: "Descripción larga de la tarjeta", labels: [{ name: "x" }], idMembers: ["m1"],
    };
    cards.push(c);
    return c;
  };

  card(1, "l1", "b1", iso(-3), "Tarea vencida (2/5)");
  card(2, "l1", "b1", iso(0.0001), 'Tarea de hoy <script>window.__xss=1</script> (1/3)');
  card(3, "l2", "b2", iso(2), "Tarea próxima");
  card(4, "l6", "b2", iso(30), "Tarea futura lejana (0/2)");
  card(5, "l3", "b1", null, "Inbox sin fecha <b>negrita</b>");
  card(6, "l3", "b1", iso(-1), "Inbox vencida");
  card(7, "l4", "b1", null, "Esperando respuesta");
  card(8, "l8", "b2", null, "Esperando 2");
  [9, 10, 11].forEach((n) => card(n, "l5", "b1", null, "Backlog " + n));

  const listsOf = (boardId) => {
    const ids = { b1: ["l1", "l3", "l4", "l5"], b2: ["l2", "l7", "l8"], b3: [] }[boardId] || [];
    return ids.map((id) => ({
      ...lists[id],
      cards: cards.filter((c) => c.idList === id && c.idBoard === boardId),
    }));
  };

  // Como la API real: solo se devuelven los campos pedidos con fields,
  // card_fields y list_fields, para detectar usos de campos que no se piden.
  const pick = (o, csv) => {
    if (!csv || csv === "all") return o;
    const out = {};
    csv.split(",").forEach((k) => {
      if (k in o) out[k] = o[k];
    });
    return out;
  };
  const cardsOut = (arr, q, key = "fields") => arr.map((c) => pick(c, q.get(key)));

  const routes = [
    [/^\/members\/me\/boards$/, (m, q) =>
      boards.map((b) => ({
        ...pick(b, q.get("fields")),
        ...(q.get("lists") ? { lists: listsOf(b.id).map(({ cards, ...l }) => pick(l, q.get("list_fields"))) } : {}),
      }))],
    [/^\/members\/me\/cards\/visible$/, (m, q) => cardsOut(cards.filter((c) => c.due), q)],
    [/^\/members\/me\/organizations$/, () => [{ id: "o1", name: "org", displayName: "Organización" }]],
    [/^\/organizations\/[^/]+\/members\/all$/, (m, q) =>
      [{ id: "m1", fullName: "Ana" }, { id: "m2", fullName: "Luis" }].map((x) => pick(x, q.get("fields")))],
    [/^\/organizations\/[^/]+\/boards$/, (m, q) => boards.map((b) => pick(b, q.get("fields")))],
    [/^\/boards\/(\w+)\/lists$/, (m, q) =>
      listsOf(m[1]).map(({ cards: cs, ...l }) => ({
        ...pick(l, q.get("fields")),
        ...(q.get("cards") ? { cards: cardsOut(cs, q, "card_fields") } : {}),
      }))],
    [/^\/lists\/(\w+)\/cards$/, (m, q) => {
      const l = Object.values(lists).find((x) => x.id === m[1]);
      return l ? cardsOut(cards.filter((c) => c.idList === l.id), q) : [];
    }],
    [/^\/boards\/(\w+)\/cards\/open$/, (m, q) => cardsOut(cards.filter((c) => c.idBoard === m[1] && c.due), q)],
    [/^\/tokens\/.+$/, () => ({ permissions: [{ write: true }] })],
    [/^\/members\/(?!me$)(\w+)$/, (m, q) => ({
      ...pick({ id: m[1] }, q.get("fields")),
      cards: cardsOut(cards.filter((c) => c.due), q, "card_fields"),
    })],
  ];

  // Registro de llamadas, útil para contar peticiones desde la consola o en pruebas.
  const calls = (window.__trelloCalls = []);

  window.Trello = {
    authorize(opts) {
      if (opts && opts.authenticationSuccess) setTimeout(opts.authenticationSuccess, 0);
    },
    deauthorize() {},
    token() {
      return "mock-token";
    },
    get(url, params, ok, err) {
      if (typeof params === "function") {
        err = ok;
        ok = params;
      }
      calls.push(url);
      // ?mock=401 (or 429, 500, 0...) makes every request fail with that status.
      if (failStatus !== null) {
        if (err) setTimeout(() => err({ status: failStatus, statusText: "mock" }), 10);
        return;
      }
      const [path, qs] = url.split("?");
      const q = new URLSearchParams(qs || "");
      for (const [re, fn] of routes) {
        const m = path.match(re);
        if (m) return setTimeout(() => ok(JSON.parse(JSON.stringify(fn(m, q)))), 10);
      }
      console.warn("[trello-mock] ruta no simulada:", url);
      if (err) setTimeout(() => err({ status: 404 }), 10);
    },
    put(url, data, ok) {
      calls.push("PUT " + url);
      const m = url.match(/^\/cards\/(\w+)/);
      const c = m && cards.find((x) => x.id === m[1]);
      if (c && data.due) c.due = data.due;
      setTimeout(() => ok && ok(c || {}), 10);
    },
    lists: {
      get: (id) => {
        calls.push("/lists/" + id);
        return $.Deferred().resolve(lists[id]).promise();
      },
    },
    boards: {
      get: (id) => {
        calls.push("/boards/" + id);
        return $.Deferred().resolve(boards.find((b) => b.id === id)).promise();
      },
    },
  };
})();
