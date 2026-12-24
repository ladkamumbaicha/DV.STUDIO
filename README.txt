Passkeys and automatic locking
Deploy the entire project with npm install on Vercel using Node 22 or 24. Keep DV_PIN and MONGODB_URI. Set DV_ORIGIN to the exact public HTTPS origin you use, such as https://studio.example.com, if it differs from VERCEL_PROJECT_PRODUCTION_URL. Always enroll and log in on that same domain. Use a strong private PIN.

Sign in with the PIN. Settings → Face & fingerprint unlock → confirm PIN → Add passkey → Verify on this device. Follow the device prompt. Lock and choose Unlock with passkey. The device chooses the verification method and may allow the device passcode. Passkeys may sync through a password manager. Disable all passkeys in the same menu to revoke them on this domain. Remove any leftover saved credentials from your device separately.

The 10-minute idle lock reloads the page and discards unsaved edits. Sign in again on reload. Sessions last at most 12 hours. MongoDB needs readWrite and index creation on dv_auth. This collection holds public keys, temporary challenges, rate limits and sessions separately from business data. Deleting studio records does not remove login credentials. Use Disable all passkeys separately. No fingerprint images or facial scans are sent to DV Studio.

DV Studio · MongoDB edition

Keep your current Vercel project, environment variables and MongoDB database. See README-MONGODB.txt for setup. Deploy the entire extracted folder with index.html at the project root. Do not publish credentials or backups.

Rentals → Start rental
Choose a website, client and start and end date and time in IST. The suggested rate for new sessions is ₹250 per hour. Change it on the form or in Studio settings. A 90-minute session costs ₹375. Both dates can span midnight. Leaving the end blank starts an open timer. Use Manage to change the end or stop early. The timer excludes paused time without moving a fixed end. Rates already stored on existing invoices and active sessions are preserved.

For past sessions, saving shows the new invoice immediately. For future sessions the dashboard creates the invoice at the end, or at the next opening if the dashboard was closed. The invoice uses the scheduled end time even if you reopen later. These timers handle billing only. They do not switch customers' websites on or off.

The animated cursor ring follows a mouse and hides on touch screens, in dialogs, during typing and when reduced motion is enabled.

Export backups before switching deployments. The same URL and database are required for shared phone and desktop records. The Excel CSV option exports the current report. For Canva, import the downloaded PPTX. Email and WhatsApp open a draft or share menu for your confirmation.

Studio settings → Export Excel downloads an .xlsx workbook with Invoices, Sales, Rentals, Payments and Rewards. Times are in IST. Voided records remain visible for audit. Filter the Status column to exclude them.

UPI payment QR

Open Billing and select an unpaid or partly paid invoice. Choose View QR next to Record payment. If you see Set up QR, enter the receiving UPI ID shown in your UPI app and choose Save and show QR. Check the receiver and balance before sharing. Saving a UPI ID when the profile has none also makes it available to other open bills with no ID.

An existing invoice keeps its own valid UPI ID. If it has no ID, it uses the current profile. Use My profile → Edit profile to set the ID for future invoices. A new or previously unconfigured profile can also start with the DV_UPI_ID environment variable. Clearing the profile ID turns off this default. No receiving address is hardcoded. A malformed ID on an existing invoice needs confirmation on that invoice.

The code is generated locally in the invoice, printed bill, PDF and Canva PPTX. The amount follows the outstanding balance. Paid and void invoices have no payment code. Verify each payment independently before recording it. Previously downloaded PDFs and Canva files stay unchanged. Download a fresh copy after adding your ID, changing amounts or recording a payment.

Dashboard update

