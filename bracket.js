// ── Team Data ──────────────────────────────────────────────────────────────
// Seeding order within each region follows the standard bracket pairing:
// [1,16], [8,9], [5,12], [4,13], [6,11], [3,14], [7,10], [2,15]
// Stored as: { seed, name, abbr }

const REGIONS = ['East', 'West', 'South', 'Midwest'];

const INITIAL_TEAMS = {
  East: [
    { seed: 1,  name: 'Duke' },
    { seed: 16, name: 'Gardner-Webb' },
    { seed: 8,  name: 'FAU' },
    { seed: 9,  name: 'Memphis' },
    { seed: 5,  name: 'San Diego St' },
    { seed: 12, name: 'College of Charleston' },
    { seed: 4,  name: 'Tennessee' },
    { seed: 13, name: 'Louisiana' },
    { seed: 6,  name: 'Kentucky' },
    { seed: 11, name: 'Providence' },
    { seed: 3,  name: 'Baylor' },
    { seed: 14, name: 'UCSB' },
    { seed: 7,  name: 'Michigan State' },
    { seed: 10, name: 'USC' },
    { seed: 2,  name: 'Marquette' },
    { seed: 15, name: 'Vermont' },
  ],
  West: [
    { seed: 1,  name: 'Kansas' },
    { seed: 16, name: 'Howard' },
    { seed: 8,  name: 'Arkansas' },
    { seed: 9,  name: 'Illinois' },
    { seed: 5,  name: "Saint Mary's" },
    { seed: 12, name: 'VCU' },
    { seed: 4,  name: 'UConn' },
    { seed: 13, name: 'Iona' },
    { seed: 6,  name: 'TCU' },
    { seed: 11, name: 'Arizona State' },
    { seed: 3,  name: 'Gonzaga' },
    { seed: 14, name: 'Grand Canyon' },
    { seed: 7,  name: 'Northwestern' },
    { seed: 10, name: 'Boise State' },
    { seed: 2,  name: 'UCLA' },
    { seed: 15, name: 'UNC Asheville' },
  ],
  South: [
    { seed: 1,  name: 'Alabama' },
    { seed: 16, name: 'Texas A&M-CC' },
    { seed: 8,  name: 'Maryland' },
    { seed: 9,  name: 'West Virginia' },
    { seed: 5,  name: 'Creighton' },
    { seed: 12, name: 'NC State' },
    { seed: 4,  name: 'Virginia' },
    { seed: 13, name: 'Furman' },
    { seed: 6,  name: 'San Diego St' },
    { seed: 11, name: 'Missouri' },
    { seed: 3,  name: 'Arizona' },
    { seed: 14, name: 'Princeton' },
    { seed: 7,  name: 'Texas A&M' },
    { seed: 10, name: 'Penn State' },
    { seed: 2,  name: 'Houston' },
    { seed: 15, name: 'Northern Kentucky' },
  ],
  Midwest: [
    { seed: 1,  name: 'Purdue' },
    { seed: 16, name: 'Fairleigh Dickinson' },
    { seed: 8,  name: 'Utah State' },
    { seed: 9,  name: 'Florida Atlantic' },
    { seed: 5,  name: 'Duke' },
    { seed: 12, name: 'Oral Roberts' },
    { seed: 4,  name: 'Indiana' },
    { seed: 13, name: 'Kent State' },
    { seed: 6,  name: 'Iowa State' },
    { seed: 11, name: 'Mississippi State' },
    { seed: 3,  name: 'Xavier' },
    { seed: 14, name: 'Kennesaw State' },
    { seed: 7,  name: 'Michigan' },
    { seed: 10, name: 'Penn State' },
    { seed: 2,  name: 'Texas' },
    { seed: 15, name: 'Colgate' },
  ],
};

// Final Four matchups: East vs West (top), Midwest vs South (bottom)
const FF_MATCHUPS = [
  { top: 'East', bottom: 'West' },
  { top: 'Midwest', bottom: 'South' },
];

