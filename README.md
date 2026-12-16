![deploy](https://github.com/byzxc/byzxc.github.io/actions/workflows/deploy.yml/badge.svg)

# byzxc.github.io

Personal portfolio of Darren Lin, live at https://byzxc.github.io/.

## Editing content

All text on the site (intro, experience, skills, projects, education, contact links) lives in
[`src/data/profile.js`](src/data/profile.js). Change it there and the components pick it up.

## Writing notes

### With the editor (recommended)

Open https://byzxc.github.io/admin/ and choose **Sign In Using Access Token**. The editor lists your notes,
lets you write them with a formatting toolbar and image uploads, and has a **Published** switch on each note.
Each save is a commit to `master`, which rebuilds the site in a couple of minutes.

The token is created once on GitHub:

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. Repository access: **Only select repositories** → `byzxc.github.io`.
3. Repository permissions: **Contents** → Read and write. Nothing else is needed.
4. Paste the token into the editor. It stays in that browser; sign out of the editor to remove it.

The editor's settings are in [`public/admin/config.yml`](public/admin/config.yml). It uses
[Sveltia CMS](https://sveltiacms.app/), loaded from a CDN at a pinned version.

### By hand

Notes are Markdown files in [`content/notes/`](content/notes/), one file per note. Copy
[`content/note-template.md`](content/note-template.md) into that folder (the file name becomes the note's link,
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

### Publishing

- `published: false` (Published switched off) keeps a note a draft: it is left out of the built site.
- `published: true` puts it on the site the next time `master` deploys.
- The Notes section and its menu link only appear once at least one note is published.
- `npm start` shows drafts too, marked as drafts, so you can check them locally.

Because this repository is public, drafts and uploaded images can still be seen on GitHub itself.
Keep anything private out of them.

## Structure

- `src/App.jsx`: page layout, active-section tracking and scroll reveal
- `src/components/`: one component per section (Nav, Hero, About, Experience, Skills, Projects, Notes, Education, Contact)
- `src/lib/markdown.js`: the small Markdown renderer for notes
- `scripts/build-notes.js`: turns `content/notes/` into `src/data/notes.json` before every build
- `public/admin/`: the notes editor page and its settings
- `public/notes-media/`: images uploaded to notes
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

## Credits

The floating characters in the background come from [Shape Characters](https://www.kenney.nl/assets/shape-characters) by Kenney (CC0).
