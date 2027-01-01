// The snake boats of Kochi and the mountain rally of Leh (founder, 2027-01-01). Both are races like the one in Shillong: [id, name until its owner picks one, its three colours, which pattern, price, how good it is on the first day]
export const CREWS = [
  ["b-arrow", "Backwater Arrow", ["#c81e2b", "#f2c230", "#ffffff"], 0, 18e7, 40], ["b-lotus", "Lotus Crew", ["#d9468f", "#ffffff", "#2f9e5b"], 0, 24e7, 44], ["b-spice", "Spice Runner", ["#e0701a", "#3a1c10", "#ffd76a"], 0, 32e7, 48], ["b-rain", "Monsoon Oars", ["#1f5fc4", "#bfe6ff", "#f5f5f0"], 0, 42e7, 53],
  ["b-palm", "Green Palm", ["#0f7a45", "#f5d442", "#ffffff"], 0, 54e7, 57], ["b-king", "Kingfisher Row", ["#0f9fb0", "#ef7d21", "#ffffff"], 0, 68e7, 61], ["b-night", "Night Tide", ["#1b1c22", "#c9a04a", "#e9e4d6"], 0, 84e7, 65], ["b-pearl", "White Pearl", ["#f1efe8", "#b3202c", "#d9a441"], 0, 1e9, 69],
];
export const WATERS = [
  ["A hundred oars, and the left side is half a beat late.", ["Slow the song", 3, "One beat, one boat. She lifts out of the water."], ["Sing louder", -1, "Louder, and still late."], ["Row harder", -3, "The boat begins to snake, and not in the good way."]],
  ["The bend is tight. The inside is shallow.", ["Stay in deep water", 3, "A longer way, and much the faster one."], ["Cut inside", -3, "Mud. Forty rowers push."], ["Stop rowing", -2, "She drifts, and the others don't."]],
  ["The boat beside you starts its final push far too early.", ["Keep your beat", 3, "They are empty two hundred metres before the line."], ["Push as well", -2, "Now there are two tired boats."], ["Fall back", -1, "You save strength, and lose the bend."]],
  ["A crosswind comes over the rice fields.", ["Lean and steer", 2, "The helm holds her, and the line stays straight."], ["Ignore it", -2, "You drift towards the bank."], ["Row on one side", -1, "It works, and costs breath."]],
  ["Waves from the boat in front slap against your bow.", ["Move to calm water", 3, "Flat water, and two lengths won."], ["Stay behind", -3, "Every wave costs you a little."], ["Bail water", -1, "Needed soon, but not yet."]],
  ["The last straight. The crowd sings with you.", ["Everything now", 3, "The bank roars, and you fly."], ["Same beat", -1, "Pretty, and a length too slow."], ["Wave to them", -2, "They love it. The clock doesn't."]],
  ["An oar breaks in the middle of the boat.", ["Pass the spare one", 2, "Three strokes, and everybody rows again."], ["Row without it", -1, "One pair of hands rests, and you feel it."], ["Stop and fix it", -3, "The race is not a workshop."]],
  ["A heron stands right in your way, and will not move.", ["Steer a little", 2, "One finger on the helm is enough."], ["Shout", -1, "It looks at you. It stays."], ["Stop", -3, "It flies off as soon as you stand still."]],
];
export const DRIVERS = [
  ["r-blue", "Glacier Blue", ["#1546b8", "#f2c81d", "#ffffff"], 0, 3e8, 41], ["r-red", "Red Pass", ["#c4161c", "#ffffff", "#15161a"], 1, 4e8, 45], ["r-white", "First Snow", ["#eef0f2", "#1565c0", "#d32f2f"], 2, 52e7, 49], ["r-green", "High Meadow", ["#1c7a3e", "#f4f1e6", "#f0a81c"], 1, 66e7, 53],
  ["r-orange", "Apricot Racing", ["#ee7a14", "#16181b", "#ffffff"], 0, 82e7, 57], ["r-teal", "Blue Sheep", ["#0e8c8f", "#f7f3e8", "#ffcf3f"], 2, 1e9, 61], ["r-black", "Night Drivers", ["#15161a", "#e2b33c", "#ffffff"], 1, 12e8, 65], ["r-yellow", "Roof of the World", ["#f2bd14", "#17181b", "#c81e2b"], 2, 15e8, 69],
];
export const PASSES = [
  ["Your co-driver reads: left, tightens, ice inside.", ["Brake early", 3, "Slow in, fast out. The ice shines at somebody else."], ["Trust the grip", -3, "There is none."], ["Ask again", -1, "By the time the answer comes you are through."]],
  ["The bend opens up, dry and wide.", ["Full power", 3, "The valley flies past."], ["Brake early", -2, "Careful, where there was nothing to fear."], ["Look at the view", -2, "Beautiful. Four seconds of it."]],
  ["A herd of yaks is crossing the road.", ["Stop and wait", 2, "The last one nods. On you go."], ["Use the horn", -2, "They sit down."], ["Around on the gravel", -1, "It works, with a stone in the wheel."]],
  ["Thin air. The engine has lost a third of its power.", ["Keep the revs high", 3, "One gear lower, and it pulls again."], ["Higher gear", -3, "It coughs, and almost goes out."], ["Open a window", -1, "Now it is cold as well."]],
  ["Fresh snow on the pass, and the studded tyres are in the boot.", ["Change them now", 3, "Forty seconds lost, two minutes won."], ["Drive slowly", -1, "Safe, and everybody passes."], ["Drive on", -3, "You see the road from the side."]],
  ["Dust from the car ahead. You see nothing.", ["Leave a gap", 2, "You see again, and you are faster for it."], ["Stay close", -3, "A stone finds your windscreen."], ["Stop", -2, "The dust settles, and so does your chance."]],
  ["Downhill, and the brakes begin to smell.", ["Brake with the engine", 3, "Second gear does the work. The brakes cool down."], ["Brake harder", -3, "The pedal goes to the floor."], ["Let it roll", -2, "Brave, until the next bend."]],
  ["The last stage. You lead, and the road is wet.", ["Drive it home", 2, "No risk, no scratch, no doubt."], ["Show them", -2, "You show them a spin."], ["Crawl", -1, "Safe, and it gets close again."]],
];
