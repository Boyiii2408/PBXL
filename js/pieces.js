/* pieces.js
   Small bits of HTML that more than one page needs, so they look the same
   everywhere. Each function returns text that a page puts into innerHTML.
*/

// Makes text safe to place inside HTML. Without this, a name containing
// a character like < could break the page.
function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// plural(1, "point") is "1 point" and plural(3, "point") is "3 points".
function plural(number, word) {
  return `${number} ${word}${number === 1 ? "" : "s"}`;
}

// The address of a blader's profile.
function getBladerUrl(alias) {
  // encodeURIComponent makes spaces and symbols safe inside a web address.
  return `blader.html?alias=${encodeURIComponent(alias)}`;
}

// A blader's name, linked to their profile.
function buildBladerLink(alias) {
  return `<a href="${getBladerUrl(alias)}">${escapeHtml(alias)}</a>`;
}

// A blader's photo, or the default picture if they have none.
// The alt text is empty because their name is always written next to it.
function buildAvatar(alias, bladers) {
  const blader = bladers.find(function (item) { return item.alias === alias; });
  const photo = blader?.photo || "assets/default-avatar.svg";
  return `<img class="avatar" src="${escapeHtml(photo)}" alt="" width="96" height="96">`;
}

// How each "result" word from the week files is shown to visitors.
const RESULT_LABELS = {
  "1st": "1st place",
  "2nd": "2nd place",
  "3rd": "3rd place",
  "topCut": "Top cut",
  "participated": "Participated"
};

// For example "2nd place and Swiss King".
function getResultLabel(entry) {
  const label = RESULT_LABELS[entry.result] || escapeHtml(entry.result);
  return entry.swissKing ? `${label} and Swiss King` : label;
}

// The CSS classes that color a winner's title bar (see .winner in style.css).
const PLACE_CLASSES = { "1st": "is-first", "2nd": "is-second", "3rd": "is-third" };

function getWinnerClass(entry) {
  const placeClass = PLACE_CLASSES[entry.result];
  if (!placeClass) return "is-swiss-king";
  return entry.swissKing ? `${placeClass} is-both` : placeClass;
}

// The arrow showing how far a blader moved since last week.
// The "visually-hidden" words are read aloud by screen readers.
function buildMovement(movement) {
  if (movement === null) {
    return `<span class="movement">New</span>`;
  }
  if (movement === 0) {
    return `<span class="movement"><span aria-hidden="true">–</span><span class="visually-hidden">no change</span></span>`;
  }

  const isUp = movement > 0;
  const places = Math.abs(movement);   // Math.abs turns -2 into 2
  return `
    <span class="movement ${isUp ? "is-up" : ""}">
      <span aria-hidden="true">${isUp ? "▲" : "▼"}${places}</span>
      <span class="visually-hidden">${isUp ? "up" : "down"} ${places}</span>
    </span>`;
}

// The three beys in a deck.
function buildDeck(deck) {
  if (!deck) {
    return `<p class="muted">Deck not recorded.</p>`;
  }

  const items = deck.beys.map(function (bey) {
    return `
      <li>
        <strong>${escapeHtml(bey.blade)}</strong>
        <span>${escapeHtml(bey.ratchet)} ${escapeHtml(bey.bit)}</span>
      </li>`;
  });

  return `<ul class="deck">${items.join("")}</ul>`;
}

// One winner's panel. "entry" is their line in the week's results.
function buildWinner(title, className, entry, week, settings) {
  // find() returns the first match, or undefined when there is none.
  const deck = week.decks.find(function (item) {
    return item.owner === entry.alias;
  });

  return `
    <section class="card winner ${className}">
      <h2>${title}</h2>
      <p class="winner-name">${buildBladerLink(entry.alias)}</p>
      <p>${plural(getPointsForResult(entry, settings), "point")} earned</p>
      ${buildDeck(deck)}
    </section>`;
}

// What each tiebreaker name in settings.json means in plain words.
const TIEBREAKER_LABELS = {
  mostFirst: "Most 1st places",
  mostSwissKing: "Most Swiss King wins",
  mostSecond: "Most 2nd places",
  mostThird: "Most 3rd places",
  mostTopCut: "Most top cuts"
};

// The points and tiebreaker panels, used on the rankings and rules pages. All values come from settings.json.
function buildExplanation(settings) {
  const points = settings.points;

  const pointRows = [
    ["1st place", points.first],
    ["2nd place", points.second],
    ["3rd place", points.third],
    ["Top cut, including 4th", points.topCut],
    ["Participated", points.participated],
    ["Swiss King bonus", `+${points.swissKingBonus}`]
  ].map(function ([label, value]) {
    return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  });

  const tiebreakers = settings.tiebreakers.map(function (name) {
    return `<li>${TIEBREAKER_LABELS[name] || escapeHtml(name)}</li>`;
  });

  return `
    <div class="explain-grid">
      <section class="card">
        <h2>Points per event</h2>
        <p>You earn points for your best result of the week. Only the Swiss King bonus is added on top.</p>
        <dl class="points-list">${pointRows.join("")}</dl>
      </section>
      <section class="card">
        <h2>Tiebreakers</h2>
        <p>When bladers have equal points, these decide who ranks higher, in this order.</p>
        <ol class="tiebreakers">
          ${tiebreakers.join("")}
          <li>Alphabetical order</li>
        </ol>
      </section>
    </div>`;
}

// A plain message on a black panel.
function buildMessage(title, text) {
  return `
    <div class="card">
      <h2>${title}</h2>
      <p>${text}</p>
    </div>`;
}

// Shown when the league data could not be loaded at all.
function buildLoadError() {
  return buildMessage(
    "Results did not load",
    "Check your connection, then reload the page."
  );
}

// Shown before the first event of a season.
function buildNoResults() {
  return buildMessage(
    "No results yet",
    "The rankings start after the first event of the season."
  );
}

// A warning when some week files are missing or broken. Empty text otherwise.
function buildProblemNotice(problems) {
  if (problems.length === 0) return "";
  return `<p class="notice">Some weeks did not load, so these results are incomplete.</p>`;
}
