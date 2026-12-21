DV Studio · MongoDB edition

Keep your current Vercel project, environment variables and MongoDB database. See README-MONGODB.txt for setup. Deploy the entire extracted folder with index.html at the project root. Do not publish credentials or backups.

Rentals → Start rental
Choose a website, client and start and end date and time in IST. The suggested rate for new sessions is ₹250 per hour. Change it on the form or in Studio settings. A 90-minute session costs ₹375. Both dates can span midnight. Leaving the end blank starts an open timer. Use Manage to change the end or stop early. The timer excludes paused time without moving a fixed end. Rates already stored on existing invoices and active sessions are preserved.

For past sessions, saving shows the new invoice immediately. For future sessions the dashboard creates the invoice at the end, or at the next opening if the dashboard was closed. The invoice uses the scheduled end time even if you reopen later. These timers handle billing only. They do not switch customers' websites on or off.

The animated cursor ring follows a mouse and hides on touch screens, in dialogs, during typing and when reduced motion is enabled.

Export backups before switching deployments. The same URL and database are required for shared phone and desktop records. The Excel CSV option exports the current report. For Canva, import the downloaded PPTX. Email and WhatsApp open a draft or share menu for your confirmation.

Set a receiving UPI ID under My profile → Edit profile for new bills. In this edition the invoice screen uses the existing external QR service, which receives the payment details. Verify each payment independently.

Dashboard update

• The profile badge opens My profile. Review collected payments, unpaid invoice balances, customers and available DV Coins. Select Edit profile to change seller details and your UPI ID for new invoices.
• The gear opens Studio settings. It contains billing defaults, numbering, coin rules, alerts, exports, backup and recovery controls.
• Date and time fields open the studio calendar. Pick a day and enter an hour and minute, then select AM or PM. All times use IST. On a rental end, +1 hr, +2 hr and +4 hr count from the selected start, including across midnight. Payment dates include seconds.
• Rentals accept advances, instalments and a due date. Use Manage → Payment & due date for a booking, or Record payment on the final invoice. Select Cash, Bank transfer, UPI, Card, Cheque or Other. Cash can use the generated receipt number. Enter a reference for other methods. The dashboard records payments that you have independently verified.
• A booking's payments appear in Billing → Payments and move to the final invoice when the session ends. If a session ends early, check for any excess payment and handle any refund separately. Voiding a payment corrects a record and never sends money.
• Use the exact customer name to apply DV Coins on sales and rentals. One DV Coin gives ₹2 off. A booking reserves the coins until invoiced. New coins accrue on recorded payment amounts once invoiced. The bill shows earned coins and any available after full payment under that bill's earning rule.
• Review the bell or the Overview banner for unpaid amounts due today or overdue. In-dashboard alerts use the date in India. They include partial payments and flagged rental estimates. They update while the dashboard is open and on your next visit. No background push notifications or customer messages are sent.
• Settings → Delete data opens a confirmation screen and offers an optional JSON backup. Type DELETE and choose Delete server data to remove the current studio workspace from MongoDB. This resets the server's invoices, numbering, active rentals, payments, customers, coins, sites and saved profile. Your PIN, deployment configuration, downloaded files, local browser storage, other databases and any provider-managed backups remain untouched. Avoid reusing old invoice numbers by setting the next number before creating a new bill. If records change during confirmation, reload and review them first.
• Deploy the entire folder so the updated API and dashboard match. Close older tabs and reload the same deployment on all devices.

