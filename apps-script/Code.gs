/**
 * Eisenhower Matrix Tracker — Google Apps Script backend.
 *
 * Setup: paste this whole file into an Apps Script project, then deploy as
 * a Web App. Works two ways:
 *  - Bound script (created via the Sheet's Extensions > Apps Script menu):
 *    leave SHEET_ID blank, it uses the sheet the script lives in.
 *  - Standalone script (created directly at script.google.com, e.g. from a
 *    phone browser where the Sheets app doesn't expose Extensions): set
 *    SHEET_ID to the target spreadsheet's ID (the long string in its URL
 *    between /d/ and /edit).
 * See SETUP.md in the repo root for full step-by-step instructions.
 *
 * Expects a sheet named "Tasks" with header row:
 * ID | ParentID | Title | Urgent | Important | TargetDate | Done | CreatedAt | UpdatedAt | Priority
 */

// IMPORTANT: if you're updating this file in an existing standalone deployment,
// keep your real Sheet ID here — don't overwrite it with an empty string when pasting an update.
var SHEET_ID = ""; // leave blank for a bound script; set for a standalone script
var SHEET_NAME = "Tasks";

function doGet(e) {
  try {
    var action = (e.parameter && e.parameter.action) || "list";
    if (action === "list") {
      return jsonResponse({ tasks: getAllTasks() });
    }
    return jsonResponse({ error: "Unknown action: " + action });
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ error: "Invalid JSON body" });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (body.action === "create") {
      return jsonResponse({ task: createTask(body.task) });
    }
    if (body.action === "update") {
      return jsonResponse({ task: updateTask(body.task) });
    }
    if (body.action === "delete") {
      deleteTaskCascade(body.id);
      return jsonResponse({ success: true });
    }
    return jsonResponse({ error: "Unknown action: " + body.action });
  } catch (err) {
    return jsonResponse({ error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  var spreadsheet = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" not found');
  return sheet;
}

function getAllTasks() {
  var sheet = getSheet();
  var rows = sheet.getDataRange().getValues();
  rows.shift(); // header
  return rows.filter(function (r) { return r[0]; }).map(rowToTask);
}

function rowToTask(r) {
  return {
    id: String(r[0]),
    parentId: r[1] ? String(r[1]) : "",
    title: r[2],
    urgent: r[3] === true,
    important: r[4] === true,
    targetDate: formatDate(r[5]),
    done: r[6] === true,
    createdAt: r[7],
    updatedAt: r[8],
    priority: r[9] || ""
  };
}

function formatDate(d) {
  if (!d) return "";
  if (Object.prototype.toString.call(d) === "[object Date]") {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(d);
}

function findRowById(sheet, id) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) return i + 1; // 1-indexed sheet row
  }
  return -1;
}

function createTask(task) {
  var sheet = getSheet();
  var id = Utilities.getUuid();
  var now = new Date().toISOString();
  sheet.appendRow([
    id,
    task.parentId || "",
    task.title,
    !!task.urgent,
    !!task.important,
    task.targetDate || "",
    !!task.done,
    now,
    now,
    task.priority || ""
  ]);
  return {
    id: id,
    parentId: task.parentId || "",
    title: task.title,
    urgent: !!task.urgent,
    important: !!task.important,
    targetDate: task.targetDate || "",
    done: !!task.done,
    createdAt: now,
    updatedAt: now,
    priority: task.priority || ""
  };
}

function updateTask(task) {
  var sheet = getSheet();
  var row = findRowById(sheet, task.id);
  if (row === -1) throw new Error("Task not found: " + task.id);
  var createdAt = sheet.getRange(row, 8).getValue();
  var now = new Date().toISOString();
  sheet.getRange(row, 3, 1, 8).setValues([[
    task.title,
    !!task.urgent,
    !!task.important,
    task.targetDate || "",
    !!task.done,
    createdAt,
    now,
    task.priority || ""
  ]]);
  return rowToTask(sheet.getRange(row, 1, 1, 10).getValues()[0]);
}

function deleteTaskCascade(id) {
  var sheet = getSheet();
  var data = sheet.getDataRange().getValues();
  var idsToDelete = [String(id)];
  var changed = true;
  while (changed) {
    changed = false;
    for (var i = 1; i < data.length; i++) {
      var pid = String(data[i][1] || "");
      var rid = String(data[i][0]);
      if (pid && idsToDelete.indexOf(pid) !== -1 && idsToDelete.indexOf(rid) === -1) {
        idsToDelete.push(rid);
        changed = true;
      }
    }
  }
  var rowsToDelete = [];
  for (var i = 1; i < data.length; i++) {
    if (idsToDelete.indexOf(String(data[i][0])) !== -1) rowsToDelete.push(i + 1);
  }
  rowsToDelete.sort(function (a, b) { return b - a; }); // delete bottom-up
  rowsToDelete.forEach(function (r) { sheet.deleteRow(r); });
}

function jsonResponse(obj) {
  var output = ContentService.createTextOutput(JSON.stringify(obj));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
