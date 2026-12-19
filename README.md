# MyLawKaki

MyLawKaki is a mobile-first Next.js prototype for Malaysian employment-law information and lawyer enquiries. It runs with sample accounts and browser storage.

## Run the prototype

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

## Main workflow

1. Ask AI demonstrates prepared employment-law answers and pattern-based identifier masking. Registered users keep a masked copy in browser history.
2. In My cases, create a private case and choose supporting materials. In Lawyers, select up to three verified sample profiles and review the screening summary. Screening requests contain the reviewed summary and omit originals.
3. As the lawyer, request clarification, decline, or choose Available to talk. This opens free text chat. After each side sends a message the lawyer can keep text only or offer a paid consultation for that enquiry. The client can accept by selecting a 30-minute slot in Malaysia time. Booking a consultation does not establish formal representation. Each lawyer's response is independent. The client may book several lawyers at non-overlapping times.
4. Complete SandboxPay or use an available consultation credit to confirm the appointment. Checkout holds the slot for up to ten minutes and checks both participants again before confirmation. An offer can be withdrawn before payment. After booking, the client can separately authorise selected originals for that lawyer.
5. The lawyer may accept a proposed time change or add a delay before the room opens if the revised window fits. A cancellation before opening, or a refund after an unopened demo window, releases the slot, clears its file share and returns the sandbox payment or credit. After an opened window ends, the lawyer can mark the consultation complete. The fee becomes eligible for simulated settlement after 48 hours, and the client can leave private feedback.

The lawyer uses a single Consultations list for screening, text chat, shared files, video appointment follow-up and private feedback. Calendar sets bookable times. Profile manages the public listing, verification submission and the labelled Featured promotion. Verified listings show practice labels and public sample reviews.

The administrator reviews lawyer applications, publishes or withdraws law updates, and can suspend or reactivate public accounts. The Payments page shows sandbox transactions, refund status and receipts. The client initiates eligible booking cancellations from the consultation.

## Prototype limits

- Ask AI uses scripted responses. It does not call an external model.
- Mock sign-in and the role screens use the same browser. Encrypted originals are stored in IndexedDB with a non-exportable browser-local AES-GCM key. Cross-device delivery and production authorisation need a backend.
- SandboxPay displays simulated card, FPX and e-wallet flows. Use synthetic test data. The sample card `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, and the test code is `123456`.
- Video, settlement eligibility and email delivery are simulated. There are no real money transfers or recordings.
- English, Bahasa Melayu and Chinese are available for core screens. Sample content may remain in English.
- Account → Reset demo data restores the sample records. Erase my data on this device removes prototype data stored in that browser.
