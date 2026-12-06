# CO1111: The Computing Challenge — Treasure Hunt Web App

> **BSc (Hons) Computing — UCLan Cyprus**  
> **Coursework Assessment 1 (80% Module Weighting)**  
> **Deadline**: 11 December 2026, 17:00

---

## 👥 Team Members & Responsibilities

| Member | Role | File Ownership & Primary Duties |
| :--- | :--- | :--- |
| **Alex A** (`@Godoflevels`) | **Developer A** | Owns `app.js` & game logic: API endpoints, question loop, state persistence, unit tests. |
| **WizardMag1** (`@WizardMag1`) | **Developer B** | Owns `app.html`, `index.html`, `css/styles.css`, page markup of `test.html` & `notes.html`, PWA setup & GitHub administration. |
| **Jaspreet Singh** (`@jaspreetsingh052000-cell`) | **Content & QA** | Owns page content, copywriting, marketing campaigns, social media posts, test documents, and meeting minutes. |
| **Kwaobo** | **Testing & Support** | Device testing, campus walkthrough feedback, and demo support. |

---

## Features to Check

- **Resume game**: saves active session in localStorage so refreshing app.html resumes on the current clue.
- **QR scanner**: scans campus QR codes (Instascan), opens web links safely in a new tab, and fills plain text directly into the answer box.
- **PWA & offline shell**: installable via manifest.json with static assets cached in sw.js (API calls bypass cache).
- **Loading states**: visual spinners while loading hunts, camera, and leaderboards.
- **SEO**: descriptive titles, meta descriptions, semantic headings, image alt text, mobile layout, and Open Graph tags on index.html.
- **Question progress & hunt name**: the game screen shows the hunt name and "Question N of M" (from currentQuestionIndex and numOfQuestions).
- **Leaderboard pagination**: scores load up to 100 players and are shown 10 per page with page numbers 1, 2, 3… on the final screen and on leaderboard.html.
- **Share result**: after the game the player can share the score on X, Telegram, Facebook and WhatsApp, or copy the text.
- **Session-over handling**: finished or timed-out sessions show the final screen and old saved sessions are dropped.
- **Network-first service worker**: pages are loaded from the network first and from cache only when offline.

---

## 🌐 Live Deployment & Local Testing

- **Live GitHub Pages URL**: [https://wizardmag1.github.io/CO1111-The-Computing-Challenge/](https://wizardmag1.github.io/CO1111-The-Computing-Challenge/)
- **Repository URL**: [https://github.com/WizardMag1/CO1111-The-Computing-Challenge](https://github.com/WizardMag1/CO1111-The-Computing-Challenge)
