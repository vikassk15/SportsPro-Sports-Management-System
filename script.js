// SportsPro — volleyball tournament manager (vanilla JS, localStorage)
// Data model uses IDs (not names) so renaming a team never breaks references.

const KEY = 'volleypro_v2';
const POSITIONS = ['Setter', 'Outside Hitter', 'Opposite', 'Middle Blocker', 'Libero'];
const TITLES = { dashboard: 'Dashboard', teams: 'Team Management', players: 'Player Management',
                 matches: 'Match Management', points: 'Points Table', stats: 'Tournament Statistics', insights: 'Insights & Predictions' };
const MAX_SQUAD = 14;

// Inline SVG icon set (Lucide-style, stroke icons) — no emojis, no external library
const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    ball: '<circle cx="12" cy="12" r="10"/><path d="M12 12c-2-3-2-7 0-10"/><path d="M12 12c3 0 6 1.5 8.7 5"/><path d="M12 12c-1.5 2.5-4.5 4.5-8.7 5"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    chart: '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
};
ICONS.target = '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>';
const ic = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const $ = id => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
const query = () => $('globalSearch').value.toLowerCase().trim();

let db = load();
let editing = { team: null, player: null };

function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { teams: [], players: [], matches: [] }; }
    catch { return { teams: [], players: [], matches: [] }; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); render(); }

const getTeam = id => db.teams.find(t => t.id === id);
const teamName = id => getTeam(id)?.name ?? 'Unknown team';

function toast(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    document.body.append(el);
    setTimeout(() => el.remove(), 2600);
}

function show(id) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.toggle('active-section', s.id === id));
    document.querySelectorAll('.nav-btn[data-s]').forEach(b => b.classList.toggle('active', b.dataset.s === id));
    $('pageTitle').textContent = TITLES[id];
    if (id === 'insights') renderInsights();
}

/* ---------------- TEAMS ---------------- */

function saveTeam() {
    const val = id => $(id).value.trim();
    const t = { name: val('teamName'), captain: val('captainName'), coach: val('coachName'), ground: val('homeGround'), color: val('teamColor') };
    if (Object.values(t).some(x => !x)) return toast('Please fill all team details', 'err');
    if (db.teams.some(x => x.id !== editing.team && x.name.toLowerCase() === t.name.toLowerCase()))
        return toast('A team with this name already exists', 'err');

    if (editing.team) { Object.assign(getTeam(editing.team), t); toast('Team updated'); }
    else { db.teams.push({ id: uid(), ...t }); toast('Team added'); }
    resetTeamForm();
    save();
}

