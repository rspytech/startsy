// The ten teams of the cricket stadium in Mumbai and the ten clubs of the football stadium in Guwahati, with names of our own, and what can happen in their matches.
// [id, name until its owner picks one, the three colours of the shirt, which pattern (0 plain, 1 stripes, 2 halves, 3 a band across the chest, 4 a sash), price, how good it is on the first day]
export const ELEVENS = [
  ["ocean", "Harbour Kings", ["#0a4fa3", "#d9a521", "#f2f4f7"], 3, 75e8, 67],
  ["lion", "Marina Lions", ["#f8c51c", "#1b4aa0", "#f2f4f7"], 0, 72e8, 66],
  ["ember", "Garden City Embers", ["#c8102e", "#141416", "#d8b15a"], 2, 64e8, 62],
  ["violet", "Howrah Nights", ["#3b1e6b", "#d6ab3c", "#f2f4f7"], 0, 56e8, 58],
  ["sunset", "Charminar Sunset", ["#f26a1b", "#141416", "#f8d27a"], 4, 49e8, 54],
  ["rose", "Pink City Palace", ["#ea3f93", "#1d2f86", "#f2f4f7"], 2, 43e8, 50],
  ["river", "Yamuna Blues", ["#1766c2", "#d7263d", "#f2f4f7"], 1, 36e8, 46],
  ["field", "Five Rivers", ["#d3202f", "#c6ccd2", "#f2f4f7"], 1, 3e9, 42],
  ["steel", "Sabarmati Steel", ["#16233f", "#b9a468", "#8fd0e8"], 3, 25e8, 39],
  ["teal", "Gomti Tigers", ["#1c9bb0", "#f26a1b", "#f2f4f7"], 4, 19e8, 35],
];
export const CLUBS = [
  ["hills", "Brahmaputra Red", ["#d5121e", "#f2f4f7", "#141416"], 0, 68e8, 65],
  ["mariner", "Hooghly Green", ["#0b6b43", "#8a1230", "#f2f4f7"], 1, 62e8, 62],
  ["blaze", "Torch Street", ["#c8102e", "#f6c21a", "#141416"], 2, 55e8, 58],
  ["backwater", "Backwater Yellow", ["#f8d21c", "#1441a0", "#f2f4f7"], 0, 5e9, 55],
  ["bluejay", "Garden Blue", ["#1c57c4", "#f2f4f7", "#d5121e"], 3, 46e8, 53],
  ["island", "Seven Islands", ["#7cb7e8", "#14284f", "#f2f4f7"], 0, 41e8, 50],
  ["beach", "Beach Orange", ["#f2641b", "#10254a", "#f2f4f7"], 4, 35e8, 46],
  ["mine", "Steel Town", ["#c4202c", "#1a3f94", "#f2f4f7"], 1, 28e8, 42],
  ["tide", "Coromandel Tide", ["#1e3f94", "#f4f4f4", "#3bb0e0"], 2, 23e8, 38],
  ["night", "Nawab Nights", ["#141416", "#e0b53c", "#f2f4f7"], 1, 17e8, 34],
];

