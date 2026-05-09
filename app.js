const activePlanStorageKey = "studyflow-active-plan";
const profilesStorageKey = "studyflow-profiles";
const timerStorageKey = "studyflow-timer";

const form = document.querySelector("#planner-form");
const subjectsList = document.querySelector("#subjects-list");
const milestonesList = document.querySelector("#milestones-list");
const subjectTemplate = document.querySelector("#subject-template");
const milestoneTemplate = document.querySelector("#milestone-template");
const addSubjectButton = document.querySelector("#add-subject");
const addMilestoneButton = document.querySelector("#add-milestone");
const resetButton = document.querySelector("#reset-form");
const savePlanButton = document.querySelector("#save-plan");
const exportPlanButton = document.querySelector("#export-plan");
const exportCsvButton = document.querySelector("#export-csv");
const emailPlanButton = document.querySelector("#email-plan");
const enableRemindersButton = document.querySelector("#enable-reminders");
const reschedulePlanButton = document.querySelector("#reschedule-plan");
const exportReportButton = document.querySelector("#export-report");
const printPlanButton = document.querySelector("#print-plan");
const demoButton = document.querySelector("#load-demo");
const saveProfileButton = document.querySelector("#save-profile");
const loadProfileButton = document.querySelector("#load-profile");
const deleteProfileButton = document.querySelector("#delete-profile");
const generateQuizButton = document.querySelector("#generate-quiz");
const startTimerButton = document.querySelector("#start-timer");
const pauseTimerButton = document.querySelector("#pause-timer");
const resetTimerButton = document.querySelector("#reset-timer");
const profileSelect = document.querySelector("#profile-select");
const scheduleList = document.querySelector("#schedule-list");
const calendarGrid = document.querySelector("#calendar-grid");
const analyticsGrid = document.querySelector("#analytics-grid");
const quizList = document.querySelector("#quiz-list");
const insightText = document.querySelector("#insight-text");
const daysLeftEl = document.querySelector("#days-left");
const plannedSessionsEl = document.querySelector("#planned-sessions");
const topPriorityEl = document.querySelector("#top-priority");
const completedSessionsEl = document.querySelector("#completed-sessions");
const currentStreakEl = document.querySelector("#current-streak");
const completionRateEl = document.querySelector("#completion-rate");
const nextMilestoneEl = document.querySelector("#next-milestone");
const dailyTargetStatusEl = document.querySelector("#daily-target-status");
const progressFillEl = document.querySelector("#progress-fill");
const progressLabelEl = document.querySelector("#progress-label");
const timerDisplayEl = document.querySelector("#timer-display");
const timerStatusEl = document.querySelector("#timer-status");
const viewButtons = [...document.querySelectorAll("[data-view]")];
const viewPanels = [...document.querySelectorAll(".view-panel")];

let currentPlan = null;
let currentProfileName = "";
let timerState = {
  totalSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  running: false,
  intervalId: null
};

const studyModePresets = {
  custom: { weekdayHours: 3, weekendHours: 5, sessionLength: 50, dailyTarget: 3 },
  "board-exams": { weekdayHours: 3, weekendHours: 6, sessionLength: 50, dailyTarget: 4 },
  jee: { weekdayHours: 4, weekendHours: 7, sessionLength: 60, dailyTarget: 5 },
  neet: { weekdayHours: 4, weekendHours: 6, sessionLength: 55, dailyTarget: 5 },
  upsc: { weekdayHours: 4, weekendHours: 6, sessionLength: 60, dailyTarget: 4 },
  language: { weekdayHours: 2, weekendHours: 4, sessionLength: 40, dailyTarget: 3 },
  semester: { weekdayHours: 3, weekendHours: 5, sessionLength: 50, dailyTarget: 4 }
};

function formatDateInput(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function differenceInDays(start, end) {
  const msPerDay = 1000 * 60 * 60 * 24;
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.floor((endUtc - startUtc) / msPerDay);
}

function formatLongDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error("Unable to parse saved data", error);
    return fallback;
  }
}

function getStoredProfiles() {
  return safeJsonParse(window.localStorage.getItem(profilesStorageKey), {});
}

function setStoredProfiles(profiles) {
  window.localStorage.setItem(profilesStorageKey, JSON.stringify(profiles));
}

function refreshProfileOptions(selectedName = "") {
  const profiles = getStoredProfiles();
  const names = Object.keys(profiles).sort((a, b) => a.localeCompare(b));

  profileSelect.innerHTML = `
    <option value="">Saved profiles</option>
    ${names.map((name) => `<option value="${name}">${name}</option>`).join("")}
  `;

  if (selectedName && profiles[selectedName]) {
    profileSelect.value = selectedName;
  }
}

