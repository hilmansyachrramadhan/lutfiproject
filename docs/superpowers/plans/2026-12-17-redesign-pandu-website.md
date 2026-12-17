# Pandu Website Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-page "tool dashboard" frontend of Pandu (assistive navigation glasses) into a multi-page, professional-looking product website — landing/marketing pages plus the existing live detection tool, enhanced with session stats and dark mode — without touching backend logic or hazard-color semantics.

**Architecture:** Introduce client-side routing (`react-router-dom`) with a shared `Layout` (navbar + footer) wrapping four pages: Home, Aplikasi (the existing tool, relocated unchanged in behavior), Cara Kerja, Tentang. Kiosk mode (`?kiosk=1`) bypasses the router entirely and renders the tool full-screen with no chrome, exactly as today. Visual system stays vanilla CSS (one `styles.css`, following existing convention), extended with a complete token set and a `[data-theme='dark']` override block so existing component CSS re-themes automatically. Two small pieces of real logic (theme resolution, session stats) are extracted as pure functions and unit-tested with `vitest`; everything else is presentational and verified by building and viewing in the browser.

**Tech Stack:** React 18 + Vite (existing), `react-router-dom` (new), `@fontsource/lexend` (new, display font for headings only), `vitest` (new, dev-only, for the two pure-logic modules). No backend changes.

**Spec:** This plan's spec is the approved conversation design (no separate file): site map (`/`, `/aplikasi`, `/cara-kerja`, `/tentang`), dark mode, session stats on the tool page, Atkinson Hyperlegible kept for all UI/alert text, Lexend only for landing headings, hazard colors (amber/rose/teal) unchanged, copy grounded in real facts from `backend/config.py` (not invented stats/testimonials).

## Global Constraints

- Do not modify any file under `backend/` — detection, distance, and narration logic are out of scope.
- Do not change the hazard color mapping (`--teal`=safe/info, `--amber`=warning, `--rose`=danger) or what triggers each level.
- Keep Atkinson Hyperlegible as the font for all tool UI, alerts, banners, and settings text. Lexend is additive, for landing/marketing headings only (`.display` class).
- No fabricated stats, testimonials, client logos, or user counts. Every claim on the landing/how-it-works/about pages must trace to something real in the codebase (class list in `backend/config.py`, dual-model merge, context model, kiosk mode, 3 input sources, Indonesian TTS).
- Keep `?mode=camera`, `?mode=video`, and `?kiosk=1` URL behavior working exactly as before the refactor.
- This repo has no git history (`git status` fails: not a repository). Steps below say "commit" for parity with the skill template; since there is no VCS here, treat each "Commit" step as "save the files and move on" — do not run git commands.
- No test runner exists yet. `vitest` is added only for the two pure functions below; do not add test scaffolding for presentational components.

## Review Focus

- `?kiosk=1` must still render the tool full-screen with zero navbar/footer/router chrome, autoplay the demo video, and need no interaction beyond the existing one-touch unlock — the routing refactor is the most likely thing to regress this.
- A direct link to `/aplikasi?mode=camera` or `/aplikasi?mode=video` must force that source on load, same as `App.jsx` did before the move.
- Dark mode must not wash out the amber/rose hazard colors against the darker surfaces — recheck contrast after the dark token block is added, not just that it "looks dark."
- Session stats must reset to zero when a session stops and a new one starts (switching source, pressing stop then start again) — not carry over counts from the previous run.
- With `prefers-reduced-motion: reduce`, every landing section must be fully visible and readable with no animation step gating its content (no section stuck at `opacity: 0` waiting for a scroll trigger that never fires the transition).

---

## File Structure

```
frontend/
  package.json                         (modify: add deps)
  index.html                           (modify: theme-color stays dynamic-safe; no font <link>, fonts are npm packages)
  src/
    main.jsx                           (modify: router root, kiosk bypass)
    App.jsx                            (delete — logic moves to pages/AppPage.jsx and components/layout/Layout.jsx)
    lib/
      urlParams.js                     (new)
      theme.js                         (new, pure)
      theme.test.js                    (new)
      sessionStats.js                  (new, pure)
      sessionStats.test.js             (new)
    hooks/
      useTheme.js                      (new)
      useSessionStats.js               (new)
      useScrollReveal.js               (new)
      useSettings.js                   (unchanged)
      useDetector.js                   (unchanged)
      useFeedback.js                   (unchanged)
    data/
      siteContent.js                   (new — nav links, stats strip, how-it-works steps, feature list, footer links)
    components/
      layout/
        Layout.jsx                     (new)
        Navbar.jsx                     (new)
        Footer.jsx                     (new)
        ThemeToggle.jsx                (new)
      landing/
        Hero.jsx                       (new)
        StatsStrip.jsx                 (new)
        HowItWorksTeaser.jsx           (new)
        FeatureGrid.jsx                (new)
        CtaSection.jsx                 (new)
      SessionStats.jsx                 (new)
      CameraView.jsx, ContextChip.jsx, SettingsSheet.jsx, StatusBanner.jsx, ZoneRadar.jsx  (unchanged logic; restyled only via shared tokens in styles.css, no JSX edits needed)
    pages/
      HomePage.jsx                     (new)
      AppPage.jsx                      (new — current App.jsx body, behavior unchanged)
      HowItWorksPage.jsx               (new)
      AboutPage.jsx                    (new)
    styles.css                         (modify: extend tokens, dark theme block, new layout/landing/nav/footer/stats styles)
```