function editTeam(id) {
    const t = getTeam(id);
    editing.team = id;
    $('teamName').value = t.name; $('captainName').value = t.captain; $('coachName').value = t.coach;
    $('homeGround').value = t.ground; $('teamColor').value = t.color;
    $('teamFormTitle').textContent = 'Edit Team'; $('teamSaveBtn').textContent = 'Update Team';
    scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteTeam(id) {
    const n = db.players.filter(p => p.teamId === id).length;
    const m = db.matches.filter(x => x.teamA === id || x.teamB === id).length;
    if (!confirm(`Delete ${teamName(id)}? This also removes ${n} player(s) and ${m} match(es).`)) return;
    db.teams = db.teams.filter(t => t.id !== id);
    db.players = db.players.filter(p => p.teamId !== id);
    db.matches = db.matches.filter(x => x.teamA !== id && x.teamB !== id);
    save();
    toast('Team deleted');
}

function resetTeamForm() {
    ['teamName', 'captainName', 'coachName', 'homeGround', 'teamColor'].forEach(i => $(i).value = '');
    editing.team = null;
    $('teamFormTitle').textContent = 'Add New Team'; $('teamSaveBtn').textContent = 'Add Team';
}

function renderTeams() {
    const q = query();
    const list = db.teams.filter(t => !q || [t.name, t.captain, t.coach].some(s => s.toLowerCase().includes(q)));
    $('teamTotal').textContent = `${db.teams.length} Teams`;
    $('teamsList').innerHTML = list.length ? list.map(t => `
        <div class="team-card" style="border-left-color:${esc(t.color)}">
            <h3>${esc(t.name)}</h3>
            <p><strong>Captain:</strong> ${esc(t.captain)}</p>
            <p><strong>Coach:</strong> ${esc(t.coach)}</p>
            <p><strong>Home Ground:</strong> ${esc(t.ground)}</p>
            <p><strong>Squad:</strong> ${db.players.filter(p => p.teamId === t.id).length}/${MAX_SQUAD} players</p>
            <div class="team-actions">
                <button class="edit-btn" onclick="editTeam('${t.id}')">Edit</button>
                <button class="delete-btn" onclick="deleteTeam('${t.id}')">Delete</button>
            </div>
        </div>`).join('') : '<div class="empty">No teams found. Add one, or click “Load Demo Data”.</div>';
}

/* ---------------- PLAYERS ---------------- */

function savePlayer() {
    const p = { name: $('playerName').value.trim(), jersey: +$('jerseyNumber').value, position: $('playerPosition').value,
                age: +$('playerAge').value, height: +$('playerHeight').value, teamId: $('playerTeam').value };
    if (!p.name || !p.position || !p.teamId || !p.jersey || !p.age || !p.height) return toast('Please fill all player details', 'err');
    if (p.jersey < 1 || p.jersey > 99) return toast('Jersey number must be 1–99', 'err');
    if (p.age < 14 || p.age > 50) return toast('Age must be between 14 and 50', 'err');
    if (p.height < 140 || p.height > 230) return toast('Height must be between 140 and 230 cm', 'err');

    const squad = db.players.filter(x => x.teamId === p.teamId && x.id !== editing.player);
    if (squad.some(x => x.jersey === p.jersey)) return toast(`Jersey #${p.jersey} is already taken in this team`, 'err');
    if (squad.length >= MAX_SQUAD) return toast(`Squad is full (max ${MAX_SQUAD} players)`, 'err');

    if (editing.player) { Object.assign(db.players.find(x => x.id === editing.player), p); toast('Player updated'); }
    else { db.players.push({ id: uid(), ...p }); toast('Player added'); }
    resetPlayerForm();
    save();
}

function editPlayer(id) {
    const p = db.players.find(x => x.id === id);
    editing.player = id;
    $('playerName').value = p.name; $('jerseyNumber').value = p.jersey; $('playerPosition').value = p.position;
    $('playerAge').value = p.age; $('playerHeight').value = p.height; $('playerTeam').value = p.teamId;
    $('playerFormTitle').textContent = 'Edit Player'; $('playerSaveBtn').textContent = 'Update Player';
    scrollTo({ top: 0, behavior: 'smooth' });
}

function deletePlayer(id) {
    if (!confirm('Delete this player?')) return;
    db.players = db.players.filter(p => p.id !== id);
    save();
    toast('Player deleted');
}

function resetPlayerForm() {
    ['playerName', 'jerseyNumber', 'playerAge', 'playerHeight'].forEach(i => $(i).value = '');
    $('playerPosition').value = ''; $('playerTeam').value = '';
    editing.player = null;
    $('playerFormTitle').textContent = 'Add New Player'; $('playerSaveBtn').textContent = 'Add Player';
}

function renderPlayers() {
    const q = query();
    const list = db.players
        .filter(p => !q || [p.name, p.position, teamName(p.teamId)].some(s => s.toLowerCase().includes(q)))
        .sort((a, b) => teamName(a.teamId).localeCompare(teamName(b.teamId)) || a.jersey - b.jersey);
    $('playerTotal').textContent = `${list.length} of ${db.players.length} players`;
    $('playersList').innerHTML = list.length ? list.map(p => `
        <div class="player-card">
            <h3>#${p.jersey} ${esc(p.name)}</h3>
            <p><strong>${esc(p.position)}</strong> · ${esc(teamName(p.teamId))}</p>
            <p>Age ${p.age} · ${p.height} cm</p>
            <div class="player-actions">
                <button class="player-edit" onclick="editPlayer('${p.id}')">Edit</button>
                <button class="player-delete" onclick="deletePlayer('${p.id}')">Delete</button>
            </div>
        </div>`).join('') : '<div class="empty">No players found.</div>';
}

/* ---------------- MATCHES & SCORING ---------------- */

/**
 * Parses "25-20, 23-25, 25-18, 25-21" and validates it against real volleyball rules:
 * sets 1-4 go to 25, set 5 goes to 15, win by 2, match ends when a team wins 3 sets.
 */
function parseSets(text) {
    const raw = text.split(',').map(s => s.trim()).filter(Boolean);
    if (raw.length < 3 || raw.length > 5) return { error: 'Enter 3 to 5 sets, e.g. 25-20, 23-25, 25-18' };
    const sets = [];
    let a = 0, b = 0;
    for (const [i, p] of raw.entries()) {
        const m = p.match(/^(\d+)\s*[-:]\s*(\d+)$/);
        if (!m) return { error: `Set ${i + 1}: use the format 25-20` };
        const x = +m[1], y = +m[2], target = i === 4 ? 15 : 25;
        const hi = Math.max(x, y), diff = Math.abs(x - y);
        if (hi < target || diff < 2 || (hi > target && diff !== 2))
            return { error: `Set ${i + 1} (${p}) is invalid — first to ${target}, win by 2` };
        x > y ? a++ : b++;
        if ((a === 3 || b === 3) && i < raw.length - 1) return { error: 'Match ends as soon as a team wins 3 sets' };
        sets.push([x, y]);
    }
    if (a < 3 && b < 3) return { error: 'One team must win 3 sets' };
    return { sets };
}

const setsWon = m => { const a = m.sets.filter(s => s[0] > s[1]).length; return [a, m.sets.length - a]; };

function scheduleMatch() {
    const m = { teamA: $('matchTeamA').value, teamB: $('matchTeamB').value, date: $('matchDate').value,
                time: $('matchTime').value, venue: $('matchVenue').value.trim() };
    if (Object.values(m).some(x => !x)) return toast('Please fill all match details', 'err');
    if (m.teamA === m.teamB) return toast('Team A and Team B must be different', 'err');
    const busy = [m.teamA, m.teamB].find(t => db.matches.some(x => x.date === m.date && (x.teamA === t || x.teamB === t)));
    if (busy) return toast(`${teamName(busy)} already plays on ${m.date}`, 'err');
    db.matches.push({ id: uid(), ...m, status: 'Upcoming', sets: [] });
    ['matchTeamA', 'matchTeamB', 'matchDate', 'matchTime', 'matchVenue'].forEach(i => $(i).value = '');
    save();
    toast('Match scheduled');
}

/** Round-robin fixtures using the circle method: every team meets every other team once. */
function buildFixtures(start) {
    const list = db.teams.map(t => t.id);
    if (list.length % 2) list.push(null);               // bye
    const n = list.length, out = [];
    const exists = (a, b) => db.matches.some(m => [m.teamA, m.teamB].sort().join() === [a, b].sort().join());
    for (let round = 0; round < n - 1; round++) {
        for (let i = 0; i < n / 2; i++) {
            const a = list[i], b = list[n - 1 - i];
            if (!a || !b || exists(a, b)) continue;
            const d = new Date(start); d.setDate(d.getDate() + round);
            out.push({ id: uid(), teamA: a, teamB: b, date: d.toISOString().slice(0, 10),
                       time: `${10 + i * 2}:00`, venue: getTeam(a).ground, status: 'Upcoming', sets: [] });
        }
        list.splice(1, 0, list.pop());                  // rotate all but the first team
    }
    return out;
}

function generateFixtures() {
    if (db.teams.length < 2) return toast('Add at least 2 teams first', 'err');
    const fixtures = buildFixtures($('matchDate').value || new Date().toISOString().slice(0, 10));
    if (!fixtures.length) return toast('All fixtures already exist');
    db.matches.push(...fixtures);
    save();
    toast(`${fixtures.length} fixtures generated`);
}

function completeMatch(id) {
    const r = parseSets($('sets-' + id).value);
    if (r.error) return toast(r.error, 'err');
    const m = db.matches.find(x => x.id === id);
    m.sets = r.sets; m.status = 'Completed';
    save();
    toast('Result saved');
}

function reopenMatch(id) {
    const m = db.matches.find(x => x.id === id);
    m.status = 'Upcoming'; m.sets = [];
    save();
}

function deleteMatch(id) {
    if (!confirm('Delete this match?')) return;
    db.matches = db.matches.filter(m => m.id !== id);
    save();
}

function matchCard(m, withActions) {
    const done = m.status === 'Completed', [a, b] = setsWon(m);
    const actions = !withActions ? '' : `<div class="match-row">${done
        ? `<button class="secondary-btn" onclick="reopenMatch('${m.id}')">Edit Result</button>`
        : `<input class="set-input" id="sets-${m.id}" placeholder="Set scores: 25-20, 23-25, 25-18, 25-21">
           <button class="primary-btn" onclick="completeMatch('${m.id}')">Save Result</button>`}
        <button class="delete-btn" onclick="deleteMatch('${m.id}')">Delete</button></div>`;
    return `<div class="match-card">
        <div class="match-teams">
            <span>${esc(teamName(m.teamA))}</span>
            ${done ? `<span class="result">${a} – ${b}</span>` : '<span class="vs">VS</span>'}
            <span>${esc(teamName(m.teamB))}</span>
        </div>
        <p class="meta"><span>${ic('calendar')}${esc(m.date)}</span><span>${ic('clock')}${esc(m.time)}</span><span>${ic('pin')}${esc(m.venue)}</span><span class="badge ${done ? 'done' : ''}">${m.status}</span></p>
        ${done ? `<p>Sets: ${m.sets.map(s => s.join('-')).join(', ')}</p>` : ''}
        ${actions}</div>`;
}

const byDate = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

function renderMatches() {
    const q = query(), f = $('matchFilter').value;
    const list = db.matches
        .filter(m => f === 'all' || m.status === f)
        .filter(m => !q || [teamName(m.teamA), teamName(m.teamB), m.venue].some(s => s.toLowerCase().includes(q)))
        .sort(byDate);
    $('matchesList').innerHTML = list.length ? list.map(m => matchCard(m, true)).join('') : '<div class="empty">No matches found.</div>';
}

/* ---------------- STANDINGS ---------------- */

const ratio = (x, y) => y ? x / y : x * 1000;

function calculateStandings() {
    const rows = db.teams.map(t => ({ id: t.id, name: t.name, p: 0, w: 0, l: 0, sw: 0, sl: 0, pf: 0, pa: 0, pts: 0 }));
    const by = Object.fromEntries(rows.map(r => [r.id, r]));
    db.matches.filter(m => m.status === 'Completed').forEach(m => {
        const A = by[m.teamA], B = by[m.teamB];
        if (!A || !B) return;
        const [sa, sb] = setsWon(m);
        A.p++; B.p++;
        A.sw += sa; A.sl += sb; B.sw += sb; B.sl += sa;
        m.sets.forEach(([x, y]) => { A.pf += x; A.pa += y; B.pf += y; B.pa += x; });
        const [win, lose] = sa > sb ? [A, B] : [B, A];
        const close = Math.min(sa, sb) === 2;           // 3-2 result
        win.w++; lose.l++;
        win.pts += close ? 2 : 3;
        lose.pts += close ? 1 : 0;
    });
    return rows.sort((a, b) => b.pts - a.pts || b.w - a.w || ratio(b.sw, b.sl) - ratio(a.sw, a.sl) || ratio(b.pf, b.pa) - ratio(a.pf, a.pa));
}

function renderPoints() {
    const rows = calculateStandings();
    $('pointsTable').innerHTML = rows.length ? rows.map((r, i) => `
        <tr><td class="rank">${i + 1}</td><td><strong>${esc(r.name)}</strong></td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td>
        <td>${r.sw}–${r.sl}</td><td>${r.sl ? (r.sw / r.sl).toFixed(2) : (r.sw ? '∞' : '-')}</td><td><strong>${r.pts}</strong></td></tr>`).join('')
        : '<tr><td colspan="8" class="empty">No teams yet.</td></tr>';
}

/* ---------------- DASHBOARD & STATS ---------------- */

function renderDashboardAndStats() {
    const done = db.matches.filter(m => m.status === 'Completed').length;
    const cards = [['orange', 'users', 'Teams', db.teams.length], ['blue', 'user', 'Players', db.players.length],
                   ['green', 'ball', 'Matches', db.matches.length], ['purple', 'trophy', 'Completed', done]]
        .map(([c, i, l, v]) => `<div class="stat-card"><div class="stat-icon ${c}">${ic(i)}</div><div><span>${l}</span><strong>${v}</strong></div></div>`).join('');
    document.querySelectorAll('[data-stats]').forEach(e => e.innerHTML = cards);

    const upcoming = db.matches.filter(m => m.status === 'Upcoming').sort(byDate).slice(0, 3);
    $('dashMatches').innerHTML = upcoming.length ? upcoming.map(m => matchCard(m, false)).join('') : '<div class="empty">No upcoming matches.</div>';

    const table = calculateStandings();
    const played = table.filter(r => r.p > 0);
    $('dashTop').innerHTML = played.length ? played.slice(0, 5).map((r, i) =>
        `<div class="rank-row"><span><strong>#${i + 1}</strong> ${esc(r.name)}</span><span>${r.w}W · ${r.pts} pts</span></div>`).join('')
        : '<div class="empty">No results yet.</div>';

    $('leaderBox').innerHTML = played.length
        ? `<div class="leader"><div class="trophy">${ic('trophy')}</div><h2>${esc(played[0].name)}</h2><p>Current Tournament Leader</p><p>${played[0].pts} Points · ${played[0].w} Wins</p></div>`
        : '<div class="empty">No tournament data yet.</div>';

    const max = Math.max(1, ...table.map(r => r.pts));
    $('chart').innerHTML = table.length ? table.map(r =>
        `<div class="bar-row"><b>${esc(r.name)}</b><div class="bar" style="width:${Math.max(r.pts / max * 100, 2)}%">${r.pts}</div></div>`).join('')
        : '<div class="empty">No data yet.</div>';
}

/* ---------------- DEMO / EXPORT / RESET ---------------- */

function loadDemo() {
    if (db.teams.length && !confirm('This replaces your current data with demo data. Continue?')) return;
    const T = [['Doon Spikers', 'Aman Rawat', 'Rakesh Negi', 'Parade Ground', 'orange'],
               ['Himalayan Hawks', 'Rohit Bisht', 'Sunita Rana', 'Gandhi Stadium', '#2563eb'],
               ['Garhwal Giants', 'Karan Panwar', 'Mohit Joshi', 'Raipur Arena', '#16a34a'],
               ['Rishikesh Rockets', 'Vivek Thapa', 'Anita Bhatt', 'Ganga Court', '#9333ea']];
    const first = ['Aarav', 'Vihaan', 'Arjun', 'Ishaan', 'Kabir', 'Rohan', 'Yash', 'Dev', 'Nikhil', 'Harsh', 'Tanmay', 'Ayush'];
    const last = ['Rawat', 'Negi', 'Bisht', 'Rana', 'Panwar', 'Joshi', 'Thapa', 'Bhatt', 'Kandari', 'Chauhan'];
    db = { teams: T.map(([name, captain, coach, ground, color]) => ({ id: uid(), name, captain, coach, ground, color })), players: [], matches: [] };
    db.teams.forEach((t, ti) => [...POSITIONS, 'Outside Hitter'].forEach((position, i) => db.players.push({
        id: uid(), teamId: t.id, position, jersey: i + 1,
        name: `${first[(ti * 3 + i) % first.length]} ${last[(ti + i * 3) % last.length]}`,
        age: 19 + (i * 3 + ti) % 8, height: 175 + (i * 5 + ti * 3) % 25 })));
    db.matches = buildFixtures(new Date().toISOString().slice(0, 10));
    ['25-20,25-22,25-18', '25-23,20-25,25-21,25-19', '22-25,25-20,18-25,25-23,15-12', '25-15,25-17,25-20']
        .forEach((s, i) => { db.matches[i].sets = parseSets(s).sets; db.matches[i].status = 'Completed'; });
    save();
    toast('Demo data loaded');
}

function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'volleypro-data.json' }).click();
    URL.revokeObjectURL(url);
}

