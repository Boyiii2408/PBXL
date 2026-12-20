/* meta.js
   Builds the Podium Meta page: which parts and combos the top finishers used.
   Only recorded decks count, so these are stats from the podium and the
   Swiss King, not from everyone who played.
*/

// The buttons above the stats. "weeks" is how many of the latest weeks to
// include. null means all of them.
const RANGES = [
  { id: "latest", label: "Latest week", weeks: 1 },
  { id: "last4", label: "Last 4 weeks", weeks: 4 },
  { id: "season", label: "Season", weeks: null }
];

const PART_TYPES = [
  { field: "blade", title: "Blades" },
  { field: "ratchet", title: "Ratchets" },
  { field: "bit", title: "Bits" }
];

// The columns of the part success table, in order.
const PLACEMENTS = [
  { id: "1st", label: "1st", className: "is-gold" },
  { id: "2nd", label: "2nd", className: "is-silver" },
  { id: "3rd", label: "3rd", className: "is-bronze" },
  { id: "swissKing", label: "Swiss King", className: "is-swiss-king" }
];

const MOST_USED_LIMIT = 8;   // longer lists are shortened to this many parts
const CHART_BLADES = 3;      // the chart follows this many blades

// The page remembers what is selected here.
const state = { weeks: [], range: "season", partField: "blade" };


/* 1. COUNTING
   ========================================================================== */

// All recorded decks from these weeks, each with its week number added.
function getDecks(weeks) {
  return weeks.flatMap(function (week) {
    return week.decks.map(function (deck) {
      return { ...deck, week: week.week };   // "..." copies the deck's fields
    });
  });
}

// Counts how many decks used each part. A part can only appear once in a
// deck, because parts may not repeat, so this is also the number of decks.
// Returns [{ name, count }], most used first. Ties are in alphabetical order.
function countParts(decks, field) {
  const counts = new Map();

  for (const deck of decks) {
    for (const bey of deck.beys) {
      counts.set(bey[field], (counts.get(bey[field]) || 0) + 1);
    }
  }

  return Array.from(counts, function ([name, count]) { return { name, count }; })
    .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
}

// Full blade, ratchet and bit combos that appear in more than one deck.
function getRepeatedCombos(decks) {
  const combos = new Map();

  for (const deck of decks) {
    for (const bey of deck.beys) {
      const key = `${bey.blade}|${bey.ratchet}|${bey.bit}`;
      if (!combos.has(key)) {
        combos.set(key, { bey: bey, count: 0, owners: new Set() });
      }
      const combo = combos.get(key);
      combo.count += 1;
      combo.owners.add(deck.owner);   // a Set ignores names it already has
    }
  }

  return Array.from(combos.values())
    .filter(function (combo) { return combo.count > 1; })
    .sort(function (a, b) { return b.count - a.count; });
}

// For each part: how many 1st, 2nd, 3rd and Swiss King decks it was in.
// A deck with two placements counts in both columns.
function getPlacementCounts(decks, field) {
  const rows = new Map();

  for (const deck of decks) {
    for (const bey of deck.beys) {
      const name = bey[field];
      if (!rows.has(name)) {
        rows.set(name, { name, total: 0, "1st": 0, "2nd": 0, "3rd": 0, swissKing: 0 });
      }
      const row = rows.get(name);
      row.total += 1;
      for (const placement of deck.placements) {
        if (placement in row) row[placement] += 1;
      }
    }
  }

  return Array.from(rows.values()).sort(function (a, b) {
    return b.total - a.total || b["1st"] - a["1st"] || a.name.localeCompare(b.name);
  });
}


/* 2. DRAWING THE STATS
   ========================================================================== */

// The range buttons. aria-pressed tells screen readers which one is on.
function buildRangeButtons() {
  const buttons = RANGES.map(function (range) {
    return `
      <button type="button" data-range="${range.id}" aria-pressed="${range.id === state.range}">
        ${range.label}
      </button>`;
  });
  return `<div class="toggle-row" role="group" aria-label="Weeks to include">${buttons.join("")}</div>`;
}

// "Weeks 1 to 3" or "Week 3".
function describeWeeks(weeks) {
  const first = weeks[0].week;
  const last = weeks[weeks.length - 1].week;
  return first === last ? `Week ${first}` : `Weeks ${first} to ${last}`;
}

