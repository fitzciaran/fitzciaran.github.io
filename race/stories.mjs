// Chapter title, speaker and radio dialogue, in race order.
export const stories = {
  relay: [
    ["Emergency postage", 4, "Storm took the relay down. One battery left. Sable, it says FRAGILE. That includes the courier."],
    ["Crane game", 5, "Dispatch wants a signature by midnight. Pip, can you sign for a city if the city’s underwater?"],
    ["Open circuit", 3, "The storm ate half the bridge! Pip, if I jump that gap, can you catch the battery?"],
    ["Last mile", 4, "The mast needs two contacts. I can make the jump. Sable, I need your ship on the other terminal."],
  ],
  aurora: [
    ["Follow that fox", 5, "Mum drew that fox on every parcel she sent from Gate Nine. Now it’s running across the sky."],
    ["Hot mic", 1, "The dishes picked up a lullaby between stations. Sable, that fox is singing your name."],
    ["Borrowed seconds", 0, "One lap before the clock breaks. I’ll race the second hand. Pip, stall the minute hand."],
    ["Night delivery", 5, "Lantern Gate leads back to Gate Nine! If I miss the return window, Pip, deliver the letters for me."],
  ],
  beacon: [
    ["Blackout", 2, "The beacon’s dead. Four circuits, four coils. Race hard enough and the city gets its lights back."],
    ["Live wire", 0, "One coil down! Hey Ember, see those orange diamonds? I left a little something in your racing line."],
    ["Mind the gap", 3, "The bridge charges your ship. The ramp launches it. Guess which one the manual says never to take."],
    ["Last light", 1, "One more coil, darling. When that light comes on, the whole city will see who took the crown."],
  ],
  horizon: [
    ["Second sunrise", 1, "Two suns over the speedway. Funny, I only booked one spotlight. Nova, race you to the other one."],
    ["The second shadow", 0, "I just broke the lap record. So why is my own ship still ahead of me?"],
    ["Orbital pursuit", 2, "Count the engine trails, rookie. Seven ships. Six pilots. And the seventh one’s flying my old colours."],
    ["Docking denied", 3, "Port control says our seventh pilot landed thirty years ago. I’m going to need a bigger logbook."],
  ],
  apex: [
    ["Challenger incoming", 0, "Moss! One lap, no excuses. You beat me, you get the coin. I win, you tell me what happened at Gate Nine."],
    ["Crossed wires", 3, "Up, up, down, down… nope. The coin only reacts when I switch polarity. Watch the blue lane!"],
    ["Burn notice", 2, "Gate Nine swallowed my squadron. Thirty years I’ve carried their callsigns. Today one of them called back."],
    ["Sudden death", 1, "That signal’s a countdown in four-four time. Hit the jump on the downbeat or we miss our encore."],
  ],
  paradox: [
    ["Insert moon", 3, "I found a coin slot on the moon. I put our last credit in. Uh… was the moon always that close?"],
    ["B-side of time", 1, "Those dishes are playing my debut single backwards. Under the chorus I can hear nine pilots calling for help."],
    ["Beat the clock", 0, "My ghost knows every move I’ll make. Fine. First time in my life I’m going to hit the brakes."],
    ["Continue?", 2, "That’s my squadron! Hold the gate open, ace. Nobody gets left on the wrong side of midnight twice."],
  ],
};


