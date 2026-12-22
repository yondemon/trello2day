// Clasificación de tarjetas por fecha de vencimiento y puntos scrum.

// Pre-compiled regex for parsing scrum points: (3/5) or (3.5/5.5)
const SCRUM_POINTS_REGEX = /\(((([\d]+(.[\d])?)\/)?([\d]+(.[\d])?))\)/;

function calcDaysLate(date) {
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const dueMidnight = new Date(date);
  dueMidnight.setHours(0, 0, 0, 0);
  return Math.round((todayMidnight - dueMidnight) / 86400000);
}

/**
 * Create time boundaries for classifying tasks (today, future, late).
 */
function createTimeWindows() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const futureDay = new Date(now);
  futureDay.setDate(now.getDate() + noFutureDays);
  return {
    todayStarts: now.getTime(),
    todayEnds: tomorrow.getTime(),
    futureStarts: futureDay.getTime(),
  };
}

/**
 * Classify a task based on due date and time windows.
 * Returns {itemClass, countsToAdd} where countsToAdd tracks which counters to increment.
 */
function classifyTask(itemDueDateTime, timeWindows) {
  const { todayStarts, todayEnds, futureStarts } = timeWindows;
  let itemClass = "";
  const countsToAdd = { todo: 0, late: 0, today: 0, future: 0, iteration: 0 };

  if (itemDueDateTime > futureStarts) {
    itemClass = "futuretask";
    countsToAdd.future = 1;
  } else if (itemDueDateTime < todayStarts) {
    itemClass = "latetask";
    countsToAdd.todo = 1;
    countsToAdd.late = 1;
    countsToAdd.iteration = 1;
  } else if (itemDueDateTime < todayEnds) {
    itemClass = "todaytask";
    countsToAdd.todo = 1;
    countsToAdd.today = 1;
    countsToAdd.iteration = 1;
  } else {
    countsToAdd.future = 1;
    countsToAdd.iteration = 1;
  }

  return { itemClass, countsToAdd };
}

/**
 * Parse scrum points from card name.
 * Looks for pattern like "(3/5)" or "(done/total)".
 * Returns {done, total} or null if not found.
 */
function parseScrumPoints(cardName) {
  const matches = cardName.match(SCRUM_POINTS_REGEX);

  if (!matches) return null;

  return {
    done: matches[3] !== null ? +matches[3] : null,
    total: matches[5] !== null ? +matches[5] : null,
  };
}