// One list of parts with a bar for each. The longest bar is the most used.
function buildPartList(type, decks) {
  const parts = countParts(decks, type.field);
  const shown = parts.slice(0, MOST_USED_LIMIT);
  const most = shown[0].count;

  const rows = shown.map(function (part) {
    const width = (part.count / most) * 100;
    return `
      <li>
        <span class="meter-name">${escapeHtml(part.name)}</span>
        <span class="meter-bar"><span style="width: ${width}%"></span></span>
        <span class="meter-value">${part.count}</span>
      </li>`;
  });

  const hidden = parts.length - shown.length;
  const more = hidden > 0
    ? `<p class="muted">Plus ${hidden} more ${type.title.toLowerCase()} with fewer decks.</p>`
    : "";

  return `
    <section class="card">
      <h3>${type.title}</h3>
      <p class="muted">Number of decks</p>
      <ul class="meter-list">${rows.join("")}</ul>
      ${more}
    </section>`;
}

function buildCombos(decks) {
  const combos = getRepeatedCombos(decks);

  const content = combos.length === 0
    ? `<p>No combo placed more than once in these weeks.</p>`
    : `<ul class="combo-list">${combos.map(function (combo) {
        const owners = Array.from(combo.owners).map(buildBladerLink).join(", ");
        return `
          <li>
            <strong>${escapeHtml(combo.bey.blade)}</strong>
            <span class="combo-parts">${escapeHtml(combo.bey.ratchet)} ${escapeHtml(combo.bey.bit)}</span>
            <span class="combo-count">${plural(combo.count, "deck")}</span>
            <span class="muted">Used by ${owners}</span>
          </li>`;
      }).join("")}</ul>`;

  return `
    <section class="card">
      <h2>Most successful combos</h2>
      <p>Full combos that appeared in more than one recorded deck.</p>
      ${content}
    </section>`;
}

function buildPlacementTable(decks) {
  const tabs = PART_TYPES.map(function (type) {
    return `
      <button type="button" data-part="${type.field}" aria-pressed="${type.field === state.partField}">
        ${type.title}
      </button>`;
  });

  const type = PART_TYPES.find(function (item) { return item.field === state.partField; });

  const rows = getPlacementCounts(decks, state.partField).map(function (row) {
    const cells = PLACEMENTS.map(function (placement) {
      const value = row[placement.id];
      return `<td class="${value === 0 ? "muted" : ""}">${value}</td>`;
    });
    return `
      <tr>
        <th scope="row">${escapeHtml(row.name)}</th>
        ${cells.join("")}
        <td class="col-total">${row.total}</td>
      </tr>`;
  });

  const headings = PLACEMENTS.map(function (placement) {
    return `<th scope="col" class="${placement.className}">${placement.label}</th>`;
  });

  return `
    <section class="week-section">
      <h2>Part success by placement</h2>
      <p>How many decks of each placement used the part.</p>
      <div class="toggle-row" role="group" aria-label="Part type">${tabs.join("")}</div>
      <div class="table-scroll" tabindex="0" role="region" aria-label="${type.title} by placement">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">${type.title.slice(0, -1)}</th>
              ${headings.join("")}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      </div>
    </section>`;
}

// Draws everything that depends on the range buttons.
function showStats() {
  const range = RANGES.find(function (item) { return item.id === state.range; });
  const weeks = range.weeks === null ? state.weeks : state.weeks.slice(-range.weeks);
  const decks = getDecks(weeks);

  const summary = `<p class="meta-summary">${plural(decks.length, "recorded deck")} from ${describeWeeks(weeks)}.</p>`;

  if (decks.length === 0) {
    document.getElementById("meta-stats").innerHTML =
      summary + buildMessage("No decks recorded", "Choose a longer range of weeks.");
    return;
  }

  document.getElementById("meta-stats").innerHTML = `
    ${summary}
    <h2>Most used parts</h2>
    <div class="part-lists">${PART_TYPES.map(function (type) { return buildPartList(type, decks); }).join("")}</div>
    ${buildCombos(decks)}
    ${buildPlacementTable(decks)}`;
}


/* 3. THE CHART (always the whole season)
   ========================================================================== */

// The chart colors are set in style.css, so they can be changed there.
function getChartColors() {
  const styles = getComputedStyle(document.documentElement);
  return [1, 2, 3].map(function (number) {
    return styles.getPropertyValue(`--color-chart-${number}`).trim();
  });
}

