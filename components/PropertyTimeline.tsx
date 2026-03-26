"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Booking, Property } from "@/lib/properties";

type PropertyTimelineProps = {
  property: Property;
  bookings: Booking[];
  title: string;
  description: string;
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
                          title={`${booking.guestName} • ${booking.startDate} - ${booking.endDate}`}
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
          if (!selected || !guestName || !startDate || !endDate || endDate <= startDate) {
            setError("Please provide guest, room/bed, and a valid date range.");
            return;
          }
          const result = onAddBooking({
            guestName,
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
        <h3 className="mb-4 text-lg font-semibold">Add Booking</h3>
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
        {dragging ? (
          <p className="mt-2 text-xs text-sand-700">
            Dragging: {dragging.unitLabel} ({dayLabel(dates[dragRange?.from ?? 0])} -{" "}
            {dayLabel(dates[dragRange?.to ?? 0])})
          </p>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          className="mt-4 rounded-lg bg-sand-900 px-4 py-2 text-sm font-medium text-sand-50 hover:bg-black"
        >
          Save Booking
        </button>
      </form>
    </div>
  );
}
