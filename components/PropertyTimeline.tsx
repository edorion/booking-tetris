"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Booking, Property } from "@/lib/properties";

type PropertyTimelineProps = {
  property: Property;
  bookings: Booking[];
  title: string;
  description: string;
  addMode: "manual" | "csv";
  onAddBooking: (booking: Omit<Booking, "id">) => { ok: true } | { ok: false; error: string };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_WIDTH_PX = 72;
const TIMELINE_DAYS = {
  weekly: 7,
  monthly: 30
} as const;
type TimelineMode = keyof typeof TIMELINE_DAYS;

function toDateValue(dateISO: string): number {
  return new Date(`${dateISO}T00:00:00`).getTime();
}

function createRangeDates(days: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today.getTime() + i * DAY_MS);
    return date;
  });
}

function dayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function weekdayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "short" });
}

export function PropertyTimeline({
  property,
  bookings,
  title,
  description,
  addMode,
  onAddBooking
}: PropertyTimelineProps) {
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("monthly");
  const visibleDays = TIMELINE_DAYS[timelineMode];
  const dates = useMemo(() => createRangeDates(visibleDays), [visibleDays]);
  const timelineStart = dates[0].getTime();
  const timelineEnd = dates[dates.length - 1].getTime() + DAY_MS;

  const units = property.rooms.flatMap((room) =>
    room.beds.map((bed) => ({
      key: `${room.id}-${bed.id}`,
      roomName: room.name,
      roomId: room.id,
      bedName: bed.name,
      bedId: bed.id
    }))
  );

  const [guestName, setGuestName] = useState("");
  const [guestType, setGuestType] = useState("");
  const [notes, setNotes] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedUnit, setSelectedUnit] = useState(units[0]?.key ?? "");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState<{
    unitKey: string;
    unitLabel: string;
    startIndex: number;
    endIndex: number;
  } | null>(null);

  const selected = units.find((u) => u.key === selectedUnit);

  const dragRange =
    dragging === null
      ? null
      : {
          from: Math.min(dragging.startIndex, dragging.endIndex),
          to: Math.max(dragging.startIndex, dragging.endIndex)
        };

  function toISOFromIndex(index: number) {
    return new Date(timelineStart + index * DAY_MS).toISOString().split("T")[0];
  }

  function createBookingFromRange(unitKey: string, fromIndex: number, toIndex: number) {
    const targetUnit = units.find((u) => u.key === unitKey);
    if (!targetUnit) return;
    const start = toISOFromIndex(fromIndex);
    const end = toISOFromIndex(toIndex + 1);
    const guest = guestName.trim() || "New Guest";
    const result = onAddBooking({
      guestName: guest,
      guestType: guestType.trim() || undefined,
      notes: notes.trim() || undefined,
      startDate: start,
      endDate: end,
      roomId: targetUnit.roomId,
      bedId: targetUnit.bedId
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setGuestName("");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="text-xs text-sand-700">{description}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-sand-300 bg-sand-50 p-1 text-xs">
              <button
                type="button"
                onClick={() => setTimelineMode("weekly")}
                className={`rounded-md px-3 py-1.5 ${
                  timelineMode === "weekly" ? "bg-sand-900 text-sand-50" : "text-sand-700"
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setTimelineMode("monthly")}
                className={`rounded-md px-3 py-1.5 ${
                  timelineMode === "monthly" ? "bg-sand-900 text-sand-50" : "text-sand-700"
                }`}
              >
                Monthly
              </button>
            </div>
            <Link
              href="/"
              className="rounded-lg border border-sand-300 px-3 py-2 text-sm hover:bg-sand-100"
            >
              All Properties
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-sand-200">
          <div
            className="grid min-w-max"
            style={{
              gridTemplateColumns: `220px repeat(${visibleDays}, ${DAY_WIDTH_PX}px)`
            }}
          >
            <div className="sticky left-0 z-20 border-b border-r border-sand-200 bg-sand-100 p-3 text-sm font-semibold">
              Room / Bed
            </div>
            {dates.map((date) => (
              <div
                key={date.toISOString()}
                className="border-b border-r border-sand-200 bg-sand-100 p-2 text-center"
              >
                <div className="text-xs uppercase tracking-wide text-sand-700">
                  {weekdayLabel(date)}
                </div>
                <div className="text-sm font-medium">{dayLabel(date)}</div>
              </div>
            ))}

            {units.map((unit) => {
              const unitBookings = bookings.filter(
                (booking) => booking.roomId === unit.roomId && booking.bedId === unit.bedId
              );
              return (
                <div key={unit.key} className="contents">
                  <div className="sticky left-0 z-10 border-b border-r border-sand-200 bg-white p-3">
                    <p className="text-sm font-medium">{unit.roomName}</p>
                    <p className="text-xs text-sand-700">{unit.bedName}</p>
                  </div>
                  <div
                    className="relative h-14 border-b border-sand-200"
                    style={{ minWidth: visibleDays * DAY_WIDTH_PX, gridColumn: `span ${visibleDays} / span ${visibleDays}` }}
                  >
                    <div
                      className="absolute inset-0 grid"
                      style={{ gridTemplateColumns: `repeat(${visibleDays}, minmax(0, 1fr))` }}
                    >
                      {dates.map((date, dateIndex) => (
                        <button
                          key={`${unit.key}-${date.toISOString()}`}
                          type="button"
                          className={`border-r border-sand-100 transition ${
                            dragRange &&
                            dragging?.unitKey === unit.key &&
                            dateIndex >= dragRange.from &&
                            dateIndex <= dragRange.to
                              ? "bg-sand-200/80"
                              : "hover:bg-sand-100/70"
                          }`}
                          onMouseDown={() => {
                            setError("");
                            setDragging({
                              unitKey: unit.key,
                              unitLabel: `${unit.roomName} ${unit.bedName}`,
                              startIndex: dateIndex,
                              endIndex: dateIndex
                            });
                          }}
                          onMouseEnter={() => {
                            if (!dragging || dragging.unitKey !== unit.key) return;
                            setDragging({ ...dragging, endIndex: dateIndex });
                          }}
                          onMouseUp={() => {
                            if (!dragging || dragging.unitKey !== unit.key) return;
                            const from = Math.min(dragging.startIndex, dragging.endIndex);
                            const to = Math.max(dragging.startIndex, dragging.endIndex);
                            createBookingFromRange(unit.key, from, to);
                            setDragging(null);
                          }}
                          aria-label={`Create booking on ${dayLabel(date)} for ${unit.roomName} ${unit.bedName}`}
                        />
                      ))}
                    </div>
                    {unitBookings.map((booking) => {
                      const bookingStart = Math.max(toDateValue(booking.startDate), timelineStart);
                      const bookingEnd = Math.min(toDateValue(booking.endDate), timelineEnd);
                      const startsAt = Math.floor((bookingStart - timelineStart) / DAY_MS);
                      const span = Math.max(1, Math.ceil((bookingEnd - bookingStart) / DAY_MS));
                      if (span <= 0 || startsAt >= visibleDays) return null;

                      return (
                        <div
                          key={booking.id}
                          className="absolute top-2 h-10 rounded-lg bg-sand-900 px-3 py-2 text-xs text-sand-50 shadow"
                          style={{
                            left: startsAt * DAY_WIDTH_PX + 2,
                            width: span * DAY_WIDTH_PX - 4
                          }}
                          title={`${booking.guestName}${
                            booking.guestType ? ` (${booking.guestType})` : ""
                          } • ${booking.startDate} - ${booking.endDate}${
                            booking.notes ? `\n${booking.notes}` : ""
                          }`}
                        >
                          <span className="block truncate">{booking.guestName}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <form
        className="rounded-2xl border border-sand-200 bg-white p-5 shadow-soft"
        onSubmit={(event) => {
          event.preventDefault();
          if (addMode !== "manual") return;
          if (!selected || !guestName || !startDate || !endDate || endDate <= startDate) {
            setError("Please provide guest, room/bed, and a valid date range.");
            return;
          }
          const result = onAddBooking({
            guestName,
            guestType: guestType.trim() || undefined,
            notes: notes.trim() || undefined,
            startDate,
            endDate,
            roomId: selected.roomId,
            bedId: selected.bedId
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setError("");
          setGuestName("");
          setStartDate("");
          setEndDate("");
        }}
      >
        <h3 className="mb-3 text-lg font-semibold">
          {addMode === "csv" ? "Import Proposed Bookings (CSV)" : "Add Booking"}
        </h3>

        {addMode === "csv" ? (
          <CsvImportPanel
            units={units}
            selectedUnit={selectedUnit}
            setSelectedUnit={setSelectedUnit}
            error={error}
            setError={setError}
            guestName={guestName}
            setGuestName={setGuestName}
            guestType={guestType}
            setGuestType={setGuestType}
            notes={notes}
            setNotes={setNotes}
            dates={dates}
            timelineStart={timelineStart}
            onAddBooking={onAddBooking}
          />
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-4">
              <label className="text-sm">
                <span className="mb-1 block text-sand-700">Guest</span>
                <input
                  value={guestName}
                  onChange={(event) => setGuestName(event.target.value)}
                  className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
                  placeholder="Guest name"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-sand-700">Room / Bed</span>
                <select
                  value={selectedUnit}
                  onChange={(event) => setSelectedUnit(event.target.value)}
                  className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
                >
                  {units.map((unit) => (
                    <option key={unit.key} value={unit.key}>
                      {unit.roomName} - {unit.bedName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-sand-700">Start</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-sand-700">End</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
                />
              </label>
            </div>
            <p className="mt-3 text-xs text-sand-700">
              Drag across a row to create bookings quickly. Bookings are stored in local storage.
            </p>
          </>
        )}
        {dragging ? (
          <p className="mt-2 text-xs text-sand-700">
            Dragging: {dragging.unitLabel} ({dayLabel(dates[dragRange?.from ?? 0])} -{" "}
            {dayLabel(dates[dragRange?.to ?? 0])})
          </p>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        {addMode === "manual" ? (
          <button
            type="submit"
            className="mt-4 rounded-lg bg-sand-900 px-4 py-2 text-sm font-medium text-sand-50 hover:bg-black"
          >
            Save Booking
          </button>
        ) : null}
      </form>
    </div>
  );
}

type CsvImportPanelProps = {
  units: Array<{ key: string; roomName: string; roomId: string; bedName: string; bedId: string }>;
  selectedUnit: string;
  setSelectedUnit: (unitKey: string) => void;
  error: string;
  setError: (value: string) => void;
  guestName: string;
  setGuestName: (value: string) => void;
  guestType: string;
  setGuestType: (value: string) => void;
  notes: string;
  setNotes: (value: string) => void;
  dates: Date[];
  timelineStart: number;
  onAddBooking: (booking: Omit<Booking, "id">) => { ok: true } | { ok: false; error: string };
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      field += '"';
      i++;
      continue;
    }

    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (ch === "," && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }

    if (ch === "\n" && !inQuotes) {
      row.push(field);
      field = "";
      // avoid trailing empty line
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      continue;
    }

    field += ch;
  }

  // last row
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

function normalizeHeader(s: string) {
  return s.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function CsvImportPanel({
  units,
  selectedUnit,
  setSelectedUnit,
  error,
  setError,
  guestName,
  setGuestName,
  guestType,
  setGuestType,
  notes,
  setNotes,
  onAddBooking
}: CsvImportPanelProps) {
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<string>("");

  function parseRowToBooking(row: Record<string, string>) {
    const startDate = row.startdate;
    const endDate = row.enddate;
    const guest = row.guestname?.trim() || "Guest";

    if (!startDate || !endDate) {
      return { ok: false as const, error: "Missing startDate or endDate." };
    }

    const resolvedGuestType = row.guesttype?.trim() || undefined;
    const resolvedNotes = row.notes?.trim() || undefined;

    const roomId = row.roomid?.trim();
    const bedId = row.bedid?.trim();
    const roomName = row.roomname?.trim();
    const bedName = row.bedname?.trim();

    let unit =
      (roomId && bedId && units.find((u) => u.roomId === roomId && u.bedId === bedId)) ||
      (roomName && bedName && units.find((u) => u.roomName === roomName && u.bedName === bedName)) ||
      units.find((u) => u.key === selectedUnit);

    if (!unit) {
      return { ok: false as const, error: "Could not resolve room/bed for a row." };
    }

    if (endDate <= startDate) {
      return { ok: false as const, error: "endDate must be after startDate." };
    }

    return {
      ok: true as const,
      booking: {
        guestName: guest,
        guestType: resolvedGuestType,
        notes: resolvedNotes,
        startDate,
        endDate,
        roomId: unit.roomId,
        bedId: unit.bedId
      }
    };
  }

  async function handleFile(file: File) {
    setImportSummary("");
    setError("");
    setImporting(true);

    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (parsed.length < 2) {
        setError("CSV must include a header row and at least 1 data row.");
        return;
      }

      const headers = parsed[0].map(normalizeHeader);
      const expected = ["startdate", "enddate", "guestname", "guesttype", "notes"];
      const missing = expected.filter((h) => !headers.includes(h));
      if (missing.length) {
        setError(`Missing required column(s): ${missing.join(", ")}.`);
        return;
      }

      const indexByHeader = new Map(headers.map((h, idx) => [h, idx]));

      let successCount = 0;
      let errorCount = 0;
      let firstError = "";

      for (let i = 1; i < parsed.length; i++) {
        const row = parsed[i];
        if (!row.some((c) => c.trim() !== "")) continue;

        const rowObj: Record<string, string> = {};
        for (const [h, idx] of indexByHeader.entries()) {
          rowObj[h] = row[idx] ?? "";
        }

        const parsedBooking = parseRowToBooking(rowObj);
        if (!parsedBooking.ok) {
          errorCount++;
          if (!firstError) firstError = `Row ${i + 1}: ${parsedBooking.error}`;
          continue;
        }

        const result = onAddBooking(parsedBooking.booking);
        if (!result.ok) {
          errorCount++;
          if (!firstError) firstError = `Row ${i + 1}: ${result.error}`;
          continue;
        }

        successCount++;
      }

      if (errorCount > 0) {
        setError(firstError || "Some rows failed to import.");
      }
      setImportSummary(
        `Imported ${successCount} booking(s).${errorCount ? ` ${errorCount} row(s) failed.` : ""}`
      );
    } catch {
      setError("Could not read this CSV file.");
    } finally {
      setImporting(false);
    }
  }

  const selectedUnitObj = units.find((u) => u.key === selectedUnit);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-sand-700">Default Room / Bed (if CSV doesn’t include IDs)</span>
          <select
            value={selectedUnit}
            onChange={(event) => setSelectedUnit(event.target.value)}
            className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
          >
            {units.map((unit) => (
              <option key={unit.key} value={unit.key}>
                {unit.roomName} - {unit.bedName}
              </option>
            ))}
          </select>
        </label>

        <div className="rounded-xl border border-sand-200 bg-sand-50 p-3 text-xs text-sand-700">
          Defaults to <span className="font-medium text-sand-900">{selectedUnitObj?.roomName}</span>{" "}
          {selectedUnitObj?.bedName ? `- ${selectedUnitObj.bedName}` : ""}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-sand-900">CSV file</label>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={importing}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void handleFile(file);
              // allow re-uploading the same file
              event.currentTarget.value = "";
            }}
          />
        </div>
        <p className="text-xs text-sand-700">
          Dates represent nights stayed: use the check-in date for `startDate` and the check-out date
          for `endDate` (so the nights are the days between them).
        </p>
      </div>

      <div>
        <p className="text-sm font-semibold">Expected CSV format</p>
        <p className="mt-1 text-xs text-sand-700">
          Required columns:
          <span className="ml-2 font-mono text-[11px]">
            startDate,endDate,guestName,guestType,notes
          </span>
          <br />
          Optional columns to route to the right room/bed:
          <span className="ml-2 font-mono text-[11px]">roomId,bedId</span> or{" "}
          <span className="ml-2 font-mono text-[11px]">roomName,bedName</span>.
          If you omit them, the row will be added to the “Default Room / Bed”.
        </p>

        <div className="mt-3 rounded-xl border border-sand-200 bg-white p-3">
          <pre className="whitespace-pre-wrap text-[11px] leading-5 text-sand-900">
            {`startDate,endDate,guestName,guestType,notes,roomId,bedId
2026-04-01,2026-04-05,Alice,Adult,"Late arrival",coral-suite,coral-a`}
          </pre>
        </div>
      </div>

      <div className="rounded-xl border border-sand-200 bg-white p-3">
        <p className="text-sm font-semibold">Defaults for drag-to-create (optional)</p>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block text-sand-700">Default guest name</span>
            <input
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
              placeholder="Guest name for drag"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-sand-700">Default guest type</span>
            <input
              value={guestType}
              onChange={(event) => setGuestType(event.target.value)}
              className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
              placeholder="e.g. Adult, Child, Staff"
            />
          </label>
        </div>
        <label className="mt-3 block text-sm">
          <span className="mb-1 block text-sand-700">Default notes</span>
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="w-full rounded-lg border border-sand-300 px-3 py-2 focus:border-sand-700 focus:outline-none"
            placeholder="Notes for drag"
          />
        </label>
      </div>

      {importSummary ? <p className="text-sm text-sand-900">{importSummary}</p> : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
