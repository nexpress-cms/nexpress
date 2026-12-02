# Isolated community operations pilot

This pilot connects an ordinary `create-nexpress` project to the existing
Moderator and Incident Studio owners. The community brief has three public
boards for announcements, questions, and general discussion. The announcements
board is staff-write and the other two accept member posts. Moderator evidence
comes from five synthetic comments by three authenticated members and one actual
report filed by a fourth member. The existing repeated-link threshold applies.

## Prepare a disposable project

Use a fresh `create-nexpress@0.1.42` project and a dedicated PostgreSQL database
named `developer_community` on a nondefault `127.0.0.1` port. Set `SITE_URL` to a
different loopback port for the Next production server. Provide a synthetic
`NP_SECRET` and `NP_COMMUNITY_PILOT_PASSWORD`, set `NP_EMAIL_ADAPTER=noop`,
`NP_STORAGE_ADAPTER=local`, and set `NP_STORAGE_DIR` to a temporary local
storage directory. The preparation below runs from the
generated project. `pilot_sources` points to this directory and `pilot_receipts`
points to a new private directory outside the project.

To exercise the daily report, the app needs the
[GET route wrapper](../../packages/cli/templates/snapshot/src/app/api/admin/ops/community-daily-report/route.ts)
and a matching framework build. The handoff also uses the comment report source key
exported by that build of `@nexpress/core/agents`. For a local run before publication,
use `apps/web` in a disposable, built workspace as the project directory.
Its standalone entry point is `.next/standalone/apps/web/server.js`, with the
asset links below placed under `.next/standalone/apps/web/`.

For a new standalone project, initialize the site and requester account below.
For an existing isolated Build project with the same site and requester setup,
start at the command that copies the pilot files.

```sh
pnpm dlx create-nexpress@0.1.42 developer-community
cd developer-community
pnpm install
pnpm db:generate
pnpm db:migrate
NP_ADMIN_EMAIL=requester@example.test NP_ADMIN_NAME='Pilot Requester' \
  NP_ADMIN_PASSWORD="$NP_COMMUNITY_PILOT_PASSWORD" NP_SETUP_CREATE_ADMIN=true \
  NP_ADMIN_THEME=community NP_SITE_NAME='개발자 커뮤니티' \
  NP_SETUP_RUN_MIGRATIONS=false NP_SETUP_SAMPLE_CONTENT=false \
  pnpm run setup -- --non-interactive
```

Copy the pilot files into the initialized project.

```sh
mkdir -p scripts/community-operations
cp "$pilot_sources/host.ts" src/lib/community-operations-host.ts
cp "$pilot_sources/moderation-schedule.ts" src/lib/community-operations-moderation-schedule.ts
cp "$pilot_sources/bootstrap.ts" src/lib/bootstrap.ts
cp "$pilot_sources/prepare.ts" "$pilot_sources/journey.ts" "$pilot_sources/daily-report.ts" \
  "$pilot_sources/pilot-boards.ts" "$pilot_sources/pilot-http.ts" "$pilot_sources/question-follow-up.ts" \
  "$pilot_sources/question-check.ts" "$pilot_sources/report-dismissal.ts" "$pilot_sources/report-check.ts" "$pilot_sources/finish-recovery.ts" \
  "$pilot_sources/queue-follow-up.ts" "$pilot_sources/shift-summary.ts" "$pilot_sources/saved-reports.ts" \
  "$pilot_sources/receipts.ts" scripts/community-operations/
```

Export the pilot activation and synthetic requester ID. Keep the same
environment for the command and server processes.

```sh
NP_COMMUNITY_PILOT_STAFF_ID=$(psql "$DATABASE_URL" -XAt \
  -c "SELECT id FROM np_users WHERE email = 'requester@example.test'")
test -n "$NP_COMMUNITY_PILOT_STAFF_ID"
export NP_COMMUNITY_OPERATIONS_PILOT=1 NP_COMMUNITY_PILOT_STAFF_ID
```

The host installs the observed-comment
and report sources, Incident Studio, local Admin notifications, and the
approval-bound content response path. Both staff decision sessions come from
the pilot's password endpoint. Approval and response execution verify live session
identity and original login time. The observer and collector admit no model work.

For a Build project, publish the reviewed boards with its generated
`pnpm seed:content` command if they have not been materialized yet. Then prepare
the pilot against the same local site and seed file.

```sh
pnpm exec tsx scripts/community-operations/prepare.ts "$pilot_receipts/site.json" \
  --from-build ./site-build.seed.json
```

This checks the seed IDs against the stored boards. All three must be published,
public, and reachable by their keys. The notice board must be staff-write and
the questions and general boards must be member-write. The questions board
must publish member posts immediately and allow replies. The pilot preserves
board IDs, display settings, content, and unrelated boards. A missing board or
policy conflict reports the key and field before any fixture accounts are added.

