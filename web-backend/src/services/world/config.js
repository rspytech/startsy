// The world's public settings. Nothing here says who wants what: every person is drawn from a secret kept in the
// database, because this repo is public.

// What people need in life. Any idea is one or more of these.
export const NEEDS = ["food", "time", "thrift", "earn", "job", "learn", "child", "health", "elders", "looks", "status", "move", "home", "fun", "people", "faith", "safe", "calm", "money", "paper", "shop", "farm", "make", "pets", "green"];

// [name, state, kind (M metro, C city, T town, V villages), lat, lon, language, share of India %, spending against its kind]
export const PLACES = [
  ["Mumbai", "MH", "M", 19.08, 72.88, "Marathi", 1.9, 1.3], ["Delhi", "DL", "M", 28.61, 77.21, "Hindi", 2.2, 1.25], ["Bengaluru", "KA", "M", 12.97, 77.59, "Kannada", 1.3, 1.35], ["Hyderabad", "TG", "M", 17.39, 78.49, "Telugu", 1.1, 1.25],
  ["Chennai", "TN", "M", 13.08, 80.27, "Tamil", 1.1, 1.2], ["Kolkata", "WB", "M", 22.57, 88.36, "Bengali", 1.3, 1], ["Pune", "MH", "M", 18.52, 73.86, "Marathi", 0.8, 1.25], ["Ahmedabad", "GJ", "M", 23.02, 72.57, "Gujarati", 0.9, 1.05],
  ["Jaipur", "RJ", "C", 26.91, 75.79, "Hindi", 1.2, 1], ["Lucknow", "UP", "C", 26.85, 80.95, "Hindi", 1.4, 0.95], ["Indore", "MP", "C", 22.72, 75.86, "Hindi", 1.1, 1], ["Patna", "BR", "C", 25.59, 85.14, "Hindi", 1.1, 0.85],
  ["Kota", "RJ", "C", 25.18, 75.84, "Hindi", 0.8, 1], ["Nagpur", "MH", "C", 21.15, 79.09, "Marathi", 1, 1], ["Surat", "GJ", "C", 21.17, 72.83, "Gujarati", 1.2, 1.05], ["Coimbatore", "TN", "C", 11.02, 76.96, "Tamil", 0.9, 1.1],
  ["Kochi", "KL", "C", 9.93, 76.27, "Malayalam", 0.8, 1.15], ["Guwahati", "AS", "C", 26.14, 91.74, "Assamese", 0.7, 0.95], ["Bhubaneswar", "OD", "C", 20.3, 85.82, "Odia", 0.7, 0.95], ["Chandigarh", "PB", "C", 30.73, 76.78, "Punjabi", 0.6, 1.4],
  ["Satara", "MH", "T", 17.68, 74, "Marathi", 1.9, 0.9], ["Gorakhpur", "UP", "T", 26.76, 83.37, "Hindi", 3, 0.72], ["Ujjain", "MP", "T", 23.18, 75.78, "Hindi", 1.8, 0.8], ["Siliguri", "WB", "T", 26.73, 88.4, "Bengali", 1.8, 0.8],
  ["Warangal", "TG", "T", 17.97, 79.59, "Telugu", 2, 0.92], ["Tirunelveli", "TN", "T", 8.71, 77.76, "Tamil", 1.9, 0.95], ["Hubballi", "KA", "T", 15.36, 75.12, "Kannada", 1.7, 0.9], ["Bathinda", "PB", "T", 30.21, 74.95, "Punjabi", 1.2, 1],
  ["Rural Maharashtra", "MH", "V", 20, 76.5, "Marathi", 5.2, 1], ["Rural Uttar Pradesh", "UP", "V", 26.8, 81, "Hindi", 9.7, 0.82], ["Rural Bihar", "BR", "V", 25.6, 85.6, "Hindi", 7, 0.85],
  ["Rural Madhya Pradesh", "MP", "V", 23.4, 77.6, "Hindi", 4.3, 0.84], ["Rural Rajasthan", "RJ", "V", 26.5, 73.8, "Hindi", 4.3, 1], ["Rural West Bengal", "WB", "V", 23.3, 87.6, "Bengali", 4.6, 0.87],
  ["Rural Tamil Nadu", "TN", "V", 10.9, 78.4, "Tamil", 2.8, 1.35], ["Rural Andhra and Telangana", "TG", "V", 16.8, 79.4, "Telugu", 4.6, 1.28], ["Rural Karnataka", "KA", "V", 15, 76, "Kannada", 2.9, 1.15],
  ["Rural Gujarat", "GJ", "V", 22.4, 71.8, "Gujarati", 2.7, 1], ["Rural Punjab", "PB", "V", 30.9, 75.6, "Punjabi", 1.5, 1.35], ["Rural Odisha", "OD", "V", 20.8, 84.6, "Odia", 2.8, 0.8],
  ["Rural Haryana", "HR", "V", 29.2, 76.3, "Hindi", 1.4, 1.25], ["Rural Jharkhand", "JH", "V", 23.6, 85.4, "Hindi", 2, 0.72], ["Rural Chhattisgarh", "CG", "V", 21.4, 82, "Hindi", 1.7, 0.68],
  ["Rural Kerala", "KL", "V", 10.4, 76.5, "Malayalam", 1.4, 1.55], ["Assam and the North East", "AS", "V", 26, 92.8, "Assamese", 2.4, 0.9], ["Hill villages", "HP", "V", 31.5, 77.2, "Hindi", 1.7, 1.15],
];
// Where villagers live, for the map of lights: a few spots well inside each state ([lat, lon, spread]). No borders are ever drawn.
export const SPOTS = {
  MH: [[20.7, 78.2], [19.9, 76.4], [18.7, 76.6], [20.9, 75.2], [17.4, 75.2], [18.9, 74.6]], UP: [[28.6, 78.6], [27.4, 79.4], [26.3, 80.6], [27.2, 81.8, 0.3], [25.9, 82.8], [26.4, 83.6], [25.4, 80.4]], BR: [[25.9, 84.7], [25.9, 85.9, 0.35], [25.3, 86.9], [24.9, 84.9], [25.8, 87.2, 0.35]],
  MP: [[22.6, 75.4], [23.7, 77.2], [22.4, 78.8], [24.5, 80.6], [25.6, 78], [23.1, 80.2]], RJ: [[27.6, 75.2], [26.6, 73.2], [25, 73.8], [28.2, 74.2], [26, 76.4], [26.4, 71.6]], WB: [[23.3, 87.7], [22.4, 87.6], [24.2, 88, 0.3], [25.3, 88, 0.15]], TN: [[10.9, 78.8], [11.7, 78.2], [9.7, 78.2], [12.5, 79.3]],
  TG: [[17.4, 78], [18.6, 78.8], [16.2, 80], [15.2, 78.4], [17.2, 81.6], [14.2, 79.2]], KA: [[16.6, 75.8], [15.2, 76.2], [13.8, 76.6], [12.6, 76.6], [17.2, 76.8]], GJ: [[22.4, 70.8], [21.6, 71.2], [23.4, 72.2], [22.8, 73.6], [23.6, 69.9, 0.3]], PB: [[31.2, 75.6], [30.6, 75.2], [30.3, 75.9]],
  OD: [[20.7, 85.4], [21.4, 84], [19.4, 83.6], [21.6, 86.2]], HR: [[29.2, 76.2], [29.8, 76.8], [28.4, 76.2]], JH: [[23.6, 85.4], [24.2, 86.6], [22.8, 85.2]], CG: [[21.6, 81.8], [22.6, 82.6], [19.6, 81.8]], KL: [[10.6, 76.5], [9.4, 76.8], [11.6, 76]],
  AS: [[26.4, 92.8], [27.1, 94.6], [26.2, 90.9], [25.6, 91.8, 0.2], [24.8, 93.8, 0.3], [23.8, 91.7, 0.12], [27.6, 94.1]], HP: [[31.7, 77], [30.2, 79], [32.9, 75.2, 0.25], [34, 74.8, 0.25], [34.1, 77.5, 0.3]],
};
// Towns with a character of their own: this extra share of the people there do this.
export const CHARACTER = { Kota: ["student", 0.42], Pune: ["student", 0.12], Bengaluru: ["salaried", 0.14], Surat: ["business", 0.14], Delhi: ["salaried", 0.06], Chandigarh: ["professional", 0.06], Mumbai: ["professional", 0.04] };