• The profile badge opens My profile. Review collected payments, unpaid invoice balances, customers and available DV Coins. Select Edit profile to change seller details and your UPI ID for new invoices.
• The gear opens Studio settings. It contains billing defaults, numbering, coin rules, alerts, exports, backup and recovery controls.
• Date and time fields open the studio calendar. Pick a day and enter an hour and minute, then select AM or PM. All times use IST. On a rental end, +1 hr, +2 hr and +4 hr count from the selected start, including across midnight. Payment dates include seconds.
• Rentals accept advances, instalments and a due date. Use Manage → Payment & due date for a booking, or Record payment on the final invoice. Select Cash, Bank transfer, UPI, Card, Cheque or Other. Cash can use the generated receipt number. Enter a reference for other methods. The dashboard records payments that you have independently verified.
• A booking's payments appear in Billing → Payments and move to the final invoice when the session ends. If a session ends early, check for any excess payment and handle any refund separately. Voiding a payment corrects a record and never sends money.
• Use the exact customer name to apply DV Coins on sales and rentals. One DV Coin gives ₹2 off. A booking reserves the coins until invoiced. New invoices award coins on the net invoice amount when issued. The bill shows earned coins and any available after full payment under that bill's earning rule.
• Review the bell or the Overview banner for unpaid amounts due today or overdue. In-dashboard alerts use the date in India. They include partial payments and flagged rental estimates. They update while the dashboard is open and on your next visit. Optional device reminders use Web Push. No customer messages are sent.
• Settings → Delete data opens a confirmation screen and offers an optional JSON backup. Type DELETE and choose Delete server data to remove the current studio workspace from MongoDB. This resets the server's invoices, numbering, active rentals, payments, customers, coins, sites and saved profile. Your PIN, deployment configuration, downloaded files, local browser storage, other databases and any provider-managed backups remain untouched. Avoid reusing old invoice numbers by setting the next number before creating a new bill. If records change during confirmation, reload and review them first.
• Deploy the entire folder so the updated API and dashboard match. Close older tabs and reload the same deployment on all devices.


Photoshop photo sales
Open Sales → Photo sale or select Photoshop photos in New sale. Enter a client, quantity and unit price. There is no photo name or upload. The fixed service description, number of photos, rate and subtotal appear on the bill. Sales → Photos shows the photo invoices. Standard discounts, DV Coins, payment history and due dates still apply.

Outstanding
The card shows the combined unpaid and partially paid invoice balance. Click it to open those invoices. Its 14-day graph estimates each closing balance using invoice dates, payments, voids and the latest edited totals. Deposits recorded before an invoice reduce the amount when that invoice starts. Open booking estimates stay in Payment alerts until invoiced.

Device notifications on Vercel
1. Keep MONGODB_URI, DV_PIN and any existing MONGODB_DB or DV_UPI_ID values. Use a strong private DV_PIN for a public deployment.
2. In your project's Production environment variables set CRON_SECRET to a new random value of at least 16 characters, different from your login PIN. A 32-byte value generated by a password manager works well. Keep it server-side. Vercel supplies this value to the daily job. The app uses VERCEL_PROJECT_PRODUCTION_URL or VERCEL_URL by default for the Web Push contact. If those variables are unavailable, set VAPID_SUBJECT to your public production HTTPS URL or a mailto contact.
3. Deploy this entire extracted project to production. Use the Other framework setting and standard npm install. Include api, vercel.json, package.json, sw.js, the web manifest and icons. Check that the daily /api/alerts cron appears in Vercel. The schedule targets 04:00 UTC, around 9:30 AM IST. Actual execution and delivery times can vary.
4. Open the deployed HTTPS site on each device. On iPhone or iPad with iOS/iPadOS 16.4 or later, use Safari → Share → Add to Home Screen, then launch DV Studio from that icon. On a compatible Android or desktop browser you can also install the web app for easier access.
5. Unlock the workspace. Select the bell → Enable notifications and allow notifications. Choose Send test to verify that the browser and operating system display them. Allow lock-screen notifications in your device settings if desired. Use Turn off on the same device to unsubscribe.

The scheduled summary counts due and overdue unpaid balances, including partially paid invoices and eligible rental estimates. It excludes settled and void bills. It never includes names or amounts on the lock screen. Tapping it opens the payment alerts list after sign-in. No customer is messaged. Items created after the daily check appear immediately inside the dashboard and are included in the next daily check if still unpaid. Delivery may be delayed or suppressed by the browser, operating system, network or Focus settings.

Web Push keys are generated once on the server at opt-in. Subscriptions and keys are stored privately beside this workspace in MongoDB and excluded from JSON backups and the dashboard data response. Delete server data also removes the registrations and keys. Re-enable notifications after deleting or replacing the database. Previously delivered notifications are controlled by the device.



Rental DV Coins
Give coins adds a bonus to a rental when you issue its invoice. Redeem coins can use the new bonus and the customer's existing available balance together. Each coin takes ₹2 off. Automatic invoice rewards stay separate. A scheduled or active rental reserves only the part of the redemption taken from the existing wallet. Unused gifts are credited when the bill is created. Editing replaces the award. Voiding an invoice reverses its coin entries.

