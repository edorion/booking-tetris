export type Bed = {
  id: string;
  name: string;
};

export type Room = {
  id: string;
  name: string;
  beds: Bed[];
};

export type Property = {
  id: string;
  name: string;
  location: string;
  rooms: Room[];
};

export type Booking = {
  id: string;
  guestName: string;
  guestType?: string;
  notes?: string;
  startDate: string;
  endDate: string;
  roomId: string;
  bedId: string;
};

export const PROPERTIES: Property[] = [
  {
    id: "seaside-house",
    name: "Seaside House",
    location: "Santa Barbara",
    rooms: [
      {
        id: "coral-suite",
        name: "Coral Suite",
        beds: [
          { id: "coral-a", name: "Bed A" },
          { id: "coral-b", name: "Bed B" }
        ]
      },
      {
        id: "dune-room",
        name: "Dune Room",
        beds: [
          { id: "dune-a", name: "Bed A" },
          { id: "dune-b", name: "Bed B" }
        ]
      }
    ]
  },
  {
    id: "cedar-lodge",
    name: "Cedar Lodge",
    location: "Lake Tahoe",
    rooms: [
      {
        id: "pine-room",
        name: "Pine Room",
        beds: [
          { id: "pine-a", name: "Bed A" },
          { id: "pine-b", name: "Bed B" }
        ]
      },
      {
        id: "maple-room",
        name: "Maple Room",
        beds: [
          { id: "maple-a", name: "Bed A" },
          { id: "maple-b", name: "Bed B" }
        ]
      }
    ]
  },
  {
    id: "city-loft",
    name: "City Loft",
    location: "Chicago",
    rooms: [
      {
        id: "skylight-room",
        name: "Skylight Room",
        beds: [
          { id: "sky-a", name: "Bed A" },
          { id: "sky-b", name: "Bed B" }
        ]
      },
      {
        id: "gallery-room",
        name: "Gallery Room",
        beds: [
          { id: "gallery-a", name: "Bed A" },
          { id: "gallery-b", name: "Bed B" }
        ]
      }
    ]
  },
  {
    id: "garden-villa",
    name: "Garden Villa",
    location: "Austin",
    rooms: [
      {
        id: "olive-room",
        name: "Olive Room",
        beds: [
          { id: "olive-a", name: "Bed A" },
          { id: "olive-b", name: "Bed B" }
        ]
      },
      {
        id: "sage-room",
        name: "Sage Room",
        beds: [
          { id: "sage-a", name: "Bed A" },
          { id: "sage-b", name: "Bed B" }
        ]
      }
    ]
  }
];

export function getPropertyById(propertyId: string): Property | undefined {
  return PROPERTIES.find((property) => property.id === propertyId);
}

export function createSeedBookings(property: Property): Booking[] {
  const units = property.rooms.flatMap((room) =>
    room.beds.map((bed) => ({ roomId: room.id, bedId: bed.id }))
  );
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

  return units.slice(0, 3).map((unit, index) => {
    const start = new Date(now.getTime() + (index + 1) * day);
    const end = new Date(start.getTime() + (2 + index) * day);
    return {
      id: `${property.id}-${unit.bedId}`,
      guestName: ["Taylor", "Jordan", "Morgan"][index] ?? "Guest",
      guestType: "Standard",
      notes: "",
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
      roomId: unit.roomId,
      bedId: unit.bedId
    };
  });
}
