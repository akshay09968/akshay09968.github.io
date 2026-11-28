# Akshay Deshpande — Portfolio

A lightweight, responsive portfolio with separate Home, Work, Experience, About, and Hobbies pages built with semantic HTML, CSS, and a small amount of JavaScript. No framework or build step is required.

## Local preview

Requires Node.js 18 or later:

```sh
npm run dev
```

Open http://localhost:3000. Set `PORT` to use a different port. The preview server binds to the local machine only.

## Edit

- `dist/index.html`: portrait and home-page introduction.
- `dist/work/index.html`: selected projects and expandable engineering details at `/work`.
- `dist/experience/index.html`: career history at `/experience`.
- `dist/about/index.html`: background, education, and technical toolkit at `/about`.
- `dist/hobbies/index.html`: sports, gaming, and nonfiction reading at `/hobbies`.
- `dist/assets/akshay-profile.png`: the supplied profile photograph.
- `dist/styles.css`: responsive visual design.
- `dist/script.js`: clipboard feedback and copyright year.
- `dist/particles.js` and `dist/particles.css`: the home page pairs an infrastructure cluster with a layered neural network. Work and Resume use an infinity loop and platform stack; Experience uses rising milestones and a trophy; About uses a compass and open book; Hobbies uses a table-tennis paddle with a ball and an RTX-style graphics card. Each pair is staggered between the introduction and the end, in opposite margins on desktop and in the content flow on narrow screens. These accents have fewer particles and slower motion. All shapes use opposite rotations, a dissolve/re-form cycle with irregular dust destinations and soft edge fading, automatic playback, WebGL with a Canvas 2D fallback, theme support, offscreen/background pausing, reduced motion, and print hiding.
- `dist/routes.js`: normalizes directory URLs to clean paths and preserves query strings and fragments when redirecting old `.html` links.
- `dist/theme.js` and `dist/theme.css`: light/dark mode, defaulting to dark and remembering the visitor’s explicit choice in local storage.
- `dist/resume/index.html` and `dist/resume.css`: screen and print resume at `/resume`.
- `dist/assets/akshay-deshpande-resume.pdf`: downloadable version of the resume. Regenerate it after editing the HTML resume.
- `.github/workflows/pages.yml`: publishes `dist` to GitHub Pages on pushes to `main`.
- `.openai/hosting.json`: identity of the previous Sites deployment, retained for reference.

The `dist` directory is the authored, deployable source; it is deliberately tracked. There is no generated JavaScript bundle, analytics, tracking, or contact-form service. Email opens the visitor’s mail application. Project detail sections and navigation work without JavaScript.

## Hosting

The site is hosted on GitHub Pages at https://akshay09968.github.io. Its repository is `akshay09968/akshay09968.github.io`. To publish an update, validate the site, commit the changes, and push to `main`:

```sh
npm run check
git push origin main
```

The GitHub Actions workflow publishes only `dist`; repository configuration and local preview scripts are excluded from the website artifact. Canonical and Open Graph URLs use the GitHub Pages address. Deployment progress is visible in the repository's Actions tab.

Each clean route has a real directory index so direct visits and refreshes work on static hosting. Root-relative asset and navigation links work at both `/work` and `/work/`. GitHub Pages can serve `work.html` for `/work`, so the legacy stubs redirect explicitly to `/work/`, preserving query strings and fragments. The directory page then uses `routes.js` to normalize the address bar to `/work`. The stubs also provide a meta-refresh fallback when JavaScript is disabled; without JavaScript, directory URLs retain their trailing slash.

## Content notes

Career details and metrics come from the supplied resume. The 1M requests/minute value for eksp is a **design target**, not measured production throughput. The LinkedIn URL was obtained from the user’s GitHub profile. Project-specific GitHub URLs were not supplied and were not visible in the public repository listing; the site links to the verified GitHub profile instead.

## Validation

```sh
npm run check
```

This checks all authored JavaScript, internal links and assets, clean canonical URLs, and legacy redirect files.

The design takes visual direction from https://thinkingmachines.ai/: a narrow reading column, serif body text, and understated sans-serif navigation, adapted to a dark default theme with an optional light mode. The supplied portrait leads the home page.

The site supports keyboard navigation, reduced motion preferences, native expandable project details, responsive layouts, and print styling. Local browser checks cover direct access to each page, desktop and mobile layout, inter-page navigation, project expansion, clipboard feedback, and the resume download.
