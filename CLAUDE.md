# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start        # Serve /web directory at http://localhost:5050
```

There are no build, lint, or test steps — this is a static client-side app with no transpilation.

## Architecture

**Trello2day** is a read-only browser dashboard that aggregates Trello cards across all boards and presents them in five filtered views. All code lives in `web/js/`. There is no backend, no bundler, and no framework beyond jQuery 4.1.0 (bundled, minified). Scripts are plain `<script>` tags sharing globals, so load order matters (see below).

### Views and their modules

| Page | Module | What it shows |
|------|--------|---------------|
| `index.html` | `todo.js` | Cards with due dates, sorted by date |
| `inbox.html` | `by-list.js` | Cards from "Inbox" lists across all boards |
| `waiting.html` | `by-list.js` | Cards from "Waiting" lists across all boards |
| `backlog.html` | `backlog.js` | Card counts per board's "Backlog" list |
| `people.html` | `people.js` | Cards assigned to a team member (org-scoped) |

### Core modules

Every HTML page loads, in this order: `jquery-4.1.0.min.js`, `config.js`, `lib/util.js`, `lib/classify.js`, `lib/trello-api.js`, `lib/ui.js`, `lib/page.js`, `trello2day.js`, and finally its page script.

- **`config.js`** — Trello API key and constants (`noFutureDays`, `scrumPoints`, `enablePostpone`, `organization`, `mockOnlyLocalhost`, `ALERT_THRESHOLD`, `BACKLOG_ALERT_THRESHOLD`, `COL_INBOX`, `COL_WAITING`, `COL_BACKLOG`, `BOARD_NAME_MAX_LENGTH`). This file is `.gitignore`d; each user creates their own from `config.js.dist`.
- **`lib/util.js`** — pure helpers: `slugify`, `formatDate`, `escapeHtml`, `titleAttr`, `truncateName`, `getCorrectTextColor`, `findObjectByAttribute`.
- **`lib/classify.js`** — `classifyTask`, `createTimeWindows`, `calcDaysLate` (late / today / future) and `parseScrumPoints`.
- **`lib/trello-api.js`** — Trello OAuth (`authorizeTrello`), board/list fetching (`getMyBoards`, `loadBoards`, `getNamedListFromBoard(board, name, cards, cardFields)`, `loadTeam`) and the `board` / `list` caches.
- **`lib/ui.js`** — DOM rendering: `renderCard` (the only card renderer), `printBoardListItem`, filters (`applyFilter`, `selectedBoard`, `selectedStatus`), `sortCardsDOM`, `setStatus`.
- **`lib/page.js`** — `initPage({ onReady, onReload })`: loads the Trello client, authorizes and wires `#reloadCards`. Every page script starts with it.
- **`trello2day.js`** — `loadCardsFromNamedList()`, used by the Inbox and Waiting pages.
- **`mock/trello-mock.js`** — in-memory replacement for `window.Trello`, loaded instead of the real client when the URL has `?mock=1` (use URLs without `.html`: the server drops the query string when it redirects).

### Data flow

Each page authorizes with Trello OAuth, fetches all boards, then calls page-specific logic to load lists/cards and render them. Async operations use jQuery Deferred (`$.when(...).then(...).fail(...)`).

Global objects (`board`, `list`, `scrum`, `listStatus`) cache API responses across the session.

### Card classification

Cards are styled by urgency via CSS classes: `latetask` (overdue), `todaytask` (due today), `futuretask` (due within `noFutureDays`). Board background colors are applied dynamically; text color (black/white) is computed from luminance.

### Scrum points

When `scrumPoints = 1`, card names are parsed (`parseScrumPoints` in `lib/classify.js`) with `SCRUM_POINTS_REGEX = /\(((([\d]+(.[\d])?)\/)?([\d]+(.[\d])?))\)/` to extract `(done/total)` point pairs.

## Configuration

`web/js/config.js` is not committed (gitignored). Users must create it with their Trello API key from https://trello.com/app-key:

```javascript
var trellokey = 'YOUR_API_KEY';
var noFutureDays = 7;
var scrumPoints = 1;
var enablePostpone = 1;          // show the +7d button (needs write permission)
var mockOnlyLocalhost = 1;       // optional: allow ?mock=1 only on localhost
// var organization = 'myteam';  // optional: fixes the Team used by people.html
var ALERT_THRESHOLD = 10;
var BACKLOG_ALERT_THRESHOLD = 20;
var COL_INBOX = 'Inbox';
var COL_WAITING = 'Waiting';
var COL_BACKLOG = 'Backlog';
var BOARD_NAME_MAX_LENGTH = 25;
```

## Content-Security-Policy

Every HTML page has a CSP `<meta>` (`script-src 'self' https://trello.com`, `connect-src https://api.trello.com`, `style-src 'self'`, no inline scripts or styles). Do not add inline `<script>` blocks or `style="..."` markup: use files under `js/`, `data-*` attributes (as `by-list.js` does with `data-page`) and `css/style.css`. jQuery's `.css()` and `hidden` are fine. A new external host must be added to the policy in all five pages.