// Ways to be heard: rupees for one person to really notice, how strongly it lands (0-1), whether it also builds trust, and for
// some places the needs people there will listen to. Skin care at a vegetable market falls on deaf ears.
export const CHANNELS = {
  whatsapp: [11, 0.27, 0], instagram: [10, 0.22, 0], youtube: [12, 0.28, 0], search: [28, 0.5, 0], creators: [17, 0.36, 1], doors: [48, 0.62, 1], stall: [32, 0.52, 1], shopkeepers: [24, 0.42, 1],
  pamphlets: [5, 0.12, 0], radiotv: [9, 0.2, 0], campus: [15, 0.44, 1, ["learn", "job", "food", "fun", "looks", "move", "people", "calm", "money", "thrift", "earn", "make", "safe", "status"]],
  mandi: [16, 0.46, 1, ["farm", "shop", "earn", "food", "money", "pets", "paper", "thrift", "move", "health", "green"]], temple: [13, 0.32, 0, ["faith", "elders", "child", "health", "calm", "food", "people", "home", "safe"]],
};

// The cost book: cut = share of the usual price that making it eats, each = rupees per use, fee = payment and platform fees,
// setup = to open, month = rent, tools and licences, week = materials for a week of building, room = uses a month it can handle,
// times = what a year of sales is worth.
export const TYPES = {
  food: { cut: 0.36, each: 14, fee: 0.12, setup: 70000, month: 9000, week: 6000, room: 2600, times: 1 }, goods: { cut: 0.32, each: 65, fee: 0.03, setup: 90000, month: 8000, week: 9000, room: 1200, times: 1.4 },
  clothes: { cut: 0.42, each: 70, fee: 0.05, setup: 90000, month: 9000, week: 8000, room: 900, times: 1.2 }, app: { cut: 0.06, each: 3, fee: 0.03, setup: 30000, month: 5000, week: 4000, room: 40000, times: 2.6 },
  teaching: { cut: 0.22, each: 10, fee: 0.02, setup: 40000, month: 6000, week: 5000, room: 900, times: 1.6 }, homeservice: { cut: 0.55, each: 20, fee: 0.03, setup: 35000, month: 8000, week: 4000, room: 700, times: 1 },
  market: { cut: 0.1, each: 6, fee: 0.03, setup: 40000, month: 7000, week: 5000, room: 9000, times: 2.2 }, rental: { cut: 0.18, each: 40, fee: 0.03, setup: 150000, month: 10000, week: 5000, room: 700, times: 1.3 },
  device: { cut: 0.42, each: 60, fee: 0.03, setup: 130000, month: 9000, week: 8000, room: 900, times: 1.5 }, place: { cut: 0.22, each: 5, fee: 0.02, setup: 160000, month: 20000, week: 6000, room: 3000, times: 1.1 },
  farm: { cut: 0.45, each: 30, fee: 0.02, setup: 80000, month: 9000, week: 6000, room: 1200, times: 1.1 }, care: { cut: 0.4, each: 25, fee: 0.03, setup: 90000, month: 14000, week: 6000, room: 700, times: 1.4 },
  travel: { cut: 0.6, each: 30, fee: 0.04, setup: 50000, month: 8000, week: 4000, room: 500, times: 1 }, media: { cut: 0.05, each: 1, fee: 0.03, setup: 25000, month: 5000, week: 4000, room: 60000, times: 2 },
  finance: { cut: 0.1, each: 8, fee: 0.02, setup: 150000, month: 15000, week: 6000, room: 20000, times: 2.5 }, agency: { cut: 0.45, each: 0, fee: 0.02, setup: 20000, month: 5000, week: 3000, room: 900, times: 0.9 },
  carry: { cut: 0.5, each: 4, fee: 0.03, setup: 60000, month: 9000, week: 4000, room: 6000, times: 1.1 },
};

