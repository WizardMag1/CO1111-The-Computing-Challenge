let session = "";
let latestPosition = null;
let lastLocationSent = 0;
let currentRequiresLocation = false;
let locationTimer = null;
let watchId = null;
let selectedHuntId = "";
let currentHuntName = "";
let availableHunts = [];

const startButton = document.getElementById("startButton");
const nameInput = document.getElementById("nameInput");
const game = document.getElementById("game");
const questionElement = document.getElementById("question");
const answerForm = document.getElementById("answerForm");
const answerInput = document.getElementById("answer");
const message = document.getElementById("message");
const score = document.getElementById("score");
const startScreen = document.getElementById("start_screen");
const huntSelect = document.getElementById("huntSelect");
const skipButton = document.getElementById("skipButton");
const huntTitle = document.getElementById("huntTitle");
const questionProgress = document.getElementById("questionProgress");
const choices = document.getElementById("choices");
const answerSubmit = answerForm.querySelector('button[type="submit"]');
const leaderboard = document.getElementById("leaderboard");
const qrSection = document.getElementById("qr_section");
const qrPreview = document.getElementById("qrPreview");
const qrResult = document.getElementById("qrResult");
const startQrBtn = document.getElementById("startQrBtn");
const stopQrBtn = document.getElementById("stopQrBtn");
let qrScanner = null;

document
  .getElementById("startForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    await startGame();
  });

skipButton.addEventListener("click", async () => {
  await skipQuestion(session);
});

answerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const answer = answerInput.value.trim();
  if (!answer) return;

  await sendAnswer(session, answer);
  answerInput.value = "";
});

huntSelect.addEventListener("change", () => {
  selectedHuntId = huntSelect.value;
});

async function startGame() {
  if (!selectedHuntId) {
    message.textContent = "Please choose a hunt first";
    return;
  }

  try {
    const playerNameInput = document.getElementById("nameInput").value.trim();
    message.textContent = "Starting game...";
    startButton.disabled = true;

    const params = new URLSearchParams({
      player: playerNameInput || "Anonymous" + Math.floor(Math.random() * 1000),
      app: "Code Cyprus Treasure Hunt",
      "treasure-hunt-id": selectedHuntId,
    });

    const res = await fetch(`https://codecyprus.org/th/api/start?${params}`);

    const startData = await res.json();
    if (startData.status === "OK") {
      session = startData.session;
      localStorage.setItem("session", session);
      currentHuntName = huntSelect.options[huntSelect.selectedIndex].textContent.trim();
      localStorage.setItem("huntName", currentHuntName);
      startLocationTracking();
      clearInterval(locationTimer);
      locationTimer = setInterval(() => sendLocation(session), 120000);
      startScreen.hidden = true;
      message.textContent = "";

      await getQuestion(session);
    } else {
      message.textContent =
        startData.errorMessages?.[0] || "Failed to start game";
      startButton.disabled = false;
    }
  } catch (error) {
    message.textContent =
      error.message || "An error occurred while starting the game";
    startButton.disabled = false;
  }
}

// The server reports a finished, completed or timed-out session as an error text
function isSessionOver(errorText) {
  return /finished|completed|run out of time|no more/i.test(errorText || "");
}

async function getQuestion(session) {
  const params = new URLSearchParams({ session });

  const response = await fetch(
    `https://codecyprus.org/th/api/question?${params}`,
  );

  const data = await response.json();
  if (data.status !== "OK") {
    const errorText = data.errorMessages?.[0] || "Something went wrong";
    if (isSessionOver(errorText)) {
      await showFinalScore(session);
      return;
    }
    message.textContent = errorText;
    return;
  }
  if (data.completed) {
    await showFinalScore(session);
    return;
  }
  renderAnswerControls(data.questionType);
  currentRequiresLocation = data.requiresLocation;
  showQuestionInfo(data);
  questionElement.innerHTML = data.questionText;
  // to make all links in the question open in a new tab and be safe
  questionElement.querySelectorAll("a").forEach((a) => {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  });
  game.hidden = false;
  if (!answerInput.hidden) {
    answerInput.focus();
  }
  skipButton.hidden = !data.canBeSkipped;
}

// Hunt name and question number
function showQuestionInfo(data) {
  huntTitle.textContent = currentHuntName;
  questionProgress.textContent = formatQuestionProgress(
    data.currentQuestionIndex,
    data.numOfQuestions,
  );

}

