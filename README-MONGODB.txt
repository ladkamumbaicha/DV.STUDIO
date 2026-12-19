Deploy on Vercel (Other framework, npm install). Add environment variables:
MONGODB_URI = your MongoDB Atlas connection string
DV_PIN = 0799 (or preferably a longer secret)
MONGODB_DB = dv_studio (optional)
Use a database user with readWrite access to this database. Configure Atlas network access for your Vercel deployment. Redeploy after setting variables. Open the same deployed URL on both devices and enter the PIN. New cloud workspaces start empty. To migrate existing data, export a JSON backup from the previous dashboard and restore it in the new dashboard. Cloud data refreshes every five seconds while visible and no dialog is open. Concurrent writes use revision checks; if a conflict or save failure occurs, export a backup before reloading. The entire workspace is stored as one document, with a 3.5 million character API limit. A four-digit PIN is weak and this API has no built-in rate limiting; use a longer secret for public deployment. No live Atlas test has been performed.
