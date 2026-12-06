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