function addSubjectRow(data = {}) {
  const fragment = subjectTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".subject-card");

  card.querySelector('[name="subjectName"]').value = data.subjectName || "";
  card.querySelector('[name="confidence"]').value = String(data.confidence || 3);
  card.querySelector('[name="priority"]').value = String(data.priority || 3);
  card.querySelector('[name="difficulty"]').value = String(data.difficulty || 3);
  card.querySelector('[name="topicsRemaining"]').value = String(data.topicsRemaining || 6);
  card.querySelector('[name="resources"]').value = data.resources || "";
  card.querySelector('[name="topicList"]').value = data.topicList || "";
  card.querySelector('[name="notes"]').value = data.notes || "";

  card.querySelector(".remove-subject").addEventListener("click", () => {
    card.remove();
  });

  subjectsList.appendChild(fragment);
}

function addMilestoneRow(data = {}) {
  const fragment = milestoneTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".milestone-card");

  card.querySelector('[name="milestoneTitle"]').value = data.title || "";
  card.querySelector('[name="milestoneDate"]').value = data.date || "";

  card.querySelector(".remove-milestone").addEventListener("click", () => {
    card.remove();
  });

  milestonesList.appendChild(fragment);
}

function populateDefaultDates() {
  const today = new Date();
  document.querySelector("#start-date").value = formatDateInput(today);
  document.querySelector("#exam-date").value = formatDateInput(addDays(today, 21));
}

function resetSummary() {
  currentPlan = null;
  currentProfileName = "";
  daysLeftEl.textContent = "0";
  plannedSessionsEl.textContent = "0";
  topPriorityEl.textContent = "-";
  completedSessionsEl.textContent = "0";
  currentStreakEl.textContent = "0 days";
  completionRateEl.textContent = "0%";
  nextMilestoneEl.textContent = "-";
  dailyTargetStatusEl.textContent = "0/0";
  progressFillEl.style.width = "0%";
  progressLabelEl.textContent = "0% complete";
  insightText.textContent = "Fill in the form to generate a personalized study roadmap.";

  const emptyMarkup = `
    <article class="empty-state">
      <h3>No plan yet</h3>
      <p>Your generated schedule will appear here with daily sessions, review blocks, and recovery days.</p>
    </article>
  `;

  scheduleList.innerHTML = emptyMarkup;
  calendarGrid.innerHTML = `
    <article class="empty-state">
      <h3>No calendar yet</h3>
      <p>Generate a plan to see a month-style overview of study load and milestones.</p>
    </article>
  `;
  analyticsGrid.innerHTML = `
    <article class="empty-state">
      <h3>No analytics yet</h3>
      <p>Generate a plan to view subject distribution, milestone health, and workload signals.</p>
    </article>
  `;
  quizList.innerHTML = `
    <article class="empty-state">
      <h3>No prompts yet</h3>
      <p>Create a plan first, then generate quick recall prompts from your topics.</p>
    </article>
  `;
}

function loadDemoData() {
  form.reset();
  subjectsList.innerHTML = "";
  milestonesList.innerHTML = "";
  populateDefaultDates();

  document.querySelector("#student-name").value = "Aisha";
  document.querySelector("#student-email").value = "aisha@example.com";
  document.querySelector("#goal-title").value = "JEE final sprint";
  document.querySelector("#study-mode").value = "jee";
  document.querySelector("#weekday-hours").value = "4";
  document.querySelector("#weekend-hours").value = "7";
  document.querySelector("#session-length").value = "60";
  document.querySelector("#rest-day").value = "5";
  document.querySelector("#reminder-time").value = "18:00";
  document.querySelector("#daily-target").value = "5";

  [
    {
      subjectName: "Mathematics",
      confidence: 2,
      priority: 4,
      difficulty: 4,
      topicsRemaining: 9,
      resources: "Past paper set, formula notebook",
      topicList: "Algebra, Calculus, Coordinate Geometry",
      notes: "Push timed practice after each revision block."
    },
    {
      subjectName: "Physics",
      confidence: 3,
      priority: 4,
      difficulty: 3,
      topicsRemaining: 7,
      resources: "Problem workbook, derivation sheet",
      topicList: "Mechanics, Electricity, Modern Physics",
      notes: "Mix numericals with concept recall."
    },
    {
      subjectName: "Chemistry",
      confidence: 2,
      priority: 3,
      difficulty: 3,
      topicsRemaining: 8,
      resources: "Reaction maps, NCERT highlights",
      topicList: "Organic, Physical, Inorganic",
      notes: "Use rapid reaction-chain review every third session."
    }
  ].forEach(addSubjectRow);

  [
    { title: "Finish algebra and mechanics", date: formatDateInput(addDays(new Date(), 7)) },
    { title: "Complete first full mock test", date: formatDateInput(addDays(new Date(), 14)) }
  ].forEach(addMilestoneRow);
}

function collectSubjects() {
  const cards = [...subjectsList.querySelectorAll(".subject-card")];

  return cards.map((card) => ({
    subjectName: card.querySelector('[name="subjectName"]').value.trim(),
    confidence: Number(card.querySelector('[name="confidence"]').value),
    priority: Number(card.querySelector('[name="priority"]').value),
    difficulty: Number(card.querySelector('[name="difficulty"]').value),
    topicsRemaining: Number(card.querySelector('[name="topicsRemaining"]').value),
    resources: card.querySelector('[name="resources"]').value.trim(),
    topicList: card.querySelector('[name="topicList"]').value.trim(),
    notes: card.querySelector('[name="notes"]').value.trim()
  })).filter((subject) => subject.subjectName);
}

