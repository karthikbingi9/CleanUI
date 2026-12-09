# CleanUI — Attendance Calculator

A lightweight attendance planner for college students. Enter class totals on Calculator, track individual courses on Subjects, or explore future absences and attended classes in Simulator. Subject totals are weighted by class count. Simulator starts from the calculator and leaves saved records untouched.

## Local installation

Use Node.js 24 LTS and npm.

```sh
git clone https://github.com/karthikbingi9/CleanUI.git
cd CleanUI
npm install
npm test
npm start
```

Open http://localhost:3000. Set PORT to change the listening port, for example `PORT=8001 npm start`. The UI uses system light/dark preferences until you choose a theme. Valid calculator values, subjects and theme are stored in this browser under the site's origin. Clearing site data removes them.

## Calculations

With A attended, C conducted, and target fraction t, the current attendance is 100 × A / C. The attendance margin is the current percentage minus the target in percentage points. Below target, attend ceil((tC − A)/(1 − t)) classes. On target, floor(A/t − C) absences are available. Eligibility and integer class bounds use scaled integers before display rounding. With no classes, the percentage is undefined and appears as a dash. After any absence a 100% target cannot be reached in finite time.

Counts must be integers between 0 and one billion, including the combined total. Targets accept up to two decimals from 0.01 through 100.

## API

| Method and path | Result |
| --- | --- |
| GET / | Browser app |
| GET /health | Health status |
| GET /api/info | App name and version |
| POST /api/calculate | Statistics for attended, conducted and optional target |
| POST /api/simulate | Forecast using the same fields plus futureAttended and futureMissed |

```sh
curl -s http://localhost:3000/health
curl -s http://localhost:3000/api/calculate -H 'Content-Type: application/json' -d '{"attended":16,"conducted":20,"target":75}'
```

Both POST endpoints require JSON numbers. Invalid inputs return HTTP 400. Unsupported content types return 415.

## Deployment

On Ubuntu or EC2 with Docker installed, run from the repository root:

```sh
docker build -t cleanui .
docker run -d --name cleanui --restart unless-stopped -p 3000:3000 cleanui
curl -fsS http://localhost:3000/health
docker inspect --format '{{.State.Health.Status}}' cleanui
```

When serving through a reverse proxy on the same machine, publish on 127.0.0.1:3000:3000 and forward the HTTPS site's requests there. The image runs Node as a non-root user and receives shutdown signals directly.

For Jenkins, use an agent with Node.js, npm and Docker access. Check out main, run `npm ci`, then `npm test`, then `docker build -t cleanui .`. The dependency-free test runner starts its own HTTP server on an available port.

## Source

Shared formulas live in src/attendance.js, Express routes in server.js, browser assets in public/, and automated checks in tests/. Selected Lucide SVG icons and their license are included in public/assets/.
