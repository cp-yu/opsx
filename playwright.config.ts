import { defineConfig, devices } from '@playwright/test'

const port = 43118

export default defineConfig({
  testDir: './test/e2e',
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  globalTeardown: './test/e2e/cleanup-generated-cache.mjs',
  use: {
    baseURL: `http://localhost:${port}`,
    colorScheme: 'light',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      grep: /opens relative Contract references|browses Element Contracts|opens an Authored View|keeps View source|browses Full Model|scopes an Authored View projection and keeps its focus breadcrumb|handles ADDED projection|opens ADDED element details|refreshes the model through HMR|renders each Change presentation mode|fits the diagram after switching|renders four-state diff visuals|expands in place|bounded projection request count|double-click navigation settles|browses the complete candidate model|reviews candidate changes in diff-only mode|shows the candidate card on the landing page|opens an active change from the landing page|deep links model=candidate and round-trips the presentation mode|applies kind presentation|keeps operation color|exports a hierarchy tree|exports the current focus|exports a change source|exports without a snapshot|exports the complete model structure for file formats|lists changed Elements|shows every Acceptance Case|shows only names when zoomed out/,
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    {
      name: 'mobile',
      grep: /opens relative Contract references|mobile Contract dialog|browses Full Model|handles ADDED projection|opens ADDED element details|refreshes the model through HMR|renders each Change presentation mode|fits the diagram after switching|renders four-state diff visuals|browses the complete candidate model|reviews candidate changes in diff-only mode|shows the candidate card on the landing page|opens an active change from the landing page|deep links model=candidate and round-trips the presentation mode|applies kind presentation|keeps operation color|exports a hierarchy tree|exports the current focus|exports a change source|exports without a snapshot|exports the complete model structure for file formats|lists changed Elements|shows every Acceptance Case/,
      use: { ...devices['Pixel 7'], channel: 'chrome' },
    },
  ],
  webServer: {
    // Playwright starts webServer before globalSetup; clean before LikeC4 can open the cache.
    command: `node ../../e2e/cleanup-generated-cache.mjs && node ../../../bin/xirang.js view --port ${port}`,
    cwd: './test/fixtures/contract-browser',
    port,
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
