# MyLawKaki

MyLawKaki is a responsive web-based system for employment law enquiries in Peninsular Malaysia. The FYP I demonstration uses synthetic accounts. The client screens prioritise mobile use. The lawyer and administrator screens prioritise desktop use.

## Local mode

```sh
npm ci
npm run dev -- -p 3100
```

Open http://localhost:3100. The sign-in sheet offers Demo user, Sample lawyer and Administrator shortcuts. Sign out before switching roles. Use the same browser profile for the complete walkthrough.

```sh
npm run lint
npm test
npm run build
```

Use Node.js 24 or newer for the TypeScript unit tests. For the three independent browser scenarios, run the server on port 3100, then in another terminal run the following commands.

```sh
npx playwright install chromium
npm run test:browser
```

Set `MLK_BROWSER=chrome` to use an installed Chrome browser or `MLK_URL` to override the local URL. The tests use isolated browser profiles with synthetic data. One test injects a withdrawal during checkout and two use fixtures for time-dependent events.

## Paired mode

Use Node.js 24 and run `npm ci` and `npm run build`. Then run one command in the project directory.

- `npm run shared` runs on the loopback interface for two independent browser profiles on one computer.
- `npm run shared:lan` starts a private-network HTTPS server. Both devices must be able to reach that host. The computer selects a private IPv4 address. Set `MLK_HOST` to its Wi-Fi address if the wrong interface is chosen. Port 3100 is the default. Set `PORT` to use another port.

Open the printed **user** invitation on the phone, **l1** (Nurul Aisyah Rahman) or **l3** (Priya Nair) in a different browser on the computer, and **admin** in a separate profile for payment review. The other invitations correspond to the other sample lawyers. The unadorned home address opens the local demonstration. Keep the full invitation private. Each link gives access to the corresponding sample role. Use synthetic information only.

The LAN command accepts `MLK_CERT` and `MLK_KEY` paths for a certificate and private key that the devices trust. Otherwise OpenSSL creates a local development certificate. Devices may require a trusted certificate for HTTPS and browser cryptography. No trust settings are changed by this command. Stop the server with Ctrl+C.

A single sample client can exchange reviewed summaries, chat messages and booking updates with the invited lawyers. The server polls no external service. Each open tab checks for changes about once a second. The server rejects stale writes. If a conflict is reported, review the refreshed record before retrying. Private drafts, masked AI history and unshared uploads remain local to the client browser. Shared uploads are encrypted on the server and checked against a current grant on each download. Previously downloaded copies cannot be recalled. Administrator transaction views omit the message and file contents.

The SQLite database, invitation secret and generated TLS files are stored outside the repository in `~/.mylawkaki-paired`. For a new isolated demonstration, choose a new private directory using `MLK_DATA_DIR` and use a fresh browser profile. Keep the secret together with the database. This is an invitation-based demonstration, without production identity checks or live calls.

After building, run `npm run test:shared` for the isolated client, lawyer and administrator test. It starts its own temporary server and database. Set `MLK_BROWSER=chrome` to use an installed Chrome browser.

## Main workflow

1. Ask AI selects a prepared reply by role and topic. The suggested follow-ups reuse the recent topic. The browser masks recognised identifiers. Registered users keep a masked copy in browser history.
2. In My cases, create a private case and choose supporting materials. In Lawyers, select up to three verified sample profiles and review the screening summary. Screening requests contain the reviewed summary and omit originals.
3. As the lawyer, request clarification, decline, or choose Available to talk. This opens free text chat. After each side sends a message the lawyer can keep text only or offer a paid consultation for that enquiry. The client can accept by selecting a 30-minute slot in Malaysia time. Booking a consultation does not establish formal representation. Each lawyer's response is independent. The client may book several lawyers at non-overlapping times.
4. Complete SandboxPay or use an available consultation credit to confirm the appointment. Checkout holds the slot for up to ten minutes and checks both participants again before confirmation. An offer can be withdrawn before payment. After booking, the client can separately authorise selected originals for that lawyer.
5. The lawyer may accept a time proposed by the client or propose a delay. A delay takes effect only if the client agrees and both calendars are still clear. The original time applies until then. Both participants must enter the simulated room during the agreed window. The lawyer may mark the appointment complete once the window closes. After completion, the client can leave private feedback and the fee becomes eligible for simulated settlement 48 hours later.
6. A client can cancel before the start or request a refund after the window closes if either participant missed it. Both paths restore the payment or credit, end file access and keep the free conversation available.

The lawyer uses a single Consultations list for screening, text chat, shared files, video appointment follow-up and private feedback. Calendar sets bookable times. Profile manages the public listing, verification submission and the labelled Featured promotion. Verified listings show practice labels and public sample reviews.

The administrator reviews lawyer applications, publishes or withdraws law updates, and can suspend or reactivate public accounts. The Payments page shows sandbox transactions, refund status and receipts. The client initiates eligible booking cancellations from the consultation.

## Demonstration limits

- Ask AI uses scripted responses. It does not call an external model.
- Local mode uses mock sign-in and role switching. IndexedDB stores the originals and a non-exportable browser-local AES-GCM key. Only paired mode synchronises selected records across browsers.
- SandboxPay displays simulated card, FPX and e-wallet flows. Use synthetic test data. The sample card `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, and the test code is `123456`.
- Video, settlement eligibility and email delivery are simulated. There are no real money transfers or recordings.
- English, Bahasa Melayu and Chinese are available for core screens. Sample content may remain in English.
- In local mode, Account → Reset demo data restores the sample records. Erase my data on this device removes prototype data stored in that browser.
