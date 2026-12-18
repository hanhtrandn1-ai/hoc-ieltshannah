# hoc.ieltshannah.com — notes for anyone editing this repo

## /clil/ — Góc Tự Học CLIL (DO NOT REPLACE)
- `clil/index.html` is Ms. Hannah's **100-day CLIL lesson app for her kids Andy (7) and Amy (4)**: week tabs, daily lesson (video, words, reading, games, hands-on, show & tell), spaced-repetition review, prize wheel, 5-day streak big prize, 100-day roadmap. It loads `clil/lessons/*.json`, `clil/syllabus.json`, `clil/review.json`.
- Ms. Hannah asked (15/12 and 18/12/2026) that /clil/ be this app, **not** a topic/portal page ("Tự học Tiếng Anh CLIL – Học Qua Môn Học & Đời Sống"). Do not overwrite `clil/index.html` with a portal or an older copy.
- To add a link to another page, edit only the `<nav class="links">` line near the top of `clil/index.html`.
- Before committing, always `git fetch` and rebase on the latest `origin/main` — never push an old working tree over newer files.