function resetAll() {
    if (!confirm('Delete ALL teams, players and matches?')) return;
    db = { teams: [], players: [], matches: [] };
    save();
    toast('All data cleared');
}

function toggleDark() {
    document.body.classList.toggle('dark');
    localStorage.setItem('volleypro_dark', document.body.classList.contains('dark'));
}

/* ---------------- INSIGHTS: Elo ratings + Monte Carlo ---------------- */

const ELO_START = 1500, ELO_K = 32;
const winProb = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / 400));

/** Seeded PRNG (mulberry32) so the simulation gives the same answer on every refresh. */
function rng(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Elo over completed matches in date order; 3-0 wins move ratings more than 3-2 wins. */
function computeElo() {
    const r = Object.fromEntries(db.teams.map(t => [t.id, ELO_START]));
    const hist = Object.fromEntries(db.teams.map(t => [t.id, [ELO_START]]));
    db.matches.filter(m => m.status === 'Completed' && r[m.teamA] && r[m.teamB]).sort(byDate).forEach(m => {
        const [sa, sb] = setsWon(m);
        const k = ELO_K * (1 + (Math.abs(sa - sb) - 1) * 0.15);
        const d = k * ((sa > sb ? 1 : 0) - winProb(r[m.teamA], r[m.teamB]));
        r[m.teamA] += d; r[m.teamB] -= d;
        db.teams.forEach(t => hist[t.id].push(r[t.id]));
    });
    return { r, hist };
}

/** Plays the remaining fixtures thousands of times using Elo win probabilities; counts who tops the table. */
function simulateTitle(r, sims = 5000) {
    const base = calculateStandings(), left = db.matches.filter(m => m.status === 'Upcoming' && r[m.teamA] && r[m.teamB]);
    const titles = Object.fromEntries(base.map(t => [t.id, 0])), rand = rng(42);
    for (let s = 0; s < sims; s++) {
        const pts = {}, w = {};
        base.forEach(t => { pts[t.id] = t.pts; w[t.id] = t.w; });
        left.forEach(m => {
            const p = winProb(r[m.teamA], r[m.teamB]);
            const [win, lose] = rand() < p ? [m.teamA, m.teamB] : [m.teamB, m.teamA];
            const close = rand() < 0.5 - Math.abs(p - 0.5) * 0.8;      // evenly matched teams go to 5 sets more often
            pts[win] += close ? 2 : 3; pts[lose] += close ? 1 : 0; w[win]++;
        });
        titles[base.map(t => t.id).sort((a, b) => pts[b] - pts[a] || w[b] - w[a] || rand() - 0.5)[0]]++;
    }
    return base.map(t => ({ name: t.name, pct: titles[t.id] / sims * 100 })).sort((a, b) => b.pct - a.pct);
}

function predictMatch() {
    const a = $('predA').value, b = $('predB').value;
    if (!a || !b || a === b) return toast('Pick two different teams', 'err');
    const { r } = computeElo(), p = winProb(r[a], r[b]);
    const fav = p >= 0.5 ? a : b, pf = Math.max(p, 1 - p);
    const score = pf > 0.75 ? '3-0' : pf > 0.6 ? '3-1' : '3-2';
    const row = (id, v) => `<div class="bar-row"><b>${esc(teamName(id))}</b><div class="bar" style="width:${Math.max(v * 100, 2)}%">${(v * 100).toFixed(1)}%</div></div>`;
    $('predOut').innerHTML = `<div class="pred">${row(a, p)}${row(b, 1 - p)}
        <p class="meta"><span>${ic('trophy')}Favourite: <strong>${esc(teamName(fav))}</strong></span>
        <span>${ic('target')}Likely result: ${score}</span><span>Elo ${Math.round(r[a])} vs ${Math.round(r[b])}</span></p></div>`;
}

function eloChart(hist) {
    const W = 640, H = 220, P = 28, all = Object.values(hist).flat();
    const lo = Math.min(...all) - 10, hi = Math.max(...all) + 10, n = Math.max(1, ...Object.values(hist).map(h => h.length - 1));
    const X = i => P + i / n * (W - 2 * P), Y = v => H - P - (v - lo) / (hi - lo) * (H - 2 * P);
    const lines = db.teams.map(t => `<polyline fill="none" stroke="${esc(t.color)}" stroke-width="3" stroke-linejoin="round" points="${hist[t.id].map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>`).join('');
    const legend = db.teams.map(t => `<span><i style="background:${esc(t.color)}"></i>${esc(t.name)}</span>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="${P}" x2="${W - P}" y1="${Y(ELO_START)}" y2="${Y(ELO_START)}" stroke="currentColor" opacity=".2" stroke-dasharray="4"/>${lines}</svg><div class="legend">${legend}</div>`;
}

function renderInsights() {
    const { r, hist } = computeElo();
    if (db.teams.length < 2 || !db.matches.some(m => m.status === 'Completed')) {
        ['odds', 'elo', 'eloChart'].forEach(i => $(i).innerHTML = '<div class="empty">Complete a few matches (or click “Load Demo Data”) to unlock insights.</div>');
        return;
    }
    $('odds').innerHTML = simulateTitle(r).map(o => `<div class="bar-row"><b>${esc(o.name)}</b><div class="bar" style="width:${Math.max(o.pct, 2)}%">${o.pct.toFixed(1)}%</div></div>`).join('');
    $('elo').innerHTML = db.teams.slice().sort((a, b) => r[b.id] - r[a.id]).map((t, i) =>
        `<div class="rank-row"><span><strong>#${i + 1}</strong> ${esc(t.name)}</span><span>${Math.round(r[t.id])}</span></div>`).join('');
    $('eloChart').innerHTML = eloChart(hist);
}

/* ---------------- RENDER ---------------- */

function fillSelect(id, placeholder) {
    const el = $(id), v = el.value;
    el.innerHTML = `<option value="">${placeholder}</option>` + db.teams.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    el.value = v;
}

function render() {
    fillSelect('matchTeamA', 'Select Team A');
    fillSelect('matchTeamB', 'Select Team B');
    fillSelect('playerTeam', 'Select Team');
    fillSelect('predA', 'Select Team A');
    fillSelect('predB', 'Select Team B');
    renderTeams();
    renderPlayers();
    renderMatches();
    renderPoints();
    renderDashboardAndStats();
    if ($('insights').classList.contains('active-section')) renderInsights();
}

$('playerPosition').innerHTML += POSITIONS.map(p => `<option>${p}</option>`).join('');
if (localStorage.getItem('volleypro_dark') === 'true') document.body.classList.add('dark');
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML = ic(e.dataset.icon));
render();
