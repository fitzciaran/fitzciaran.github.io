// Chapter title, speaker and radio dialogue, in race order.
export const stories = {
  beacon: [
    ["Blackout", 2, "The beacon’s dead. Four circuits, four coils. Race hard enough and the city gets its lights back."],
    ["Live wire", 0, "One coil down! Hey Ember, see those orange diamonds? I left a little something in your racing line."],
    ["Mind the gap", 3, "The bridge charges your ship. The ramp launches it. Guess which one the manual says never to take."],
    ["Last light", 1, "One more coil, darling. When that light comes on, the whole city will see who took the crown."],
    ["The city lights up", null, "Every window’s lit. Hang on… that light on the horizon is answering us."],
  ],
  horizon: [
    ["Second sunrise", 1, "Two suns over the speedway. Funny, I only booked one spotlight. Nova, race you to the other one."],
    ["The second shadow", 0, "I just broke the lap record. So why is my own ship still ahead of me?"],
    ["Orbital pursuit", 2, "Count the engine trails, rookie. Five ships. Four pilots. And the fifth one’s flying my old colours."],
    ["Docking denied", 3, "Port control says our fifth pilot landed thirty years ago. I’m going to need a bigger logbook."],
    ["Lost property", null, "We found an empty cockpit. On the seat, a single gold credit stamped with tomorrow’s date."],
  ],
  apex: [
    ["Challenger incoming", 0, "Moss! One lap, no excuses. You beat me, you get the coin. I win, you tell me what happened at Gate Nine."],
    ["Crossed wires", 3, "Up, up, down, down… nope. The coin only reacts when I switch polarity. Watch the blue lane!"],
    ["Burn notice", 2, "Gate Nine swallowed my squadron. Thirty years I’ve carried their callsigns. Today one of them called back."],
    ["Sudden death", 1, "That signal’s a countdown in four-four time. Hit the jump on the downbeat or we miss our encore."],
    ["One credit left", null, "The coin’s a key. The lock is on the moon. And we’ve got nine seconds before the next loop."],
  ],
  paradox: [
    ["Insert moon", 3, "I found a coin slot on the moon. I put our last credit in. Uh… was the moon always that close?"],
    ["B-side of time", 1, "Those dishes are playing my debut single backwards. Under the chorus I can hear nine pilots calling for help."],
    ["Beat the clock", 0, "My ghost knows every move I’ll make. Fine. First time in my life I’m going to hit the brakes."],
    ["Continue?", 2, "That’s my squadron! Hold the gate open, ace. Nobody gets left on the wrong side of midnight twice."],
    ["Nine lives", null, "Nine ships came home. The youngest pilot handed Moss his old helmet. Inside it, another credit."],
  ],
};

export const victoryCalls = [
  "New record for saving the universe!",
  "One more chorus, darlings!",
  "All wings accounted for.",
  "I’m keeping the replay!",
];

// Respond to the last race, even when the points leader is someone else.
// Each pair of lines is ordered by whether the respondent beat the speaker.
const replies = {
  beacon: [
    [3, "If I light the first coil, Moss, you sign my flight licence. In ink this time."],
    [1, "I already passed you, darling. Try leaving it in front of me.", "Enjoy the lead, Nova. The second verse is mine."],
    [2, "I beat you by reading that manual. Page one. Keep the ship.", "Fine, rookie. You passed me. Bring me that licence."],
    [0, "I’m ahead of you, Ember. Better save me a spotlight.", "You got me at the gap. This time I’m taking the high note."],
  ],
  horizon: [
    [0, "Deal. Loser sings the winner’s anthem on the podium."],
    [1, "You owe me a song, ace. I’ll let your double sing harmony.", "I owe you a song. Your double gets nothing."],
    [3, "I got a clear look while you were behind me. That’s your old wing badge.", "I was following your exhaust. Then it split in two."],
    [2, "You lost ground checking the logs. Keep digging. I’ll cover you.", "You outran me and cracked the logs? I’ll take that licence out of pencil."],
  ],
  apex: [
    [2, "Take the inside line, ace. I’ll tell you the truth if you can hold it."],
    [0, "Watch my line, Violet. I can make that coin sing.", "How’d you slip past me? Give me that cheat code again."],
    [0, "I beat you. Forget the bet. Let me help you find them.", "You beat me, Moss. Why tell me now?"],
    [2, "I was first between us. This time I’ll follow your count.", "I missed your downbeat. Give an old pilot one more bar."],
  ],
  paradox: [
    [2, "My whole pension was on that credit, rookie. Make it count."],
    [3, "I beat you to the relay. The hidden track is a distress call!", "You got there first. Keep singing while I tune the dishes."],
    [1, "Brakes? Is that why I passed you, or do you just like my music?", "You beat me flat out. Now try outsmarting yourself."],
    [0, "I got here first. I’ll hold the door. Go get them, Captain.", "You finally passed me, old man. Now bring them home."],
  ],
};

export function rivalReply(cup, round, lastFinish) {
  const [pilot, ahead, behind] = replies[cup][round];
  const speaker = stories[cup][round][1];
  return [pilot, round === 0 || lastFinish.indexOf(pilot) < lastFinish.indexOf(speaker) ? ahead : behind];
}
