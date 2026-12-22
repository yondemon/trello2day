version 1.7.4

This little js app get the most urgent cards from alll the boards you are in in Trello and show them on just one list, ordered by due date, so you can focus on the most urgent tasks.

Cards should have you as Member and a Due date.


# Pages

| Page | What it shows |
|------|---------------|
| `/` (index) | Cards assigned to you with a due date, sorted by date. Late, due-today and upcoming cards are highlighted. Per-board reload and, if enabled, a `+7d` button to postpone a card. |
| `/inbox` | Cards from the "Inbox" list of every board. |
| `/waiting` | Cards from the "Waiting" list of every board. |
| `/backlog` | Number of cards in the "Backlog" list of every board. |
| `/people` | Cards with a due date assigned to a member of a Team. |

# Installation
Get your Trello API key at https://trello.com/app-key

Rename config.js.dist and write your Trello API KEY.

# Options

## Restrict the mock to localhost
Set `mockOnlyLocalhost = 1` in `config.js` to make `?mock=1` work only on `localhost`, `127.0.0.1` and `[::1]`. On any other host the parameter is ignored (with a console warning) and the real Trello client is used. Without the option, the mock works on every host.

## Postpone cards
Set `enablePostpone = 1` in `config.js` to show a `+7d` button on each card of the main page. It needs write permission on your Trello token: the app asks you to re-authorize when it is missing.

## Teams
In case you are part of a Team, you can get the name of the boards of your team. The `/people` page lets you pick a Team and one of its members; you can also fix the Team with `organization` in `config.js`.

## Scrum points
In case you use the scrum system and you add "(done/total)" to the title of your card, you can have a total.


# Project structure

Static client-side app (jQuery, plain `<script>` tags, no build step). Everything lives in `web/`:

- `js/config.js`: your settings (not committed; copy it from `config.js.dist`).
- `js/lib/util.js`: text, date and colour helpers.
- `js/lib/classify.js`: late / today / future classification and scrum points parsing.
- `js/lib/trello-api.js`: Trello calls and the board/list caches.
- `js/lib/ui.js`: card and board-list rendering, filters, status bar.
- `js/lib/page.js`: `initPage()`, the common start-up of every page.
- `js/trello2day.js`: loader for the "cards from a named list" pages.
- `js/todo.js`, `js/by-list.js`, `js/backlog.js`, `js/people.js`: one script per page (`by-list.js` serves both Inbox and Waiting, chosen with `data-page="inbox|waiting"` on its `<script>` tag).
- `js/mock/trello-mock.js`: Trello mock for development (see below).

# Security
Every page declares a Content-Security-Policy `<meta>`: scripts only from the page itself and `https://trello.com` (the Trello client), requests only to `https://api.trello.com`, no inline scripts or styles. Because of that, do not add inline `<script>` blocks or `style="..."` attributes in the HTML or in strings built from JavaScript; use a file under `js/`, `data-*` attributes and the stylesheet (setting styles with jQuery's `.css()` is fine). If you add another external host, add it to the policy in the five HTML pages.

Names that come from Trello are always inserted with `.text()` or escaped, and ids used in selectors go through `CSS.escape`.

# Development

Start the local server with `npm start` (http://localhost:5050).

## Trello mock
To work on the UI without a Trello account or network, add `?mock=1` to the page URL. The pages then load `web/js/mock/trello-mock.js` (sample boards, lists and cards held in memory) instead of the real Trello client:

- http://localhost:5050/?mock=1
- http://localhost:5050/inbox?mock=1
- http://localhost:5050/waiting?mock=1
- http://localhost:5050/backlog?mock=1
- http://localhost:5050/people?mock=1

To see how errors look, use a status code instead of `1`: `/?mock=401`, `/?mock=429`, `/?mock=500` or `/?mock=0` (no connection) make every request fail with it.

The mock only returns the fields a request asks for (`fields`, `card_fields`, `list_fields`), like the real API, so a field the app uses but does not request shows up as missing during development.

Use the URLs without `.html`: the server redirects `/page.html` to `/page` and drops the query string. Changes made through the mock (for example postponing a card) only last until the page is reloaded.

# Performance

How the app keeps load times low with many boards and cards (tested with a mock of 40 boards and 1,500 cards):

- **Few requests.** Boards and cards are requested in parallel and the page renders when both arrive. List names come with the boards (`lists=open`), so there is no request per list (`/lists/ID` is only a fallback for lists that are not in the boards response). Trello allows about 100 requests per token every 10 seconds, so avoid adding per-card or per-board requests.
- **Small responses.** Only the fields the app uses are requested, not `fields=all`. Card fields are listed in `CARD_FIELDS` (`js/lib/trello-api.js`): `id,idShort,name,due,dueComplete,idList,idBoard`. They are sent as `fields=` in `/members/me/cards/visible` and `/boards/ID/cards/open`, and as `card_fields=` when the cards come nested in another resource (`/members/ID?cards=open` and `/boards/ID/lists?cards=open`). If you start using another card field, add it to `CARD_FIELDS`.
- **Lists by name without requests.** `getNamedListFromBoard(board, name, cards, cardFields)` finds the Inbox/Waiting/Backlog list in the `lists` that already came with the board, and only fetches the cards of that list (`/lists/ID/cards`). Boards without that list cost no request, and Backlog asks only for `id`.
- **Batch rendering.** Cards are built outside the DOM and inserted once, per-board counters are accumulated while rendering, and `recalculateCounts()` makes a single pass over the visible cards. Filters hide cards with the `hidden` property instead of jQuery's `.toggle()`, which forces a layout per card.

With the 1,500-card mock, rendering went from about 3.5 s to 1.6 s, unchecking a board from about 2.6 s to 0.45 s, and the main page from 243 requests to 3.