async function getQuizes() {
  const res = await fetch("https://codecyprus.org/th/api/list");
  const { treasureHunts } = await res.json();

  for (const hunt of treasureHunts) {
    // skip hunts that have not started yet or have already ended
    if (!isActive(hunt)) continue;

    const opt = document.createElement("option");
    opt.value = hunt.uuid;
    opt.textContent = hunt.name;
    huntSelect.appendChild(opt);
  }
}

async function sendAnswer(session, answer) {
  if (currentRequiresLocation) {
    const sent = await sendLocation(session, true);
    if (!sent) {
      message.textContent = "Location is required to answer this question.";
      return;
    }
  }
  const params = new URLSearchParams({
    session,
    answer,
  });

  const response = await fetch(
    `https://codecyprus.org/th/api/answer?${params}`,
  );

  const data = await response.json();

  if (data.status !== "OK") {
    const errorText = data.errorMessages?.[0] || "Something went wrong";
    if (isSessionOver(errorText)) {
      await showFinalScore(session);
      return;
    }
    message.textContent = errorText;
    return;
  }
  if (data.correct) {
    message.textContent = "";
    if (data.completed) {
      await showFinalScore(session);
      return;
    }
    await getQuestion(session);
  } else {
    message.textContent = data.message || "Incorrect answer. Try again!";
  }

  // The score changes after a correct AND after a wrong answer
  await updateScore(session);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

async function fetchLeaderboard(session) {
  const url =
    "https://codecyprus.org/th/api/leaderboard?session=" +
    session +
    "&sorted&limit=100";

  const response = await fetch(url);
  const data = await response.json();

  return data;
}

function buildLeaderboardHeader(totalPlayers) {
  const header = createElement("div", "leaderboard_header");

  const titleBox = createElement("div");
  const title = createElement("h2", "leaderboard_title", "Leaderboard");
  const subtitle = createElement(
    "p",
    "leaderboard_subtitle",
    "Top " + totalPlayers + " players",
  );
  titleBox.appendChild(title);
  titleBox.appendChild(subtitle);

  const scoreBox = createElement("div", "final_score_badge");
  const scoreLabel = createElement(
    "span",
    "final_score_label",
    "Your final score",
  );
  const scoreValue = createElement(
    "span",
    "final_score_value",
    score.textContent,
  );
  scoreBox.appendChild(scoreLabel);
  scoreBox.appendChild(scoreValue);

  header.appendChild(titleBox);
  header.appendChild(scoreBox);

  return header;
}

function buildTableHead() {
  const thead = document.createElement("thead");
  const row = document.createElement("tr");

  row.appendChild(createElement("th", "", "Rank"));
  row.appendChild(createElement("th", "", "Player"));
  row.appendChild(createElement("th", "num", "Score"));
  row.appendChild(createElement("th", "num", "Date"));

  thead.appendChild(row);
  return thead;
}

function formatDate(completionTime) {
  if (!completionTime) {
    return "N/A";
  }

  return new Date(completionTime).toLocaleDateString();
}

function buildPlayerRow(player, rank, myName) {
  const row = document.createElement("tr");
  const playerName = cleanName(String(player.player)) || "Unknown Player";

  if (rank <= 3) {
    row.classList.add("rank_" + rank);
  }

  if (playerName.toLowerCase() === myName) {
    row.classList.add("is_current_player");
  }

  const rankCell = createElement("td", "rank_cell", rank);
  const nameCell = createElement("td", "", playerName);

  const scoreCell = createElement("td", "num");
  const scorePill = createElement("span", "score_pill", player.score);
  scoreCell.appendChild(scorePill);

  const dateCell = createElement(
    "td",
    "num date_cell",
    formatDate(player.completionTime),
  );

  row.appendChild(rankCell);
  row.appendChild(nameCell);
  row.appendChild(scoreCell);
  row.appendChild(dateCell);

  return row;
}

function buildLeaderboardTable(players, page) {
  const wrapper = createElement("div", "leaderboard_table_wrap");
  const table = createElement("table", "leaderboard_table");
  const tbody = document.createElement("tbody");
  const myName = nameInput.value.trim().toLowerCase();
  const pageItems = getPageItems(players, page, LEADERBOARD_PAGE_SIZE);
  const firstRank = (page - 1) * LEADERBOARD_PAGE_SIZE + 1;

  for (let i = 0; i < pageItems.length; i++) {
    const row = buildPlayerRow(pageItems[i], firstRank + i, myName);
    tbody.appendChild(row);
  }

  table.appendChild(buildTableHead());
  table.appendChild(tbody);
  wrapper.appendChild(table);

  return wrapper;
}

// Table with page buttons, it redraws itself when a page button is pressed
function buildLeaderboardSection(players) {
  const section = createElement("div", "leaderboard_section");

  function showPage(page) {
    section.innerHTML = "";
    section.appendChild(buildLeaderboardTable(players, page));
    section.appendChild(
      buildPagination(players.length, LEADERBOARD_PAGE_SIZE, page, showPage),
    );
  }

  showPage(1);
  return section;
}

// Buttons to share the final score
function buildShareBlock() {
  const box = createElement("div", "share_box");
  box.appendChild(createElement("h3", "share_title", "Share your result"));

  const selected = huntSelect.options[huntSelect.selectedIndex];
  const huntName = currentHuntName || (selected ? selected.textContent : "");
  const text = buildShareText(score.textContent, huntName);
  const siteUrl = new URL("index.html", window.location.href).href;
  const links = buildShareLinks(text, siteUrl);

  const buttons = createElement("div", "share_buttons");
  const networks = [
    ["X", links.x],
    ["Telegram", links.telegram],
    ["Facebook", links.facebook],
    ["WhatsApp", links.whatsapp],
  ];

  for (const [label, href] of networks) {
    const link = createElement("a", "btn_secondary share_link", label);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    buttons.appendChild(link);
  }

  if (navigator.clipboard) {
    const copyButton = createElement("button", "btn_secondary share_link", "Copy");
    copyButton.type = "button";
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text + " " + siteUrl);
        copyButton.textContent = "Copied!";
      } catch (error) {
        copyButton.textContent = "Could not copy";
      }
    });
    buttons.appendChild(copyButton);
  }

  box.appendChild(buttons);
  return box;
}

