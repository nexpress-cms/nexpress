# NexPress public site design QA

## Scroll scenes

Chrome rendered the static export with WebGL2 and SwiftShader. The checks used the English and Korean routes with desktop and mobile viewports. The desktop pass used 1360 × 840 CSS pixels. Mobile checks covered both pages in both languages at 390 px and both Korean pages at 320 px.

| Surface      | Render and interaction checks                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Homepage     | The three pieces of the Admin mark separate as the drawing rotates. Reversing the scroll returns it to the starting pose. The timeline sits below the drawing.                 |
| Agent Studio | The revision sheets separate and the scan crosses the diff. The graphic has its own space beneath the Studio link. The example still switches to the selected ChangeSet stage. |
| Developers   | The terminal keycap, circuit board and base move into registration. Switching to Terminal reveals the existing commands.                                                       |

The browser checks counted WebGL draws while scrolling, after scrolling stopped and while the hero was outside the viewport. The idle and offscreen hero issued no additional draws. A live change to reduced motion kept a single pose until the preference changed back. Losing the WebGL context displayed the static illustration, and restoring it rendered the current pose. With WebGL2 unavailable at startup, the developer page displayed its CSS illustration and its setup selector worked.

The earlier product-flow pass also covered the search-result disclosure, full agent prompt, language links and exact prompt and terminal payloads delivered to a test clipboard. SwiftShader and responsive desktop Chrome do not measure frame rate on physical mobile GPUs.

## Verification

The repository verify gate completed 115 tasks. Repository lint completed 42 tasks. The final visual adjustment also passed the site's production build, typecheck and browser checks. The [local motion QA results](/tmp/np-three-site-qa/final-results.log), [repository verify log](/tmp/np-three-site-qa/verify.log) and [lint log](/tmp/np-three-site-qa/final-lint.log) record the run.

## Localized guides

The static export contains the home, quickstart, site build, connection, Studio and deployment pages in both languages. The sitemap and metadata with a test origin include both site build URLs and their English, Korean and default-language alternates. Every local link and section fragment resolved in the export.

Chrome followed the homepage’s Studio link, switched languages on the same article, opened the site brief from the quickstart, and followed the article contents and next-guide links. The six guide pages rendered their WebGL illustrations, and their copy controls delivered the visible prompt or command to a test clipboard. All ten pages fit 320 px and 390 px viewports. [Guide browser results](/tmp/np-site-guides-qa/browser.log)

The [repository verification](/tmp/np-site-guides-qa/verify-rerun.log) completed all 115 tasks, and the [repository lint run](/tmp/np-site-guides-qa/lint.log) completed all 42. The [origin-configured build](/tmp/np-site-guides-qa/metadata-build.log) lists the localized static routes.

The site build guide was checked at 320, 390 and 1440 px. Both translations displayed three distinct layouts and copied the brief, selection and verification prompts. Browser navigation covered the homepage, the existing quickstart anchor, same-guide language switching and continuation to Agent Gateway. All internal links and fragment targets resolved across the twelve pages.

## Workshop calendar and Agent Studio policy comparison

The workshop guide links to a [four-file source patch](public/examples/workshop-calendar.patch) checked against a fresh `create-nexpress@0.1.42` project. On NexPress 0.4.7 with an isolated PostgreSQL database, a staff user published the December 12 venue change in Admin. Signed-out Chromium showed Riverside Studio on December 5 and Harbor Studio on December 12. The first record's modification time stayed the same. A draft session and a private published session were absent from the public calendar.

The policy example uses two probes from the Studio simulation. The same sample policy blocks new automatic quarantines at 00:00 UTC and permits consideration at 06:00 UTC. The real policy evaluator and PostgreSQL policy/quarantine tests covered these boundaries. The homepage controls are illustrative.

Chromium exercised all four workshop steps, changed the policy time by keyboard and followed the WordPress, translation, Gateway and Studio links in both languages at 320, 390 and 1440 px. Both localized build guides downloaded the checked patch. The [browser results](/tmp/nexpress-home-checks.vLFp9n/browser.log) and [signed-out CMS result](/private/tmp/np-workshop.TVvxV8/after.json) capture the checks.