// The year: [name, day of the year it starts, days, needs it lifts or lowers, money people have free, places (state codes) or null]
export const CALENDAR = [
  ["Harvest festivals", 13, 5, { faith: 1.2, food: 1.15 }, 1, null], ["Exam season", 46, 45, { learn: 1.3, calm: 1.15, fun: 0.85 }, 1, null], ["Holi", 72, 6, { fun: 1.3, people: 1.15 }, 1.05, null], ["Year-end accounts", 75, 20, { paper: 1.4, shop: 1.1 }, 0.95, null],
  ["School admissions", 95, 60, { child: 1.2, learn: 1.15 }, 0.9, null], ["Peak summer", 110, 45, { home: 1.2, health: 1.1 }, 1, null], ["Monsoon and sowing", 166, 80, { farm: 1.25, health: 1.15, move: 1.1 }, 0.95, null],
  ["Ganesh festival", 250, 11, { faith: 1.35, fun: 1.2, people: 1.15 }, 1.1, ["MH", "TG", "KA"]], ["Onam", 240, 10, { faith: 1.3, food: 1.3, looks: 1.2 }, 1.15, ["KL"]], ["Navratri and Durga Puja", 276, 10, { faith: 1.35, fun: 1.3, looks: 1.25 }, 1.12, null],
  ["Diwali", 296, 18, { home: 1.35, looks: 1.3, status: 1.2, faith: 1.25 }, 1.3, null], ["Wedding season", 320, 45, { looks: 1.35, status: 1.2, people: 1.15 }, 0.95, null],
];

// The dials in Admin -> World: [starting value, lowest, highest].
export const DIALS = {
  money: [1.2, 0.6, 2.5], income: [1, 0.4, 3], thrift: [1, 0.5, 2], trust: [1, 0.5, 2], open: [1, 0.5, 2], patience: [1, 0.5, 2], talk: [1, 0, 3], memory: [1, 0.3, 3], polite: [0.82, 0, 1], rising: [1, 0, 3], attention: [1, 0.4, 2], life: [1, 0, 4],
  crowdLocal: [12, 1, 100], crowdOnline: [24, 1, 500],
};
export const startDials = () => Object.fromEntries(Object.entries(DIALS).map(([k, v]) => [k, v[0]]));
