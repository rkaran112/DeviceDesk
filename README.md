# DeviceDesk

A shared device inventory and checkout management system for software teams.

## 40-second demo

Follow a Galaxy S23 from checkout to a damaged return, then see how the team puts it back in service and finds the loan in history.

[![DeviceDesk demo showing checkout, return, maintenance and borrowing history](demo/DeviceDesk.gif)](https://github.com/rkaran112/DeviceDesk/raw/refs/heads/main/demo/DeviceDesk.mp4)

[Download the captioned MP4](https://github.com/rkaran112/DeviceDesk/raw/refs/heads/main/demo/DeviceDesk.mp4) · 40 seconds · 3 MB · No audio

## Problem

Teams share test phones, tablets and laptops, and often track them in a spreadsheet. The same device gets promised to two people, returns are forgotten, and nobody knows who had a device last. DeviceDesk gives a team coordinator one place to manage devices, record checkouts and returns, and see what is overdue.

## Features

- **Dashboard:** live totals, recent activity and devices due in the next 7 days
- **Inventory:** add, edit, delete, search and filter devices, with generated asset IDs
- **Checkout:** assign an available device with a due date and purpose
- **Return:** record the condition; damaged devices are held for maintenance until marked ready
- **History:** every checkout, searchable and filterable by active, returned or overdue
- **Double-checkout protection:** enforced by the database, not only by the UI

## Technology

| Part | Tools |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Lucide icons |
| Backend | Node.js, Express 5, Mongoose 9, MongoDB |
| Testing | Vitest, Supertest, mongodb-memory-server |

## Architecture

```mermaid
flowchart LR
    UI["React pages"] --> SVC["Service files (Axios)"]
    SVC -->|"REST + JSON"| RT["Express routes"]
    RT --> CT["Controllers"]
    CT --> MD["Mongoose models"]
    MD --> DB[("MongoDB")]
    CT -.->|"errors"| EH["Error handler"]
    EH -.->|"status + message"| SVC
```

## Database design

**devices:** `assetId` (unique), `name`, `brand`, `category`, `serialNumber` (unique), `underMaintenance`, timestamps

**checkouts:** `deviceId` (reference), `employeeName`, `employeeEmail`, `purpose`, `checkoutDate`, `dueDate`, `returnDate`, `returnCondition`, `remarks`, `status` (`active` or `returned`), timestamps

A small `counters` collection holds the last asset number, so numbers are never reused.

**Calculated, not stored.** A device is *checked out* if it has an active checkout, *in maintenance* if it is flagged, and otherwise *available*. A checkout is *overdue* if it is active and its due date has passed. Both are worked out on every read, so no background job is needed and they cannot disagree with the records.

**Timezone.** Due dates use Indian Standard Time (UTC+05:30). A device is due at 23:59:59 IST on its due date. The rule is in `server/utils/dates.js`.

### Preventing double checkouts

If two people check out the same device at the same moment, both requests can see it as available before either one saves. Disabling a button cannot prevent this, because the requests come from different browsers.

A partial unique index allows only one active checkout per device:

```js
checkoutSchema.index(
  { deviceId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);
```

MongoDB accepts one insert and rejects the other with error 11000, which the API returns as `409 This device has already been checked out.` The server builds the index before it accepts requests.

### Keeping records consistent

MongoDB transactions make a group of writes succeed or fail together. The local database script starts a one-member replica set so transactions work on one laptop.

- **Checkout and delete** both write to the same device. Checkout increments the Mongoose version field and inserts a loan. Delete checks the history and removes only unused devices. If the operations overlap, MongoDB can retry the conflicting transaction with fresh data. The losing operation then sees a missing device (404) or existing history (409).
- **Return** checks that the loan is active, closes it and flags damage in one transaction. A second return gets 409 and cannot change maintenance. A failed maintenance update leaves the loan active.
- **Mark ready** clears maintenance only after the device has been returned.

## Folder structure

```
DeviceDesk/
  client/src/
    components/   reusable UI and forms
    pages/        one file per screen
    services/     all API calls
    utils/        dates, constants and hooks
  server/
    config/       environment and database connection
    controllers/  request logic
    middleware/   ID validation and error handling
    models/       Mongoose schemas and indexes
    routes/       URL definitions
    scripts/      seed data and local database
    tests/        integration tests
    utils/        dates, status rules and search
  screenshots/
```

## Setup

You need Node.js 22.12 or newer.

**1. Install**

Open a terminal in the project root after cloning or extracting the project. Copy the example only on first setup. Keep an existing .env file.

~~~bash
cp .env.example .env
npm ci --prefix server
npm ci --prefix client
~~~

**2. Start MongoDB**

Run this in a separate terminal from the project root. The first run downloads MongoDB. Leave the terminal open. Data persists in server/.data.

~~~bash
cd server
npm run db
~~~

Transactions require a replica set. If upgrading from the previous local demo, stop the old database with Ctrl+C first, back up server/.data and run the command above. It starts a single member on port 27017 using the existing files. If using a separate MongoDB replica set or Atlas, set MONGODB_URI in .env and skip the local helper. A standalone server cannot run this version.

**3. Add sample data** (new terminal from the project root)

~~~bash
cd server
npm run seed
~~~

The script adds 12 devices and 10 checkouts to an empty database. It leaves existing records alone. The optional --reset flag deletes all DeviceDesk records and is intended only for a disposable demo database.

**4. Run the app** (two terminals from the project root)

```bash
npm run dev --prefix server    # API on http://localhost:5001/api
npm run dev --prefix client    # app on http://localhost:5173
```

### Environment variables

One `.env` file in the project root serves both apps.

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | API port | `5001` |
| `MONGODB_URI` | Database connection | `mongodb://127.0.0.1:27017/devicedesk` |
| `CLIENT_URL` | The only origin CORS allows | `http://localhost:5173` |
| `VITE_API_URL` | API address used by the browser | `http://localhost:5001/api` |

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/devices` | List devices; accepts `search`, `status`, `category` |
| GET | `/api/devices/:id` | One device with its borrowing history |
| POST | `/api/devices` | Add a device |
| PUT | `/api/devices/:id` | Edit a device, or mark it ready with `{ "underMaintenance": false }` |
| DELETE | `/api/devices/:id` | Delete a device that was never borrowed |
| GET | `/api/checkouts` | List checkouts; accepts `search`, `status` |
| POST | `/api/checkouts` | Check out a device |
| PATCH | `/api/checkouts/:id/return` | Return a device |
| GET | `/api/dashboard` | Totals, recent activity and upcoming returns |

Success returns `{ "success": true, "data": ... }`. Failure returns `{ "success": false, "message": "..." }`, with an `errors` object for invalid fields.

Status codes used: 200, 201, 400 (invalid input), 404 (not found), 409 (conflict), 413 (request too large) and 500.

## Testing

```bash
cd server
npm test
cd ../client
npm run build
```

The tests start their own temporary MongoDB replica set, so they never touch development data.

**Result on 22 December 2026: 40 of 40 tests passed** (Node 22.17, Windows 11). They cover validation, duplicates, returns, overdue detection, maintenance, deletion rules, dashboard totals and error handling. One test sends two checkouts for the same device at once and confirms one 201, one 409 and a single active record. Other tests cover conflicting return conditions, rollback on failure, checkout during deletion, duplicate deletion, malformed inputs and missing device references.

![Test results](screenshots/test-results.png)

## Screenshots

**Dashboard**
![Dashboard](screenshots/dashboard.png)

**Inventory**
![Inventory](screenshots/inventory.png)

**Checkout form**
![Checkout form](screenshots/checkout-form.png)

**Borrowing history**
![Borrowing history](screenshots/borrowing-history.png)

**Mobile inventory and history**
<img src="screenshots/mobile-inventory.png" width="300" alt="Mobile inventory"> <img src="screenshots/mobile-history.png" width="300" alt="Mobile history showing transaction details">

## Code0 development experience

I used Code0 during five development activities to review validation, API handling, React components, concurrency and automated testing. AI-assisted suggestions were evaluated against the implementation and test results.

I developed DeviceDesk with help from Claude and Codex on implementation, testing and documentation. Codex submitted the first four prompts with a summary of the relevant code. I submitted the fifth directly and asked CodeZero to review the rollback test and return controller.

| Activity | What CodeZero said | Accepted | Rejected | Check and result |
|---|---|---|---|---|
| [Schema validation](server/models/Checkout.js) | Traced four addresses correctly and pointed out that `o'brien@example.com` would be refused | Allowed apostrophes in the email rule | Nothing | Automated test: three malformed addresses return 400. Addresses with a plus sign and an apostrophe return 201. |
| [REST API](server/controllers/checkoutController.js) | Explained why a blank filter is accepted and `banana` returns 400. Suggested testing the full error reply. | Added that assertion | Its expected message left out the word "filter" | The test uses the real message, `Invalid checkout status filter`, and passes. |
| [React component](client/src/components/CheckoutTable.jsx) | Suggested a keyboard test and a separate label for each Details button | Added labels such as "Details for DD-0010, Fatima Khan" | Hiding Details on returned loans, because phones show the condition and remarks only there | Browser check at 375px: every label is different, and Enter opens the full record. |
| [Concurrency](server/controllers/checkoutController.js) | Explained that the unique index is what stops double checkouts, but got two other races wrong. A follow-up with more detail about the transactions got a corrected answer: the second return is refused with 409. | No code change needed | Its claim that a Good return can overwrite a Damaged one. Its claim that a checkout during deletion can leave a loan without a device. In the follow-up, its advice to confirm a return by checking the device version, which returns never increase. | [Tests](server/tests) for both cases pass. The second return gets 409, and the device is kept if a checkout commits first. |
| [Testing](server/tests/checkouts.test.js) | Explained that a failed maintenance write leaves the loan active and the device unchanged. Suggested also checking that the device version (`__v`) is 0. | No code change needed | The version check. Checkout already raises the version to 1, and a return never changes it. | Tried the suggestion in a temporary test. It failed with "expected 1 to be 0" although the rollback worked, so it was not added. |

I used Claude and Codex to run the API tests and browser checks summarized above.

## Known limitations

- There is no login. This is a local demonstration, so the API listens only on this computer. Do not expose it publicly.
- Lists are not paginated, which suits a team inventory but not thousands of records.
- The timezone is fixed to IST.
- The frontend was checked in Chromium. The repository has no automated frontend test suite.

## Future improvements

- Coordinator login and an audit trail of who recorded each action
- Pagination and CSV export
- Extending the due date of an active checkout
- Automated frontend tests for checkout and return
