![deploy](https://github.com/byzxc/byzxc.github.io/actions/workflows/deploy.yml/badge.svg)

# byzxc.github.io

Personal portfolio of Darren Lin, live at https://byzxc.github.io/.

## Editing content

All text on the site (intro, experience, skills, projects, education, contact links) lives in
[`src/data/profile.js`](src/data/profile.js). Change it there and the components pick it up.

## Writing notes

Notes live as Markdown files in [`content/notes/`](content/notes/), one file per note.
Copy [`_template.md`](content/notes/_template.md) to a new file (the file name becomes the note's link,
for example `kafka-vs-mq.md` opens at `https://byzxc.github.io/#note-kafka-vs-mq`) and fill in the top block:

```
---
title: Your note's title
date: 2026-12-13
summary: One or two lines shown on the card.
tags: [java, kubernetes]
published: false
---
```

- `published: false` keeps it a draft: it is left out of the built site.
- `published: true` puts it on the site the next time `master` deploys.
- The Notes section and its menu link only appear once at least one note is published.
- `npm start` shows drafts too, marked as drafts, so you can check them locally before publishing.

Because this repository is public, drafts can still be read on GitHub itself. Keep anything private out of them.

You can write and publish straight from GitHub: open `content/notes/`, use **Add file**, and commit to `master`.

## Structure

- `src/App.jsx`: page layout, active-section tracking and scroll reveal
- `src/components/`: one component per section (Nav, Hero, About, Experience, Skills, Projects, Notes, Education, Contact)
- `src/lib/markdown.js`: the small Markdown renderer for notes
- `scripts/build-notes.js`: turns `content/notes/` into `src/data/notes.json` before every build
- `src/styles.css`: the whole design, with colour and font tokens at the top
- `src/assets/`: images bundled with the site

## Running locally

```
npm ci
npm start
```

`npm run build` produces the static site in `build/`.

## Deployment

`.github/workflows/deploy.yml` builds the site on every push and pull request to `master`.
Only a push to `master` (for example, merging a pull request) deploys the build to the `gh-pages` branch,
so pull requests never change the live site.
