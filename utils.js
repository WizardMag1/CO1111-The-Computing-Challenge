function cleanName(name) {
  if (typeof name !== "string") {
    return "";
  }

  // Keep only letters, numbers and spaces
  let cleaned = name.replace(/[^\p{L}\p{N} ]/gu, "");

  // Replace multiple spaces with a single space and trim the ends
  cleaned = cleaned.replace(/ {2,}/g, " ").trim();

  return cleaned;
}

function isActive(hunt, nowMs) {
  if (!hunt) {
    return false;
  }

  if (nowMs === undefined) {
    nowMs = Date.now();
  }

  const startsOn = Number(hunt.startsOn) || 0;
  const endsOn = Number(hunt.endsOn) || 0;

  if (startsOn > nowMs) {
    return false;
  }

  if (endsOn !== 0 && endsOn < nowMs) {
    return false;
  }

  return true;
}

function createLoader(text) {
  const wrapper = document.createElement("div");
  wrapper.className = "loader_wrap";

  const spinner = document.createElement("div");
  spinner.className = "loader";

  const label = document.createElement("span");
  label.textContent = text;

  wrapper.append(spinner, label);
  return wrapper;
}

const LEADERBOARD_PAGE_SIZE = 10;

// How many pages are needed for a number of items
function countPages(totalItems, pageSize) {
  if (!totalItems || totalItems < 1 || !pageSize || pageSize < 1) {
    return 1;
  }

  return Math.ceil(totalItems / pageSize);
}

// Items that belong to one page (page numbers start at 1)
function getPageItems(items, page, pageSize) {
  if (!Array.isArray(items)) {
    return [];
  }

  const totalPages = countPages(items.length, pageSize);
  const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return items.slice(start, start + pageSize);
}

// Buttons 1 2 3 ... for the leaderboard
function buildPagination(totalItems, pageSize, currentPage, onPageChange) {
  const totalPages = countPages(totalItems, pageSize);
  const nav = document.createElement("nav");
  nav.className = "pagination";
  nav.setAttribute("aria-label", "Leaderboard pages");

  if (totalPages <= 1) {
    nav.hidden = true;
    return nav;
  }

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "page_button";
    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("active_page");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => onPageChange(page));
    nav.appendChild(button);
  }

  return nav;
}

function buildShareText(score, huntName) {
  const name = String(huntName || "").trim() || "Treasure Hunt";
  return "I scored " + score + " points in CyberQuest (" + name + ")! Can you beat me?";
}

// Share links for social networks
function buildShareLinks(text, url) {
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(url);

  return {
    x: "https://x.com/intent/tweet?text=" + encodedText + "&url=" + encodedUrl,
    telegram: "https://t.me/share/url?url=" + encodedUrl + "&text=" + encodedText,
    facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodedUrl,
    whatsapp: "https://wa.me/?text=" + encodeURIComponent(text + " " + url),
  };
}

// "Question 2 of 6" (the API index starts at 0)
function formatQuestionProgress(currentIndex, total) {
  const index = Number(currentIndex);
  const count = Number(total);

  if (!Number.isFinite(index) || !Number.isFinite(count) || count < 1) {
    return "";
  }

  return "Question " + (index + 1) + " of " + count;
}

// Short plain text for the answer history (no html, no long clues)
function shortQuestionText(text, maxLength) {
  const limit = maxLength || 120;
  const clean = String(text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/\s+([?.!,;:])/g, "$1").trim();

  if (clean.length <= limit) {
    return clean;
  }

  return clean.slice(0, limit - 3).trim() + "...";
}

// Counts correct, wrong and skipped entries of the answer history
function summarizeHistory(history) {
  const summary = { correct: 0, wrong: 0, skipped: 0 };

  for (const item of Array.isArray(history) ? history : []) {
    if (item && summary[item.result] !== undefined) {
      summary[item.result]++;
    }
  }

  return summary;
}

// Reads the saved history, a broken or missing value gives an empty list
function parseHistory(raw) {
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}
