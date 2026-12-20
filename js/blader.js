/* blader.js
   Draws one blader's profile on blader.html.
   The address decides who: blader.html?alias=Kai shows Kai.
*/

// Collects the weeks this blader attended, newest first.
// Each item holds the week, their line in the results, and their deck if one
// was recorded (undefined if not).
function getHistory(alias, weeks) {
  const history = [];

  for (const week of weeks) {
    const entry = week.results.find(function (item) { return item.alias === alias; });
    if (!entry) continue;   // did not attend, skip to the next week

    const deck = week.decks.find(function (item) { return item.owner === alias; });
    history.push({ week, entry, deck });
  }

  return history.reverse();
}

// Finds the blade used in the most recorded decks.
// "history" is newest first, so when blades are tied, the one listed first in
// the latest deck wins. Returns null when no decks were recorded.
function getSignatureBlade(history) {
  const counts = new Map();   // blade name -> number of decks

  for (const { deck } of history) {
    if (!deck) continue;
    for (const bey of deck.beys) {
      counts.set(bey.blade, (counts.get(bey.blade) || 0) + 1);
    }
  }

  let best = null;
  for (const [blade, count] of counts) {
    if (best === null || count > best.count) {
      best = { blade, count };
    }
  }
  return best;
}

// Shows where this rank stands in the playoff race, if it is in it.
function buildZoneTag(rank, playoffs) {
  if (rank <= playoffs.twiceToBeatSeeds) {
    return `<span class="badge is-ttb">Twice-to-beat zone</span>`;
  }
  if (rank <= playoffs.spots) {
    return `<span class="badge is-playoff-line">Above the playoff line</span>`;
  }
  return "";
}

// Puts the blader's details in the title area, which is already on the page.
function fillBanner(row, bladers, settings) {
  document.title = `${row.alias} | PBXL`;
  document.getElementById("blader-banner").innerHTML = `
    <div class="profile-banner">
      ${buildAvatar(row.alias, bladers)}
      <div>
        <h1>${escapeHtml(row.alias)}</h1>
        <p>Rank ${row.rank}, ${plural(row.points, "point")}</p>
        ${buildZoneTag(row.rank, settings.playoffs)}
      </div>
    </div>`;
}

function buildSummary(row) {
  const stats = [
    ["Events", row.events],
    ["Top cuts", row.topCuts],
    ["Swiss King", row.swissKings],
    ["1st", row.firsts],
    ["2nd", row.seconds],
    ["3rd", row.thirds]
  ].map(function ([label, value]) {
    return `<div><dt>${label}</dt><dd class="${value === 0 ? "muted" : ""}">${value}</dd></div>`;
  });

  return `
    <section class="card">
      <h2>Season summary</h2>
      <dl class="stats">${stats.join("")}</dl>
    </section>`;
}

// The signature bey and the bio share one panel.
function buildAbout(history, blader) {
  const signature = getSignatureBlade(history);
  const deckCount = history.filter(function (item) { return item.deck; }).length;

  const signatureHtml = signature
    ? `<p class="signature-blade">${escapeHtml(signature.blade)}</p>
       <p>In ${signature.count} of ${plural(deckCount, "recorded deck")}.</p>`
    : `<p>Appears once a deck is recorded. Only decks from the top 3 and the Swiss King are recorded.</p>`;

  // "?." avoids an error when the blader is missing from bladers.json.
  const bio = blader?.bio
    ? `<h2>About</h2><p>${escapeHtml(blader.bio)}</p>`
    : "";

  return `
    <section class="card">
      <h2>Signature bey</h2>
      ${signatureHtml}
      ${bio}
    </section>`;
}

function buildWeekResults(history, settings) {
  const items = history.map(function ({ week, entry }) {
    const points = getPointsForResult(entry, settings);
    return `
      <li>
        <span class="top-name"><a href="week.html?w=${week.week}">Week ${week.week}</a></span>
        <span class="muted">${getResultLabel(entry)}</span>
        <span class="top-points">${points}<span class="visually-hidden"> points</span></span>
      </li>`;
  });

  return `
    <section class="card">
      <h2>Results by week</h2>
      <ul class="points-earned">${items.join("")}</ul>
    </section>`;
}

function buildDeckHistory(history) {
  const cards = history
    .filter(function (item) { return item.deck; })
    .map(function ({ week, entry, deck }) {
      return `
        <section class="card winner ${getWinnerClass(entry)}">
          <h3><a href="week.html?w=${week.week}">Week ${week.week}</a></h3>
          <p>${getResultLabel(entry)}</p>
          ${buildDeck(deck)}
        </section>`;
    });

  if (cards.length === 0) return "";

  return `
    <section class="week-section">
      <h2>Deck history</h2>
      <div class="deck-grid">${cards.join("")}</div>
    </section>`;
}

async function showBlader() {
  const container = document.getElementById("blader");

  try {
    const { settings, bladers, weeks, problems } = await loadLeagueData();
    const alias = new URLSearchParams(window.location.search).get("alias");
    const row = getStandings(weeks, settings).find(function (item) {
      return item.alias === alias;
    });

    if (!row) {
      container.innerHTML =
        buildProblemNotice(problems) +
        buildMessage("No results for that blader", "Choose someone from the list of bladers.") +
        `<p class="after-card"><a class="button button-dark" href="bladers.html">See all bladers</a></p>`;
      return;
    }

    const blader = bladers.find(function (item) { return item.alias === alias; });
    const history = getHistory(alias, weeks);

    fillBanner(row, bladers, settings);
    container.innerHTML = `
      ${buildProblemNotice(problems)}
      <div class="profile-grid">
        ${buildSummary(row)}
        ${buildAbout(history, blader)}
      </div>
      ${buildWeekResults(history, settings)}
      ${buildDeckHistory(history)}`;
  } catch (error) {
    console.error(error);
    container.innerHTML = buildLoadError();
  }
}

showBlader();
