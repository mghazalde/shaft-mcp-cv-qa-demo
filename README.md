# CV Website QA | SHAFT MCP

Personal portfolio demo built with AI assistance. The automation is functional QA against a local copy of the public portfolio.

Functional QA of Mohamed Ghazal's interactive CV, run on 16 December 2026. Tested a local, read-only checkout of `mghazalde/cv-website` at `fdd00ee4ddda7e8f58e8de0fe76ceb0799eeaa26`. The live HTML at https://mohamed-ghazal.pages.dev/ matched after removing the Cloudflare analytics block. The English and German CV PDFs, `specs.json`, the favicon SVG, and the social preview image matched byte for byte.

## Results

| Run | Result | Scope |
| --- | --- | --- |
| SHAFT MCP 10.4.20261213 with its Playwright engine | 16/16 functional checks; two screenshots | Same eight scenarios at desktop 1280×900 and narrow 390×844: homepage, language round-trip and persistence, theme round-trip and persistence, navigation, career roles, project cards, contact and PDF targets, and the in-page Live test UI. The last check reported 10/10 inside the site at both widths. |
| Existing Playwright suite, run separately | 23/23 selected test executions | Desktop Chrome and the suite's Pixel 7 profile for mobile-tagged tests. Covers actual EN/DE PDF downloads, skills search and API project evidence, responsive layout, selected accessibility semantics, projects, domain cards, contacts, and the performance panel's missing-data state. |

Evidence: `project/evidence/shaft-mcp-results.json`, `project/evidence/playwright-selected.json`, and two SHAFT MCP screenshots. The checks overlap; don't treat the totals as a count of unique site features.

**Mobile visual observation:** At 390×844 in Light mode, the floating CV download button briefly covers the right edge of the pipeline card's text where the card crosses the bottom-right of the viewport. Scrolling changes what sits under the floating button. See `project/evidence/mobile-width.png`. Consider reserving space for the button or moving it out of the content area at narrow widths.

**Limits:** The full existing Playwright suite exceeded the execution window and is not counted as passed. The selected run is the one included here. Narrow SHAFT viewport testing is not a physical device test. No Safari or Firefox coverage, third-party link visit or contact action, full accessibility audit, security scan, or load test. The QA run did not change the CV site or its source repository.

## Re-run SHAFT MCP

Requires Java 25 (`JAVA_HOME`), Maven, Node.js 22+, Python 3, and the Chromium build from Playwright Java 1.65.2. Official SHAFT MCP reference: https://shafthq.github.io/docs/agentic/mcp . The Maven dependency is pinned in `server/pom.xml`. Download and review dependencies before running them. The runner uses only local stdio and launches a browser for the localhost preview; it does not use an AI API key. No installer script is needed.

```sh
# From the root of this project:
git clone --branch main https://github.com/mghazalde/cv-website.git site-repo
git -C site-repo checkout --detach fdd00ee4ddda7e8f58e8de0fe76ceb0799eeaa26
mvn -f server/pom.xml org.apache.maven.plugins:maven-dependency-plugin:3.11.0:copy-dependencies -DincludeScope=runtime -DoutputDirectory=lib
"$JAVA_HOME/bin/java" -cp 'server/lib/*' com.microsoft.playwright.CLI install chromium
python3 -m http.server 4175 --bind 127.0.0.1 --directory site-repo/site
```

From another terminal in the same folder, run `node suite.mjs`. The run replaces the SHAFT JSON and screenshots under `project/evidence/`. The client starts with only the environment it needs. The server log is written to a local temporary file. Install browser system dependencies for your operating system before running; the client expects the browser to be preinstalled, and does not download it itself.

## Re-run the separate Playwright selection

```sh
cp qa.isolated.config.ts site-repo/e2e/
cd site-repo/e2e
npm ci --ignore-scripts
CHROME_PATH=/usr/bin/google-chrome npx --no-install playwright test \
  --config qa.isolated.config.ts \
  --grep 'SM-01|NAV-04|LANG-03|LANG-04|PDF-0[12]|SKL-0[1237]|PRJ-02|RSP-0[1245]|A11Y-02|CAR-02|PRF-05|CRD-02|DOM-01|LIV-05' \
  --reporter=list
```

The Playwright config starts a separate local preview on port 4180. Replace `CHROME_PATH` with your installed Chromium-based browser path. The website can read its public performance-history JSON as part of ordinary page behavior. Neither workflow runs the site's JMeter plan.
