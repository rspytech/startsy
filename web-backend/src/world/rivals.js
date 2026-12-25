// startsy world: one startup in every city that is run by the game, so the map is never empty and there is always somebody to
// overtake. The site always says that it is run by the game. They grow a little every real day, the same for everybody: no
// server and no database needed.
const R = (city, name, biz, level) => ({ city, name, biz, level });
const VALUE = [6e5, 3e6, 15e6, 8e7, 4e8, 3e9, 2e10]; // what a rival of level 0 to 6 is worth on the first day
const STAGE = [1, 2, 3, 4, 5, 6, 6];
export const RIVALS = [
  R("mumbai", "Local Train Chai", "kitchen", 6), R("delhi", "Dilli Drop", "sneakers", 6), R("bengaluru", "Silk Board Labs", "ai", 6), R("hyderabad", "Rock Garden Chips", "semis", 5), R("chennai", "Marina Motors", "cabs", 5), R("kolkata", "Boi Para Skills", "skilling", 5),
  R("pune", "Peth Propulsion", "space", 4), R("ahmedabad", "Red Ledger Pay", "payments", 5), R("surat", "Zari Boxes", "packaging", 4), R("jaipur", "Gulabi Glow", "skincare", 4), R("lucknow", "Pehle Aap Events", "events", 4), R("indore", "Midnight Munch", "snacks", 4),
  R("kanpur", "Leather Lane", "sneakers", 3), R("nagpur", "Santra Express", "freight", 3), R("patna", "Topper Tola", "skilling", 4), R("visakhapatnam", "Harbour Lock", "security", 3), R("bhopal", "Two Lakes Tea", "kitchen", 3), R("coimbatore", "Loom Drones", "farms", 4),
  R("kochi", "Backwater Calm", "wellness", 3), R("chandigarh", "Sector 17 Live", "events", 3), R("vadodara", "Banyan Bots", "ai", 3), R("varanasi", "Ghat Kettle", "kitchen", 2), R("agra", "Sole of Agra", "sneakers", 3), R("ludhiana", "Hosiery Hover", "farms", 3),
  R("prayagraj", "Sangam Fix", "home", 3), R("bhubaneswar", "Temple Town Taxi", "cabs", 2), R("guwahati", "First Flush Films", "studio", 3), R("vijayawada", "Krishna Kitchen", "kitchen", 2), R("ranchi", "Waterfall Watts", "solar", 2), R("raipur", "Rice Bowl Drones", "farms", 2),
  R("rajkot", "Kathiawad Circuits", "semis", 2), R("nashik", "Grapevine Dash", "quick", 2), R("amritsar", "Golden Tadka", "kitchen", 2), R("madurai", "Jasmine Skin", "skincare", 2), R("thiruvananthapuram", "Monsoon Orbit", "space", 3), R("kota", "Second Innings", "refurb", 3),
  R("dehradun", "Doon Dogs", "pets", 1), R("srinagar", "Dal Lake Labs", "diagnostics", 1), R("jamshedpur", "Steel City Sweat", "fitness", 1), R("jodhpur", "Blue City Sun", "solar", 1), R("mysuru", "Sandal & Sleep", "wellness", 1), R("mangaluru", "Coast Kart", "quick", 1),
  R("hubballi", "Junction Joule", "charging", 1), R("siliguri", "Corridor Cargo", "freight", 1), R("udaipur", "Lake Lab", "diagnostics", 1), R("panaji", "Susegad Sundowner", "events", 2), R("puducherry", "Promenade Paws", "pets", 0), R("shillong", "Rock Capital", "studio", 1),
  R("imphal", "Loktak Leap", "fitness", 0), R("shimla", "Toy Train Tea", "kitchen", 0), R("gangtok", "Cloud Climb", "charging", 0), R("leh", "High Pass Rides", "cabs", 0),
];
// They grow by a fiftieth of their first value every real day, for a year at most.
export function rivalsAt(day) {
  const days = Math.min(365, Math.max(0, day - 20815)); // counted from 28 December 2026
  return RIVALS.map((r, i) => ({ id: `game-${r.city}`, city: r.city, name: r.name, biz: r.biz, hue: (i * 5) % 8, stage: STAGE[r.level], value: Math.round((VALUE[r.level] * (1 + days * 0.02)) / 1000) * 1000, cities: 1, game: true }));
}