// As in a race (racing.js): what one sees says which answer is the right one. [answer, how much it helps, what comes of it]
export const OVERS = [ // you bat, and have a target to reach
  ["The field has come close, and nobody stands behind the bowler.", ["Hit it over them", 3, "Over their heads, twice. Two fours."], ["Push for one", 0, "One run. They stay close."], ["Block it", -2, "Six balls, no run."]],
  ["Their fastest bowler is on. His last over is the next one.", ["See him off", 3, "Nothing out of it, and he is done for the day."], ["Attack him", -3, "The stump goes cartwheeling."], ["Swing at the last ball", -1, "A high one, and it is nearly caught."]],
  ["The ball turns a lot, and it comes slowly.", ["Wait, and sweep", 3, "Under it in time, and away to the rope."], ["Step out early", -3, "It turns past you. Stumped."], ["Play it straight", -1, "Safe, and no runs."]],
  ["A new bowler. His first ball is a wide one.", ["Put him under pressure", 3, "He loses his line, and the over goes for fifteen."], ["Give him time", -1, "He finds his length."], ["Change the batters", -2, "A run out while you change."]],
  ["Dew on the grass. The ball slips out of their hands.", ["Go for it now", 3, "Three full tosses, three times the rope."], ["Wait for the last overs", -1, "They have dried the ball by then."], ["Take only singles", 0, "It keeps going, slowly."]],
  ["Two wickets in two balls. A new batter walks in.", ["Settle down first", 3, "A calm over, and the nerves are gone."], ["Hit back at once", -3, "Three in three."], ["Steal a quick run", -2, "A direct hit. Out by a step."]],
  ["A hit to the deep, and the fielder has hurt his throwing arm.", ["Run two", 3, "He throws it underarm. Two, easily."], ["Run one", 0, "Safe."], ["Stay", -1, "A run was there for everybody to see."]],
  ["Your best batter is on strike, with one ball left in the over.", ["Take one run", 3, "And he keeps the strike for the next over."], ["Run two", -1, "The other one faces the next over."], ["Leave it", -2, "A ball wasted."]],
  ["The rope is short on the left, and the wind blows that way.", ["Aim to the left", 3, "The wind carries it into the second row."], ["Aim to the right", -3, "It hangs in the air, and is caught."], ["Along the ground", 0, "Two runs."]],
  ["Three good yorkers in a row. He won't change a thing.", ["Stand deeper", 3, "Now they are half volleys. Four."], ["Same as before", -2, "The fourth one hits the toe, then the stump."], ["Move in front of the stumps", -2, "Plumb in front."]],
];
export const PLAYS = [ // football
  ["Their defenders stand high up the pitch, and they are slow.", ["A long ball behind them", 3, "Your striker is alone in front of the keeper."], ["Short passes", -1, "You run into a wall."], ["Shoot from far", -2, "Into the second row."]],
  ["They have a corner, and everybody of theirs has come forward.", ["Leave one fast player up front", 3, "Cleared, one pass, and he is through."], ["Everybody back", 0, "Cleared, and it comes straight back."], ["Step out for offside", -3, "Too late. A free header."]],
  ["Your left winger beats their man every time.", ["Everything over the left", 3, "He goes past again, and the cross is perfect."], ["Through the middle", -1, "There is no way through."], ["Change sides", -2, "On the right he is a stranger."]],
  ["Their midfielder has a yellow card, and he is late again.", ["Run at him", 3, "He has to let you go."], ["Keep away from him", -1, "He rests, and breathes again."], ["Ask for a card", -2, "The referee shows you one."]],
  ["Your captain is limping, and the others look at the bench.", ["Bring a fresh one", 3, "He has new legs, and it shows at once."], ["Give him five minutes", -2, "They attack over his side."], ["Let him decide", -2, "He never says that it hurts."]],
  ["You are under pressure. The ball hasn't left your half for minutes.", ["Keep the ball, calmly", 3, "Twenty passes, and their breath is gone."], ["Kick it away", -1, "It comes back within seconds."], ["Dribble out", -3, "Lost in front of your own goal."]],
  ["Heavy rain. The ball slides, and their keeper drops it.", ["Shoot whenever you can", 3, "He can't hold the third one."], ["Pass it into the goal", -2, "It gets stuck in a puddle."], ["High crosses", 0, "The wind takes them."]],
  ["A free kick, just outside the box. The wall jumps every time.", ["Low, under the wall", 3, "They jump. It rolls in below them."], ["Over the wall", -1, "A jumping head is in the way."], ["A short pass", -2, "Lost, and they counter."]],
  ["A penalty for them. He has looked to the left corner twice.", ["Stay in the middle", -1, "He shoots to the side."], ["Dive right", 3, "He looked left to fool you. Saved."], ["Dive left", -2, "That was what he wanted."]],
  ["Ten minutes to go, and they bring a third striker.", ["A defender more", 3, "He heads away everything that comes."], ["Nothing changes", -2, "They are one more in the box."], ["A striker too", -1, "An open game, and they like it more."]],
];
