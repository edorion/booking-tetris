"use client";

import { useEffect, useMemo, useState } from "react";
import { PropertyTimeline } from "@/components/PropertyTimeline";
import {
  createSeedBookings,
  getPropertyById,
  type Booking,
  type Property
} from "@/lib/properties";

type PropertyPageClientProps = {
  propertyId: string;
};

function storageKey(propertyId: string, calendarType: "proposed" | "confirmed") {
  return `booking-tetris:${propertyId}:${calendarType}:bookings`;
}

export function PropertyPageClient({ propertyId }: PropertyPageClientProps) {
  const [property, setProperty] = useState<Property | null>(null);
  const [proposedBookings, setProposedBookings] = useState<Booking[]>([]);
  const [confirmedBookings, setConfirmedBookings] = useState<Booking[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setProperty(getPropertyById(propertyId) ?? null);
  }, [propertyId]);

  useEffect(() => {
    if (!property || !propertyId) return;
    const existingProposed = window.localStorage.getItem(storageKey(propertyId, "proposed"));
    const existingConfirmed = window.localStorage.getItem(storageKey(propertyId, "confirmed"));

    if (existingProposed) {
      setProposedBookings(JSON.parse(existingProposed) as Booking[]);
    } else {
      window.localStorage.setItem(storageKey(propertyId, "proposed"), JSON.stringify([]));
      setProposedBookings([]);
    }

    if (existingConfirmed) {
      setConfirmedBookings(JSON.parse(existingConfirmed) as Booking[]);
    } else {
      const seed = createSeedBookings(property);
      window.localStorage.setItem(storageKey(propertyId, "confirmed"), JSON.stringify(seed));
      setConfirmedBookings(seed);
    }

    setIsLoaded(true);
  }, [property, propertyId]);

  const addProposedBooking = useMemo(
    () => (booking: Omit<Booking, "id">) => {
      const next: Booking = {
        ...booking,
        id: `proposed-${booking.bedId}-${booking.startDate}-${Math.random().toString(36).slice(2, 8)}`
      };
      const updated = [...proposedBookings, next];
      setProposedBookings(updated);
      window.localStorage.setItem(storageKey(propertyId, "proposed"), JSON.stringify(updated));
      return { ok: true as const };
    },
    [proposedBookings, propertyId]
  );

  const addConfirmedBooking = useMemo(
    () => (booking: Omit<Booking, "id">) => {
      const hasOverlap = confirmedBookings.some((existing) => {
        if (existing.roomId !== booking.roomId || existing.bedId !== booking.bedId) return false;
        return booking.startDate < existing.endDate && existing.startDate < booking.endDate;
      });
      if (hasOverlap) {
        return { ok: false as const, error: "This bed already has a confirmed booking in that range." };
      }

      const next: Booking = {
        ...booking,
        id: `confirmed-${booking.bedId}-${booking.startDate}-${Math.random().toString(36).slice(2, 8)}`
      };
      const updated = [...confirmedBookings, next];
      setConfirmedBookings(updated);
      window.localStorage.setItem(storageKey(propertyId, "confirmed"), JSON.stringify(updated));
      return { ok: true as const };
    },
    [confirmedBookings, propertyId]
  );

  if (!property) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl p-6 md:p-10">
        <div className="rounded-2xl border border-sand-200 bg-white p-8 shadow-soft">
          <h1 className="text-2xl font-semibold">Property not found</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1220px] p-6 md:p-10">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">{property.name}</h1>
        <p className="mt-1 text-sand-700">{property.location}</p>
      </header>
      {isLoaded ? (
        <div className="flex flex-col gap-8">
          <section>
            <PropertyTimeline
              property={property}
              bookings={proposedBookings}
              title="Proposed Calendar"
              description="Planning calendar. Overlapping bookings are allowed."
              addMode="csv"
              onAddBooking={addProposedBooking}
            />
          </section>
          <section>
            <PropertyTimeline
              property={property}
              bookings={confirmedBookings}
              title="Confirmed Calendar"
              description="Operational calendar. Overlapping bookings are blocked."
              addMode="manual"
              onAddBooking={addConfirmedBooking}
            />
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-sand-200 bg-white p-8 shadow-soft">Loading timeline...</div>
      )}
    </main>
  );
}
