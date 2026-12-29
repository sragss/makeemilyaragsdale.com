export const site = "https://makeemilyaragsdale.com";
export const fridayBoard =
  "https://www.pinterest.com/emily_devery/welcome-party-attire/";
export const saturdayBoard =
  "https://www.pinterest.com/emily_devery/enchanted-garden-attire/";
export const rides = [
  {
    name: "BajioGo",
    number: "+52 415 185 8665",
    description: "Shared shuttle or private car",
  },
  {
    name: "SMA Ride",
    number: "+52 415 103 0400",
    description: "Airport transfers",
  },
].map((ride) => {
  const phone = ride.number.replaceAll(" ", "");
  return {
    ...ride,
    call: "tel:" + phone,
    chat: "https://wa.me/" + phone.slice(1),
  };
});

export const weekend = [
  {
    time: "Noon–3 PM",
    title: "Pool",
    detail: "Optional swim, music and Aperol spritzes at the Belmond.",
  },
  {
    time: "5 PM",
    title: "Callejoneada",
    detail: "Parade from the Belmond. Wear white and shoes for cobblestones.",
  },
  {
    time: "6 PM",
    title: "Rooftop",
    detail: "Sunset drinks and small plates at Casa Palma & Tunki Rooftop.",
  },
  {
    time: "4:30 PM",
    title: "Ceremony",
    detail: "Ceremony in the Hummingbird Garden at Luna Escondida.",
  },
  {
    time: "7 PM",
    title: "Reception",
    detail: "Dinner and dancing at Salón Luna.",
  },
  {
    time: "11 PM",
    title: "After Hours",
    detail: "After-party with a special set from LiloPierce.",
  },
];

export const guestGuide = `Emily & Sam · San Miguel de Allende, Mexico · February 2027
All times are local. Belmond means Belmond Casa de Sierra Nevada.
Friday, February 26
${weekend
  .slice(0, 3)
  .map((e) => e.time + " — " + e.detail)
  .join("\n")}
Pool attire is resort casual. Explore town instead if you like. Wear white for the parade and rooftop. Bring a wrap for sunset. ${fridayBoard}
Saturday, February 27
${weekend
  .slice(3)
  .map((e) => e.time + " — " + e.detail)
  .join("\n")}
Enchanted Garden attire. Flats or block heels work well on the garden paths. ${saturdayBoard}
Saturday shuttle pickup details will follow. Check ${site}/updates for the latest plans and WhatsApp availability.
Pre-book airport transfers directly by phone or WhatsApp.
${rides.map((r) => r.name + " — " + r.description + " · " + r.number + " · " + r.chat).join("\n")}
Share flight and hotel details privately with the couple via ${site}/updates#travel. Never post itineraries in the group. Sharing plans does not reserve a ride.`;