Payment QR
View QR → Save QR downloads a standalone PNG with a direct UPI payment request. No expiring image link is needed. The clock and due date never change the code. DV Studio hides it on a fully paid or void bill. A change to the balance or payment history can change the code. Old images and PDFs cannot be revoked or updated remotely. Always share the latest copy. A bank or UPI app can still refuse a request. If the app asks for a new reference, first check for a pending or completed payment, then choose New reference and send a fresh copy only when appropriate.

New invoices automatically redeem existing wallet coins up to the available bill amount. Change Redeem coins to override, including zero. The customer earns rewards on the discounted total when a new invoice is issued. Old invoices keep the previous rule. The optional rental gift is additional.

WhatsApp and Email launch a draft in the registered app. Review before sending. For a PDF attachment, choose Share PDF where available or attach the download. Viewers that restrict upi:// links can still use the QR code. Deploy the complete folder to keep the invoice tools in sync. Your existing DV_PIN still applies.

PDF payments
Deploy the entire folder, including api/pay.js and copy-upi.js. Generate fresh PDFs from the public production HTTPS domain. Keep that domain active. Pay via UPI opens the payment page. Tap Open UPI app on a phone or copy the UPI ID. The QR itself remains a direct UPI request. Anyone with the PDF link can see the payee, invoice number and payable amount without the studio PIN. Keep links private. Old invoices receive a random link key when first opened. Allow the workspace to sync before sharing. Old PDF copies do not change. Record confirmed payments in DV Studio. The payment page checks recorded balances, not bank transactions.


DV Studio | Private client previews
Use only on sites you own or are authorized to administer.
1. Deploy the updated Studio with the existing MongoDB and authentication settings. Allow read/write access to dv_site_locks and dv_auth.
2. Dashboard → Website Control → Add website. Enter the exact homepage domain, a separate PIN (8+ digits recommended) and choose access. Save. The timer starts immediately, so for a timed preview you can connect while locked and start the timer later.
3. Easy setup for plain HTML sites — choose your original website ZIP in Connect once. Deploy the contents of the generated -DV-ready.zip with the variables from step 4. No separate connector extraction is needed. For an existing site, use Website Control → Connect a folder or ZIP.
Manual option for configured projects — Download the connector and extract it into the CLIENT project root. For simple static Vercel projects without package.json, use the included package.json. Existing project? Keep your package.json and run npm install @vercel/functions. Merge existing middleware manually. Never overwrite existing files or install on Studio. Next.js, custom frameworks, redirects and SPA rewrites may need adjustments. Make sure POST /api/dv-unlock reaches the function.
4. Click Copy both variables. In the client project's Vercel settings add DV_STUDIO_URL and DV_SITE_KEY as server-only environment variables. Keep the one-time key private. Deploy the client. If you lose the key use Connection settings → New setup key and redeploy.
5. Visit the registered domain, refresh Website locks and verify Last check. In a private window test the homepage, deep links, assets and APIs while locked. Test the PIN. It grants this browser one hour, ends on a rule change and does not open the site for others. Re-lock to revoke sessions. A site-wide limit permits 10 PIN submissions per minute.
6. Protect old deployments separately. Other hostnames with this connector are blocked. Disable offline caching and service workers for private previews. Every protected request calls Studio, adding latency and usage. If Studio or the database goes offline, access is blocked. For recovery restore those services or roll back the client deployment to remove the gate. To disconnect permanently remove the connector and variables and redeploy. Studio data resets do not delete access rules.
This controls future requests only. It cannot erase loaded pages, block screenshots, or protect source given to others. Keep hosting, repositories and private assets under your control.

Routine controls
Use Lock or Unlock to replace the current rule. PIN & schedule can change only the PIN, set an end time in IST, or link an unpaid bill. After the full payment is recorded and synced in Studio, the next site check or list refresh opens access permanently. A later reversal does not automatically relock. This does not verify bank deposits. If an invoice is deleted or its issue time changes, relink it or unlock manually.
Remove website makes it public and clears its PIN and schedule. An anonymous connector key hash and domain hash remain so the installed connector can allow requests. For complete independence remove the connector from the client deployment. Adding the same domain again requires a fresh key.

Notes
Dashboard → Notes saves a private Studio notepad. Website Control → Notes saves a separate private site note and an optional public message on the PIN screen. Never put secrets in the public message. Clear a field and save to remove its text. Private website notes stay with the lock records until cleared or removed. For an existing installation replace middleware.js with this version and redeploy once, keeping the original server variables.

For new static sites, choose Website Control → Add website → Choose website folder. In browsers with direct folder access approve the three connector files, then add the two variables and deploy the folder. Other browsers generate a ready ZIP. Existing configured projects need a manual merge.