---

### Task 1: Routing scaffold — move the existing tool behind `/aplikasi`, add Layout shell

**Files:**
- Modify: `frontend/package.json` (add `react-router-dom`, `@fontsource/lexend`, `vitest`; add `"test": "vitest run"` script)
- Create: `frontend/src/lib/urlParams.js`
- Create: `frontend/src/pages/AppPage.jsx`
- Create: `frontend/src/components/layout/Layout.jsx` (placeholder: renders `<Outlet/>` only for now, no nav/footer yet — those arrive in Task 3)
- Create: `frontend/src/pages/HomePage.jsx`, `frontend/src/pages/HowItWorksPage.jsx`, `frontend/src/pages/AboutPage.jsx` (placeholder: each returns a `<h1>` with its page name, filled in by Tasks 5–7)
- Modify: `frontend/src/main.jsx`
- Delete: `frontend/src/App.jsx`

**Interfaces:**
- Produces: `KIOSK: boolean` and `FORCED: 'camera' | 'video' | null` exported from `src/lib/urlParams.js`, consumed by `AppPage.jsx` and `main.jsx`.
- Produces: `AppPage` default export, a component with no required props, that renders exactly what `App.jsx` rendered before (same JSX, same hooks, same behavior), used standalone by kiosk mode and nested under `Layout` for the `/aplikasi` route.

- [ ] **Step 1: Install dependencies**

Run: `cd frontend && npm install react-router-dom @fontsource/lexend && npm install -D vitest`
Expected: `package.json` and `package-lock.json` updated, install succeeds with no errors.

- [ ] **Step 2: Create `src/lib/urlParams.js`**

```js
const params = new URLSearchParams(location.search);
export const KIOSK = params.get('kiosk') === '1';
export const FORCED = ['camera', 'video'].includes(params.get('mode')) ? params.get('mode') : KIOSK ? 'video' : null;
```

- [ ] **Step 3: Create `src/pages/AppPage.jsx` from the current `src/App.jsx`**

Copy the full body of `App.jsx` into `AppPage.jsx`. Replace the inline `const params = ...; const KIOSK = ...; const FORCED = ...;` block with `import { KIOSK, FORCED } from '../lib/urlParams.js';`. Update the relative imports (`./hooks/...`, `./components/...`, `./assets/...`) to go up one level (`../hooks/...`, `../components/...`, `../assets/...`). Everything else (the `ERRORS`, `STATUS_LABEL`, `MODES`, `SCENARIOS`, `bannerOf`, and the whole `AppPage` function body, JSX, and effects) stays byte-for-byte the same as `App.jsx` today. Rename the component from `App` to `AppPage`.

- [ ] **Step 4: Create placeholder pages**

`src/pages/HomePage.jsx`, `src/pages/HowItWorksPage.jsx`, `src/pages/AboutPage.jsx` each export a default function component returning `<main className="page-placeholder"><h1>Beranda</h1></main>` (with "Cara Kerja" / "Tentang" swapped in for the other two). These get real content in Tasks 5–7.

- [ ] **Step 5: Create `src/components/layout/Layout.jsx`**

```jsx
import { Outlet } from 'react-router-dom';
export default function Layout() {
  return <Outlet />;
}
```

- [ ] **Step 6: Rewrite `src/main.jsx`**

```jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/lexend/600.css';
import '@fontsource/lexend/700.css';
import '@fontsource/lexend/800.css';
import './styles.css';
import { KIOSK } from './lib/urlParams.js';
import AppPage from './pages/AppPage.jsx';
import Layout from './components/layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import HowItWorksPage from './pages/HowItWorksPage.jsx';
import AboutPage from './pages/AboutPage.jsx';

function Root() {
  if (KIOSK) return <AppPage />;
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/aplikasi" element={<AppPage />} />
          <Route path="/cara-kerja" element={<HowItWorksPage />} />
          <Route path="/tentang" element={<AboutPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<Root />);
```

