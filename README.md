![deploy](https://github.com/byzxc/byzxc.github.io/actions/workflows/deploy.yml/badge.svg)

# byzxc.github.io

Personal portfolio of Darren Lin, live at https://byzxc.github.io/.

## Editing content

All text on the site (intro, experience, skills, projects, education, contact links) lives in
[`src/data/profile.js`](src/data/profile.js). Change it there and the components pick it up.

## Structure

- `src/App.jsx`: page layout, active-section tracking and scroll reveal
- `src/components/`: one component per section (Nav, Hero, About, Experience, Skills, Projects, Education, Contact)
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