// ── State ──────────────────────────────────────────────────────────────────
// bracket[region][round][slotIndex] = { seed, name } | null
// round 0 = R64 (winners), 1 = R32, 2 = S16, 3 = E8
// ff[ffIndex][0|1] = team | null  (0 = East/Midwest winner, 1 = West/South winner)
// championship[0|1] = team | null
// champion = team | null

let state = null;

function emptyState() {
  const s = { regions: {}, ff: [null, null], championship: [null, null], champion: null };
  for (const r of REGIONS) {
    s.regions[r] = [
      Array(8).fill(null),  // R64 winners (8 slots)
      Array(4).fill(null),  // R32 winners
      Array(2).fill(null),  // S16 winners
      Array(1).fill(null),  // E8 winner (region champ)
    ];
  }
  return s;
}

// ── Persistence ────────────────────────────────────────────────────────────
function saveState() {
  try { localStorage.setItem('mm_bracket_state', JSON.stringify(state)); } catch(e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem('mm_bracket_state');
    if (raw) return JSON.parse(raw);
  } catch(e) {}
  return null;
}

// ── Bracket Logic ──────────────────────────────────────────────────────────

// Given a region, return the matchup [teamA, teamB] for a given round + game index
function getMatchup(region, round, gameIdx) {
  if (round === 0) {
    // Initial matchups from INITIAL_TEAMS
    const t = INITIAL_TEAMS[region];
    return [t[gameIdx * 2], t[gameIdx * 2 + 1]];
  }
  const prevWinners = state.regions[region][round - 1];
  return [prevWinners[gameIdx * 2] || null, prevWinners[gameIdx * 2 + 1] || null];
}

function getFFMatchup(ffIdx) {
  const { top, bottom } = FF_MATCHUPS[ffIdx];
  return [
    state.regions[top][3][0] || null,
    state.regions[bottom][3][0] || null,
  ];
}

function getChampMatchup() {
  return [state.ff[0] || null, state.ff[1] || null];
}

// Pick a winner in a region game
function pickRegionWinner(region, round, gameIdx, teamIdx) {
  const [a, b] = getMatchup(region, round, gameIdx);
  const winner = teamIdx === 0 ? a : b;
  if (!winner) return;

  state.regions[region][round][gameIdx] = winner;

  // Cascade: clear all downstream picks that depended on this game
  clearDownstream(region, round, gameIdx);

  saveState();
  renderAll();
}

function clearDownstream(region, round, gameIdx) {
  // Clear all rounds after this pick in the region
  const nextRound = round + 1;
  if (nextRound < 4) {
    const nextGameIdx = Math.floor(gameIdx / 2);
    state.regions[region][nextRound][nextGameIdx] = null;
    clearDownstream(region, nextRound, nextGameIdx);
  } else {
    // Region champion changed — clear the FF game that depends on this region
    const ffIdx = getFfIdx(region);
    if (ffIdx !== -1) clearFfDownstream(ffIdx);
  }
}

function getFfIdx(region) {
  // Which FF slot does this region champion go to?
  // East → ff[0], West → ff[0] (other side)
  // Midwest → ff[1], South → ff[1] (other side)
  // Actually ff[0] is the winner of the East vs West game,
  // ff[1] is winner of Midwest vs South game
  // But the inputs to those games come from region[3][0]
  // We need to clear the FF game when a region champ changes.
  // All we need is: which FF game does this region feed into?
  for (let i = 0; i < FF_MATCHUPS.length; i++) {
    if (FF_MATCHUPS[i].top === region || FF_MATCHUPS[i].bottom === region) return i;
  }
  return -1;
}

function clearFfDownstream(ffIdx) {
  state.ff[ffIdx] = null;
  state.championship[ffIdx] = null;
  state.champion = null;
}

