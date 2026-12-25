// startsy world: one startup in every city that is run by the game, so the map is never empty and there is always somebody to
// overtake. The site always says that it is run by the game. They grow a little every real day, the same for everybody: no
// server and no database needed.
const R = (city, name, biz, level) => ({ city, name, biz, level });
const VALUE = [6e5, 3e6, 15e6, 8e7, 4e8, 3e9, 2e10]; // what a rival of level 0 to 6 is worth on the first day
const STAGE = [1, 2, 3, 4, 5, 6, 6];
export const RIVALS = [
  R("mumbai", "Local Train Chai", "chai", 6), R("delhi", "Dilli Drop", "sneakers", 6), R("bengaluru", "Silk Board Labs", "voice", 6), R("hyderabad", "Handi Highway", "biryani", 5), R("chennai", "Marina Motors", "cabs", 5), R("kolkata", "Boi Para Academy", "academy", 5),
  R("pune", "Peth Propulsion", "rocket", 4), R("ahmedabad", "Khata Grocers", "grocery", 5), R("surat", "Zari Soles", "sneakers", 4), R("jaipur", "Gulabi Glow", "skincare", 4), R("lucknow", "Pehle Aap Events", "events", 4), R("indore", "Midnight Joystick", "games", 4),
  R("kanpur", "Leather Lane", "sneakers", 3), R("nagpur", "Santra Express", "grocery", 3), R("patna", "Topper Tola", "academy", 4), R("visakhapatnam", "Harbour Hum", "voice", 3), R("bhopal", "Two Lakes Tea", "chai", 3), R("coimbatore", "Loom Drones", "drones", 4),
  R("kochi", "Backwater Botanics", "skincare", 3), R("chandigarh", "Sector 17 Live", "events", 3), R("vadodara", "Banyan Bots", "voice", 3), R("varanasi", "Ghat Kettle", "chai", 2), R("agra", "Sole of Agra", "sneakers", 3), R("ludhiana", "Hosiery Hover", "drones", 3),
  R("prayagraj", "Sangam Classes", "academy", 3), R("bhubaneswar", "Temple Town Taxi", "cabs", 2), R("guwahati", "First Flush", "chai", 3), R("vijayawada", "Krishna Kitchen", "biryani", 2), R("ranchi", "Waterfall Works", "games", 2), R("raipur", "Rice Bowl Drones", "drones", 2),
  R("rajkot", "Kathiawad Cabs", "cabs", 2), R("nashik", "Grapevine Games", "games", 2), R("amritsar", "Golden Tadka", "biryani", 2), R("madurai", "Jasmine Skin", "skincare", 2), R("thiruvananthapuram", "Monsoon Orbit", "rocket", 3), R("kota", "Rank Room", "academy", 3),
  R("dehradun", "Doon Drones", "drones", 1), R("srinagar", "Kahwa House", "chai", 1), R("jamshedpur", "Steel City Sound", "events", 1), R("jodhpur", "Blue City Bazaar", "grocery", 1), R("mysuru", "Sandal & Co", "skincare", 1), R("mangaluru", "Coast Kart", "grocery", 1),
  R("hubballi", "Junction Joe", "cabs", 1), R("siliguri", "Corridor Cabs", "cabs", 1), R("udaipur", "Lake Lights", "events", 1), R("panaji", "Susegad Sundowner", "events", 2), R("puducherry", "Promenade Balm", "skincare", 0), R("shillong", "Rock Capital", "events", 1),
  R("imphal", "Loktak Launch", "games", 0), R("shimla", "Toy Train Tea", "chai", 0), R("gangtok", "Cloud Climb", "drones", 0), R("leh", "High Pass Rides", "cabs", 0),
];
// They grow by a fiftieth of their first value every real day, for a year at most.
export function rivalsAt(day) {
  const days = Math.min(365, Math.max(0, day - 20815)); // counted from 28 December 2026
  return RIVALS.map((r, i) => ({ id: `game-${r.city}`, city: r.city, name: r.name, biz: r.biz, hue: (i * 5) % 8, stage: STAGE[r.level], value: Math.round((VALUE[r.level] * (1 + days * 0.02)) / 1000) * 1000, cities: 1, game: true }));
}
