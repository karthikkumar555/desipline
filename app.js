const STORAGE_KEY = "discipline30-state-v1";
function localISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
const today = localISODate();

const STATUS = {
  pending: { label: "Pending", icon: "·", score: null },
  done: { label: "Done", icon: "✓", score: 1 },
  late: { label: "Done Late", icon: "↗", score: 0.5 },
  missed: { label: "Missed", icon: "×", score: 0 },
  exception: { label: "Exception", icon: "○", score: null },
};

const CATEGORY_ORDER = [
  "Sleep", "Morning routine", "Workout", "Meditation", "Reading", "Mathematics", "Python",
  "AI/ML", "Unreal Engine", "Academics", "Cooking", "Reflection", "Journaling",
  "Social-media control", "Commute", "Recovery", "Planning", "Nutrition", "Relationships", "Other"
];

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WORKOUT_DAYS = new Set([1, 2, 3, 6, 0]);

const initialState = {
  startDate: today,
  selectedDate: today,
  currentView: "overview",
  tasks: {},
  customTasks: {},
  priorities: {},
  socialMinutes: {},
  learning: [],
  reflections: [],
  journal: [],
  reviews: [],
};

let state = loadState();

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return { ...initialState, ...(parsed || {}) };
  } catch (error) {
    return { ...initialState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function esc(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function dateObj(date) {
  return new Date(`${date}T12:00:00`);
}

function dateDay(date) {
  return dateObj(date).getDay();
}

function dateLabel(date, format = "long") {
  return dateObj(date).toLocaleDateString(undefined, format === "long"
    ? { weekday: "long", month: "long", day: "numeric" }
    : { month: "short", day: "numeric" });
}

function shortDay(date) { return dateObj(date).toLocaleDateString(undefined, { weekday: "short" }); }

function addDays(date, amount) {
  const next = dateObj(date);
  next.setDate(next.getDate() + amount);
  return next.toISOString().slice(0, 10);
}

function daysBetween(start, end) {
  return Math.round((dateObj(end) - dateObj(start)) / 86400000);
}

function experimentDates() {
  return Array.from({ length: 30 }, (_, index) => addDays(state.startDate, index));
}

function dayIndex(date = state.selectedDate) {
  return daysBetween(state.startDate, date) + 1;
}

function isInExperiment(date) {
  return dayIndex(date) >= 1 && dayIndex(date) <= 30;
}

function item(id, start, end, category, task, options = {}) {
  return { id, start, end, category, task, tracked: options.tracked !== false, optional: Boolean(options.optional), note: options.note || "" };
}

function weekdaySchedule(date) {
  const workout = WORKOUT_DAYS.has(dateDay(date));
  const exerciseItem = workout
    ? item("exercise", "04:35", "05:20", "Workout", "Moderate home workout — 45 min")
    : item("recovery", "04:35", "05:20", "Recovery", "Light walk + mobility — 20 min, then buffer", { note: "Recovery is the plan on Thursday and Friday; it is not a failed workout." });
  const learning = dateDay(date) % 2 === 0 ? "Python focus — 50 min" : "Mathematics focus — 50 min";
  return [
    item("make-bed", "04:30", "04:35", "Morning routine", "Make bed — non-negotiable"),
    exerciseItem,
    item("shower", "05:20", "05:30", "Morning routine", "Cold shower + get dressed"),
    item("meditation", "05:30", "05:50", "Meditation", "Meditation — 20 min"),
    item("planning", "05:50", "06:00", "Planning", "Morning Top 3 planning — 10 min"),
    item("reading", "06:00", "06:25", "Reading", "Personal-development reading — 25 min adjusted", { note: "The requested 30 min is part of the morning conflict adjustment." }),
    item("math-morning", "06:25", "06:45", "Mathematics", "Morning Mathematics — 20 min"),
    item("breakfast", "06:45", "07:05", "Nutrition", "Breakfast — 20 min adjusted", { note: "The requested 30 min is part of the morning conflict adjustment." }),
    item("prep", "07:05", "07:30", "Morning routine", "Get ready, groom, pack — 25 min buffer"),
    item("morning-commute", "07:30", "09:00", "Commute", "Morning commute — educational audio", { note: "Audio learning only; not a focused study block." }),
    item("college", "09:30", "16:00", "Academics", "College classes"),
    item("evening-commute", "16:00", "17:30", "Commute", "Evening commute — music / recovery", { note: "Occasional podcast allowed; relaxation is the default." }),
    item("home-arrival", "17:30", "18:00", "Recovery", "Arrival buffer — home target 18:00", { tracked: false }),
    item("snack", "18:00", "18:10", "Nutrition", "Evening Snack — placeholder", { note: "Change this time later without restructuring the timetable." }),
    item("academic-evening", "18:10", "19:10", "Academics", "Academic focus — 50 min + 10 min break"),
    item("girlfriend", "19:10", "19:40", "Relationships", "Girlfriend time — conflict adjustment"),
    item("self-learning-evening", "19:40", "20:30", dateDay(date) % 2 === 0 ? "Python" : "Mathematics", learning),
    item("cooking", "20:30", "21:00", "Cooking", "Cooking + kitchen cleanup — 30 min"),
    item("dinner", "21:00", "21:30", "Nutrition", "Dinner — chicken + rice / chapathi"),
    item("reflection", "21:30", "21:45", "Reflection", "Night reflection — phone-free"),
    item("journal", "21:45", "22:00", "Journaling", "Night journal — phone-free"),
    item("sleep", "22:00", "22:05", "Sleep", "In bed by 10:00 PM — phone-free from 9:30", { note: "Milestone task: the 5-minute slot represents being in bed on time." }),
  ];
}

function weekendSchedule(date) {
  const saturday = dateDay(date) === 6;
  if (saturday) {
    return [
      item("workout", "06:00", "06:45", "Workout", "Moderate home workout — 45 min"),
      item("shower", "06:45", "06:55", "Morning routine", "Cold shower + get dressed"),
      item("meditation", "06:55", "07:15", "Meditation", "Meditation — 20 min"),
      item("planning", "07:15", "07:25", "Planning", "Weekend review + Top 3 — 10 min"),
      item("reading", "07:25", "07:55", "Reading", "Personal-development reading — 30 min"),
      item("breakfast", "07:55", "08:25", "Nutrition", "Breakfast"),
      item("setup", "08:25", "08:40", "Planning", "Study setup + buffer", { tracked: false }),
      item("python-heavy", "08:40", "12:10", "Python", "Heavy Python — 3 focused hours + breaks"),
      item("lunch", "12:10", "12:55", "Nutrition", "Lunch + kitchen reset"),
      item("math-heavy", "12:55", "15:15", "Mathematics", "Heavy Mathematics — 2 focused hours + breaks"),
      item("walk", "15:15", "15:45", "Recovery", "Walk / reset break"),
      item("aiml", "15:45", "17:35", "AI/ML", "AI/ML — 90 focused minutes + break"),
      item("unreal", "17:35", "19:25", "Unreal Engine", "Unreal Engine — 90 focused minutes + break"),
      item("girlfriend", "19:25", "19:55", "Relationships", "Girlfriend time"),
      item("cooking", "19:55", "20:25", "Cooking", "Cooking + kitchen cleanup"),
      item("dinner", "20:25", "20:55", "Nutrition", "Dinner"),
      item("reflection", "20:55", "21:10", "Reflection", "Night reflection"),
      item("journal", "21:10", "21:25", "Journaling", "Night journal"),
      item("optional", "21:25", "23:00", "Other", "Leftover buffer — optional gaming only after required tasks", { tracked: false, optional: true }),
      item("sleep", "23:00", "23:05", "Sleep", "In bed by 11:00 PM", { note: "Milestone task." }),
    ];
  }
  return [
    item("workout", "06:00", "06:45", "Workout", "Moderate home workout — 45 min"),
    item("shower", "06:45", "06:55", "Morning routine", "Cold shower + get dressed"),
    item("meditation", "06:55", "07:15", "Meditation", "Meditation — 20 min"),
    item("planning", "07:15", "07:25", "Planning", "Weekend review + Top 3 — 10 min"),
    item("reading", "07:25", "07:55", "Reading", "Personal-development reading — 30 min"),
    item("breakfast", "07:55", "08:25", "Nutrition", "Breakfast"),
    item("setup", "08:25", "08:35", "Planning", "Study setup + buffer", { tracked: false }),
    item("python", "08:35", "10:25", "Python", "Python — 90 focused minutes + break"),
    item("math", "10:25", "12:45", "Mathematics", "Mathematics — 2 focused hours + breaks"),
    item("lunch", "12:45", "13:30", "Nutrition", "Lunch + kitchen reset"),
    item("aiml", "13:30", "16:00", "AI/ML", "AI/ML — 2 focused hours + breaks"),
    item("unreal", "16:00", "18:20", "Unreal Engine", "Unreal Engine — 2 focused hours + break"),
    item("girlfriend", "18:20", "18:50", "Relationships", "Girlfriend time"),
    item("academic-flex", "18:50", "19:50", "Academics", "Exam / backlog flex — insert only when needed", { tracked: false, optional: true, note: "No fixed academic block on an ordinary weekend; use this only when exam-dependent." }),
    item("cooking", "19:50", "20:20", "Cooking", "Cooking + kitchen cleanup"),
    item("dinner", "20:20", "20:50", "Nutrition", "Dinner"),
    item("reflection", "20:50", "21:05", "Reflection", "Night reflection"),
    item("journal", "21:05", "21:20", "Journaling", "Night journal"),
    item("weekly-review", "21:20", "21:50", "Reflection", "Sunday weekly review — 30 min"),
    item("optional", "21:50", "23:00", "Other", "Leftover buffer — optional gaming only after required tasks", { tracked: false, optional: true }),
    item("sleep", "23:00", "23:05", "Sleep", "In bed by 11:00 PM", { note: "Milestone task." }),
  ];
}

function scheduleFor(date) { return dateDay(date) === 0 || dateDay(date) === 6 ? weekendSchedule(date) : weekdaySchedule(date); }

function ensureDate(date) {
  if (!state.tasks[date]) {
    state.tasks[date] = scheduleFor(date).filter((task) => task.tracked).map((task) => ({
      ...task,
      date,
      status: "pending",
      reason: "",
      notes: "",
    }));
  }
  if (!state.customTasks[date]) state.customTasks[date] = [];
  return [...state.tasks[date], ...state.customTasks[date]];
}

function allTasks(date) { return ensureDate(date); }

function getTask(date, id) { return allTasks(date).find((task) => task.id === id); }

function setTaskStatus(date, id, status) {
  const task = getTask(date, id);
  if (!task) return;
  task.status = status;
  saveState();
  render();
}

function scoreForTasks(tasks) {
  const scored = tasks.filter((task) => STATUS[task.status]?.score !== null && STATUS[task.status]?.score !== undefined);
  if (!scored.length) return null;
  return Math.round((scored.reduce((total, task) => total + STATUS[task.status].score, 0) / scored.length) * 100);
}

function taskStats(tasks) {
  const stats = { done: 0, late: 0, missed: 0, exception: 0, pending: 0, total: tasks.length };
  tasks.forEach((task) => { if (stats[task.status] !== undefined) stats[task.status] += 1; });
  return stats;
}

function scoreLabel(score) { return score === null ? "—" : `${score}%`; }

function dayMetrics(date) {
  const tasks = allTasks(date);
  return { tasks, stats: taskStats(tasks), score: scoreForTasks(tasks) };
}

function rangeMetrics(dates) {
  const tasks = dates.flatMap((date) => allTasks(date));
  return { tasks, stats: taskStats(tasks), score: scoreForTasks(tasks) };
}

function averageDailyScore(dates) {
  const scores = dates.map((date) => dayMetrics(date).score).filter((score) => score !== null);
  if (!scores.length) return null;
  return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
}

function dayOfWeekPerformance(dates = experimentDates()) {
  const map = {};
  dates.forEach((date) => {
    const score = dayMetrics(date).score;
    if (score === null) return;
    const name = shortDay(date);
    if (!map[name]) map[name] = [];
    map[name].push(score);
  });
  return Object.entries(map).map(([day, scores]) => ({ day, score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) })).sort((a, b) => b.score - a.score);
}

function levelFor(score) {
  if (score === null) return "Not started";
  if (score < 50) return "Beginner";
  if (score < 70) return "Building Discipline";
  if (score < 80) return "Consistent";
  if (score < 90) return "Disciplined";
  if (score < 95) return "Highly Disciplined";
  return "Elite Consistency";
}

function categoryStats(dates = experimentDates()) {
  const map = {};
  dates.flatMap((date) => allTasks(date)).forEach((task) => {
    if (!map[task.category]) map[task.category] = { total: 0, credits: 0, missed: 0, late: 0 };
    const entry = map[task.category];
    if (task.status === "exception" || task.status === "pending") return;
    entry.total += 1;
    entry.credits += STATUS[task.status].score;
    if (task.status === "missed") entry.missed += 1;
    if (task.status === "late") entry.late += 1;
  });
  return Object.entries(map)
    .map(([category, data]) => ({ category, ...data, score: data.total ? Math.round((data.credits / data.total) * 100) : null }))
    .filter((entry) => entry.total > 0)
    .sort((a, b) => a.score - b.score || b.missed - a.missed || b.late - a.late);
}

function weakestCategories(dates = experimentDates()) { return categoryStats(dates).slice(0, 3); }
function strongestCategory(dates = experimentDates()) { return [...categoryStats(dates)].sort((a, b) => b.score - a.score)[0] || null; }

function noMissStreak() {
  const dates = experimentDates();
  const logged = dates.filter((date) => dayMetrics(date).stats.done + dayMetrics(date).stats.late + dayMetrics(date).stats.missed > 0);
  let current = 0;
  for (let index = logged.length - 1; index >= 0; index -= 1) {
    if (dayMetrics(logged[index]).stats.missed === 0) current += 1; else break;
  }
  let best = 0;
  let run = 0;
  logged.forEach((date) => { if (dayMetrics(date).stats.missed === 0) { run += 1; best = Math.max(best, run); } else run = 0; });
  return { current, best };
}

function formatHours(minutes) { return `${(minutes / 60).toFixed(minutes % 60 === 0 ? 0 : 1)}h`; }

function statusPill(status) { const s = STATUS[status] || STATUS.pending; return `<span class="pill ${status}">${s.icon} ${s.label}</span>`; }

function progressRing(score) {
  const value = score === null ? 0 : score;
  const circumference = 2 * Math.PI * 48;
  const dash = (circumference * value) / 100;
  return `<div class="progress-ring" aria-label="Daily discipline ${scoreLabel(score)}">
    <svg viewBox="0 0 116 116" role="img"><circle class="ring-bg" cx="58" cy="58" r="48"></circle><circle class="ring-value" cx="58" cy="58" r="48" stroke-dasharray="${dash} ${circumference - dash}"></circle></svg>
    <div class="ring-text"><strong>${scoreLabel(score)}</strong><span>daily score</span></div>
  </div>`;
}

function statCards(metrics, streak) {
  const { stats, score } = metrics;
  return `<div class="grid grid-4">
    <div class="panel metric"><div><div class="metric-label">Daily discipline</div><div class="metric-value lime">${scoreLabel(score)}</div><div class="metric-foot">${levelFor(score)}</div></div><div class="metric-bar"><span style="width:${score || 0}%"></span></div></div>
    <div class="panel metric"><div><div class="metric-label">Resolved today</div><div class="metric-value">${stats.done + stats.late + stats.missed}<span class="subtle">/${stats.total}</span></div><div class="metric-foot">${stats.done} done · ${stats.late} late · ${stats.missed} missed</div></div><div class="metric-bar"><span style="width:${stats.total ? ((stats.done + stats.late + stats.missed) / stats.total) * 100 : 0}%;background:var(--accent-2)"></span></div></div>
    <div class="panel metric"><div><div class="metric-label">No-miss streak</div><div class="metric-value">${streak.current}<span class="subtle"> days</span></div><div class="metric-foot">Best: ${streak.best} days</div></div><div class="metric-bar"><span style="width:${Math.min(streak.current * 10, 100)}%;background:var(--purple)"></span></div></div>
    <div class="panel metric"><div><div class="metric-label">Social media</div><div class="metric-value">${state.socialMinutes[state.selectedDate] ?? 0}<span class="subtle"> min</span></div><div class="metric-foot">Limit: 30 min · ${((state.socialMinutes[state.selectedDate] ?? 0) <= 30) ? "within limit" : "over limit"}</div></div><div class="metric-bar"><span style="width:${Math.min(((state.socialMinutes[state.selectedDate] ?? 0) / 30) * 100, 100)}%;background:${(state.socialMinutes[state.selectedDate] ?? 0) <= 30 ? "var(--success)" : "var(--danger)"}"></span></div></div>
  </div>`;
}

function topPriorities(date) {
  const values = state.priorities[date] || ["", "", ""];
  return `<div class="priority-list">${values.map((value, index) => `<div class="priority-input"><span class="priority-num">0${index + 1}</span><input data-priority="${index}" value="${esc(value)}" placeholder="Choose a Top ${index + 1} priority" /></div>`).join("")}</div>`;
}

function statusButtons(task) {
  return `<div class="task-actions" aria-label="Set status for ${esc(task.task)}">
    ${["done", "late", "missed", "exception"].map((status) => `<button type="button" class="status-dot-btn ${task.status === status ? `selected ${status}` : ""}" data-status="${status}" data-task-id="${esc(task.id)}" title="${STATUS[status].label}">${STATUS[status].icon}</button>`).join("")}
  </div>`;
}

function overviewView() {
  const date = state.selectedDate;
  const metrics = dayMetrics(date);
  const streak = noMissStreak();
  const schedule = scheduleFor(date);
  const tasksById = Object.fromEntries(metrics.tasks.map((task) => [task.id, task]));
  const openTask = metrics.tasks.find((task) => task.status === "pending");
  const priorities = state.priorities[date] || ["", "", ""];
  const social = state.socialMinutes[date] ?? 0;
  const weakest = weakestCategories([date]);
  return `<div class="page-heading"><div><div class="eyebrow">Today / ${shortDay(date)}</div><h1>Build proof, not promises.</h1><p>${esc(dateLabel(date))}. Log every scheduled action and let the raw percentage tell the story.</p></div><div class="heading-meta">${progressRing(metrics.score)}<div class="meta-caption">Day ${Math.max(1, dayIndex(date))} of 30 · ${levelFor(metrics.score)}</div></div></div>
    <div class="panel hero"><div class="hero-content"><div class="kicker">The experiment is live</div><h2>One day at a time. No hidden adjustments.</h2><p>Late earns half credit. Missed earns zero. A genuine unexpected event can be marked Exception and stays out of the denominator.</p><div class="btn-row"><button class="btn primary" data-view="tracker">Open task tracker</button><button class="btn" data-action="close-day">Close day / mark pending missed</button></div></div></div>
    <div class="conflict-alert"><span>⚠</span><div><strong>Two constraints are visible, not buried.</strong> Weekday morning requests total 190 minutes against a 180-minute window; this timetable uses 25-minute reading and 20-minute breakfast. Dinner at 9:00–9:30 overlaps the requested girlfriend slot, so girlfriend time is moved to 7:10–7:40.</div></div>
    <div class="section-label">Today at a glance</div>${statCards(metrics, streak)}
    <div class="section-label">Daily control room</div>
    <div class="today-layout">
      <section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Current timetable</h2><p>Tap a status as the day unfolds.</p></div><span class="pill pending">${metrics.stats.pending} pending</span></div><div class="task-list">${schedule.filter((item) => item.tracked).map((item) => { const task = tasksById[item.id]; return `<div class="task-row"><div class="task-time">${item.start}<br />${item.end}</div><div><div class="task-name">${esc(item.task)}</div><div class="task-meta">${esc(item.category)}${item.note ? ` · ${esc(item.note)}` : ""}</div></div>${statusButtons(task)}</div>`; }).join("")}</div><div class="footer-note">Pending tasks remain outside the score until resolved. At day close, every remaining Pending task becomes Missed.</div></section>
      <aside class="panel"><div class="panel-title"><div class="title-wrap"><h2>Top 3 + next action</h2><p>Choose the day before it chooses you.</p></div></div>${openTask ? `<div class="next-task"><div class="label">Next pending block</div><h3>${esc(openTask.task)}</h3><p>${openTask.start}–${openTask.end} · ${esc(openTask.category)}</p></div>` : `<div class="next-task"><div class="label">All tracked blocks resolved</div><h3>Day is fully logged</h3><p>Review the score and add context if needed.</p></div>`}${topPriorities(date)}<div class="section-label">Social-media control</div><div class="field"><label for="socialMinutes">Total minutes today · limit 30</label><input type="number" min="0" max="999" id="socialMinutes" value="${social}" /></div><div class="footer-note">${social <= 30 ? "Within the limit. Keep the boundary intact." : "Over the limit. Log the fact; do not rewrite the score."}</div></aside>
    </div>
    <div class="section-label">Signals</div><div class="grid grid-2"><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Weakest areas so far</h2><p>Only resolved tasks are included.</p></div><button class="btn ghost" data-view="habit">Habit tracker →</button></div>${weakest.length ? `<div class="category-list">${weakest.map((entry) => `<div class="category-item"><span class="category-name">${esc(entry.category)} <span class="subtle">(${entry.total})</span></span><span class="category-track"><span style="width:${entry.score}%"></span></span><span class="category-score">${entry.score}%</span></div>`).join("")}</div>` : `<div class="empty-state">Resolve a few tasks to reveal your first weak areas.</div>`}</section><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Constraint log</h2><p>Assumptions that keep the plan internally consistent.</p></div></div>${conflictList()}</section></div>`;
}

function conflictList() {
  return `<div class="conflict-list"><div class="conflict-item"><div class="conflict-icon">01</div><div><strong>Weekday morning is 10 minutes short</strong><p>Requested 190 min vs available 180 min. Reading is 25 min and breakfast 20 min in the working template; both reductions are flagged for manual review.</p></div></div><div class="conflict-item"><div class="conflict-icon">02</div><div><strong>Dinner and girlfriend time overlap</strong><p>Requested girlfriend time is 9:00–9:30, exactly the dinner slot. The practical version moves girlfriend time to 7:10–7:40 while preserving dinner, phone-free time, and 10:00 PM sleep.</p></div></div><div class="conflict-item"><div class="conflict-icon">03</div><div><strong>Weekend 12 focused hours/day is infeasible</strong><p>After routines, meals, cooking, breaks, reflection, journaling, review, and sleep, the working templates target about 8 focused learning hours. The 12-hour target remains visible as an ambition, not a fake timetable.</p></div></div></div>`;
}

function timetableView() {
  const isWeekend = dateDay(state.selectedDate) === 0 || dateDay(state.selectedDate) === 6;
  const weekendTab = state.timetableTab || (isWeekend ? "weekend" : "weekday");
  const schedule = weekendTab === "weekday" ? weekdaySchedule(state.selectedDate) : weekendSchedule(dateDay(state.selectedDate) === 0 ? state.selectedDate : addDays(state.selectedDate, (6 - dateDay(state.selectedDate) + 7) % 7));
  const weekendLabel = weekendTab === "weekend" ? (dateDay(state.selectedDate) === 0 ? "Sunday" : "Saturday") : "Weekday";
  return `<div class="page-heading"><div><div class="eyebrow">30-Day Timetable</div><h1>Templates that show the trade-offs.</h1><p>Use the weekday template Monday–Friday and the weekend template Saturday–Sunday. Saturday and Sunday have different learning emphasis.</p></div><div class="heading-meta"><div class="big-number">${weekendTab === "weekday" ? "180" : "~8h"}</div><div class="meta-caption">${weekendTab === "weekday" ? "morning window (min)" : "focused learning / day"}</div></div></div>
    <div class="tab-row"><button class="tab ${weekendTab === "weekday" ? "active" : ""}" data-timetable="weekday">Template 1 · Weekday</button><button class="tab ${weekendTab === "weekend" ? "active" : ""}" data-timetable="weekend">Template 2 · Weekend</button></div>
    <section class="panel"><div class="panel-title"><div class="title-wrap"><h2>${weekendLabel} structure</h2><p>${weekendTab === "weekday" ? "Workout Monday–Wednesday · Recovery Thursday–Friday · Python/Mathematics alternate in the evening." : "Saturday is Python + Mathematics heavy. Sunday is balanced with greater AI/ML and Unreal emphasis."}</p></div><span class="pill ${weekendTab === "weekday" ? "pending" : "optional"}">${weekendTab === "weekday" ? "Mon–Fri" : "Sat–Sun"}</span></div><div class="schedule-table">${schedule.map((entry) => `<div class="schedule-line ${entry.optional ? "optional" : ""}"><div class="schedule-time">${entry.start}–${entry.end}</div><div class="schedule-marker"></div><div class="schedule-task">${esc(entry.task)}<span>${esc(entry.category)}${entry.note ? ` · ${esc(entry.note)}` : ""}</span></div><div class="schedule-type">${entry.optional ? "Optional" : entry.tracked ? "Tracked" : "Support"}</div></div>`).join("")}</div>${weekendTab === "weekday" ? `<div class="schedule-callout"><strong>Morning conflict adjustment:</strong> the requested blocks total 190 minutes. This working version uses 25-minute reading and 20-minute breakfast inside the fixed 4:30–7:30 window, while keeping every habit visible and tracked.</div>` : `<div class="schedule-callout"><strong>Weekend capacity check:</strong> the requested 12 focused hours/day does not fit once breaks and required life maintenance are included. This template protects roughly 8 focused hours and leaves the remaining time as recovery or optional gaming only after important tasks.</div>`}</section>`;
}

function trackerView() {
  const date = state.selectedDate;
  const metrics = dayMetrics(date);
  const categoryFilter = state.trackerCategory || "all";
  const statusFilter = state.trackerStatus || "all";
  const search = state.trackerSearch || "";
  const filtered = metrics.tasks.filter((task) => (categoryFilter === "all" || task.category === categoryFilter) && (statusFilter === "all" || task.status === statusFilter) && (!search || task.task.toLowerCase().includes(search.toLowerCase())));
  const categories = [...new Set(metrics.tasks.map((task) => task.category))].sort();
  return `<div class="tracker-head"><div><div class="eyebrow">Daily Task Tracker</div><h1>${esc(dateLabel(date))}</h1><p>${metrics.stats.total} tracked blocks · ${metrics.stats.done} done · ${metrics.stats.late} late · ${metrics.stats.missed} missed · ${metrics.stats.exception} exceptions</p></div><div class="btn-row"><span class="pill ${metrics.score === null ? "pending" : metrics.score >= 80 ? "done" : metrics.score >= 50 ? "late" : "missed"}">Score ${scoreLabel(metrics.score)}</span><button class="btn" data-action="close-day">Close day</button></div></div>
    <div class="toolbar"><div class="field"><label>Date</label><input type="date" id="trackerDate" value="${date}" /></div><div class="field"><label>Status</label><select id="trackerStatus"><option value="all">All statuses</option>${Object.entries(STATUS).map(([key, status]) => `<option value="${key}" ${statusFilter === key ? "selected" : ""}>${status.label}</option>`).join("")}</select></div><div class="field"><label>Category</label><select id="trackerCategory"><option value="all">All categories</option>${categories.map((category) => `<option value="${esc(category)}" ${categoryFilter === category ? "selected" : ""}>${esc(category)}</option>`).join("")}</select></div><div class="field" style="flex:1"><label>Find task</label><input type="search" id="trackerSearch" value="${esc(search)}" placeholder="Search task name" /></div><button class="btn primary" data-action="scroll-add-task">+ Add custom task</button></div>
    <section class="panel flat"><div class="table-wrap"><table><thead><tr><th>Time</th><th>Task</th><th>Category</th><th>Status</th><th>Score</th><th>Reason</th><th>Notes</th></tr></thead><tbody>${filtered.map((task) => `<tr><td>${esc(task.start)}<br />${esc(task.end)}</td><td><strong>${esc(task.task)}</strong></td><td>${esc(task.category)}</td><td><select data-task-status="${esc(task.id)}"><option value="pending" ${task.status === "pending" ? "selected" : ""}>Pending</option><option value="done" ${task.status === "done" ? "selected" : ""}>✅ Done</option><option value="late" ${task.status === "late" ? "selected" : ""}>⚠️ Done Late</option><option value="missed" ${task.status === "missed" ? "selected" : ""}>❌ Missed</option><option value="exception" ${task.status === "exception" ? "selected" : ""}>⚪ Exception</option></select></td><td class="score-cell">${task.status === "done" ? "100%" : task.status === "late" ? "50%" : task.status === "missed" ? "0%" : task.status === "exception" ? "—" : "…"}</td><td><input data-task-reason="${esc(task.id)}" value="${esc(task.reason)}" placeholder="Short reason" /></td><td><input data-task-notes="${esc(task.id)}" value="${esc(task.notes)}" placeholder="Context" /></td></tr>`).join("") || `<tr><td colspan="7"><div class="empty-state">No tasks match this filter.</div></td></tr>`}</tbody></table></div><div class="footer-note">Score formula: Done = 100%, Done Late = 50%, Missed = 0%, Exception = excluded. Pending is live work and is finalized by closing the day.</div></section>
    <section class="panel" id="addTaskPanel" style="margin-top:14px"><div class="panel-title"><div class="title-wrap"><h2>Add custom scheduled task</h2><p>Use for exam-dependent academic work, backlogs, assignments, or a legitimate one-off commitment.</p></div></div><form id="customTaskForm" class="form-grid"><div class="form-field"><label>Task</label><input name="task" required placeholder="e.g. Assignment submission" /></div><div class="form-field"><label>Category</label><select name="category">${CATEGORY_ORDER.map((category) => `<option>${category}</option>`).join("")}</select></div><div class="form-field"><label>Planned start</label><input name="start" type="time" required /></div><div class="form-field"><label>Planned end</label><input name="end" type="time" required /></div><div class="form-field full"><label>Notes</label><input name="notes" placeholder="What makes this task important today?" /></div><div class="form-actions full"><button class="btn primary" type="submit">Add to ${esc(shortDay(date))}</button></div></form></section>`;
}

function thirtyDayChart(type = "bar") {
  const dates = experimentDates();
  const width = 720; const height = 210; const pad = { left: 34, right: 10, top: 14, bottom: 25 };
  const plotW = width - pad.left - pad.right; const plotH = height - pad.top - pad.bottom;
  const scores = dates.map((date) => dayMetrics(date).score);
  const grid = [0, 25, 50, 75, 100].map((value) => { const y = pad.top + plotH - (value / 100) * plotH; return `<line class="chart-grid-line" x1="${pad.left}" x2="${width - pad.right}" y1="${y}" y2="${y}"></line><text class="chart-axis" x="2" y="${y + 3}">${value}</text>`; }).join("");
  const labels = dates.map((date, index) => index === 0 || index === 29 || index % 5 === 0 ? `<text class="chart-axis" x="${pad.left + (index / 29) * plotW}" y="${height - 5}" text-anchor="middle">${index + 1}</text>` : "").join("");
  if (type === "line") {
    const points = scores.map((score, index) => score === null ? null : `${pad.left + (index / 29) * plotW},${pad.top + plotH - (score / 100) * plotH}`).filter(Boolean).join(" ");
    const circles = scores.map((score, index) => score === null ? "" : `<circle class="chart-point" cx="${pad.left + (index / 29) * plotW}" cy="${pad.top + plotH - (score / 100) * plotH}" r="3"></circle>`).join("");
    return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="30 day discipline percentage line chart">${grid}${points ? `<polyline class="chart-line" points="${points}"></polyline>${circles}` : `<text class="chart-empty" x="50%" y="50%" text-anchor="middle">Log tasks to build the trend line</text>`}${labels}</svg>`;
  }
  const barW = Math.max(8, plotW / 30 - 5);
  const bars = scores.map((score, index) => { const x = pad.left + index * (plotW / 30) + 2; const value = score ?? 0; const h = (value / 100) * plotH; return `<rect class="chart-bar ${score === null ? "empty" : ""}" x="${x}" y="${pad.top + plotH - h}" width="${barW}" height="${score === null ? 4 : Math.max(h, 2)}" rx="3"><title>Day ${index + 1}: ${scoreLabel(score)}</title></rect>`; }).join("");
  return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="30 day discipline percentage bar chart">${grid}${bars}${labels}</svg>`;
}

function weekDates(anchor = state.selectedDate) {
  const day = dateDay(anchor);
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = addDays(anchor, mondayOffset);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

function weekView() {
  const dates = weekDates();
  const metrics = rangeMetrics(dates); const weekScore = averageDailyScore(dates); const streak = noMissStreak(); const weakest = weakestCategories(dates); const strong = strongestCategory(dates);
  const thirtyDates = experimentDates(); const thirtyMetrics = rangeMetrics(thirtyDates); const thirtyWeakest = weakestCategories(thirtyDates); const thirtyStrongest = strongestCategory(thirtyDates); const dayPerformance = dayOfWeekPerformance(thirtyDates); const bestDay = dayPerformance[0]; const worstDay = dayPerformance[dayPerformance.length - 1];
  const dayRows = dates.map((date) => { const score = dayMetrics(date).score; return `<div class="week-day-row"><div><span class="day-name">${shortDay(date)}</span><span class="day-date">${dateLabel(date, "short")}</span></div><div class="week-bar"><span style="width:${score || 0}%;background:${score === null ? "#2b3343" : score >= 80 ? "var(--accent)" : score >= 50 ? "var(--warning)" : "var(--danger)"}"></span></div><div class="week-day-score">${scoreLabel(score)}</div></div>`; }).join("");
  return `<div class="page-heading"><div><div class="eyebrow">Weekly view</div><h1>See the pattern, not just the day.</h1><p>Weekly score is the average of recorded daily scores. Empty days stay empty until you log them.</p></div><div class="heading-meta"><div class="big-number">${scoreLabel(weekScore)}</div><div class="meta-caption">weekly discipline</div></div></div>
    <div class="grid grid-4"><div class="panel metric"><div class="metric-label">Weekly score</div><div class="metric-value lime">${scoreLabel(weekScore)}</div><div class="metric-foot">${levelFor(weekScore)}</div></div><div class="panel metric"><div class="metric-label">Tasks done</div><div class="metric-value">${metrics.stats.done}</div><div class="metric-foot">${metrics.stats.late} late · ${metrics.stats.missed} missed</div></div><div class="panel metric"><div class="metric-label">Exceptions</div><div class="metric-value">${metrics.stats.exception}</div><div class="metric-foot">Excluded from scoring</div></div><div class="panel metric"><div class="metric-label">Current / best streak</div><div class="metric-value">${streak.current}<span class="subtle"> / ${streak.best}</span></div><div class="metric-foot">No-miss days</div></div></div>
    <div class="section-label">Week at a glance</div><div class="grid grid-2"><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Daily scores</h2><p>${dateLabel(dates[0], "short")}–${dateLabel(dates[6], "short")}</p></div></div>${dayRows}</section><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Weakest categories</h2><p>Low score first; missed and late break ties.</p></div></div>${weakest.length ? `<div class="category-list">${weakest.map((entry) => `<div class="category-item"><span class="category-name">${esc(entry.category)}</span><span class="category-track"><span style="width:${entry.score}%"></span></span><span class="category-score">${entry.score}%</span></div>`).join("")}</div>` : `<div class="empty-state">Resolve tasks this week to surface weak areas.</div>`}<div class="footer-note">Strongest category: ${strong ? `${esc(strong.category)} at ${strong.score}%` : "not enough data"}</div></section></div>
    <div class="section-label">30-day experiment summary</div><div class="grid grid-4"><div class="panel metric"><div class="metric-label">Overall score</div><div class="metric-value lime">${scoreLabel(thirtyMetrics.score)}</div><div class="metric-foot">${levelFor(thirtyMetrics.score)} · ${thirtyMetrics.stats.exception} exceptions</div></div><div class="panel metric"><div class="metric-label">Strongest area</div><div class="metric-value success" style="font-size:20px">${thirtyStrongest ? esc(thirtyStrongest.category) : "—"}</div><div class="metric-foot">${thirtyStrongest ? `${thirtyStrongest.score}%` : "not enough data"}</div></div><div class="panel metric"><div class="metric-label">Weakest area</div><div class="metric-value danger" style="font-size:20px">${thirtyWeakest[0] ? esc(thirtyWeakest[0].category) : "—"}</div><div class="metric-foot">${thirtyWeakest[0] ? `${thirtyWeakest[0].score}%` : "not enough data"}</div></div><div class="panel metric"><div class="metric-label">Best / worst day</div><div class="metric-value" style="font-size:20px">${bestDay ? `${esc(bestDay.day)} / ${esc(worstDay.day)}` : "—"}</div><div class="metric-foot">${bestDay ? `${bestDay.score}% / ${worstDay.score}%` : "day-of-week trend"}</div></div></div>
    <div class="section-label">30-day trend</div><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Discipline percentage by day</h2><p>Bars show the actual daily score, not a productivity estimate.</p></div><button class="btn ghost" data-view="overview">Back to today →</button></div><div class="chart-wrap">${thirtyDayChart("line")}</div><div class="trend-legend"><span><span class="legend-dot blue"></span>daily discipline score</span><span>— pending days are left blank</span></div></section>`;
}

function habitView() {
  const dates = experimentDates();
  const categories = categoryStats(dates);
  const strongest = strongestCategory(dates);
  const weakest = weakestCategories(dates);
  const missedTaskCounts = {};
  dates.flatMap((date) => allTasks(date)).forEach((task) => { if (task.status === "missed") missedTaskCounts[task.task] = (missedTaskCounts[task.task] || 0) + 1; });
  const mostMissed = Object.entries(missedTaskCounts).sort((a, b) => b[1] - a[1])[0];
  return `<div class="page-heading"><div><div class="eyebrow">Habit Tracker / Weak-area analysis</div><h1>Find the friction.</h1><p>Categories are ranked by resolved-task percentage. Exceptions and pending work do not distort the ranking.</p></div><div class="heading-meta"><div class="big-number">${weakest.length || 0}</div><div class="meta-caption">weak areas found</div></div></div>
    <div class="grid grid-3"><div class="panel metric"><div class="metric-label">Strongest category</div><div class="metric-value success">${strongest ? esc(strongest.category) : "—"}</div><div class="metric-foot">${strongest ? `${strongest.score}% across ${strongest.total} tasks` : "Resolve tasks to learn"}</div></div><div class="panel metric"><div class="metric-label">Most missed task</div><div class="metric-value danger" style="font-size:20px">${mostMissed ? esc(mostMissed[0]) : "—"}</div><div class="metric-foot">${mostMissed ? `${mostMissed[1]} missed` : "No misses yet"}</div></div><div class="panel metric"><div class="metric-label">Social-media control</div><div class="metric-value">${dates.filter((date) => (state.socialMinutes[date] ?? 0) <= 30).length}<span class="subtle">/${dates.length}</span></div><div class="metric-foot">days within 30-minute limit</div></div></div>
    <div class="section-label">30-day category performance</div><section class="panel"><div class="category-list">${categories.length ? categories.map((entry) => `<div class="category-item"><span class="category-name">${esc(entry.category)} <span class="subtle">${entry.missed} missed · ${entry.late} late</span></span><span class="category-track"><span style="width:${entry.score}%;background:${entry.score >= 80 ? "var(--success)" : entry.score >= 50 ? "var(--warning)" : "var(--danger)"}"></span></span><span class="category-score">${entry.score}%</span></div>`).join("") : `<div class="empty-state">No resolved task data yet.</div>`}</div></section>
    <div class="section-label">Consistency grid</div><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Day-by-day experiment log</h2><p>Green = no missed task · amber = late but no miss · red = at least one miss.</p></div></div><div class="habit-grid">${dates.map((date) => { const metrics = dayMetrics(date); const cls = metrics.stats.missed ? "bad" : metrics.stats.late ? "warn" : metrics.score !== null ? "good" : "empty"; return `<button class="habit-day" data-date-jump="${date}" title="Open ${esc(dateLabel(date))}"><div class="weekday">${shortDay(date)}</div><div class="date-num">${dateObj(date).getDate()}</div><div class="habit-dot ${cls}"></div><div class="habit-score">${scoreLabel(metrics.score)}</div></button>`; }).join("")}</div></section>`;
}

function learningView() {
  const subjects = ["Python", "Mathematics", "AI/ML", "Unreal Engine", "College Academics"];
  const totals = Object.fromEntries(subjects.map((subject) => [subject, { planned: 0, actual: 0, sessions: 0 }]));
  state.learning.forEach((session) => { if (totals[session.subject]) { totals[session.subject].planned += Number(session.planned || 0); totals[session.subject].actual += Number(session.actual || 0); totals[session.subject].sessions += 1; } });
  const maxHours = Math.max(...subjects.map((subject) => totals[subject].planned), 1);
  return `<div class="page-heading"><div><div class="eyebrow">Learning Tracker</div><h1>Track focus, not fantasy.</h1><p>Normal weekdays alternate Python and Mathematics in the evening; weekends protect the full learning stack without pretending 12 focused hours fit.</p></div><div class="heading-meta"><div class="big-number">${formatHours(state.learning.reduce((sum, session) => sum + Number(session.actual || 0), 0))}</div><div class="meta-caption">actual logged focus</div></div></div>
    <div class="grid grid-3">${subjects.map((subject) => `<div class="panel subject-card"><div class="subject-name">${esc(subject)}</div><div class="subject-hours">${formatHours(totals[subject].actual)}</div><div class="subject-foot">${totals[subject].sessions} sessions · planned ${formatHours(totals[subject].planned)}</div><div class="bar-line"><span style="width:${Math.min((totals[subject].planned / maxHours) * 100, 100)}%"></span></div></div>`).join("")}</div>
    <div class="target-note"><strong>Capacity note:</strong> the original weekend target was Python 4h + Mathematics 3h + AI/ML 3h + Unreal 2h = 12 focused hours/day. The templates target about 8 focused hours after meals, breaks, cooking, reflection, journaling, girlfriend time, and sleep. The target stays visible here as an ambition, while the timetable stays executable.</div>
    <div class="section-label">Log a learning session</div><section class="panel"><form id="learningForm" class="form-grid"><div class="form-field"><label>Subject</label><select name="subject">${subjects.map((subject) => `<option>${esc(subject)}</option>`).join("")}</select></div><div class="form-field"><label>Topic</label><input name="topic" required placeholder="e.g. Functions / Pandas / Neural nets" /></div><div class="form-field"><label>Date</label><input name="date" type="date" value="${state.selectedDate}" required /></div><div class="form-field"><label>Status</label><select name="status"><option>Planned</option><option>In progress</option><option>Completed</option><option>Skipped</option></select></div><div class="form-field"><label>Planned duration (minutes)</label><input name="planned" type="number" min="0" value="50" required /></div><div class="form-field"><label>Actual duration (minutes)</label><input name="actual" type="number" min="0" value="0" required /></div><div class="form-field full"><label>Notes / progress</label><textarea name="notes" placeholder="What moved forward? What is next?"></textarea></div><div class="form-actions full"><button class="btn primary" type="submit">Log session</button></div></form></section>
    <div class="section-label">Recent sessions</div><section class="panel"><div class="saved-list">${state.learning.length ? [...state.learning].reverse().slice(0, 12).map((session) => `<div class="saved-item"><div class="saved-item-head"><div><h3>${esc(session.subject)} · ${esc(session.topic)}</h3><div class="small muted">${esc(session.date)} · ${esc(session.status)} · ${formatHours(Number(session.actual || 0))} actual / ${formatHours(Number(session.planned || 0))} planned</div></div><span class="pill ${session.status === "Completed" ? "done" : session.status === "Skipped" ? "missed" : "pending"}">${esc(session.status)}</span></div>${session.notes ? `<p>${esc(session.notes)}</p>` : ""}</div>`).join("") : `<div class="empty-state">No learning sessions logged yet.</div>`}</div></section>`;
}

function reflectionView() {
  const current = state.reflections.find((entry) => entry.date === state.selectedDate) || {};
  return `<div class="page-heading"><div><div class="eyebrow">Daily Reflection</div><h1>Turn misses into adjustments.</h1><p>Reflection explains the score. It does not erase it.</p></div><div class="heading-meta"><div class="big-number">15m</div><div class="meta-caption">phone-free nightly block</div></div></div><div class="grid grid-2"><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>${current.date ? "Update" : "Write"} ${dateLabel(state.selectedDate, "short")} reflection</h2><p>Use the four questions from the timetable.</p></div></div><form id="reflectionForm" class="form-grid"><div class="form-field full"><label>Date</label><input name="date" type="date" value="${state.selectedDate}" required /></div><div class="form-field full"><label>What did I accomplish?</label><textarea name="accomplishments" required>${esc(current.accomplishments || "")}</textarea></div><div class="form-field full"><label>What did I miss?</label><textarea name="missedTasks">${esc(current.missedTasks || "")}</textarea></div><div class="form-field full"><label>Why did I miss it?</label><textarea name="reasons">${esc(current.reasons || "")}</textarea></div><div class="form-field full"><label>What will I improve tomorrow?</label><textarea name="improvement" required>${esc(current.improvement || "")}</textarea></div><div class="form-field full"><label>Optional notes</label><textarea name="notes">${esc(current.notes || "")}</textarea></div><div class="form-actions full"><button class="btn primary" type="submit">Save reflection</button></div></form></section><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Past reflections</h2><p>Patterns become visible when reasons are specific.</p></div></div><div class="saved-list">${state.reflections.length ? [...state.reflections].reverse().slice(0, 10).map((entry) => `<button class="saved-item" data-reflection-date="${entry.date}" style="text-align:left"><div class="saved-item-head"><h3>${esc(entry.date)}</h3><span class="subtle">open →</span></div><p>${esc(entry.improvement || entry.accomplishments || "No summary")}</p></button>`).join("") : `<div class="empty-state">No reflections saved yet.</div>`}</div></section></div>`;
}

function journalView() {
  const current = state.journal.find((entry) => entry.date === state.selectedDate) || {};
  return `<div class="page-heading"><div><div class="eyebrow">Journal</div><h1>Keep the human context.</h1><p>The journal is separate from discipline scoring. Thoughts and gratitude are data about your life, not a productivity metric.</p></div><div class="heading-meta"><div class="big-number">15m</div><div class="meta-caption">nightly journal block</div></div></div><div class="grid grid-2"><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>${current.date ? "Update" : "Write"} ${dateLabel(state.selectedDate, "short")} journal</h2><p>Capture the day without turning it into a KPI.</p></div></div><form id="journalForm" class="form-grid"><div class="form-field full"><label>Date</label><input name="date" type="date" value="${state.selectedDate}" required /></div><div class="form-field full"><label>Thoughts</label><textarea name="thoughts">${esc(current.thoughts || "")}</textarea></div><div class="form-field full"><label>What happened today?</label><textarea name="events">${esc(current.events || "")}</textarea></div><div class="form-field full"><label>Gratitude</label><textarea name="gratitude">${esc(current.gratitude || "")}</textarea></div><div class="form-field full"><label>Goals</label><textarea name="goals">${esc(current.goals || "")}</textarea></div><div class="form-field full"><label>Progress</label><textarea name="progress">${esc(current.progress || "")}</textarea></div><div class="form-actions full"><button class="btn primary" type="submit">Save journal entry</button></div></form></section><section class="panel"><div class="panel-title"><div class="title-wrap"><h2>Recent journal</h2><p>Separate from the score.</p></div></div><div class="saved-list">${state.journal.length ? [...state.journal].reverse().slice(0, 10).map((entry) => `<button class="saved-item" data-journal-date="${entry.date}" style="text-align:left"><div class="saved-item-head"><h3>${esc(entry.date)}</h3><span class="subtle">open →</span></div><p>${esc(entry.thoughts || entry.events || "No summary")}</p></button>`).join("") : `<div class="empty-state">No journal entries saved yet.</div>`}</div></section></div>`;
}

function reviewView() {
  const dates = weekDates(); const metrics = rangeMetrics(dates); const weekScore = averageDailyScore(dates); const current = state.reviews.find((entry) => entry.weekStart === dates[0]) || {};
  const missed = metrics.tasks.filter((task) => task.status === "missed").map((task) => task.task);
  const late = metrics.tasks.filter((task) => task.status === "late").map((task) => task.task);
  return `<div class="page-heading"><div><div class="eyebrow">Weekly Review</div><h1>Make next week more executable.</h1><p>Every Sunday night: review the facts, identify patterns, then adjust priorities for exams and workload.</p></div><div class="heading-meta"><div class="big-number">30m</div><div class="meta-caption">Sunday review block</div></div></div><div class="grid grid-4"><div class="panel metric"><div class="metric-label">Week score</div><div class="metric-value lime">${scoreLabel(weekScore)}</div><div class="metric-foot">${dateLabel(dates[0], "short")}–${dateLabel(dates[6], "short")}</div></div><div class="panel metric"><div class="metric-label">Missed</div><div class="metric-value danger">${metrics.stats.missed}</div><div class="metric-foot">${[...new Set(missed)].slice(0, 2).map(esc).join(" · ") || "none recorded"}</div></div><div class="panel metric"><div class="metric-label">Late</div><div class="metric-value warning">${metrics.stats.late}</div><div class="metric-foot">Half-credit events</div></div><div class="panel metric"><div class="metric-label">Exceptions</div><div class="metric-value">${metrics.stats.exception}</div><div class="metric-foot">Excluded, with context</div></div></div><div class="section-label">Review week</div><section class="panel"><form id="reviewForm" class="form-grid"><input type="hidden" name="weekStart" value="${dates[0]}" /><div class="form-field full"><label>What worked?</label><textarea name="worked" required>${esc(current.worked || "")}</textarea></div><div class="form-field full"><label>What patterns did I notice?</label><textarea name="patterns">${esc(current.patterns || "")}</textarea></div><div class="form-field"><label>Missed tasks</label><textarea name="missed">${esc(current.missed || missed.join("\n"))}</textarea></div><div class="form-field"><label>Late tasks</label><textarea name="late">${esc(current.late || late.join("\n"))}</textarea></div><div class="form-field"><label>Weakest area / why?</label><textarea name="weakest">${esc(current.weakest || (weakestCategories(dates)[0]?.category || ""))}</textarea></div><div class="form-field"><label>Next week adjustment</label><textarea name="adjustment" required>${esc(current.adjustment || "")}</textarea></div><div class="form-field full"><label>Exam / workload context</label><textarea name="examContext" placeholder="Add backlog count, exam dates, labs, assignments, or other constraints.">${esc(current.examContext || "")}</textarea></div><div class="form-actions full"><button class="btn primary" type="submit">Save weekly review</button></div></form></section><div class="footer-note">The next review should respond to exam proximity: normal periods stay balanced; approaching exams can temporarily allocate 80–90% of available study time to academics.</div>`;
}

function render() {
  ensureDate(state.selectedDate);
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === state.currentView));
  document.getElementById("selectedDate").value = state.selectedDate;
  document.getElementById("experimentStart").value = state.startDate;
  document.getElementById("headerDateLabel").textContent = dateLabel(state.selectedDate, "short");
  document.getElementById("sidebarDayLabel").textContent = `Day ${Math.max(1, dayIndex(state.selectedDate))} of 30`;
  const view = state.currentView;
  document.getElementById("appView").innerHTML = view === "overview" ? overviewView() : view === "week" ? weekView() : view === "timetable" ? timetableView() : view === "tracker" ? trackerView() : view === "learning" ? learningView() : view === "habit" ? habitView() : view === "reflections" ? reflectionView() : view === "journal" ? journalView() : reviewView();
  attachEvents();
}

function showToast(message) {
  const toast = document.getElementById("toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timeout); showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

function navigate(view) { state.currentView = view; saveState(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); }

function attachEvents() {
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
  document.querySelectorAll("[data-timetable]").forEach((button) => button.addEventListener("click", () => { state.timetableTab = button.dataset.timetable; saveState(); render(); }));
  document.querySelectorAll("[data-status]").forEach((button) => button.addEventListener("click", () => setTaskStatus(state.selectedDate, button.dataset.taskId, button.dataset.status)));
  document.querySelectorAll("[data-date-jump]").forEach((button) => button.addEventListener("click", () => { state.selectedDate = button.dataset.dateJump; state.currentView = "overview"; saveState(); render(); }));
  document.querySelectorAll("[data-reflection-date]").forEach((button) => button.addEventListener("click", () => { state.selectedDate = button.dataset.reflectionDate; saveState(); render(); }));
  document.querySelectorAll("[data-journal-date]").forEach((button) => button.addEventListener("click", () => { state.selectedDate = button.dataset.journalDate; saveState(); render(); }));
  document.querySelectorAll("[data-task-status]").forEach((select) => select.addEventListener("change", () => { setTaskStatus(state.selectedDate, select.dataset.taskStatus, select.value); }));
  document.querySelectorAll("[data-task-reason], [data-task-notes]").forEach((input) => input.addEventListener("change", () => { const task = getTask(state.selectedDate, input.dataset.taskReason || input.dataset.taskNotes); if (task) { if (input.dataset.taskReason) task.reason = input.value; else task.notes = input.value; saveState(); showToast("Task context saved"); } }));
  document.querySelectorAll("[data-priority]").forEach((input) => input.addEventListener("change", () => { if (!state.priorities[state.selectedDate]) state.priorities[state.selectedDate] = ["", "", ""]; state.priorities[state.selectedDate][Number(input.dataset.priority)] = input.value; saveState(); showToast("Top 3 saved"); }));
  const social = document.getElementById("socialMinutes"); if (social) social.addEventListener("change", () => { state.socialMinutes[state.selectedDate] = Math.max(0, Number(social.value || 0)); saveState(); render(); showToast("Social-media usage saved"); });
  const trackerDate = document.getElementById("trackerDate"); if (trackerDate) trackerDate.addEventListener("change", () => { state.selectedDate = trackerDate.value; saveState(); render(); });
  const trackerStatus = document.getElementById("trackerStatus"); if (trackerStatus) trackerStatus.addEventListener("change", () => { state.trackerStatus = trackerStatus.value; saveState(); render(); });
  const trackerCategory = document.getElementById("trackerCategory"); if (trackerCategory) trackerCategory.addEventListener("change", () => { state.trackerCategory = trackerCategory.value; saveState(); render(); });
  const trackerSearch = document.getElementById("trackerSearch"); if (trackerSearch) trackerSearch.addEventListener("input", () => { state.trackerSearch = trackerSearch.value; render(); const input = document.getElementById("trackerSearch"); if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); } });
  const customForm = document.getElementById("customTaskForm"); if (customForm) customForm.addEventListener("submit", addCustomTask);
  const learningForm = document.getElementById("learningForm"); if (learningForm) learningForm.addEventListener("submit", saveLearning);
  const reflectionForm = document.getElementById("reflectionForm"); if (reflectionForm) reflectionForm.addEventListener("submit", saveReflection);
  const journalForm = document.getElementById("journalForm"); if (journalForm) journalForm.addEventListener("submit", saveJournal);
  const reviewForm = document.getElementById("reviewForm"); if (reviewForm) reviewForm.addEventListener("submit", saveReview);
  document.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", () => { if (button.dataset.action === "close-day") closeDay(); if (button.dataset.action === "scroll-add-task") document.getElementById("addTaskPanel")?.scrollIntoView({ behavior: "smooth" }); }));
}

function closeDay() {
  const pending = allTasks(state.selectedDate).filter((task) => task.status === "pending");
  if (!pending.length) { showToast("Day already fully resolved"); return; }
  if (!window.confirm(`Mark ${pending.length} pending task${pending.length === 1 ? "" : "s"} as Missed? This is the honest day-close action.`)) return;
  pending.forEach((task) => { task.status = "missed"; if (!task.reason) task.reason = "Not resolved before day close"; });
  saveState(); render(); showToast(`${pending.length} pending task${pending.length === 1 ? "" : "s"} marked missed`);
}

function addCustomTask(event) {
  event.preventDefault(); const form = new FormData(event.currentTarget); const id = `custom-${Date.now()}`; const task = { id, date: state.selectedDate, start: form.get("start"), end: form.get("end"), category: form.get("category"), task: form.get("task"), tracked: true, optional: false, note: "Custom task", status: "pending", reason: "", notes: form.get("notes") || "" };
  if (!state.customTasks[state.selectedDate]) state.customTasks[state.selectedDate] = []; state.customTasks[state.selectedDate].push(task); saveState(); event.currentTarget.reset(); render(); showToast("Custom task added");
}

function upsertByDate(collection, entry, key = "date") { const index = collection.findIndex((item) => item[key] === entry[key]); if (index === -1) collection.push(entry); else collection[index] = entry; }

function saveLearning(event) { event.preventDefault(); const form = new FormData(event.currentTarget); state.learning.push({ subject: form.get("subject"), topic: form.get("topic"), date: form.get("date"), status: form.get("status"), planned: Number(form.get("planned") || 0), actual: Number(form.get("actual") || 0), notes: form.get("notes") || "" }); saveState(); render(); showToast("Learning session logged"); }
function saveReflection(event) { event.preventDefault(); const form = new FormData(event.currentTarget); upsertByDate(state.reflections, { date: form.get("date"), accomplishments: form.get("accomplishments"), missedTasks: form.get("missedTasks"), reasons: form.get("reasons"), improvement: form.get("improvement"), notes: form.get("notes") }, "date"); state.selectedDate = form.get("date"); saveState(); render(); showToast("Reflection saved"); }
function saveJournal(event) { event.preventDefault(); const form = new FormData(event.currentTarget); upsertByDate(state.journal, { date: form.get("date"), thoughts: form.get("thoughts"), events: form.get("events"), gratitude: form.get("gratitude"), goals: form.get("goals"), progress: form.get("progress") }, "date"); state.selectedDate = form.get("date"); saveState(); render(); showToast("Journal saved"); }
function saveReview(event) { event.preventDefault(); const form = new FormData(event.currentTarget); upsertByDate(state.reviews, { weekStart: form.get("weekStart"), worked: form.get("worked"), patterns: form.get("patterns"), missed: form.get("missed"), late: form.get("late"), weakest: form.get("weakest"), adjustment: form.get("adjustment"), examContext: form.get("examContext") }, "weekStart"); saveState(); render(); showToast("Weekly review saved"); }

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("selectedDate").addEventListener("change", (event) => { state.selectedDate = event.target.value; saveState(); render(); });
  document.getElementById("experimentStart").addEventListener("change", (event) => { state.startDate = event.target.value; saveState(); render(); showToast("Experiment start updated"); });
  document.getElementById("exportBtn").addEventListener("click", () => { const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "discipline30-export.json"; link.click(); URL.revokeObjectURL(link.href); showToast("Data export downloaded"); });
  document.getElementById("resetBtn").addEventListener("click", () => { if (window.confirm("Reset all local experiment data? This cannot be undone.")) { localStorage.removeItem(STORAGE_KEY); state = { ...initialState, startDate: today, selectedDate: today }; render(); showToast("Experiment reset"); } });
  render();
});
