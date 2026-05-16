// Name of the calendar used to store holiday markers (blue dots in yearly view)
const MARKER_CALENDAR_NAME = 'Holiday Highlights';

// Sync events from current year through end of next year
const SYNC_YEARS_AHEAD = 1;

// --- Add-on entry points ---

function onCalendarHomepage() {
  return buildCard();
}

function onHomepage() {
  return buildCard();
}

// --- UI Card ---

function buildCard() {
  const hasAutoSync = ScriptApp.getProjectTriggers()
    .some(t => t.getHandlerFunction() === 'autoSync');

  const card = CardService.newCardBuilder()
    .setName('Holiday Highlighter')
    .setHeader(
      CardService.newCardHeader()
        .setTitle('Holiday Highlighter')
        .setSubtitle('Mark holiday days blue in yearly view')
    );

  const section = CardService.newCardSection();

  section.addWidget(
    CardService.newTextParagraph().setText(
      'Scans your calendars for events with "holiday" in the title (or from a calendar ' +
      'named "holiday"). Those days get a blue marker visible in the yearly view.'
    )
  );

  section.addWidget(
    CardService.newButtonSet().addButton(
      CardService.newTextButton()
        .setText('Sync Now')
        .setOnClickAction(CardService.newAction().setFunctionName('syncHolidaysAction'))
    )
  );

  section.addWidget(
    CardService.newButtonSet().addButton(
      CardService.newTextButton()
        .setText(hasAutoSync ? 'Disable Auto-Sync' : 'Enable Auto-Sync (daily)')
        .setOnClickAction(
          CardService.newAction().setFunctionName(
            hasAutoSync ? 'disableAutoSyncAction' : 'enableAutoSyncAction'
          )
        )
    )
  );

  if (hasAutoSync) {
    section.addWidget(
      CardService.newDecoratedText()
        .setText('Auto-sync active — runs daily at 02:00')
        .setStartIcon(CardService.newIconImage().setIcon(CardService.Icon.CONFIRM))
    );
  }

  card.addSection(section);
  return card.build();
}

// --- Button action handlers (must return ActionResponse) ---

function syncHolidaysAction() {
  try {
    const count = doSync();
    return CardService.newActionResponseBuilder()
      .setNotification(
        CardService.newNotification().setText('Done! Marked ' + count + ' holiday day(s) blue.')
      )
      .setNavigation(CardService.newNavigation().updateCard(buildCard()))
      .build();
  } catch (err) {
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification().setText('Error: ' + err.message))
      .build();
  }
}

function enableAutoSyncAction() {
  ScriptApp.newTrigger('autoSync')
    .timeBased()
    .everyDays(1)
    .atHour(2)
    .create();

  return CardService.newActionResponseBuilder()
    .setNotification(
      CardService.newNotification().setText('Auto-sync enabled (runs daily at 02:00)')
    )
    .setNavigation(CardService.newNavigation().updateCard(buildCard()))
    .build();
}

function disableAutoSyncAction() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'autoSync')
    .forEach(t => ScriptApp.deleteTrigger(t));

  return CardService.newActionResponseBuilder()
    .setNotification(CardService.newNotification().setText('Auto-sync disabled'))
    .setNavigation(CardService.newNavigation().updateCard(buildCard()))
    .build();
}

// --- Core sync logic ---

// Called by the daily time-based trigger (no return value needed)
function autoSync() {
  doSync();
}

// Scans all calendars, creates blue marker events for holiday days.
// Returns the number of distinct days marked.
function doSync() {
  const markerCalendar = getOrCreateMarkerCalendar();

  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear() + SYNC_YEARS_AHEAD, 11, 31, 23, 59, 59);

  clearMarkerEvents(markerCalendar, start, end);

  const holidayDates = findHolidayDates(markerCalendar.getId(), start, end);
  holidayDates.forEach(date => markerCalendar.createAllDayEvent('Holiday', date));

  return holidayDates.length;
}

// Returns or creates the blue "Holiday Highlights" calendar
function getOrCreateMarkerCalendar() {
  const existing = CalendarApp.getCalendarsByName(MARKER_CALENDAR_NAME);
  if (existing.length > 0) return existing[0];

  const cal = CalendarApp.createCalendar(MARKER_CALENDAR_NAME);
  cal.setColor('#3F51B5'); // Blueberry — deep blue, visible as colored dots in yearly view
  return cal;
}

function clearMarkerEvents(calendar, start, end) {
  calendar.getEvents(start, end).forEach(e => e.deleteEvent());
}

// Collects unique dates that have a "holiday" event across all calendars.
// Matches events whose title contains "holiday" OR from a calendar named with "holiday".
function findHolidayDates(markerCalendarId, start, end) {
  const seen = new Set();

  CalendarApp.getAllCalendars().forEach(cal => {
    if (cal.getId() === markerCalendarId) return;

    const calNameIsHoliday = cal.getName().toLowerCase().includes('holiday');

    cal.getEvents(start, end).forEach(event => {
      const titleMatches = event.getTitle().toLowerCase().includes('holiday');
      if (!titleMatches && !calNameIsHoliday) return;

      const eventDate = event.isAllDayEvent()
        ? event.getAllDayStartDate()
        : event.getStartTime();

      seen.add(toDateKey(eventDate));
    });
  });

  return Array.from(seen).map(key => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  });
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}