function buildChartSection(weeks) {
  const decks = getDecks(weeks);
  const blades = countParts(decks, "blade").slice(0, CHART_BLADES).map(function (part) {
    return part.name;
  });

  // For each blade, the number of decks that used it in each week.
  const series = blades.map(function (blade) {
    return weeks.map(function (week) {
      return week.decks.filter(function (deck) {
        return deck.beys.some(function (bey) { return bey.blade === blade; });
      }).length;
    });
  });

  // The same numbers as a table, for screen readers and for anyone who
  // prefers reading numbers to reading a chart.
  const tableRows = weeks.map(function (week, weekIndex) {
    const cells = series.map(function (counts) { return `<td>${counts[weekIndex]}</td>`; });
    return `<tr><th scope="row">Week ${week.week}</th>${cells.join("")}</tr>`;
  });

  document.getElementById("meta-chart").innerHTML = `
    <h2>Top blades by week</h2>
    <p>The ${blades.length} most used blades of the season, and how many recorded decks used them each week.</p>
    <div class="card chart-card">
      <p class="chart-error" hidden>The chart did not load. The numbers are in the table below.</p>
      <div class="chart-box"><canvas aria-hidden="true"></canvas></div>
      <details>
        <summary>Show the numbers</summary>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Top blades by week">
          <table class="data-table">
            <thead>
              <tr><th scope="col">Week</th>${blades.map(function (blade) { return `<th scope="col">${escapeHtml(blade)}</th>`; }).join("")}</tr>
            </thead>
            <tbody>${tableRows.join("")}</tbody>
          </table>
        </div>
      </details>
    </div>`;

  drawChart(weeks, blades, series);
}

function drawChart(weeks, blades, series) {
  const section = document.getElementById("meta-chart");

  // "Chart" only exists if Chart.js loaded from the internet.
  if (typeof Chart === "undefined") {
    section.querySelector(".chart-error").hidden = false;
    section.querySelector(".chart-box").hidden = true;
    section.querySelector("details").open = true;
    return;
  }

  const colors = getChartColors();
  const ink = "#B9BABF";      // the muted text color

  Chart.defaults.font.family = '"Archivo", Arial, sans-serif';
  Chart.defaults.font.size = 14;   // easier to read on a phone
  Chart.defaults.color = ink;

  new Chart(section.querySelector("canvas"), {
    type: "line",
    data: {
      labels: weeks.map(function (week) { return `Week ${week.week}`; }),
      datasets: blades.map(function (blade, index) {
        return {
          label: blade,
          data: series[index],
          borderColor: colors[index],
          backgroundColor: colors[index],
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderColor: "#000000",   // a dark ring where points overlap
          pointBorderWidth: 2
        };
      })
    },
    options: {
      maintainAspectRatio: false,          // the box in style.css sets the height
      interaction: { mode: "index", intersect: false },   // hovering a week shows all blades
      plugins: {
        legend: {
          position: "top",
          align: "start",
          labels: { color: "#FFFFFF", usePointStyle: true, boxHeight: 8, padding: 16 }
        },
        tooltip: { padding: 10, usePointStyle: true, boxPadding: 4 }
      },
      scales: {
        x: { grid: { display: false }, border: { color: "#47474C" } },
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },         // whole numbers only
          grid: { color: "#26262A" },
          border: { display: false },
          title: { display: true, text: "Decks" }
        }
      }
    }
  });
}


/* 4. STARTING THE PAGE
   ========================================================================== */

async function showMeta() {
  const stats = document.getElementById("meta-stats");

  try {
    const { weeks, problems } = await loadLeagueData();

    if (weeks.length === 0) {
      stats.innerHTML = buildProblemNotice(problems) + buildNoResults();
      return;
    }

    state.weeks = weeks;
    document.getElementById("meta-filters").innerHTML = buildProblemNotice(problems) + buildRangeButtons();
    showStats();
    buildChartSection(weeks);

    // One listener handles every button, including ones drawn later.
    document.getElementById("main").addEventListener("click", function (event) {
      const button = event.target.closest("button[data-range], button[data-part]");
      if (!button) return;

      if (button.dataset.range) {
        state.range = button.dataset.range;
        document.querySelectorAll("button[data-range]").forEach(function (item) {
          item.setAttribute("aria-pressed", item === button);
        });
      } else {
        state.partField = button.dataset.part;
      }

      showStats();

      // Redrawing replaced the part buttons, so give the keyboard focus to
      // the new copy of the button that was pressed.
      if (button.dataset.part) {
        document.querySelector(`button[data-part="${state.partField}"]`).focus();
      }
    });
  } catch (error) {
    console.error(error);
    stats.innerHTML = buildLoadError();
  }
}

showMeta();