function pickFFWinner(ffIdx, teamIdx) {
  const [a, b] = getFFMatchup(ffIdx);
  const winner = teamIdx === 0 ? a : b;
  if (!winner) return;
  state.ff[ffIdx] = winner;
  state.championship[ffIdx] = null;
  state.champion = null;
  saveState();
  renderAll();
}

function pickChampionshipWinner(teamIdx) {
  const [a, b] = getChampMatchup();
  const winner = teamIdx === 0 ? a : b;
  if (!winner) return;
  state.champion = winner;
  saveState();
  renderAll();
}

// ── Auto-Fill (higher seed wins) ───────────────────────────────────────────
function autoFill() {
  state = emptyState();

  for (const region of REGIONS) {
    for (let round = 0; round < 4; round++) {
      const gamesInRound = state.regions[region][round].length;
      for (let g = 0; g < gamesInRound; g++) {
        const [a, b] = getMatchup(region, round, g);
        if (a && b) {
          state.regions[region][round][g] = a.seed <= b.seed ? a : b;
        } else if (a) {
          state.regions[region][round][g] = a;
        } else if (b) {
          state.regions[region][round][g] = b;
        }
      }
    }
  }

  // Final Four
  for (let i = 0; i < FF_MATCHUPS.length; i++) {
    const [a, b] = getFFMatchup(i);
    if (a && b) state.ff[i] = a.seed <= b.seed ? a : b;
  }

  // Championship
  const [a, b] = getChampMatchup();
  if (a && b) {
    state.champion = a.seed <= b.seed ? a : b;
    state.championship = [a, b];
  }

  saveState();
  renderAll();
}

// ── Reset ──────────────────────────────────────────────────────────────────
function resetBracket() {
  if (!confirm('Reset the entire bracket? All picks will be lost.')) return;
  state = emptyState();
  saveState();
  renderAll();
}

function printBracket() { window.print(); }

// ── Render ─────────────────────────────────────────────────────────────────
const ROUND_NAMES = ['Round of 64', 'Round of 32', 'Sweet 16', 'Elite 8'];

function teamSlotHTML(team, isWinner, isEliminated, clickHandler) {
  const cls = ['team-slot',
    isWinner ? 'winner' : '',
    isEliminated ? 'eliminated' : '',
    !team ? 'tbd' : '',
  ].filter(Boolean).join(' ');

  const seed = team ? `<span class="seed">${team.seed}</span>` : '';
  const name = team ? team.name : 'TBD';

  return `<div class="${cls}" ${clickHandler ? `onclick="${clickHandler}"` : ''}>
    ${seed}<span class="team-name">${name}</span>
  </div>`;
}

function renderRegion(region, containerId, side) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let html = `<div class="region-label">${region.toUpperCase()}</div>`;
  html += `<div class="region-rounds ${side === 'right' ? 'right-region' : 'left-region'}" style="display:flex; flex-direction:${side === 'right' ? 'row-reverse' : 'row'}">`;

  for (let round = 0; round < 4; round++) {
    const numGames = state.regions[region][round].length;
    html += `<div class="round-col">`;
    html += `<div class="round-label">${ROUND_NAMES[round]}</div>`;
    html += `<div class="games-col" style="display:flex;flex-direction:column;justify-content:space-around;flex:1">`;

    for (let g = 0; g < numGames; g++) {
      const [a, b] = getMatchup(region, round, g);
      const winner = state.regions[region][round][g];

      const aIsWinner = winner && a && winner.name === a.name && winner.seed === a.seed;
      const bIsWinner = winner && b && winner.name === b.name && winner.seed === b.seed;
      const aElim = !!winner && !aIsWinner;
      const bElim = !!winner && !bIsWinner;

      const aClick = a ? `pickRegionWinner('${region}',${round},${g},0)` : '';
      const bClick = b ? `pickRegionWinner('${region}',${round},${g},1)` : '';

      html += `<div class="game-wrapper">`;
      if (side === 'left') html += `<div class="connector"></div>`;
      html += `<div class="game">
        ${teamSlotHTML(a, aIsWinner, aElim, aClick)}
        <div class="game-divider"></div>
        ${teamSlotHTML(b, bIsWinner, bElim, bClick)}
      </div>`;
      if (side === 'right') html += `<div class="connector"></div>`;
      html += `</div>`;
    }

    html += `</div></div>`; // games-col, round-col
  }

  html += `</div>`; // region-rounds
  container.innerHTML = html;
}