- [ ] **Step 7: Delete `src/App.jsx`**

- [ ] **Step 8: Verify**

Run: `cd frontend && npm run dev`
Expected: dev server starts with no errors. Open `/aplikasi` — tool renders and behaves exactly as `App.jsx` did before (video/camera/stream switching, settings sheet, radar, log). Open `/?kiosk=1` → redirect to the same bare tool with no nav/footer and auto-playing video, same as before. Open `/aplikasi?mode=camera` → camera is forced on load. Open `/`, `/cara-kerja`, `/tentang` → each shows its placeholder heading with no console errors.

- [ ] **Step 9: Commit**

Save all files from this task.

---

### Task 2: Design tokens and dark mode

**Files:**
- Modify: `frontend/src/styles.css`
- Create: `frontend/src/lib/theme.js`
- Create: `frontend/src/lib/theme.test.js`
- Create: `frontend/src/hooks/useTheme.js`
- Create: `frontend/src/components/layout/ThemeToggle.jsx`

**Interfaces:**
- Produces: `resolveInitialTheme(stored: string | null, prefersDark: boolean): 'light' | 'dark'` from `src/lib/theme.js`, consumed by `useTheme.js`.
- Produces: `useTheme(): [theme: 'light' | 'dark', toggleTheme: () => void]` from `src/hooks/useTheme.js`, consumed by `Layout.jsx` (Task 3) and `ThemeToggle.jsx`.
- Produces: `ThemeToggle` default export, props `{ theme: 'light' | 'dark', onToggle: () => void }`, consumed by `Navbar.jsx` (Task 3).
- Consumes: existing CSS variables already used throughout `styles.css` (`--ink`, `--muted`, `--line`, `--card`, `--teal`, `--indigo`, `--rose`, `--amber`, `--shadow`) — these get dark overrides, not renames.

- [ ] **Step 1: Write the failing test for `resolveInitialTheme`**

```js
// src/lib/theme.test.js
import { describe, it, expect } from 'vitest';
import { resolveInitialTheme } from './theme.js';

describe('resolveInitialTheme', () => {
  it('uses the stored value when it is a valid theme', () => {
    expect(resolveInitialTheme('dark', false)).toBe('dark');
    expect(resolveInitialTheme('light', true)).toBe('light');
  });
  it('falls back to the system preference when nothing is stored', () => {
    expect(resolveInitialTheme(null, true)).toBe('dark');
    expect(resolveInitialTheme(null, false)).toBe('light');
  });
  it('falls back to the system preference when the stored value is invalid', () => {
    expect(resolveInitialTheme('neon', true)).toBe('dark');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/lib/theme.test.js`
Expected: FAIL — `theme.js` does not exist / `resolveInitialTheme` is not exported.

- [ ] **Step 3: Implement `resolveInitialTheme(stored, prefersDark)` in `src/lib/theme.js`**

