# Eisenhower Matrix Tracker — Setup Guide

This tracker is a single static HTML page (`index.html`) that talks to a
Google Sheet through a small Google Apps Script backend. No server, no
hosting bill, works on any device with a browser.

Two one-time setup steps: (1) create the Google Sheet + backend, (2) turn on
GitHub Pages for this repo. Takes about 5–10 minutes.

## 1. Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a new blank spreadsheet.
   Name it whatever you like, e.g. "Eisenhower Tracker Data".
2. Rename the first tab (bottom-left) from `Sheet1` to **`Tasks`** (exact spelling matters).
3. In row 1, add these column headers, one per cell, A1 through I1:

   | A | B | C | D | E | F | G | H | I |
   |---|---|---|---|---|---|---|---|---|
   | ID | ParentID | Title | Urgent | Important | TargetDate | Done | CreatedAt | UpdatedAt |

   You don't need to fill in any data rows — the app will create them.

## 2. Add the Apps Script backend

1. In the sheet, go to **Extensions > Apps Script**.
2. Delete anything in the default `Code.gs` file that opens.
3. Copy the entire contents of [`apps-script/Code.gs`](apps-script/Code.gs) from this repo and paste it in.
4. Click the disk icon (or Ctrl/Cmd+S) to save. Give the project any name.
5. Click **Deploy > New deployment**.
6. Click the gear icon next to "Select type" and choose **Web app**.
7. Configure:
   - **Execute as:** Me
   - **Who has access:** Anyone (this makes it reachable from your browser without a Google login prompt each time — it does *not* make your sheet publicly listed, only reachable via the exact secret URL you get in the next step)
8. Click **Deploy**.
9. The first time, Google will ask you to authorize the script — click through
   the "Advanced" / "Go to (unsafe)" warnings; this is your own script running
   on your own sheet.
10. Copy the **Web app URL** shown (looks like
    `https://script.google.com/macros/s/AKfycb.../exec`). You'll paste this
    into the tracker's Settings in step 4 below.

> If you ever edit `Code.gs` again, you must create a **new deployment**
> (or use "Manage deployments" > edit > new version) for changes to take effect.

## 3. Publish the page with GitHub Pages

1. In this repo on GitHub, go to **Settings > Pages**.
2. Under "Build and deployment", set **Source** to "Deploy from a branch".
3. Pick the branch this was pushed to (or `main`, once merged) and folder `/ (root)`.
4. Save. GitHub will give you a URL like
   `https://flash034.github.io/personal/` (or `/personal/index.html`)
   within a minute or two.
5. Open that URL — on your laptop and on your phone.

## 4. Connect the page to your Sheet

1. On the tracker page, click the gear icon (⚙) in the top right.
2. Paste the Web App URL from step 2.10 into the field and click **Save**.
3. Do this once per browser/device you use (laptop browser, phone browser,
   etc.) — it's stored locally in that browser so multiple people/devices
   can't accidentally overwrite each other's settings.
4. All devices pointed at the same URL now read/write the same Google Sheet,
   so tasks you add on your phone appear on your laptop (hit **Refresh** or
   reload the page to pull the latest).

## Data model reference

Each row in the `Tasks` sheet is one task **or** one sub-task:

- `ParentID` empty → it's a top-level task, shown in its own quadrant.
- `ParentID` set to another task's `ID` → it's a sub-task, nested under
  that task, with its own independent Urgent/Important tags and target date.

Deleting a task deletes all of its sub-tasks too (cascading delete, handled
by the backend).

## Troubleshooting

- **"Could not load from Google Sheet" / sync errors**: double check the
  Web App URL was copied in full (including `/exec` at the end), and that
  the deployment's access is set to "Anyone".
- **Changes don't show on another device**: click Refresh, or reload the
  page — this app doesn't auto-poll, to keep it simple and avoid hitting
  Apps Script's usage quotas.
- **You edited Code.gs and nothing changed**: you need a new deployment
  version (Deploy > Manage deployments > pencil icon > New version > Deploy).