function buildPlayAgainButton() {
  const button = createElement(
    "button",
    "btn_primary btn_block",
    "Play Another Hunt",
  );
  button.type = "button";

  button.addEventListener("click", function () {
    leaderboard.hidden = true;
    startScreen.hidden = false;
  });

  return button;
}

async function showFinalScore(session) {
  stopQrScanner();
  stopLocationTracking();
  localStorage.removeItem("session");

  // show a loader while the leaderboard is being fetched
  message.textContent = "";
  game.hidden = true;
  leaderboard.innerHTML = "";
  leaderboard.appendChild(createLoader("Loading leaderboard..."));
  leaderboard.hidden = false;

  const data = await fetchLeaderboard(session);

  if (data.status !== "OK") {
    leaderboard.innerHTML = "";
    leaderboard.appendChild(buildPlayAgainButton());
    message.textContent = "Could not fetch leaderboard";
    startButton.disabled = false;
    return;
  }

  const players = data.leaderboard || [];
  await updateScore(session);

  leaderboard.innerHTML = "";
  leaderboard.appendChild(buildLeaderboardHeader(players.length));
  leaderboard.appendChild(buildShareBlock());

  if (players.length === 0) {
    leaderboard.appendChild(
      createElement("p", "leaderboard_empty", "No scores recorded yet."),
    );
  } else {
    leaderboard.appendChild(buildLeaderboardSection(players));
  }

  leaderboard.appendChild(buildPlayAgainButton());

  leaderboard.hidden = false;
  game.hidden = true;
  startButton.disabled = false;
}

if (startQrBtn && stopQrBtn) {
  startQrBtn.addEventListener("click", startQrScanner);
  stopQrBtn.addEventListener("click", stopQrScanner);
}

async function startQrScanner() {
  if (typeof Instascan === "undefined") {
    qrResult.textContent = "QR scanner library failed to load.";
    return;
  }
  startQrBtn.disabled = true;
  qrResult.replaceChildren(createLoader("Opening camera..."));
  try {
    qrScanner = new Instascan.Scanner({ video: qrPreview, mirror: false });
    qrScanner.addListener("scan", (content) => {
      stopQrScanner();
      handleQrResult(content);
    });
    const cameras = await Instascan.Camera.getCameras();
    if (cameras.length > 0) {
      const backCam = cameras.find((c) =>
        /back|rear|environment/i.test(c.name),
      );
      qrPreview.hidden = false;
      await qrScanner.start(backCam || cameras[0]);
      startQrBtn.hidden = true;
      stopQrBtn.hidden = false;
      qrResult.textContent = "Camera active. Point at a QR code.";
    } else {
      qrResult.textContent = "No camera found on this device.";
    }
  } catch (err) {
    qrPreview.hidden = true;
    const reason = String(err.message || err);
    qrResult.textContent = /NotAllowed|Permission|denied/i.test(reason)
      ? "Camera access was denied. You can type the answer instead."
      : `Camera error: ${reason}`;
  } finally {
    startQrBtn.disabled = false;
  }
}

