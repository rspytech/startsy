// The six casinos of Goa (founder, 2027-01-01: "Need casinos in Goa"). A founder owns the house and runs its nights; nobody in the game ever places a bet, and the texts never ask for one.
// [id, name until its owner picks one, three colours, which building, price, how good it is on the first day]
export const HOUSES = [
  ["palms", "The Palm Court", ["#0f8f7a", "#f4e7c8", "#ffb347"], 0, 9e8, 36],
  ["ferry", "The Lucky Ferry", ["#b3202a", "#f6f1e6", "#ffd05c"], 1, 14e8, 42],
  ["fort", "Lantern Fort", ["#8a4a2b", "#e8c79a", "#ff9a3c"], 2, 2e9, 48],
  ["shell", "The White Shell", ["#e9eef0", "#3fb6c9", "#8fe3ff"], 3, 28e8, 54],
  ["tower", "Velvet Tower", ["#5a1f78", "#d9a441", "#ff6fcf"], 4, 42e8, 61],
  ["palace", "The Golden Palace", ["#d9a22b", "#7a1420", "#ffe08a"], 5, 65e8, 68],
];
// What can happen in a night: [what one sees, [answer, what it brings, what comes of it] ...]. What one sees says which answer is the right one.
export const NIGHTS = [
  ["A wedding party of two hundred stands at the door, in dancing shoes.", ["Call the band back", 3, "They dance until four, and the kitchen can't keep up."], ["Offer a quiet room", -2, "They look at each other and go next door."], ["Let them queue", -3, "The queue dances away down the beach."]],
  ["A guest wins every time, and looks up his sleeve before each card.", ["Ask him to the office", 3, "Three spare aces fall out of his jacket."], ["Watch a bit longer", -1, "He notices the cameras and leaves with his bag."], ["Congratulate him", -3, "His four friends arrive, with the same jacket."]],
  ["Rain on the terrace. Inside, half of the tables are empty.", ["Bring them inside", 3, "Warm towels, hot soup, and nobody goes home."], ["Wait for the sun", -3, "It is eleven at night."], ["Close the terrace", -1, "They take it as a hint to leave."]],
  ["The singer has lost her voice. The hall is full and stares at the curtain.", ["Let the cook sing", 3, "He has waited for this for nine years. They want him again."], ["Play a record", -1, "Polite applause for a loudspeaker."], ["Say nothing", -3, "After ten minutes they start to clap, slowly."]],
  ["A famous actor sits down in dark glasses and orders only water.", ["Leave him in peace", 2, "He stays all night, and comes back with friends."], ["Announce him", -3, "He is gone before the applause begins."], ["Ask for a photo", -2, "Forty others want one too. He leaves by the kitchen."]],
  ["The lights flicker. The electrician says: ten minutes, or all night.", ["Light the candles", 3, "Everybody says it was the most beautiful evening of the year."], ["Send people home", -3, "Nine minutes later the power is back."], ["Keep it secret", -2, "It goes dark in the middle of a speech."]],
  ["A man has spent more than he wanted, and asks for a loan at the desk.", ["Call him a taxi", 3, "His wife writes you a letter. The newspaper prints it."], ["Give him credit", -3, "The inspector reads about it on Monday."], ["Look away", -1, "He sits at the bar and everybody near him goes quiet."]],
  ["Two buses full of guests come at once. There is one doorman.", ["Open the side door", 3, "Everybody is in after five minutes."], ["Check every bag", -1, "Safe, and slow. The second bus drives on."], ["Turn one away", -2, "It goes to your neighbour, who waves."]],
  ["The last ferry leaves in an hour, and the rooms upstairs are empty.", ["Offer them rooms", 3, "Sixty guests miss the ferry on purpose."], ["Announce the ferry", -2, "The hall is empty in ten minutes."], ["Order more taxis", 1, "A few stay until the end."]],
  ["A chef from the capital is in the kitchen, and is bored.", ["Ask for his own dish", 3, "People who came to play stay to eat."], ["Peel the onions", -3, "He peels one, very slowly, and resigns."], ["Show him the hall", -1, "He likes it, and dinner is late."]],
];