function collectMilestones() {
  const cards = [...milestonesList.querySelectorAll(".milestone-card")];

  return cards.map((card) => ({
    title: card.querySelector('[name="milestoneTitle"]').value.trim(),
    date: card.querySelector('[name="milestoneDate"]').value
  })).filter((milestone) => milestone.title && milestone.date);
}

function buildTopicQueue(subject) {
  const explicitTopics = subject.topicList
    .split(",")
    .map((topic) => topic.trim())
    .filter(Boolean);

  if (explicitTopics.length) {
    return explicitTopics;
  }

  return Array.from({ length: Math.max(1, subject.topicsRemaining) }, (_, index) => `${subject.subjectName} Topic ${index + 1}`);
}

function buildPlan(data) {
  const startDate = new Date(data.startDate);
  const examDate = new Date(data.examDate);
  const sessionLength = Number(data.sessionLength);
  const restDay = Number(data.restDay);
  const weekdayHours = Number(data.weekdayHours);
  const weekendHours = Number(data.weekendHours);

  const daysUntilExam = differenceInDays(startDate, examDate);
  if (daysUntilExam < 1) {
    throw new Error("Exam date must be after the start date.");
  }

  const subjectPool = data.subjects.map((subject) => ({
    ...subject,
    topicQueue: buildTopicQueue(subject),
    weight: subject.priority * 2 + (6 - subject.confidence) + subject.difficulty * 2 + Math.ceil(subject.topicsRemaining / 2),
    touched: 0
  }));

  const totalWeight = subjectPool.reduce((sum, subject) => sum + subject.weight, 0);
  const schedule = [];
  let totalSessions = 0;
  let taskCounter = 0;

  for (let dayIndex = 0; dayIndex < daysUntilExam; dayIndex += 1) {
    const currentDate = addDays(startDate, dayIndex);
    const isRestDay = currentDate.getDay() === restDay;
    const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;
    const availableHours = isWeekend ? weekendHours : weekdayHours;
    const sessionCount = isRestDay ? 0 : Math.max(1, Math.floor((availableHours * 60) / sessionLength));
    const tasks = [];

    if (!isRestDay) {
      for (let slot = 0; slot < sessionCount; slot += 1) {
        subjectPool.sort((a, b) => {
          const aNeed = a.weight - a.touched * 0.75 + a.topicQueue.length * 0.2;
          const bNeed = b.weight - b.touched * 0.75 + b.topicQueue.length * 0.2;
          return bNeed - aNeed;
        });

        const nextSubject = subjectPool[0];
        nextSubject.touched += 1;

        const nextTopic = nextSubject.topicQueue.shift() || `Mixed review for ${nextSubject.subjectName}`;
        const shouldReview = nextSubject.touched % 3 === 0;

        tasks.push({
          id: `task-${taskCounter}`,
          subject: nextSubject.subjectName,
          topic: shouldReview
            ? `Review and active recall for ${nextSubject.subjectName}`
            : `Deep work on ${nextTopic}`,
          sourceTopic: nextTopic,
          note: shouldReview
            ? "Use flashcards, blurting, one timed self-test, and error correction."
            : nextSubject.notes || "Finish one focused concept block and close with a recap.",
          duration: sessionLength,
          completed: false,
          difficulty: nextSubject.difficulty,
          resources: nextSubject.resources
        });

        taskCounter += 1;
      }
    }

    totalSessions += tasks.length;
    schedule.push({
      date: currentDate.toDateString(),
      isoDate: formatDateInput(currentDate),
      isRestDay,
      availableHours: isRestDay ? 0 : availableHours,
      tasks
    });
  }

  const topPriority = [...subjectPool].sort((a, b) => b.weight - a.weight)[0];
  const milestones = data.milestones
    .map((milestone) => ({
      ...milestone,
      achieved: false
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return {
    ...data,
    daysUntilExam,
    totalSessions,
    topPriority: topPriority ? topPriority.subjectName : "-",
    schedule,
    milestones,
    reminderEnabled: false,
    remindersLastTriggeredOn: "",
    quizPrompts: []
  };
}

function calculateProgress(plan) {
  const tasks = plan.schedule.flatMap((day) => day.tasks);
  const completed = tasks.filter((task) => task.completed).length;
  const total = tasks.length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

function calculateStreak(plan) {
  let streak = 0;
  for (let index = plan.schedule.length - 1; index >= 0; index -= 1) {
    const day = plan.schedule[index];
    if (day.isRestDay || !day.tasks.length) {
      continue;
    }
    const completedToday = day.tasks.filter((task) => task.completed).length;
    if (completedToday === 0) {
      break;
    }
    streak += 1;
  }
  return streak;
}

function findNextMilestone(plan) {
  const today = new Date();
  return plan.milestones.find((milestone) => new Date(milestone.date) >= today && !milestone.achieved) || null;
}

function buildSubjectAnalytics(plan) {
  return plan.subjects.map((subject) => {
    const tasks = plan.schedule.flatMap((day) => day.tasks).filter((task) => task.subject === subject.subjectName);
    const completed = tasks.filter((task) => task.completed).length;
    return {
      name: subject.subjectName,
      completed,
      total: tasks.length,
      difficulty: subject.difficulty,
      resources: subject.resources
    };
  });
}

function updateMilestoneHealth(plan) {
  const completedTasks = plan.schedule.flatMap((day) => day.tasks).filter((task) => task.completed).length;
  plan.milestones = plan.milestones.map((milestone, index) => {
    const threshold = Math.round(((index + 1) / Math.max(1, plan.milestones.length)) * plan.totalSessions * 0.6);
    return {
      ...milestone,
      achieved: milestone.achieved || completedTasks >= threshold
    };
  });
}

function renderSummary(plan) {
  updateMilestoneHealth(plan);
  const progress = calculateProgress(plan);
  const streak = calculateStreak(plan);
  const nextMilestone = findNextMilestone(plan);
  const today = plan.schedule.find((day) => day.isoDate === formatDateInput(new Date()));
  const todaysCompleted = today ? today.tasks.filter((task) => task.completed).length : 0;

  daysLeftEl.textContent = String(plan.daysUntilExam);
  plannedSessionsEl.textContent = String(plan.totalSessions);
  topPriorityEl.textContent = plan.topPriority;
  completedSessionsEl.textContent = `${progress.completed}/${progress.total}`;
  currentStreakEl.textContent = `${streak} days`;
  completionRateEl.textContent = `${progress.percent}%`;
  nextMilestoneEl.textContent = nextMilestone ? `${nextMilestone.title} - ${formatLongDate(nextMilestone.date)}` : "All checkpoints covered";
  dailyTargetStatusEl.textContent = `${todaysCompleted}/${plan.dailyTarget}`;
  progressFillEl.style.width = `${progress.percent}%`;
  progressLabelEl.textContent = `${progress.percent}% complete`;

  const highLoadSubjects = plan.subjects
    .filter((subject) => subject.difficulty >= 3 || subject.priority >= 4)
    .map((subject) => subject.subjectName);

  if (progress.percent >= 80) {
    insightText.textContent = `${plan.studentName || "This student"} is in the finish zone. Shift more energy into mocks, error review, and milestone completion.`;
    return;
  }

  if (highLoadSubjects.length) {
    insightText.textContent = `${plan.studentName || "This student"} should protect extra energy for ${highLoadSubjects.join(", ")}. Difficulty-aware scheduling is already weighting those subjects more heavily.`;
    return;
  }

  insightText.textContent = `${plan.studentName || "This student"} has a balanced setup. Keep momentum with daily targets, revision prompts, and milestone check-ins.`;
}

function renderSchedule(plan) {
  if (!plan.schedule.length) {
    scheduleList.innerHTML = `
      <article class="empty-state">
        <h3>No schedule available</h3>
        <p>Adjust the form values and try again.</p>
      </article>
    `;
    return;
  }

  scheduleList.innerHTML = plan.schedule.map((day) => {
    if (day.isRestDay) {
      return `
        <article class="day-card">
          <div class="day-header">
            <div>
              <h3>${day.date}</h3>
              <p>Recovery day</p>
            </div>
            <span class="day-badge">Rest</span>
          </div>
          <p>Use this lighter day for reflection, tidying notes, and mental reset.</p>
        </article>
      `;
    }

    const completedToday = day.tasks.filter((task) => task.completed).length;
    const taskMarkup = day.tasks.map((task) => `
      <li class="task-item ${task.completed ? "task-item-complete" : ""}">
        <label class="task-toggle">
          <input type="checkbox" data-task-id="${task.id}" ${task.completed ? "checked" : ""}>
          <span>
            <span class="task-topic">${task.subject} - ${task.duration} min</span>
            <span>${task.topic}</span>
            <span class="task-note">${task.note}</span>
            ${task.resources ? `<span class="task-resource">Resources: ${task.resources}</span>` : ""}
          </span>
        </label>
      </li>
    `).join("");

    return `
      <article class="day-card">
        <div class="day-header">
          <div>
            <h3>${day.date}</h3>
            <p>${day.availableHours} study hours available</p>
          </div>
          <span class="day-badge">${completedToday}/${day.tasks.length} done</span>
        </div>
        <ul class="task-list">${taskMarkup}</ul>
      </article>
    `;
  }).join("");
}

function renderCalendar(plan) {
  const cells = plan.schedule.map((day) => {
    const milestoneMarkup = plan.milestones
      .filter((milestone) => milestone.date === day.isoDate)
      .map((milestone) => `<span class="calendar-milestone">${milestone.title}</span>`)
      .join("");

    const completedCount = day.tasks.filter((task) => task.completed).length;

    return `
      <article class="calendar-card ${day.isRestDay ? "calendar-rest" : ""}">
        <div class="calendar-top">
          <strong>${formatLongDate(day.isoDate)}</strong>
          <span>${day.isRestDay ? "Rest" : `${completedCount}/${day.tasks.length}`}</span>
        </div>
        <p>${day.isRestDay ? "Recovery day" : `${day.tasks.length} sessions planned`}</p>
        ${milestoneMarkup || ""}
      </article>
    `;
  }).join("");

  calendarGrid.innerHTML = cells;
}

function renderAnalytics(plan) {
  const subjectAnalytics = buildSubjectAnalytics(plan);
  const milestoneMarkup = plan.milestones.length
    ? plan.milestones.map((milestone) => `
        <li>
          <strong>${milestone.title}</strong>
          <span>${formatLongDate(milestone.date)} - ${milestone.achieved ? "On track" : "Upcoming"}</span>
        </li>
      `).join("")
    : "<li><strong>No milestones yet</strong><span>Add checkpoints in the setup panel.</span></li>";

  const subjectMarkup = subjectAnalytics.map((subject) => `
    <article class="analytics-card">
      <h3>${subject.name}</h3>
      <p>${subject.completed}/${subject.total} sessions completed</p>
      <p>Difficulty: ${subject.difficulty}/4</p>
      <p>${subject.resources || "No resources added yet"}</p>
    </article>
  `).join("");

  analyticsGrid.innerHTML = `
    <article class="subpanel analytics-panel">
      <p class="eyebrow">Subject Distribution</p>
      <div class="analytics-card-grid">${subjectMarkup}</div>
    </article>
    <article class="subpanel analytics-panel">
      <p class="eyebrow">Milestone Health</p>
      <ul class="milestone-report">${milestoneMarkup}</ul>
    </article>
  `;
}

function renderQuizPrompts(plan) {
  if (!plan.quizPrompts.length) {
    quizList.innerHTML = `
      <article class="empty-state">
        <h3>No prompts yet</h3>
        <p>Create a plan first, then generate quick recall prompts from your topics.</p>
      </article>
    `;
    return;
  }

  quizList.innerHTML = plan.quizPrompts.map((prompt) => `
    <article class="quiz-card">
      <strong>${prompt.subject}</strong>
      <p>${prompt.prompt}</p>
    </article>
  `).join("");
}

function generateQuizPrompts(plan) {
  const prompts = plan.subjects.flatMap((subject) => {
    const topics = buildTopicQueue(subject).slice(0, 3);
    return topics.map((topic) => ({
      subject: subject.subjectName,
      prompt: `Without looking at your notes, explain ${topic} in your own words and solve one representative problem.`
    }));
  });

  plan.quizPrompts = prompts;
  renderQuizPrompts(plan);
  persistActivePlan();
}

function formatEmailBody(plan) {
  const reminderLine = plan.reminderTime ? `Reminder time: ${plan.reminderTime}` : "Reminder time: Not set";
  const milestoneLines = plan.milestones.length
    ? plan.milestones.map((milestone) => `- ${milestone.title} (${milestone.date})`).join("\n")
    : "- No milestones added";

  const summaryLines = [
    `Student: ${plan.studentName || "Student"}`,
    `Goal: ${plan.goalTitle || "Study plan"}`,
    `Mode: ${plan.studyMode}`,
    `Start date: ${plan.startDate}`,
    `Exam date: ${plan.examDate}`,
    `Days left: ${plan.daysUntilExam}`,
    `Top priority: ${plan.topPriority}`,
    reminderLine,
    "",
    "Milestones:",
    milestoneLines,
    "",
    "Daily schedule:"
  ];

  const dayLines = plan.schedule.flatMap((day) => {
    if (day.isRestDay) {
      return [`${day.date} - Rest day`];
    }

    return [
      `${day.date} - ${day.tasks.length} sessions`,
      ...day.tasks.map((task) => `  - ${task.subject}: ${task.topic} (${task.duration} min)`)
    ];
  });

  return [...summaryLines, ...dayLines].join("\n");
}

function openEmailDraft(plan) {
  if (!plan.studentEmail) {
    throw new Error("Add an email address before sending the study plan.");
  }

  const subject = encodeURIComponent(`${plan.goalTitle || "Study plan"} for ${plan.studentName || "student"}`);
  const body = encodeURIComponent(formatEmailBody(plan));
  window.location.href = `mailto:${encodeURIComponent(plan.studentEmail)}?subject=${subject}&body=${body}`;
}

function exportPlan(plan) {
  const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(plan.studentName || "studyflow-plan") || "studyflow-plan"}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function exportPlanCsv(plan) {
  const rows = [["Date", "Subject", "Topic", "DurationMinutes", "Completed", "Resources", "Notes"]];

  plan.schedule.forEach((day) => {
    if (day.isRestDay) {
      rows.push([day.date, "Rest day", "Recovery", "0", "No", "", "Intentional recovery and light review only"]);
      return;
    }

    day.tasks.forEach((task) => {
      rows.push([
        day.date,
        task.subject,
        task.topic,
        String(task.duration),
        task.completed ? "Yes" : "No",
        task.resources || "",
        task.note
      ]);
    });
  });

  const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(plan.studentName || "studyflow-plan") || "studyflow-plan"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function exportTutorReport(plan) {
  const progress = calculateProgress(plan);
  const streak = calculateStreak(plan);
  const subjectSummary = buildSubjectAnalytics(plan)
    .map((subject) => `${subject.name}: ${subject.completed}/${subject.total} sessions completed`)
    .join("\n");

  const report = [
    `Tutor Report for ${plan.studentName || "Student"}`,
    `Goal: ${plan.goalTitle || "Study plan"}`,
    `Exam date: ${plan.examDate}`,
    `Completion rate: ${progress.percent}%`,
    `Current streak: ${streak} days`,
    `Next milestone: ${findNextMilestone(plan)?.title || "All milestones covered"}`,
    "",
    "Subject summary:",
    subjectSummary || "No subjects found",
    "",
    "Milestones:",
    ...plan.milestones.map((milestone) => `- ${milestone.title} (${milestone.date}) - ${milestone.achieved ? "On track" : "Upcoming"}`)
  ].join("\n");

  const blob = new Blob([report], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(plan.studentName || "studyflow-report") || "studyflow-report"}-report.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function applyPreset(mode) {
  const preset = studyModePresets[mode];
  if (!preset) {
    return;
  }

  document.querySelector("#weekday-hours").value = String(preset.weekdayHours);
  document.querySelector("#weekend-hours").value = String(preset.weekendHours);
  document.querySelector("#session-length").value = String(preset.sessionLength);
  document.querySelector("#daily-target").value = String(preset.dailyTarget);
}

function collectFormData() {
  const formData = new FormData(form);
  const subjects = collectSubjects();
  const milestones = collectMilestones();

  if (!subjects.length) {
    throw new Error("Add at least one subject.");
  }

  return {
    studentName: String(formData.get("studentName") || "").trim(),
    studentEmail: String(formData.get("studentEmail") || "").trim(),
    goalTitle: String(formData.get("goalTitle") || "").trim(),
    studyMode: String(formData.get("studyMode") || "custom"),
    startDate: String(formData.get("startDate")),
    examDate: String(formData.get("examDate")),
    weekdayHours: Number(formData.get("weekdayHours")),
    weekendHours: Number(formData.get("weekendHours")),
    sessionLength: Number(formData.get("sessionLength")),
    restDay: Number(formData.get("restDay")),
    reminderTime: String(formData.get("reminderTime") || ""),
    dailyTarget: Number(formData.get("dailyTarget") || 3),
    subjects,
    milestones
  };
}

function fillFormFromPlan(plan) {
  form.reset();
  subjectsList.innerHTML = "";
  milestonesList.innerHTML = "";

  document.querySelector("#student-name").value = plan.studentName || "";
  document.querySelector("#student-email").value = plan.studentEmail || "";
  document.querySelector("#goal-title").value = plan.goalTitle || "";
  document.querySelector("#study-mode").value = plan.studyMode || "custom";
  document.querySelector("#start-date").value = plan.startDate || "";
  document.querySelector("#exam-date").value = plan.examDate || "";
  document.querySelector("#weekday-hours").value = String(plan.weekdayHours || 3);
  document.querySelector("#weekend-hours").value = String(plan.weekendHours || 5);
  document.querySelector("#session-length").value = String(plan.sessionLength || 50);
  document.querySelector("#rest-day").value = String(plan.restDay || 0);
  document.querySelector("#reminder-time").value = plan.reminderTime || "18:00";
  document.querySelector("#daily-target").value = String(plan.dailyTarget || 3);

  (plan.subjects || []).forEach(addSubjectRow);
  (plan.milestones || []).forEach(addMilestoneRow);
}

function normalizePlan(plan) {
  return {
    studyMode: "custom",
    dailyTarget: 3,
    milestones: [],
    reminderEnabled: false,
    remindersLastTriggeredOn: "",
    quizPrompts: [],
    ...plan
  };
}

function persistActivePlan() {
  if (currentPlan) {
    window.localStorage.setItem(activePlanStorageKey, JSON.stringify(currentPlan));
  }
}

function setCurrentPlan(plan, options = {}) {
  currentPlan = normalizePlan(plan);

  if (options.profileName !== undefined) {
    currentProfileName = options.profileName;
  }

  renderSummary(currentPlan);
  renderSchedule(currentPlan);
  renderCalendar(currentPlan);
  renderAnalytics(currentPlan);
  renderQuizPrompts(currentPlan);
  persistActivePlan();
  refreshProfileOptions(currentProfileName);
}

function restoreSavedPlan() {
  const saved = safeJsonParse(window.localStorage.getItem(activePlanStorageKey), null);
  if (!saved) {
    return;
  }

  fillFormFromPlan(saved);
  setCurrentPlan(saved);
}

function saveProfile() {
  const plan = currentPlan || buildPlan(collectFormData());
  const profileName = plan.studentName || window.prompt("Enter a profile name");

  if (!profileName) {
    insightText.textContent = "Add a student name before saving a profile.";
    return;
  }

  const profiles = getStoredProfiles();
  profiles[profileName] = plan;
  setStoredProfiles(profiles);
  currentProfileName = profileName;
  setCurrentPlan(plan, { profileName });
  insightText.textContent = `Saved profile for ${profileName}.`;
}

function loadProfile() {
  const profileName = profileSelect.value;
  const profiles = getStoredProfiles();
  const plan = profiles[profileName];

  if (!profileName || !plan) {
    insightText.textContent = "Choose a saved profile to load.";
    return;
  }

  fillFormFromPlan(plan);
  setCurrentPlan(plan, { profileName });
  insightText.textContent = `Loaded profile for ${profileName}.`;
}

function deleteProfile() {
  const profileName = profileSelect.value || currentProfileName;
  const profiles = getStoredProfiles();

  if (!profileName || !profiles[profileName]) {
    insightText.textContent = "Choose a saved profile to delete.";
    return;
  }

  delete profiles[profileName];
  setStoredProfiles(profiles);
  if (currentProfileName === profileName) {
    currentProfileName = "";
  }
  refreshProfileOptions();
  insightText.textContent = `Deleted profile for ${profileName}.`;
}

function updateTaskCompletion(taskId, completed) {
  if (!currentPlan) {
    return;
  }

  currentPlan.schedule.forEach((day) => {
    day.tasks.forEach((task) => {
      if (task.id === taskId) {
        task.completed = completed;
      }
    });
  });

  if (currentProfileName) {
    const profiles = getStoredProfiles();
    profiles[currentProfileName] = currentPlan;
    setStoredProfiles(profiles);
  }

  setCurrentPlan(currentPlan, { profileName: currentProfileName });
}

function smartReschedule() {
  if (!currentPlan) {
    insightText.textContent = "Generate a plan before rescheduling.";
    return;
  }

  const overflowTasks = [];
  currentPlan.schedule.forEach((day) => {
    if (day.isRestDay) {
      return;
    }
    day.tasks = day.tasks.filter((task) => {
      if (!task.completed && new Date(day.isoDate) < new Date()) {
        overflowTasks.push({
          ...task,
          note: `${task.note} Rescheduled after a missed session.`
        });
        return false;
      }
      return true;
    });
  });

  currentPlan.schedule.forEach((day) => {
    if (!overflowTasks.length || day.isRestDay || new Date(day.isoDate) < new Date()) {
      return;
    }

    const maxExtraTasks = 1;
    while (overflowTasks.length && day.tasks.filter((task) => !task.completed).length < maxExtraTasks + Math.ceil(day.availableHours * 60 / currentPlan.sessionLength)) {
      day.tasks.push(overflowTasks.shift());
    }
  });

  currentPlan.totalSessions = currentPlan.schedule.reduce((sum, day) => sum + day.tasks.length, 0);
  setCurrentPlan(currentPlan, { profileName: currentProfileName });
  insightText.textContent = overflowTasks.length
    ? "Rescheduling moved some missed tasks forward, but a few still need manual attention."
    : "Smart rescheduling redistributed missed sessions into future study days.";
}

function enableReminders() {
  if (!("Notification" in window)) {
    insightText.textContent = "Browser notifications are not supported here.";
    return;
  }

  Notification.requestPermission().then((permission) => {
    if (permission !== "granted") {
      insightText.textContent = "Notification permission was not granted.";
      return;
    }

    if (!currentPlan) {
      insightText.textContent = "Generate a plan first, then enable reminders.";
      return;
    }

    currentPlan.reminderEnabled = true;
    persistActivePlan();
    checkReminderNow();
    insightText.textContent = "Browser reminders enabled. StudyFlow will notify when the reminder time matches.";
  });
}

function checkReminderNow() {
  if (!currentPlan || !currentPlan.reminderEnabled || !currentPlan.reminderTime || Notification.permission !== "granted") {
    return;
  }

  const now = new Date();
  const currentClock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const todayKey = formatDateInput(now);
  if (currentClock !== currentPlan.reminderTime || currentPlan.remindersLastTriggeredOn === todayKey) {
    return;
  }

  const today = currentPlan.schedule.find((day) => day.isoDate === todayKey);
  const remaining = today ? today.tasks.filter((task) => !task.completed).length : 0;
  new Notification("StudyFlow Reminder", {
    body: remaining
      ? `You have ${remaining} study sessions left today.`
      : "Time for your planned revision check-in."
  });

  currentPlan.remindersLastTriggeredOn = todayKey;
  persistActivePlan();
}

function switchView(viewName) {
  viewButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  viewPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${viewName}-view`);
  });
}

function saveTimerState() {
  const serializable = {
    totalSeconds: timerState.totalSeconds,
    remainingSeconds: timerState.remainingSeconds,
    running: false
  };
  window.localStorage.setItem(timerStorageKey, JSON.stringify(serializable));
}

function renderTimer() {
  const minutes = Math.floor(timerState.remainingSeconds / 60);
  const seconds = timerState.remainingSeconds % 60;
  timerDisplayEl.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function stopTimerInterval() {
  if (timerState.intervalId) {
    window.clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
}

function startTimer() {
  stopTimerInterval();
  timerState.running = true;
  timerStatusEl.textContent = "Focus session running.";

  timerState.intervalId = window.setInterval(() => {
    timerState.remainingSeconds -= 1;
    if (timerState.remainingSeconds <= 0) {
      timerState.remainingSeconds = 0;
      renderTimer();
      stopTimerInterval();
      timerState.running = false;
      timerStatusEl.textContent = "Session complete. Take a short break.";
      saveTimerState();
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("StudyFlow Timer", {
          body: "Your focus session is complete."
        });
      }
      return;
    }

    renderTimer();
    saveTimerState();
  }, 1000);

  saveTimerState();
}

function pauseTimer() {
  stopTimerInterval();
  timerState.running = false;
  timerStatusEl.textContent = "Timer paused.";
  saveTimerState();
}

function resetTimer() {
  stopTimerInterval();
  const sessionLength = Number(document.querySelector("#session-length").value || 50);
  timerState = {
    totalSeconds: sessionLength * 60,
    remainingSeconds: sessionLength * 60,
    running: false,
    intervalId: null
  };
  renderTimer();
  timerStatusEl.textContent = "Ready for a focus session.";
  saveTimerState();
}

function restoreTimer() {
  const saved = safeJsonParse(window.localStorage.getItem(timerStorageKey), null);
  if (saved) {
    timerState.totalSeconds = saved.totalSeconds || 25 * 60;
    timerState.remainingSeconds = saved.remainingSeconds || timerState.totalSeconds;
  } else {
    const sessionLength = Number(document.querySelector("#session-length").value || 50);
    timerState.totalSeconds = sessionLength * 60;
    timerState.remainingSeconds = sessionLength * 60;
  }
  renderTimer();
}

document.querySelector("#study-mode").addEventListener("change", (event) => {
  applyPreset(event.target.value);
  resetTimer();
});

document.querySelectorAll("[data-scroll-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(button.dataset.scrollTarget);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  try {
    const data = collectFormData();
    const plan = buildPlan(data);
    setCurrentPlan(plan, { profileName: currentProfileName });
    resetTimer();
  } catch (error) {
    insightText.textContent = error.message;
  }
});

scheduleList.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") {
    return;
  }
  updateTaskCompletion(target.dataset.taskId, target.checked);
});

viewButtons.forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.view));
});

addSubjectButton.addEventListener("click", () => addSubjectRow());
addMilestoneButton.addEventListener("click", () => addMilestoneRow());

resetButton.addEventListener("click", () => {
  form.reset();
  subjectsList.innerHTML = "";
  milestonesList.innerHTML = "";
  populateDefaultDates();
  addSubjectRow();
  addMilestoneRow();
  window.localStorage.removeItem(activePlanStorageKey);
  resetSummary();
  refreshProfileOptions();
  resetTimer();
});

savePlanButton.addEventListener("click", () => {
  try {
    const plan = currentPlan || buildPlan(collectFormData());
    setCurrentPlan(plan, { profileName: currentProfileName });
    insightText.textContent = "Plan saved in this browser. You can reopen the page and continue from here.";
  } catch (error) {
    insightText.textContent = error.message;
  }
});

exportPlanButton.addEventListener("click", () => {
  try {
    exportPlan(currentPlan || buildPlan(collectFormData()));
  } catch (error) {
    insightText.textContent = error.message;
  }
});

exportCsvButton.addEventListener("click", () => {
  try {
    exportPlanCsv(currentPlan || buildPlan(collectFormData()));
  } catch (error) {
    insightText.textContent = error.message;
  }
});

emailPlanButton.addEventListener("click", () => {
  try {
    openEmailDraft(currentPlan || buildPlan(collectFormData()));
    insightText.textContent = "Your mail app should open with the study plan draft and reminder details.";
  } catch (error) {
    insightText.textContent = error.message;
  }
});

enableRemindersButton.addEventListener("click", enableReminders);
reschedulePlanButton.addEventListener("click", smartReschedule);
exportReportButton.addEventListener("click", () => {
  try {
    exportTutorReport(currentPlan || buildPlan(collectFormData()));
    insightText.textContent = "Tutor report exported as a text file.";
  } catch (error) {
    insightText.textContent = error.message;
  }
});

printPlanButton.addEventListener("click", () => window.print());
demoButton.addEventListener("click", () => {
  loadDemoData();
  resetTimer();
});

saveProfileButton.addEventListener("click", () => {
  try {
    saveProfile();
  } catch (error) {
    insightText.textContent = error.message;
  }
});
loadProfileButton.addEventListener("click", loadProfile);
deleteProfileButton.addEventListener("click", deleteProfile);
generateQuizButton.addEventListener("click", () => {
  if (!currentPlan) {
    insightText.textContent = "Generate a plan before creating revision prompts.";
    return;
  }
  generateQuizPrompts(currentPlan);
  insightText.textContent = "Revision prompts generated from the subject topic lists.";
});

startTimerButton.addEventListener("click", startTimer);
pauseTimerButton.addEventListener("click", pauseTimer);
resetTimerButton.addEventListener("click", resetTimer);

populateDefaultDates();
addSubjectRow();
addMilestoneRow();
resetSummary();
refreshProfileOptions();
restoreSavedPlan();
restoreTimer();
switchView("schedule");
window.setInterval(checkReminderNow, 60000);