function renderFinalFour(ffIdx, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const { top, bottom } = FF_MATCHUPS[ffIdx];
  const [a, b] = getFFMatchup(ffIdx);
  const winner = state.ff[ffIdx];

  const aIsWinner = winner && a && winner.name === a.name;
  const bIsWinner = winner && b && winner.name === b.name;

  let html = `<div class="ff-label">Final Four</div>`;
  html += `<div class="ff-games">`;
  html += `<div style="font-size:10px;color:var(--text-muted);text-align:center;margin-bottom:2px">${top} Region</div>`;
  html += `<div class="ff-game">`;
  html += teamSlotHTML(a, aIsWinner, winner && !aIsWinner, a ? `pickFFWinner(${ffIdx},0)` : '');
  html += `<div class="game-divider"></div>`;
  html += teamSlotHTML(b, bIsWinner, winner && !bIsWinner, b ? `pickFFWinner(${ffIdx},1)` : '');
  html += `</div>`;
  html += `<div style="font-size:10px;color:var(--text-muted);text-align:center;margin-top:2px">${bottom} Region</div>`;
  html += `</div>`;

  container.innerHTML = html;
}

function renderChampionship() {
  const container = document.getElementById('championship-block');
  if (!container) return;

  const [a, b] = getChampMatchup();
  const winner = state.champion;
  const aIsWinner = winner && a && winner.name === a.name;
  const bIsWinner = winner && b && winner.name === b.name;

  let html = `<div class="champ-wrapper">`;
  html += `<div class="champ-label">Championship</div>`;
  html += `<div class="champ-game">`;
  html += teamSlotHTML(a, aIsWinner, winner && !aIsWinner, a ? 'pickChampionshipWinner(0)' : '');
  html += `<div class="game-divider"></div>`;
  html += teamSlotHTML(b, bIsWinner, winner && !bIsWinner, b ? 'pickChampionshipWinner(1)' : '');
  html += `</div></div>`;

  container.innerHTML = html;
}

function renderChampionBanner() {
  const banner = document.getElementById('champion-banner');
  const nameEl = document.getElementById('champion-name');
  if (!banner || !nameEl) return;

  if (state.champion) {
    nameEl.textContent = state.champion.name;
    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }
}

function updateProgress() {
  let picked = 0;
  for (const region of REGIONS) {
    for (let round = 0; round < 4; round++) {
      picked += state.regions[region][round].filter(Boolean).length;
    }
  }
  picked += state.ff.filter(Boolean).length;
  if (state.champion) picked += 1;

  const total = 63;
  const pct = Math.round((picked / total) * 100);
  const fill = document.getElementById('progress-fill');
  const label = document.getElementById('progress-label');
  if (fill) fill.style.width = pct + '%';
  if (label) label.textContent = `${picked} / ${total} games picked`;
}

function renderAll() {
  renderRegion('East', 'east-region', 'left');
  renderRegion('West', 'west-region', 'right');
  renderRegion('Midwest', 'midwest-region', 'left');
  renderRegion('South', 'south-region', 'right');
  renderFinalFour(0, 'final-four-top');
  renderFinalFour(1, 'final-four-bottom');
  renderChampionship();
  renderChampionBanner();
  updateProgress();
}

// ── Init ───────────────────────────────────────────────────────────────────
state = loadState() || emptyState();
renderAll();
