# Holiday Highlighter — Google Calendar Add-on

Marks days **blue** in Google Calendar's yearly view whenever a day has an event with "holiday" in the title, or an event from a calendar whose name contains "holiday" (e.g. Google's built-in _Holidays in Hungary_ calendar).

It works by creating a dedicated **"Holiday Highlights"** calendar (colored Blueberry blue) and adding a matching all-day event for each holiday day. Google Calendar then shows a blue dot for those days in the yearly view.

---

## How to install

### 1. Open Apps Script

Go to [script.google.com](https://script.google.com) and click **New project**.

### 2. Add the files

**Replace** the default `Code.gs` content with the contents of `Code.gs` from this repo.

Then click the **+** next to _Files_ and choose **Script** to see the `appsscript.json` file (you may need to enable it via _Project Settings → Show "appsscript.json" manifest file in editor_). Replace its content with the `appsscript.json` from this repo.

### 3. Save and create a test deployment

1. Click **Deploy → Test deployments**.
2. Choose **Install** next to the _Google Calendar_ add-on type.
3. Authorize the requested permissions (read/write calendar & events, manage triggers).

### 4. Open Google Calendar

Reload [calendar.google.com](https://calendar.google.com). You will see the **Holiday Highlighter** icon in the right-side add-on panel.

---

## Usage

| Action | Result |
|---|---|
| **Sync Now** | Scans all your calendars and creates blue markers for holiday days. |
| **Enable Auto-Sync** | Creates a daily trigger (runs at 02:00) so markers stay up to date. |
| **Disable Auto-Sync** | Removes the daily trigger. |

The sync covers the **current year and the next year** (`SYNC_YEARS_AHEAD = 1` in `Code.gs`).

---

## Customisation

| What | Where |
|---|---|
| Change the sync keyword (default: `"holiday"`) | Edit the `'holiday'` string in `findHolidayDates()` in `Code.gs` |
| Change the marker calendar name | Change `MARKER_CALENDAR_NAME` at the top of `Code.gs` |
| Change the blue shade | Change `'#3F51B5'` to another hex in `getOrCreateMarkerCalendar()` |
| Change how many years ahead to sync | Change `SYNC_YEARS_AHEAD` at the top of `Code.gs` |

### Available blue shades (`CalendarApp.Color`)

| Hex | Look |
|---|---|
| `#3F51B5` | Deep indigo-blue (default, Blueberry) |
| `#039BE5` | Sky blue (Peacock) |
| `#7986CB` | Soft periwinkle (Lavender) |

---

## How it works

1. `doSync()` queries every calendar you own for events matching the holiday criteria.
2. Matching dates are deduplicated (multiple holiday events on the same day → one marker).
3. Existing markers in the "Holiday Highlights" calendar are deleted and re-created so the calendar stays clean on re-sync.
4. Because the marker calendar is blue, Google Calendar renders a **blue dot** for those days in the **Yearly view**.