```js
export function resolveInitialTheme(stored, prefersDark) {
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark ? 'dark' : 'light';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx vitest run src/lib/theme.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 5: Implement `useTheme()` in `src/hooks/useTheme.js`**

Key `'pandu.theme.v1'` in `localStorage`, following the same read/write pattern as `useSettings.js`. On mount: read stored value, call `resolveInitialTheme(stored, window.matchMedia('(prefers-color-scheme: dark)').matches)`, set as state, and set `document.documentElement.dataset.theme = theme`. `toggleTheme` flips the value, updates the state, writes to `localStorage`, and updates `document.documentElement.dataset.theme`.

- [ ] **Step 6: Implement `ThemeToggle.jsx`**

A single `<button>` with `aria-pressed={theme === 'dark'}`, visible text label ("Mode gelap" / "Mode terang" depending on current theme — not icon-only, per the accessibility constraint), calling `onToggle` on click.

- [ ] **Step 7: Extend `src/styles.css` with the full token set and dark overrides**

Add to the existing `:root` block: `--bg-gradient: linear-gradient(135deg, #f8fafc, #f0fdfa 55%, #eef2ff);`, `--start-gradient: linear-gradient(135deg, #fff, #f0fdfa 60%, #e0e7ff);`, `--radius-pill: 999px;`, `--maxw-page: 1280px;`, `--font-display: 'Lexend', 'Atkinson Hyperlegible', system-ui, sans-serif;`.

Add a new block right after it:
```css
:root[data-theme='dark'] {
  color-scheme: dark;
  --ink: #e2e8f0; --muted: #94a3b8; --line: #1e293b; --card: #16202e;
  --teal: #2dd4bf; --indigo: #818cf8; --rose: #fb7185; --amber: #fbbf24;
  --shadow: 0 18px 40px -24px rgb(0 0 0 / .65);
  --bg-gradient: linear-gradient(135deg, #0b1220, #0f1b1a 55%, #121229);
  --start-gradient: linear-gradient(135deg, #16202e, #0f1b1a 60%, #121229);
}
```
Change the existing `body { ...; background: linear-gradient(135deg, #f8fafc, #f0fdfa 55%, #eef2ff) fixed; }` rule to `background: var(--bg-gradient) fixed;`. Change the existing `.start { ...; background: linear-gradient(135deg, #fff, #f0fdfa 60%, #e0e7ff); }` rule to `background: var(--start-gradient);`. Leave every other existing rule untouched — they already read `var(--ink)`, `var(--card)`, `var(--teal)`, etc., so they re-theme automatically.

- [ ] **Step 8: Verify**

Run: `cd frontend && npx vitest run && npm run build`
Expected: vitest passes, build succeeds. Manually: open `/aplikasi` in the browser, open devtools console, run `document.documentElement.dataset.theme = 'dark'`, and confirm the whole existing tool page (banner, camera frame, radar, cards) visibly re-themes to dark with the amber/rose hazard colors still clearly legible against the dark card background — this validates the CSS token block independently of the hook/toggle UI, which get wired into the real navbar in Task 3.

- [ ] **Step 9: Commit**

Save all files from this task.

---

### Task 3: Navbar, Footer, Layout wiring

**Files:**
- Create: `frontend/src/data/siteContent.js`
- Modify: `frontend/src/components/layout/Layout.jsx`
- Create: `frontend/src/components/layout/Navbar.jsx`
- Create: `frontend/src/components/layout/Footer.jsx`
- Modify: `frontend/src/styles.css` (append nav/footer rules)

**Interfaces:**
- Produces: `NAV_LINKS: Array<{ to: string, label: string }>`, `CTA_LINK: { to: string, label: string }` from `src/data/siteContent.js`, consumed by `Navbar.jsx` and `Footer.jsx` (and by `HomePage.jsx`/`FeatureGrid`/etc. in later tasks for their own exports in the same file).
- Consumes: `useTheme()` and `ThemeToggle` from Task 2.

- [ ] **Step 1: Create `src/data/siteContent.js` with the nav/footer data**

```js
export const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/cara-kerja', label: 'Cara Kerja' },
  { to: '/tentang', label: 'Tentang' },
];
export const CTA_LINK = { to: '/aplikasi', label: 'Coba Sekarang' };
```
(Remaining exports — `STATS`, `HOW_IT_WORKS_STEPS`, `FEATURES` — are added to this same file in Task 5; don't block this task on them.)

- [ ] **Step 2: Implement `Navbar.jsx`**

Renders the `navxLogo` image (moved here from `AppPage.jsx`'s header — `AppPage.jsx` keeps its own, this is the site-wide one, both importing the same `src/assets/navx-logo.png`), a `<nav aria-label="Navigasi utama">` built from `NAV_LINKS` using react-router's `NavLink` (so the active route gets a distinguishing class via `NavLink`'s `isActive`), the `CTA_LINK` as a prominent button-styled `NavLink`, and a `ThemeToggle` wired to `useTheme()`. Include a collapsed/hamburger state (local `useState`) for viewports under 768px: a `<button aria-expanded={open} aria-controls="nav-links">` toggles a `.nav-links--open` class.

- [ ] **Step 3: Implement `Footer.jsx`**

A `<footer>` with: the same `NAV_LINKS` as a second nav, one line crediting the project ("Pandu — proyek navigasi asistif berbasis computer vision"), and a line stating the accessibility commitment ("Dibangun dengan huruf Atkinson Hyperlegible dan kontras tinggi untuk pengguna low vision"). No fabricated social links or copyright-year claims beyond the current year.

- [ ] **Step 4: Wire `Layout.jsx`**

```jsx
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
export default function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">Langsung ke konten</a>
      <Navbar />
      <main id="main"><Outlet /></main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 5: Add nav/footer/skip-link styles to `styles.css`**

Add `.skip-link` (visually hidden until `:focus`, per standard skip-link pattern — absolute positioned off-screen, `top: 0` and visible on `:focus`), `.navbar` (flex row, `max-width: var(--maxw-page)`, sticky top, `background: var(--card)`, border-bottom `1px solid var(--line)`), `.nav-links` (flex row on desktop, column + `.nav-links--open` toggle below 768px), `.nav-cta` (reuse `.btn.btn--main` styling already defined), `.footer` (grid, `background: var(--card)`, top border, muted text).

- [ ] **Step 6: Verify**

Run: `cd frontend && npm run dev`
Expected: every page (`/`, `/aplikasi`, `/cara-kerja`, `/tentang`) shows the navbar and footer except none of this affects kiosk mode (`/?kiosk=1` still bypasses `Layout` entirely per Task 1). Tab through the navbar with keyboard only — skip link appears first and jumps focus to `#main`; all nav links and the theme toggle are reachable and show the existing `:focus-visible` outline. Resize below 768px — hamburger toggles the link list. Click the theme toggle — persists across a page reload (localStorage).

- [ ] **Step 7: Commit**

Save all files from this task.

---

### Task 4: Session stats on the tool page

**Files:**
- Create: `frontend/src/lib/sessionStats.js`
- Create: `frontend/src/lib/sessionStats.test.js`
- Create: `frontend/src/hooks/useSessionStats.js`
- Create: `frontend/src/components/SessionStats.jsx`
- Modify: `frontend/src/pages/AppPage.jsx`
- Modify: `frontend/src/styles.css` (append stats panel rules)

**Interfaces:**
- Produces: `computeSessionStats(log: Array<{ level: string }>, elapsedSeconds: number): { totalDetections: number, hazardCount: number, elapsedSeconds: number }` and `formatDuration(seconds: number): string` (e.g. `125` → `"02:05"`) from `src/lib/sessionStats.js`.
- Produces: `useSessionStats(log: Array, running: boolean): { totalDetections: number, hazardCount: number, elapsedLabel: string }` from `src/hooks/useSessionStats.js`, consumed by `AppPage.jsx`.
- Consumes: the existing `log` state array already built in `AppPage.jsx` (each entry has a `level` field — see the existing `setLog` call) and the existing `running` boolean already computed there.

- [ ] **Step 1: Write the failing tests for `sessionStats.js`**

```js
// src/lib/sessionStats.test.js
import { describe, it, expect } from 'vitest';
import { computeSessionStats, formatDuration } from './sessionStats.js';

describe('computeSessionStats', () => {
  it('counts total detections and hazard-level ones separately', () => {
    const log = [{ level: 'info' }, { level: 'danger' }, { level: 'warning' }, { level: 'danger' }];
    expect(computeSessionStats(log, 90)).toEqual({ totalDetections: 4, hazardCount: 2, elapsedSeconds: 90 });
  });
  it('returns zeros for an empty log', () => {
    expect(computeSessionStats([], 0)).toEqual({ totalDetections: 0, hazardCount: 0, elapsedSeconds: 0 });
  });
});

describe('formatDuration', () => {
  it('formats seconds as mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3600)).toBe('60:00');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd frontend && npx vitest run src/lib/sessionStats.test.js`
Expected: FAIL — `sessionStats.js` does not exist.

- [ ] **Step 3: Implement `computeSessionStats` and `formatDuration` in `src/lib/sessionStats.js`**

`computeSessionStats` counts `log.length` for `totalDetections` and `log.filter(d => d.level === 'danger').length` for `hazardCount`, passing `elapsedSeconds` through unchanged. `formatDuration` divides into minutes/seconds and zero-pads each to 2 digits with `String(n).padStart(2, '0')`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd frontend && npx vitest run src/lib/sessionStats.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Implement `useSessionStats(log, running)` in `src/hooks/useSessionStats.js`**

Keep a `startedAtRef` (`useRef(null)`). In a `useEffect` keyed on `running`: when `running` turns `true` and `startedAtRef.current` is `null`, set it to `Date.now()`; when `running` turns `false`, reset `startedAtRef.current` to `null` (this is what satisfies the Review Focus item on stats resetting between sessions). Keep an `elapsedSeconds` state updated by a `setInterval(..., 1000)` that runs only while `running` is `true` (cleared in the effect's cleanup), computing `Math.floor((Date.now() - startedAtRef.current) / 1000)`. Call `computeSessionStats(log, elapsedSeconds)` and return `{ totalDetections, hazardCount, elapsedLabel: formatDuration(elapsedSeconds) }`.

- [ ] **Step 6: Implement `SessionStats.jsx`**

Props: `{ totalDetections, hazardCount, elapsedLabel }`. Renders a `<section className="card stats-card">` with three labeled values (reuse the existing `.card`/`h2` styling already in `styles.css`), e.g. "Durasi sesi" → `elapsedLabel`, "Objek terdeteksi" → `totalDetections`, "Peringatan bahaya" → `hazardCount`.

- [ ] **Step 7: Wire into `AppPage.jsx`**

Import `useSessionStats` and `SessionStats`. Call `const stats = useSessionStats(log, running);` (using the `log` and `running` already defined in that file). Render `<SessionStats {...stats} />` inside the existing `<aside className="col">`, placed after the `ZoneRadar` and before the "Parameter sistem" card.

- [ ] **Step 8: Add `.stats-card` styles to `styles.css`**

A simple 3-column grid (`repeat(3, 1fr)`, collapsing to 1 column under 480px) of label/value pairs, using `var(--teal)` for the values, consistent with existing `.card` padding and `--line` borders.

- [ ] **Step 9: Verify**

Run: `cd frontend && npx vitest run && npm run build`
Expected: both pass. Manually: go to `/aplikasi`, start the demo video — stats panel appears, elapsed time ticks up every second, detection/hazard counts increase as the log fills. Stop, then start again — all three values reset to zero/`00:00` instead of continuing from the previous run.

- [ ] **Step 10: Commit**

Save all files from this task.

---

### Task 5: Home page (landing)

**Files:**
- Modify: `frontend/src/data/siteContent.js` (add `STATS`, `HOW_IT_WORKS_STEPS`, `FEATURES`)
- Create: `frontend/src/hooks/useScrollReveal.js`
- Create: `frontend/src/components/landing/Hero.jsx`
- Create: `frontend/src/components/landing/StatsStrip.jsx`
- Create: `frontend/src/components/landing/HowItWorksTeaser.jsx`
- Create: `frontend/src/components/landing/FeatureGrid.jsx`
- Create: `frontend/src/components/landing/CtaSection.jsx`
- Modify: `frontend/src/pages/HomePage.jsx`
- Modify: `frontend/src/styles.css` (append landing section rules)

**Interfaces:**
- Produces: `useScrollReveal(ref: RefObject, options?: { threshold?: number }): boolean` from `src/hooks/useScrollReveal.js` — returns `true` immediately (no animation gating) when `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is `true`; otherwise `false` until the element crosses the given `IntersectionObserver` threshold, then `true` permanently. Consumed by each landing section component (and reusable later by `HowItWorksPage.jsx` in Task 6).
- Consumes: `STATS: Array<{ value: string, label: string }>`, `HOW_IT_WORKS_STEPS: Array<{ title: string, desc: string }>`, `FEATURES: Array<{ title: string, desc: string }>` from `src/data/siteContent.js`. `CTA_LINK` from Task 3.

- [ ] **Step 1: Add content arrays to `src/data/siteContent.js`**

```js
export const STATS = [
  { value: '30+', label: 'jenis rintangan dikenali' },
  { value: '2', label: 'model YOLO digabung' },
  { value: '3', label: 'sumber input: kamera, video, stream kacamata' },
];

export const HOW_IT_WORKS_STEPS = [
  { title: 'Ambil gambar', desc: 'Kamera HP, kacamata ESP32-CAM, atau video contoh mengirim gambar ke server lewat WebSocket.' },
  { title: 'Deteksi & ukur jarak', desc: 'Dua model YOLO mendeteksi objek; jarak dihitung dari posisi di bidang tanah atau tinggi objek yang diketahui.' },
  { title: 'Prioritaskan bahaya', desc: 'Tiap objek diberi skor prioritas dan tingkat bahaya (aman, awas, atau bahaya) berdasarkan jarak dan jenisnya.' },
  { title: 'Ucapkan & getar', desc: 'Maksimal 3 objek disebutkan per kalimat dengan suara Bahasa Indonesia, dan getar untuk objek berbahaya.' },
];

export const FEATURES = [
  { title: 'Dua model digabung', desc: 'Hasil dua model YOLO digabung dengan aturan IoU agar deteksi lebih lengkap tanpa duplikat.' },
  { title: '30+ jenis rintangan', desc: 'Dari lubang jalan dan tangga sampai kendaraan dan pintu, dengan nama yang diucapkan dalam Bahasa Indonesia.' },
  { title: 'Kesadaran konteks', desc: 'Model terpisah mengenali indoor/outdoor dan cuaca, lalu menyesuaikan cara peringatan disampaikan.' },
  { title: 'Tiga sumber gambar', desc: 'Kamera langsung, video contoh untuk pameran, atau stream dari kacamata ESP32-CAM.' },
  { title: 'Suara & getar', desc: 'Peringatan diucapkan otomatis dalam Bahasa Indonesia, dengan getar untuk bahaya dan bip arah kiri/kanan.' },
  { title: 'Mode pameran', desc: 'Layar kiosk memutar video dan membacakan deteksi otomatis, tanpa tombol dan tanpa disentuh.' },
];
```

- [ ] **Step 2: Implement `useScrollReveal(ref, { threshold = 0.2 } = {})`**

```js
import { useEffect, useState } from 'react';

export function useScrollReveal(ref, { threshold = 0.2 } = {}) {
  const [visible, setVisible] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (visible || !ref.current) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref, threshold, visible]);
  return visible;
}
```

- [ ] **Step 3: Implement `Hero.jsx`**

A `<section className="hero">` with an `<h1 className="display">Pandu</h1>`, a one-line tagline ("Navigasi asistif berbasis computer vision untuk pengguna low vision"), one paragraph (reuse the existing intro copy from the old `App.jsx`'s `<p className="intro">`), and two CTAs: a primary `NavLink` to `CTA_LINK` ("Coba Sekarang") and a secondary `NavLink` to `/cara-kerja` ("Lihat Cara Kerja").

- [ ] **Step 4: Implement `StatsStrip.jsx`, `HowItWorksTeaser.jsx`, `FeatureGrid.jsx`, `CtaSection.jsx`**

Each takes no props (they import directly from `siteContent.js`), uses its own `useRef` + `useScrollReveal(ref)` to add a `.reveal` / `.reveal--visible` class pair on its root element, and renders its data array: `StatsStrip` as a row of value/label pairs, `HowItWorksTeaser` as the first 3 of the 4 `HOW_IT_WORKS_STEPS` in a numbered list with a "Lihat selengkapnya" `NavLink` to `/cara-kerja`, `FeatureGrid` as a card grid over `FEATURES` (reuse `.card` styling), `CtaSection` as a centered block with the `CTA_LINK` button.

- [ ] **Step 5: Assemble `HomePage.jsx`**

```jsx
import Hero from '../components/landing/Hero.jsx';
import StatsStrip from '../components/landing/StatsStrip.jsx';
import HowItWorksTeaser from '../components/landing/HowItWorksTeaser.jsx';
import FeatureGrid from '../components/landing/FeatureGrid.jsx';
import CtaSection from '../components/landing/CtaSection.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <HowItWorksTeaser />
      <FeatureGrid />
      <CtaSection />
    </>
  );
}
```

- [ ] **Step 6: Add landing styles to `styles.css`**

`.hero` (generous padding, `max-width: var(--maxw-page)`, centered, `.display` class using `var(--font-display)` at a large `clamp()` size), `.reveal` (`opacity: 0; transform: translateY(16px); transition: opacity .5s ease, transform .5s ease;`) and `.reveal--visible` (`opacity: 1; transform: none;`), `.stats-strip` (flex row, wraps on mobile), `.steps` (numbered list, grid on desktop), `.features-grid` (`repeat(auto-fit, minmax(240px, 1fr))`, reusing `.card`), `.cta-section` (centered, `var(--card)` background block). Wrap the `.reveal` transition in `@media (prefers-reduced-motion: no-preference)` so motion-reduced users get no transition at all (their `visible` state is already `true` from Step 2, so content shows immediately either way, but this avoids the CSS transition firing a jump).

- [ ] **Step 7: Verify**

Run: `cd frontend && npm run build`
Expected: builds clean. Manually: open `/`, scroll through — each section fades/slides in once; resize to 375px/768px/1024px/1440px and confirm no horizontal scroll and the feature grid reflows; in devtools, enable "prefers-reduced-motion: reduce" and reload — every section is visible immediately with no fade-in delay.

- [ ] **Step 8: Commit**

Save all files from this task.

---

### Task 6: Cara Kerja (How It Works) page

**Files:**
- Modify: `frontend/src/data/siteContent.js` (add `PIPELINE_STAGES`, `CONTEXT_EXPLANATION`)
- Modify: `frontend/src/pages/HowItWorksPage.jsx`
- Modify: `frontend/src/styles.css` (append pipeline diagram rules)

**Interfaces:**
- Consumes: `HOW_IT_WORKS_STEPS` (Task 5) for the summary recap at the top of this page; `useScrollReveal` (Task 5).
- Produces: `PIPELINE_STAGES: Array<{ title: string, detail: string }>` — a longer, more technical version of the 4 steps, consumed only by this page.

- [ ] **Step 1: Add `PIPELINE_STAGES` and `CONTEXT_EXPLANATION` to `siteContent.js`**

`PIPELINE_STAGES` expands each of the 4 `HOW_IT_WORKS_STEPS` into implementation-grounded detail, e.g. the second stage's `detail` mentions the per-class confidence thresholds (`conf_per_class.json`) and the ground-plane/known-height distance estimation (`distance_est.py`) by name. `CONTEXT_EXPLANATION` is a single `{ title, desc }` describing the separate indoor/outdoor + weather model (`smart_glasses.onnx`, surfaced in the running app as the existing `ContextChip` component) and that it is optional hardware (absent gracefully when not installed, matching `ContextChip`'s own `if (context === null) return null;` behavior — describe this as a real property of the system, not a caveat to apologize for).

- [ ] **Step 2: Implement `HowItWorksPage.jsx`**

A page-level `<h1>Cara Kerja Pandu</h1>` intro paragraph, then a numbered sequence over `PIPELINE_STAGES` (each stage title + detail, reusing the `.steps` styling from Task 5 but in its fuller single-column form), then a `.card` section built from `CONTEXT_EXPLANATION`, then a closing `CtaSection` (reused from `components/landing/CtaSection.jsx`) inviting the reader to `/aplikasi`.

- [ ] **Step 3: Add any page-specific styles needed to `styles.css`**

Only if the fuller single-column stage layout needs a rule the `.steps` class from Task 5 doesn't already cover (e.g. a `.steps--detailed` modifier for wider body text, `max-width: 60ch`). Skip this step entirely if `.steps` already covers it.

- [ ] **Step 4: Verify**

Run: `cd frontend && npm run build`
Expected: builds clean. Manually: open `/cara-kerja`, confirm the 4 pipeline stages read coherently in order, the context-model section doesn't read as an apology, and the page's CTA correctly links to `/aplikasi`.

- [ ] **Step 5: Commit**

Save all files from this task.

---

### Task 7: Tentang (About) page

**Files:**
- Modify: `frontend/src/data/siteContent.js` (add `ABOUT_CONTENT`)
- Modify: `frontend/src/pages/AboutPage.jsx`

**Interfaces:**
- Consumes: nothing beyond `ABOUT_CONTENT` from `siteContent.js`.

- [ ] **Step 1: Add `ABOUT_CONTENT` to `siteContent.js`**

An object with `story` (what Pandu is and why it exists — a navigation aid for low-vision users, not a cane/companion replacement, matching the existing disclaimer already present in the old intro copy: "Pandu membantu, tetapi tidak menggantikan tongkat atau pendamping"), `accessibilityCommitment` (why Atkinson Hyperlegible, why high contrast, why text alerts have visible icons shaped differently per level — these are real, verifiable choices already in `StatusBanner.jsx`'s `ICONS` comment "Ikon berbeda bentuk untuk tiap level, jadi pesan tidak bergantung pada warna saja"), and `credits` (a short line, no invented team roster beyond what's true — if unsure who to credit by name, say "Proyek Pandu" generically rather than inventing names).

- [ ] **Step 2: Implement `AboutPage.jsx`**

Renders `ABOUT_CONTENT.story`, `.accessibilityCommitment`, and `.credits` as labeled sections (`<h1>Tentang Pandu</h1>` plus `<h2>` per section), reusing `.card` styling.

- [ ] **Step 3: Verify**

Run: `cd frontend && npm run build`
Expected: builds clean. Manually: open `/tentang`, confirm every claim on the page is one already verified elsewhere in this plan or the existing codebase (no new unverifiable claims introduced).

- [ ] **Step 4: Commit**

Save all files from this task.

---

### Task 8: Final visual QA pass and pre-delivery checklist

**Files:**
- Modify: `frontend/src/styles.css` (fixes only, as found during verification — no new sections)
- Possibly modify: any component file touched in Tasks 1–7, for fixes only

**Interfaces:**
- None new. This task fixes what verification finds; it introduces no new exported function or component.

- [ ] **Step 1: Run the full build and test suite**

Run: `cd frontend && npx vitest run && npm run build`
Expected: all tests pass, build succeeds with no warnings about unused imports left behind from the `App.jsx` → `AppPage.jsx` move.

- [ ] **Step 2: Contrast check in both themes**

For each of `--ink`/`--card`, `--muted`/`--card`, and the `--amber`/`--rose` hazard colors against `--card`, in both light and dark `data-theme`, confirm at least 4.5:1 contrast (use the browser devtools contrast checker on the rendered banner/stats/chip elements). Fix any token value found below 4.5:1 in the `styles.css` dark block from Task 2.

- [ ] **Step 3: Responsive check**

At 375px, 768px, 1024px, 1440px widths, open all four routes plus `/?kiosk=1`: confirm no horizontal scrollbar anywhere, the navbar hamburger behaves correctly at the 768px boundary, and the tool page's two-column layout (`.layout`) still collapses to one column below 960px as it did before this redesign.

- [ ] **Step 4: Keyboard and reduced-motion pass**

Tab through every page start to finish: skip link, nav links, theme toggle, CTA buttons, and (on `/aplikasi`) every existing control, confirming each shows the existing `:focus-visible` outline and nothing is a keyboard trap. Reload every landing/how-it-works page with `prefers-reduced-motion: reduce` forced in devtools and confirm all content is visible immediately with no stuck `opacity: 0` sections.

- [ ] **Step 5: Regression check against Review Focus**

Re-verify, in the running app, each of the 5 items in this plan's Review Focus section above. Fix anything that regressed.

- [ ] **Step 6: Commit**

Save all files from this task.
