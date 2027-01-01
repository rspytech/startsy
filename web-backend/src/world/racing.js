// The eleven teams of the race track in Shillong: the colours everybody knows from television (founder, 2027-01-01: "exact color of real F1 teams but people can name it"), with names
// of our own and never a badge or a sponsor. [id, name until its owner picks one, the three colours of the car, which pattern, price, how good it is on the first day]
export const TEAMS = [
  ["scarlet", "Scarlet Stable", ["#d8060f", "#1a1a1c", "#f4f2ea"], 0, 64e8, 62],
  ["papaya", "Papaya Works", ["#ff8000", "#16181b", "#47c7fc"], 2, 78e8, 68],
  ["silver", "Silver Current", ["#c3c8cb", "#101214", "#00d2be"], 3, 58e8, 60],
  ["navy", "Midnight Charge", ["#12224d", "#c8102e", "#ffc906"], 3, 7e9, 65],
  ["racing", "Emerald Motors", ["#00594f", "#0b2b27", "#cedc00"], 1, 42e8, 52],
  ["azure", "Azure Rose", ["#0078c1", "#ff6fb5", "#f4f4f4"], 2, 26e8, 41],
  ["royal", "Royal Blue Racing", ["#0a3fd0", "#041e62", "#8fd6ff"], 0, 32e8, 47],
  ["pearl", "Pearl Bulls", ["#eef0f4", "#1634cb", "#e4032e"], 1, 29e8, 44],
  ["white", "White Ridge", ["#e9eaec", "#17181a", "#e6002b"], 2, 21e8, 38],
  ["titan", "Titan Ring", ["#9aa1a6", "#14161a", "#f50537"], 0, 23e8, 39],
  ["mono", "Monochrome", ["#101113", "#e8e8e6", "#b9a468"], 1, 18e8, 35],
];

// What can happen in a race: [what one sees, [answer, seconds it brings, what comes of it] ...]. What one sees says which answer is the right one.
export const RACE = [
  ["Dark clouds over the hills, and two drops on the visor.", ["Rain tyres now", 3, "It pours one lap later. You are the only one on the right tyres."], ["Two more laps", -1, "It pours, and you crawl to the pits."], ["Stay out", -3, "The car dances on the wet road and you lift."]],
  ["A few drops. Behind the hill the sky is blue.", ["Stay out", 3, "Dry again in a minute. Half the field has stopped for nothing."], ["Rain tyres now", -3, "The road dries and the soft rubber melts."], ["Slow down", -1, "Safe, and slower than it had to be."]],
  ["The tyres are finished. The car in front is just as slow.", ["Stop now", 3, "Fresh tyres, and you are past while they still slide."], ["Three more laps", -2, "Every corner gets longer."], ["Attack now", -2, "You lock a wheel and run wide."]],
  ["Safety car. Everybody drives slowly behind it.", ["Stop now", 3, "A stop that costs almost nothing. The timing was perfect."], ["Stay out", -1, "You keep the place for now, on old tyres."], ["Let others past", -3, "They thank you, and don't give it back."]],
  ["The engine is getting hot, and nobody is close behind.", ["Cool it down", 2, "Two calm laps, and it runs like new."], ["Same speed", -1, "It holds, with less power."], ["More power", -3, "Smoke. You finish on five cylinders."]],
  ["The car in front brakes late and runs wide.", ["Dive inside", 3, "The door was open. You are through."], ["Wait a lap", 0, "They don't do it again."], ["Go around", -2, "Dust on the outside, and no grip."]],
  ["A rival closes every gap, and the long straight comes next.", ["Use the slipstream", 3, "Out of their wind and past before the line."], ["Dive inside", -2, "No space. You lose a piece of the wing."], ["Drop back", -1, "The tyres like it, the clock doesn't."]],
  ["The left wheel is stuck at your stop.", ["Change the gun", 2, "Two seconds lost, not ten."], ["Pull harder", -2, "It gives in at the fourth try."], ["Send the car", -3, "The stewards send it straight back."]],
  ["Somebody has spun. Yellow flags in the next corner.", ["Lift a little", 2, "You keep the place, and get no penalty."], ["Full speed", -3, "Five seconds penalty."], ["Brake hard", -1, "Safe. The one behind is right on you now."]],
  ["Two laps to go. The tyres are fresh, the rivals' are old.", ["Attack now", 3, "Everything you have saved goes into two laps."], ["Hold the place", -1, "You could have had more."], ["Save the car", -2, "For what? The race is over."]],
];