function stopQrScanner() {
  if (qrScanner) {
    qrScanner.stop();
    qrScanner = null;
  }
  qrPreview.hidden = true;
  startQrBtn.hidden = false;
  stopQrBtn.hidden = true;
  qrResult.textContent = "";
}

function handleQrResult(content) {
  qrResult.textContent = "";

  if (/^https?:\/\//i.test(content)) {
    const link = document.createElement("a");
    link.href = content;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open scanned link: " + content;
    qrResult.appendChild(link);
  } else {
    answerInput.value = content;
    qrResult.textContent = "Scanned text added to your answer: " + content;
  }
}

async function skipQuestion(session) {
  const params = new URLSearchParams({ session });
  const response = await fetch(`https://codecyprus.org/th/api/skip?${params}`);
  const data = await response.json();

  if (data.status !== "OK") {
    const errorText = data.errorMessages?.[0] || "Could not skip";
    if (isSessionOver(errorText)) {
      await showFinalScore(session);
      return;
    }
    message.textContent = errorText;
    return;
  }

  message.textContent = data.message || "Question skipped";
  setTimeout(() => {
    message.textContent = "";
  }, 1500);

  if (data.completed) {
    await showFinalScore(session);
    return;
  }

  await getQuestion(session);
  await updateScore(session);
}

async function updateScore(session) {
  const params = new URLSearchParams({ session });
  const response = await fetch(`https://codecyprus.org/th/api/score?${params}`);
  const data = await response.json();

  if (data.status === "OK") {
    score.textContent = data.score;
  }
}

function startLocationTracking() {
  if (!navigator.geolocation) {
    message.textContent =
      "Location is not supported on this device, so location-based questions may not work.";
    return;
  }

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      latestPosition = position.coords;
    },
    () => {
      message.textContent = "Location access denied.";
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
    },
  );
}

async function sendLocation(session, force = false) {
  if (!latestPosition) return false;
  if (!force && Date.now() - lastLocationSent < 30000) return true;

  const params = new URLSearchParams({
    session,
    latitude: latestPosition.latitude,
    longitude: latestPosition.longitude,
  });
  const response = await fetch(
    `https://codecyprus.org/th/api/location?${params}`,
  );
  const data = await response.json();

  if (data.status !== "OK") {
    const errorText = data.errorMessages?.[0] || "Location was not accepted";
    if (isSessionOver(errorText)) {
      await showFinalScore(session);
      return false;
    }
    message.textContent = errorText;
    return false;
  }
  lastLocationSent = Date.now();
  return true;
}

function stopLocationTracking() {
  clearInterval(locationTimer);
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
}

function renderAnswerControls(questionType) {
  stopQrScanner();
  choices.innerHTML = "";
  choices.hidden = true;
  answerInput.hidden = false;
  answerSubmit.hidden = false;
  answerInput.value = "";

  if (questionType === "BOOLEAN") {
    showChoices(["True", "False"]);
  } else if (questionType === "MCQ") {
    showChoices(["A", "B", "C", "D"]);
  } else {
    answerInput.type =
      questionType === "INTEGER" || questionType === "NUMERIC"
        ? "number"
        : "text";
  }
}

function showChoices(options) {
  answerInput.hidden = true;
  answerSubmit.hidden = true;
  choices.hidden = false;

  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn_primary";
    button.textContent = option;
    button.addEventListener("click", () => sendAnswer(session, option));
    choices.appendChild(button);
  });
}

async function resumeGame() {
  const saved = localStorage.getItem("session");
  if (!saved) return;

  try {
    const params = new URLSearchParams({ session: saved });
    const res = await fetch(`https://codecyprus.org/th/api/question?${params}`);
    const data = await res.json();

    if (data.status !== "OK") {
      localStorage.removeItem("session");
      return;
    }

    // a timed-out session may still return a question, so check the score too
    const scoreRes = await fetch(
      `https://codecyprus.org/th/api/score?${params}`,
    );
    const scoreData = await scoreRes.json();
    if (
      scoreData.status !== "OK" &&
      isSessionOver(scoreData.errorMessages?.[0])
    ) {
      localStorage.removeItem("session");
      return;
    }

    session = saved;
    currentHuntName = localStorage.getItem("huntName") || "";
    startScreen.hidden = true;
    startLocationTracking();
    clearInterval(locationTimer);
    locationTimer = setInterval(() => sendLocation(session), 120000);
    await getQuestion(session);
    await updateScore(session);
  } catch (error) {
    // no internet: keep the saved session and let the player start manually
  }
}

nameInput.focus();
getQuizes();
resumeGame();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