Run the standalone pilot preparation with only the receipt path.

```sh
pnpm exec tsx scripts/community-operations/prepare.ts "$pilot_receipts/site.json"
```

Preparation adopts compatible boards by key on the current site or creates the
three sample boards if the site has no boards. A partially configured site reports the missing keys.
Run preparation once in the disposable project with fresh pilot accounts.
`site.json` records `boardSource` (`adopted` or `created`) and the actual IDs.

```sh
pnpm typecheck
pnpm build
```

From the generated project, expose the standalone server and its assets on the
port in `SITE_URL`. Confirm HTTP 200 from `/api/health/ready` before recording
the journey.

```sh
ln -s "$PWD/.next/static" .next/standalone/.next/static
ln -s "$PWD/public" .next/standalone/public
HOSTNAME=127.0.0.1 PORT="${SITE_URL##*:}" node .next/standalone/server.js
```

## Optional scheduled collection

Set these variables in the isolated web and Worker environments before starting
the pilot.

```sh
export NP_ENABLE_JOBS=1 NP_COMMUNITY_PILOT_MODERATION_SITE=default
```

After the web is ready, start the existing Worker command in a separate
process. When using a framework build with the [Worker web connection
check](../../docs/jobs.md#3-producer-vs-worker), set the shared
`NP_SCHEDULER_TOKEN` and run that check first.

```sh
pnpm run worker
```

The local plugin uses the existing pg-boss plugin schedule. Every minute it
finds actual comment report events from the six most recent closed ten-minute
windows at the configured site. Closed report windows in that one-hour range
remain eligible after a Worker outage. The schedule checkpoints completed
collections in six site-scoped plugin storage slots. Each checkpoint binds the
window, configured collector identity, and exact retained comment and report
event IDs and hashes. The next tick skips an unchanged checkpoint. Late events
change the digest. Failed or unfinished collections remain eligible on the
next tick. The existing collector and Incident writer own live evidence,
current staff authority, and replay. Jobs logs identify collected and skipped
windows. The schedule produces advisory Incidents for staff review.
Quarantine and restoration use the human
approval path below. To remove the schedule, unset
`NP_COMMUNITY_PILOT_MODERATION_SITE` on both processes, restart them, and use
**Plugins → Reload all** to reconcile the saved cron entry.

## Resume from the deployed site

```sh
pnpm exec tsx scripts/community-operations/journey.ts record "$pilot_receipts"
pnpm exec tsx scripts/community-operations/journey.ts finish "$pilot_receipts"
```

`record` posts through the deployed member endpoints and writes the site,
origin, local build ID, board IDs and source, moderated thread, separate unanswered question, report,
target, and detector window to `recorded.json`.
Run it once per fresh fixture. The private lock prevents a second recording.
`finish` starts in a separate process. It checks the deployment, looks up the recorded
report ID on that site, and verifies its target and detector window. Reports
from earlier windows can remain open in the queue throughout handoff. Once the
window closes, `finish` waits in scheduled mode for two distinct Worker job logs
recording the initial collection and a subsequent unchanged-window skip. With the manual pilot
configuration, it invokes the collector and verifies the replay directly.
Both modes match the recorded report's source event against the Incidents from
that collection. Other reports and Incidents can share the window. Handoff
requires exactly one matching Incident, its actionable report evidence, and
one opening notification in the Admin feed. If the source is missing or maps
to multiple Incidents, review the window before taking action.

The two fixture staff accounts exercise the real approval, quarantine, and restore
handlers. Each action checks self-approval rejection, separate approval, and an
exact execution replay. The public comments endpoint verifies removal and
restoration, and the action journal verifies both effects. After restoration,
the requester dismisses the synthetic report in the existing community queue
and confirms public visibility again.

A completed run writes `operations-handoff.json` with the Incident path, action
and approval identifiers, original board IDs and source, verification outcomes,
the scheduled Worker job IDs when present, and the
observed zero provider-call count. After dismissal, the same staff session reads
`GET /api/admin/ops/community-daily-report`. The handoff's `dailyReport`
records the site's observation time and the visible cards with their counts,
preview links, and board or queue links. Open those paths on the recorded origin
with your own staff session. A `complete` zero means no matching work in that
card's scope. A `partial` count is a lower bound even at zero. An `unavailable`
card has a null count, and moderation access determines whether the reports
card is included.

If the deployment lacks the endpoint, access fails, or the response is invalid, the handoff records `dailyReport.state` as `unavailable` and keeps
the verified moderation evidence. Open `dailyReport.path` to retry the read.

If `finish` is interrupted, run it again with the same site, build, pilot
configuration and private receipt directory. It checks the original report
event, the requester's plan and approval, the containment, and the public
thread. A verified quarantine can resume at restoration. A verified restore
can resume at report dismissal or handoff verification. A timeout reading
JSON during `finish` gets one more read in the same session.

Only the process that reserves a quarantine or restore plan in the receipt
directory may submit it. If a previous session has an unfinished plan,
`finish` prints its Incident and approval paths for staff review. Executing
that plan requires the original requester session. If the process stopped
before the plan request was confirmed, check the Incident before taking
further action. Keep the reservation files with the recording.

## Read the shift handoff

From the project directory, point the summary at the original private receipts.

```sh
pnpm exec tsx scripts/community-operations/shift-summary.ts "$pilot_receipts"
```

The command reads local files and prints to standard output. It works with the
web server and Worker stopped. **Needs follow-up** includes pending replies and
dismissals, delayed or unconfirmed queues, and saved preview links with no
subsequent receipt. **Verified outcomes** includes official answers, public replies, report resolutions and queues
last observed clear within the report window.

Counts at the top come from the most recent shift close, or from the original
handoff on the first shift. Each question, report or delayed queue seen in a
saved preview carries forward with the time it was last listed. If it drops out
of later previews, it stays under **Needs follow-up** until a receipt verifies
the reply, report resolution or queue clearance. A later listing of the same link
returns it to **Needs follow-up** with the earlier outcome available for review.

A reply shows the saved report time, a dismissal shows its resolution time, and a queue shows
its latest check time and the report time when available. A pending dismissal
has no recorded time. A later unavailable queue check supersedes an earlier
clear result. Open the live daily report for changes since these observations.
If a receipt is unreadable or belongs to another deployment, the command exits
with the filename so the operator can check the directory.

At the start of a shift, run the same command from the deployed pilot project
with its configured `SITE_URL`, `NP_COMMUNITY_OPERATIONS_PILOT=1`, and fixture
password. Start the local web server first.

```sh
pnpm exec tsx scripts/community-operations/shift-summary.ts "$pilot_receipts" --live
```

Live mode checks the handoff site, origin and local build ID, signs in as the
pilot requester, and reads the staff daily report once. **Listed in current
preview** shows which links have appeared since that saved preview and the
last recorded action for each. A newly listed link can belong to older work.
**Needs confirmation** keeps unresolved items from earlier shifts, including
those missing from the latest close, and identifies gaps in coverage. A verified
outcome appears once under **Verified outcomes** when its link is absent and no
later saved preview has listed it again. If login or the current read fails,
the card is unavailable or omitted, or the report predates the evidence, the
item appears under **Needs confirmation** with its recorded result and time. A
failed recheck also shows the last known observation when available. Both modes
print to standard output and leave the receipts intact.

### Close a shift

At the end of the shift, use the same pilot settings and receipt directory.

```sh
pnpm exec tsx scripts/community-operations/shift-summary.ts "$pilot_receipts" --close
```

The command reads the staff report once and saves it in a private
`shift-close-<report-time-in-milliseconds>.json` file. The next offline
summary and live comparison use the close with the newest report timestamp.
For example, a question listed at close appears as **still listed** on the
next live read. A question missing from the most recent close is **new to the
preview** if it reappears, even when an older close already recorded it.
The original handoff and follow-up receipts still supply the action history.

The close records each card's coverage. A partial card keeps its lower bound,
and an unavailable or omitted card supplies no comparison for that category.
If the read fails, every source is unavailable, or the report predates the
saved evidence, the command exits with an error and keeps the last close.
Concurrent saves of the same report share one file. If two different reports
have the same timestamp, the first saved report is preserved and the conflict
is reported.

## Answer a question from the current report

The default `record` creates one unanswered question. To exercise selection
in a fresh pilot, run `journey.ts record "$pilot_receipts" --two-questions`
in the recording step above, then run `finish` as usual.

On the recorded site, sign in as a site administrator, open `/admin/ops`,
and select **View report JSON**. Refresh the report to see questions posted
since the original handoff. From the **questions** card, copy the chosen
`items[].href` into `question_path` and save your reply as a UTF-8 Markdown
file. Use the original receipt directory.

```sh
pnpm exec tsx scripts/community-operations/journey.ts answer "$pilot_receipts" "$question_path" ./reply.md
```

The command opens the selected thread and checks that the same question
is listed in a fresh report. It posts your text with the existing
`member-one` account. One final line ending in the file is optional. The
command checks the public reply and verifies that the selected question has
left the preview. The receipt records the unanswered counts observed before
and after the reply. For example, if another member posts a new question
while you answer, both counts can be two.

With more than 50 public questions, the report counts unanswered threads
among the newest 50. An operator can select any question in its preview
of up to three links. The command and receipt identify the scope of each
sampled count before and after posting. As new threads enter the sample,
the count can stay the same or increase even after a verified reply. Choosing a
new question leaves the original handoff intact. An explicit selection also
works if the report was unavailable at handoff and has since recovered.

On the original single-question fixture, `answer "$pilot_receipts"` still
uses the sample database reply when both the handoff and current report are
complete and list the recorded question as the sole unanswered item. For this
sample, a complete follow-up report must show zero unanswered questions.

Use the same private receipt directory, question path and reply text on
retry. The primary question keeps `question-follow-up.json`. Other
questions use `question-follow-up-<uuid>.json`. Each file reserves one
submission before the HTTP request and records the member, reply, and
before/after report observations. As soon as the POST returns a reply ID,
the command saves it in a private `.response` file beside the reservation.
If the public thread or daily report cannot be read, rerun the same command
with that directory. It finds the saved ID in the public thread and checks
its author and Markdown body, even after other members join the discussion.
Successful verification records the ID in the main receipt and removes the
temporary response file. Later replays preserve the verified counts and
receipt. A changed or missing reply fails verification.

If the POST response was lost before a reply ID was saved, recovery requires
exactly one public reply that matches the reservation. If the thread is
empty or has several replies, inspect it alongside the pending receipt.
Rerunning the command with the same receipt never submits another reply.

## Recheck a question from an earlier shift

Copy the question link from the saved shift summary into `question_path`. From
the pilot project, run the command with the original private receipt directory.

```sh
pnpm exec tsx scripts/community-operations/journey.ts check-question "$pilot_receipts" "$question_path"
```

The command reads the public question and its board anonymously and needs no
fixture password. An official
answer or a visible reply by any member moves the question to **Verified
outcomes** with the answer or reply time. A public question with neither stays
under **Needs follow-up**. If the question has moved boards, is no longer
public, or a required read fails, its status is unconfirmed.

Each check saves the question ID, deployment, check time and outcome. Repeated
checks show one entry in the shift summary. An earlier operator reply reservation
keeps its own verification status. To verify that particular submission, rerun
the original `answer` command with the same reply file.

## Recheck a report from an earlier shift

Copy a report link from the original handoff or a saved shift close into
`report_path`. Use the original private receipt directory.

```sh
pnpm exec tsx scripts/community-operations/journey.ts check-report "$pilot_receipts" "$report_path"
```

The command signs in as the pilot requester and looks up that report ID in the
staff moderation queue, including resolved reports. An open report stays under
**Needs follow-up**. A resolved report shows the recorded action and resolution
time under **Verified outcomes**, including decisions made by another moderator.
A missing row, denied request or failed lookup leaves the status unconfirmed.

Each check saves a private observation with the report ID, deployment, check
time and outcome. The next shift summary shows the latest observation once per
report. Use the separate dismissal command to submit a moderation decision.

## Dismiss a report from the current report queue

On the recorded site, open **View report JSON** in Admin Ops. The **reports**
card shows reports that have been open for at least 24 hours. Staff with
moderation access can open a link to review the report and its target before
choosing dismissal.
Copy the exact `items[].href` into `report_path` and use the original private
receipt directory.

```sh
pnpm exec tsx scripts/community-operations/journey.ts dismiss-report "$pilot_receipts" "$report_path"
```

The pilot signs in as the configured requester and checks the selection against
the current reports card. The existing staff API dismisses that one report.
The command reads back the same queue row, checks the staff ID and resolution
time, and confirms the item has left the report preview. The private
`report-dismissal-<uuid>.json` beside the original handoff records the result.

If verification is interrupted, rerun with the same directory and link.
The command reads the queue to verify the reserved dismissal. If the report
is still open or another staff member resolved it, inspect the row in Admin.

## Recheck a delayed queue

Copy the Jobs link from the shift summary or the **Delayed jobs** card in the
current daily report. Use the original private receipt directory. For example,
when the card lists `content.afterSave`, run

```sh
pnpm exec tsx scripts/community-operations/journey.ts check-queue "$pilot_receipts" '/admin/jobs?name=content.afterSave'
```

Each invocation reads the current site's daily report with the pilot staff
session. On the first check, the most recent positive count for that queue
in the original handoff or any shift close from the same deployment supplies
the baseline. If the queue first appears in the live report, its positive
count supplies the baseline. The first check writes `first.json` under
`queue-follow-up-<queue>/`. Rerun with the same link to save another dated
observation against that baseline. Each observation records the report times,
coverage, queue counts and local check time. An exact numeric change requires
two complete observations at different times. If the live report predates the
latest saved report, the command exits before saving a check.

A positive count means jobs are still delayed. A complete zero means the
delay has cleared within the report's rolling 24-hour scope for retained site
jobs at least 15 minutes past their eligible start. With partial coverage
(up to 1,000 jobs) the count is a lower bound. A partial zero or unavailable
source leaves clearance unconfirmed. For a previously observed delay, a login
or report read failure saves the check time with a null count and null report
time. Queue inspection uses the staff report's read-only endpoint.