// Respond to the last race, even when the points leader is someone else.
// Each pair of lines is ordered by whether the respondent beat the speaker.
const replies = {
  relay: [
    [5, "I’ve never dropped a package. Just a few clients."],
    [4, "I beat you here. Already signed. In waterproof ink.", "I was right behind you. Please take your paw off the scanner."],
    [4, "I’m ahead. Throw it to me on three. Wait, which three?", "You’re faster. Catch me instead!"],
    [5, "I’ve been waiting for you with the engine running. Hit it!", "I owe you an antenna. Will a lightning rod do?"],
  ],
  aurora: [
    [4, "Tracking paw prints at orbital velocity. Finally, a sensible job."],
    [5, "I caught the first verse before you. She remembers me.", "You beat me to the signal. Please tell me you hit record."],
    [4, "I’m a minute ahead of you. Literally. This is alarming.", "I can’t catch you, but I can pull the fuse."],
    [4, "I got here first. Your letters are already on board.", "You beat me again. You still owe me the return trip."],
  ],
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

// Indexed by champion, in pilot order. The reply belongs to a rival even
// when both characters are CPU pilots.
export const endings = {
  relay: [
    ["A bright idea", "I ran the victory lap backwards. The motor spun up enough charge to light the whole quay.", 4,
      "Congratulations. You’ve invented a very expensive bicycle."],
    ["Live from the mast", "First broadcast in six hours. I read the ferry names until every last boat answered.", 2,
      "Even the captains who hate your records sang along."],
    ["Safe harbour", "I sent the beacon code I learned as a cadet. Every tug in the bay formed a chain of lights.", 5,
      "I followed them all the way home. No map, no meter."],
    ["Patch notes", "I spliced the relay into the arcade network. Every time someone hits Start, a streetlamp comes on.", 0,
      "Give me a roll of credits. I’m lighting the boulevard."],
    ["Circuit complete", "Sable grounded the mast with my old antenna. Now every radio in town can hear my thoughts.", 5,
      "All three stations are asking for a replacement antenna. I get it, Pip."],
    ["Signed for", "The whole town signed my receipt. It’s long enough to wrap around the tower twice.", 4,
      "I framed the last signature. It’s your mother’s callsign."],
  ],
  aurora: [
    ["Northern line", "I chased the fox until my tank ran dry. It doubled back and towed me home by starlight.", 5,
      "You finally lost a race and won a friend."],
    ["Goodnight, Gate Nine", "I broadcast the lullaby. Six thousand lanterns went up, one for each family listening.", 5,
      "Mum added a verse. This time I know how it ends."],
    ["The old route", "The fox traced the convoy route we lost in the war. I’ve marked it open for civilian traffic.", 3,
      "First flight leaves at dawn. You’re my passenger this time."],
    ["Save point", "I mapped the fox into the navigation chip. Any lost pilot can call it up with two taps.", 4,
      "It fetched my missing socket wrench. Impressive."],
    ["Home address", "I decoded the fox’s tail. It’s a postmark. Every missing letter just got a forwarding address.", 5,
      "You sorted thirty years of mail. I’ll need a bigger ship."],
    ["Dear Sable", "I found Mum’s last letter in the gate. It was blank until the lanterns went up. Now it says ‘Look behind you.’", 4,
      "Two foxes on radar. One of them is hugging the other."],
  ],
  beacon: [
    ["A lap for the night shift", "I spent the purse on a midnight circuit. The pit crew get first dibs. Ember, you’re on lights.", 1,
      "Fine. But when the beacon blinked, a second sun blinked back. Is that in your budget?"],
    ["Pirate radio", "I wired my mic to the beacon. Now every rooftop in the city’s a front row seat.", 0,
      "I promised to sing if you beat me. I didn’t promise the entire solar system could listen."],
    ["The ninth window", "I lit eight windows in the old squadron hall. Left the ninth dark. Somebody switched it on from orbit.", 3,
      "I traced the switch to Umbra Docks. Captain, I think we’ve got a pickup."],
    ["Licensed to fly", "Moss signed my licence! I used it to start a night school on the old service bridge.", 2,
      "First lesson’s on me. Second lesson, you teach me how you took that ramp."],
    ["Service restored", "I rerouted the beacon through my spare battery. Estimated runtime… forty years. Sable, bring a charger.", 5,
      "Express delivery costs double, tin can. This one’s on me."],
    ["Special delivery", "Last parcel on the manifest. A bulb for the beacon. I carried it through four races without a scratch.", 4,
      "Inspection complete. One intact bulb. Twelve dents in the courier."],
  ],
  horizon: [
    ["Dead heat", "I found tomorrow’s credit in the empty ship. I spent it today entering my ghost as an official rival.", 1,
      "Perfect. Two Novas, two microphones. I expect the anthem in harmony."],
    ["Double platinum", "The coin on that seat plays a recording of tomorrow’s concert. I cancelled the show. Let’s see what it plays now.", 3,
      "It’s playing a distress call. I can hear Moss counting down from nine."],
    ["Back pay", "I know that tear in the seat. It’s my first ship. That credit’s the one I tossed before the mission.", 0,
      "Heads, you tell me what happened. Tails, we race for it. Why’s it still spinning?"],
    ["Passenger manifest", "I fed the coin into the dock terminal. Nine missing pilots just checked in. I booked them all return flights.", 2,
      "You kept a seat for me too. Good. I’m going out there to bring them back."],
    ["Loose change", "I pulled that coin from the seat. The ship remembers every pilot who flipped it. Moss, you’re on the list.", 2,
      "Play the last recording, Pip. I need to hear the order I gave."],
    ["Return address", "I held the coin up to the suns. Two shadows, one address. I’m taking the night route to Gate Nine.", 0,
      "I’ll race you there. If my double signs for it, keep the receipt."],
  ],
  apex: [
    ["No more bets", "Moss told me everything. He turned back to save me as a kid. The moon key’s his. I’m flying cover.", 2,
      "You were never a debt, ace. Just keep that gate open a little longer than I did."],
    ["The missing beat", "I let the last beat fall silent. The moon opened its lock for one whole bar. That’s our window.", 0,
      "You taught me when to lift off the throttle. Don’t print that on the album."],
    ["Captain’s orders", "I broke the seal on my flight log. Everyone knows who ordered the retreat now. Me. This time I go in first.", 3,
      "I read the last page too. You went back alone. This time you get a wingmate."],
    ["Player two", "The coin was only half the key. I linked my controls to Moss’s. Now the moon wants two pilots to press Start.", 2,
      "I spent thirty years trying to beat that lock solo. Count us in, partner."],
    ["Factory reset", "The coin fits my charging port. I remember my first job now. I built the lock on that moon.", 3,
      "You’re the final boss? I’ve been feeding you spare parts for weeks!"],
    ["Priority mail", "The key was addressed to Captain Moss. I’ve charged him thirty years of late fees. He can pay by flying me through.", 2,
      "One seat, no luggage. And I’m not signing for any more moons."],
  ],
  paradox: [
    ["The lap I gave away", "I braked at the gate. All nine ships slipped past. My ghost kept going, straight into a future we don’t need.", 1,
      "Nine pilots home, one less ego on the grid. Now sing that anthem with me."],
    ["Roll call", "I sang every callsign into the gate. Nine voices answered. They’re joining me on tour, starting at the squadron hall.", 2,
      "Save the last verse for me. I’ve had thirty years to practise."],
    ["Off duty", "Nine ships home. My old helmet still fits, but I’m hanging it up. Violet, the squadron’s yours.", 3,
      "On one condition, Captain. You’re my first instructor. Bring the manual."],
    ["Free play", "I found another credit inside the helmet. I jammed it in the return slot. The gate stays open for everyone now.", 0,
      "The first visitor wants a rematch. Violet… it’s you, with grey hair and a faster ship."],
    ["Spare parts", "Nine pilots, eight working engines. My motor got the last one home. I’m a pedestrian now.", 5,
      "Get in, Pip. We’re opening a two-seat courier service."],
    ["Proof of delivery", "Nine signatures on the manifest. The last pilot gave me this helmet. That’s my mother’s name inside.", 2,
      "She used to fly the same impossible line. Come on. She’s waiting at the hangar."],
  ],
};
