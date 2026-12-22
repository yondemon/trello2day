version 1.5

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
Get your Trello API key

Rename config.js.dist and write your Trello API KEY.

# Options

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
- `js/todo.js`, `js/by-list.js`, `js/backlog.js`, `js/people.js`: one script per page (`by-list.js` serves both Inbox and Waiting).
- `js/mock/trello-mock.js`: Trello mock for development (see below).

# Status

Version 1.5. A refactor of `web/js` is in progress and will be released as 1.6:

- [x] Phase 1: dead code removed, implicit globals declared, loading placeholders in the board/list caches, safer error messages.
- [x] Phase 2: `trello2day.js` split into `js/lib/*` and a shared `initPage()`.
- [x] Phase 3: a single card renderer, shared counters and filters, Inbox and Waiting merged into `by-list.js`, overdue cards on `/people` classified correctly.
- [ ] Phase 4: update `CLAUDE.md` and `config.js.dist` to match.

There are no automated tests; use the Trello mock to check the pages.

# Development

Start the local server with `npm start` (http://localhost:5050).

## Trello mock
To work on the UI without a Trello account or network, add `?mock=1` to the page URL. The pages then load `web/js/mock/trello-mock.js` (sample boards, lists and cards held in memory) instead of the real Trello client:

- http://localhost:5050/?mock=1
- http://localhost:5050/inbox?mock=1
- http://localhost:5050/waiting?mock=1
- http://localhost:5050/backlog?mock=1
- http://localhost:5050/people?mock=1

Use the URLs without `.html`: the server redirects `/page.html` to `/page` and drops the query string. Changes made through the mock (for example postponing a card) only last until the page is reloaded.
