import Link from "next/link";
import { PROPERTIES } from "@/lib/properties";

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 md:p-10">
      <header className="mb-10">
        <h1 className="text-4xl font-semibold tracking-tight">Booking Tetris</h1>
        <p className="mt-2 max-w-2xl text-sand-700">
          Clean scheduling pages for each property with a horizontal rooms-and-beds timeline.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {PROPERTIES.map((property) => (
          <Link
            key={property.id}
            href={`/properties/${property.id}`}
            className="rounded-2xl border border-sand-200 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-sand-300"
          >
            <h2 className="text-2xl font-semibold">{property.name}</h2>
            <p className="mt-1 text-sand-700">{property.location}</p>
            <p className="mt-4 text-sm text-sand-700">
              {property.rooms.length} rooms •{" "}
              {property.rooms.reduce((sum, room) => sum + room.beds.length, 0)} beds
            </p>
          </Link>
        ))}
      </section>
    </main>
  );
}
