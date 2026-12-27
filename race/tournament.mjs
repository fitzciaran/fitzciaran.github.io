const [Nova, Ember, Moss, Violet, Pip, Sable] = [0, 1, 2, 3, 4, 5];

// Each pilot opens the cup on a private channel with someone who knows
// what's at stake. They call the same person when they take the flag.
const partners = [Ember, Nova, Violet, Moss, Sable, Pip];

// Player, race winner, then race number. Each exchange can stand on its
// own if the lead changes hands, or develop a running joke on a streak.
const calls = {
  [Nova]: {
    [Nova]: [
      ["One down. How’s your high C, Ember?", "Better than your low everything."],
      ["That win earns me a key change.", "You get one. Make it somewhere you can reach."],
      ["One race left. I can hear you warming up.", "That’s your left bearing, darling."],
    ],
    [Ember]: [
      ["How’d you pull away? I had the accelerator AND boost pinned!", "You flooded the jets, darling. Hold boost, lift off the accelerator."],
      ["I lifted off the accelerator! How’d you still beat me?", "You stamped on it again when the boost ran out. I coasted."],
      ["You took the flag. Why’d you send me your racing line?", "I want you close enough to hear me laugh."],
    ],
    [Moss]: [
      ["You knew where I’d pass before I did.", "You always look left first, ace. Always have."],
      ["That turn you won on. I’ve seen it in my sleep.", "You used to sleep through worse landings than that."],
      ["One more shot at you, old man. Then you tell me about the gate.", "Ask me again when we’re both on the ground."],
    ],
    [Violet]: [
      ["Beaten by a learner. Please tell me nobody filmed that.", "Mum got it from three angles!"],
      ["Where in the manual does it say you can pass me there?", "Blank page at the back. I’ve made notes."],
      ["You win the cup, I’ll pay for your first flying lesson.", "Deal! You’re my first pupil."],
    ],
    [Pip]: [
      ["I paid you to make MY ship that fast!", "You paid for an oil change."],
      ["That engine you beat me with. How much?", "One month’s rent. Plus the oil change."],
      ["Save me a spot in the garage if you win it.", "Bring a broom. You’re on the early shift."],
    ],
    [Sable]: [
      ["You got past me with a full mailbag?", "Half full. Check your glove box."],
      ["Did you just win a race on your delivery route?", "Only way to get a signature out of you."],
      ["You fly like somebody’s waiting at the finish.", "I’ve waited long enough for her. My turn to hurry."],
    ],
  },
  [Ember]: {
    [Ember]: [
      ["First place. Care to sing my praises, Nova?", "Haven’t you done enough to my family?"],
      ["Another minute on the mic would do it.", "I timed the nine names. You can take a breath after five."],
      ["One more race. Still planning to steal my spotlight?", "Absolutely. I’ve learnt all nine names too."],
    ],
    [Nova]: [
      ["A win and a whole lap without singing. Your best work yet.", "I’m saving my voice for the demands."],
      ["You coasted past me! Who taught you that?", "Some diva who wouldn’t stop talking about my boost jets."],
      ["If you win, darling, I need the first ten seconds of your broadcast.", "Take twenty. I’ll dance."],
    ],
    [Moss]: [
      ["Lovely win, Captain. Why aren’t you waving?", "Counting helmets. Force of habit."],
      ["Who taught you that little roll over the line?", "My wingman. Put his name first when you sing."],
      ["Take that last flag and I’ll have to sing from the stands.", "I’ll leave my channel open."],
    ],
    [Violet]: [
      ["You took the flag with my song on repeat?", "It’s exactly one lap long if I go fast enough!"],
      ["You beat me to the chorus. Literally.", "Can you sing it a bit quicker for the final?"],
      ["When Moss signs that licence, may I have your autograph too?", "Only if you sign my helmet. Inside, where Dad signed."],
    ],
    [Pip]: [
      ["Pip, there’s a nasty whistle on your victory lap.", "That’s me. I know the harmony."],
      ["You won. What’s the first thing you’ll fix?", "Your mic. Found a second switch under the judges’ desk."],
      ["If you take the cup, can I borrow your antenna?", "Already tuned it. No one cuts you off this time."],
    ],
    [Sable]: [
      ["I heard you humming as you passed me.", "Mum’s lullaby. Keeps my hands steady."],
      ["That tune you won with. I know the second verse.", "Don’t sing it yet. Let me get the recorder."],
      ["If you win that flight, take my recording with you.", "Sing it live. I’ll leave the radio on for Mum."],
    ],
  },
  [Moss]: {
    [Moss]: [
      ["That’s how an old crate takes the flag, rookie.", "I thought you said never to do that in an old crate."],
      ["First place and I still checked my mirror for you.", "Good. Next time check the other one."],
      ["Last race. If I make the gate, you know the drill.", "Stay on your wing. Whatever you say next."],
    ],
    [Nova]: [
      ["Nice win, ace. Still look left before a pass, I see.", "Still? When have you seen me do that?"],
      ["You came through that gap just like a kid I knew.", "Did you ever tell the kid how you got that scar?"],
      ["Win the flight, ace, and I’ll give you my logbook.", "Come with me. You can read it out loud."],
    ],
    [Ember]: [
      ["That little salute when you won. Who taught you?", "A pilot in an old newsreel. Had both eyes back then."],
      ["You took the flag on the same beat we used to launch on.", "I sampled your countdown. Listen under the drums."],
      ["If they give you that mic, there’s a name I need you to leave out.", "Yours? Captain, the families know who went back for them."],
    ],
    [Violet]: [
      ["Good win. Who showed you that line?", "You did. When you thought I was asleep in the back."],
      ["My pen’s missing, rookie.", "It rolled under my seat when I passed you. Honest."],
      ["One race left. Bring me that licence.", "Keep the pen warm. I want to earn it."],
    ],
    [Pip]: [
      ["That win sounded expensive.", "Cheaper than moving out of the garage."],
      ["Heard a spare cylinder kick in when you passed me.", "You would. It’s from your old ship."],
      ["If you win the money, keep a bay free for me.", "How many ships are you bringing back, Captain?"],
    ],
    [Sable]: [
      ["That roll over the line. Your mother used to do that.", "I’ve only ever seen it in a photo. Did I get it right?"],
      ["You beat me fair. Ask me one thing about her.", "When the order came to turn back, did she hear you?"],
      ["If you win the flight, take my old compass.", "Why’s it pointing at me?"],
    ],
  },
  [Violet]: {
    [Violet]: [
      ["First! Put that in my logbook, Captain!", "I did. Right under ‘check mirrors’."],
      ["You saw that win, right? Both hands on the controls!", "Whose hand was waving at me?"],
      ["One race left. Can I pick the colour of the ink?", "Already bought purple. Don’t make me take it back."],
    ],
    [Nova]: [
      ["I studied every lap you’ve ever won. Where’d that turn come from?", "Panic. Don’t write that down."],
      ["How much of that win was sheer luck?", "Depends. Is this going in your manual?"],
      ["If you beat me again, can I at least ride along on the victory lap?", "Sure. You’re in charge of the radio if Ember calls."],
    ],
    [Ember]: [
      ["How’d you get that last bit of speed out of boost?", "Lift off the accelerator, sweetheart. Flood the jets and they can’t sing."],
      ["You were singing when you passed me. Don’t you get nervous?", "Terribly. That’s why I sing."],
      ["If you win the live slot, I can turn the pages for you.", "Stand by the plug instead, darling. Look fierce."],
    ],
    [Moss]: [
      ["You said I could take the inside!", "You could. I got there first."],
      ["I flew your line perfectly and you still beat me!", "That’s my line, rookie. Where’s yours?"],
      ["One more chance. Are you going to go easy on me?", "Would you frame the licence if I did?"],
    ],
    [Pip]: [
      ["You won with a warning light on!", "That’s the rent reminder."],
      ["Can you build me a motor like the one you just beat me with?", "Bring your tools on Saturday. You’re building it."],
      ["Win that rent money and I’ll teach night classes at your garage.", "First class is full. Please get your licence."],
    ],
    [Sable]: [
      ["That shortcut you won on isn’t on my chart!", "Try the bus timetable."],
      ["Where’d you learn to take a corner that tight?", "Landing on balconies. People leave the washing out."],
      ["If you win the trip to Gate Nine, I could cover your route.", "Mrs Bell gets her paper first. Stay for tea."],
    ],
  },
  [Pip]: {
    [Pip]: [
      ["First place. I’ve allowed myself one small extravagance.", "Pip, is that a new sponge?"],
      ["I’ve recalculated our odds of keeping the garage.", "Good enough to unpack the kettle?"],
      ["One more race. I’ve got the lease right here.", "Leave room for my signature this time."],
    ],
    [Nova]: [
      ["You won. Excellent. About your unpaid invoice—", "Suddenly I’m losing the signal."],
      ["Congratulations. I’ve redirected your appearance fee to the garage.", "Can you redirect my singing fee too? Nobody can ever know."],
      ["If you win the mic, could you mention the garage?", "I’ll make Ember rhyme something with ‘carburettor’."],
    ],
    [Ember]: [
      ["Your winning note shattered the workshop window.", "Put it on my bill, darling. Was it in tune?"],
      ["I checked your mic while you were on the podium. Someone’s spliced the cable.", "Can you fix it before the final? Quietly?"],
      ["Win that broadcast and I’ll keep you on air.", "Put a jar out for donations, Pip. I know about the rent."],
    ],
    [Moss]: [
      ["That’s three hundred hours past service and a win.", "What’s the reading on the ship?"],
      ["I found nine names inside the panel you lost on the line.", "Leave room for one more."],
      ["You win the gate pass, I’ll service all nine ships for free.", "I’m paying full price. Heard about the garage."],
    ],
    [Violet]: [
      ["I’ve sent the footage of your win to Moss.", "Did you cut the bit where I shut my eyes?"],
      ["Your winning lap voided six separate warranties.", "Is that a record too?"],
      ["Win the licence and you can have a key to the garage.", "Can we put a ramp on the roof?"],
    ],
    [Sable]: [
      ["Fastest delivery on record. What was in the parcel?", "Your lunch. You forgot again."],
      ["You passed me with my spare motor in the hold?", "You said to get it to the finish before you did."],
      ["If you win the flight, don’t worry about the garage.", "Pip. I know what your spare parts are worth. Don’t you dare."],
    ],
  },
  [Sable]: {
    [Sable]: [
      ["First over the line. Tell me you got a photo for Mum.", "Seventeen. You blinked in all of them."],
      ["Won that one with your spanner rattling round in the hold.", "It’s for the gate. If it sticks, hit it."],
      ["One more race, Pip. What if she doesn’t recognise me?", "She’ll know that knock anywhere."],
    ],
    [Nova]: [
      ["First place, Nova. Sign here.", "Why does this say ‘I agree to sing’?"],
      ["I’ve got fan mail for you. All from the same address.", "My little girl sends one every time I win."],
      ["If you win the flight, could you take one letter?", "Give it here. I’ll wait for an answer."],
    ],
    [Ember]: [
      ["You crossed the line singing Mum’s tune.", "It’s on the tape from Gate Nine. Right before the silence."],
      ["That wave when you won. Was that for me?", "For the camera, darling. In case your mum’s watching."],
      ["If you get the live mic, tell Mum I’m still on the night route.", "Tell her yourself. I’ll hold it for you."],
    ],
    [Moss]: [
      ["You salute every time you cross the line. Who’s it for?", "There’s an empty seat in the stand. Your mum’s."],
      ["You beat me with Mum’s favourite trick.", "She taught it to me the day you were born."],
      ["If you win the gate pass, will you take me with you?", "Your name’s been on the manifest for thirty years."],
    ],
    [Violet]: [
      ["Moss smiled when you won. I saw it.", "Can I get that in writing?"],
      ["You beat me to the line. Want a job on the express route?", "I’d need a reference. And a licence. And a map."],
      ["Win it and I’ll deliver your licence myself.", "You’ll have to catch me first!"],
    ],
    [Pip]: [
      ["You won! How much do we still owe?", "One cup. And you owe me lunch."],
      ["I saw the packing cases in the garage, Pip.", "For your mum’s things. We’re staying."],
      ["If you win, promise me you’ll spend something on yourself.", "I’m buying the seat next to you."],
    ],
  },
};
const grid = [
  {
    beacon: ["I win the tournament, you sing my anthem, Ember. I’ve put in three key changes.",
      "Revenge for last year? Darling, you picked the key."],
    horizon: ["My little girl still plays that clip of me singing on the podium.",
      "Win the tournament and I’ll give her a new one. What’s her favourite song?"],
    apex: ["That coin’s got my initials on it. Moss won’t tell me why.",
      "Beat him, darling. He talks in his sleep after a loss."],
    paradox: ["If I beat tomorrow’s Nova, which one of us gets to make you sing?",
      "Whichever one remembers to pick up your daughter at six."],
    relay: ["Seven planets heard me hit that bum note. When I win, you’re taking the high part.",
      "Better get that relay working, then. I want all seven."],
    aurora: ["I’d pay good money to forget last year’s podium.",
      "Your little girl sang every word with you. Would you give that up too?"],
  },
  {
    beacon: ["They cut my mic halfway through the roll call. The champion gets three minutes live.",
      "Then you’d better beat me. I’ve got plans for those three minutes."],
    horizon: ["My double sings beautifully. Never once strays from the approved lyrics.",
      "Bet she doesn’t know the names of those nine pilots, either."],
    apex: ["I put nine names in the chorus. They took all nine out.",
      "Win the live slot. I’ll stand on the mute button."],
    paradox: ["They’ll pay me to sing about toothpaste. I have to win a tournament to sing about the missing.",
      "Save me a verse. I owe you one spectacularly bad performance."],
    relay: ["If the mast goes down, even the champion can’t reach those nine families.",
      "I’ll get you a signal. You still have to beat me for the mic."],
    aurora: ["I want every family to hear a name they thought everyone else had forgotten.",
      "You win the broadcast, I’ll get the words up on the big screen."],
  },
  {
    beacon: ["Nine windows in the squadron hall. I leave a lamp in each one.",
      "Win that flight through Gate Nine, sir. I’ll keep the lamps lit."],
    horizon: ["Thirty years since I lost my squadron. Now one of their ships is on the grid.",
      "If you win the flight permit, will you go after it? Can I come?"],
    apex: ["I’ve got one shot at getting my people back. You still mean to beat me?",
      "Yes, sir. You taught me never to let you fly alone."],
    paradox: ["The champion gets one pass through Gate Nine. I need nine seats on the way back.",
      "I took the back out of the simulator. The seats fit. Mostly."],
    relay: ["Last time the radio went quiet I lost nine good pilots. Never again.",
      "I’ll stay on your wing till the mast’s up. Then I’m passing you."],
    aurora: ["That fox used to be on the nose of our mail ship. I’d know it anywhere.",
      "Then win the flight through the gate, Captain. See where it takes you."],
  },
  {
    beacon: ["I win the tournament, you sign my licence. Pip’s recording this.",
      "Fine. Tell him to record the bit about bringing the ship back."],
    horizon: ["My simulator says I’m ready. My mum says I’m ready. My licence says ‘pencil’.",
      "Win it, rookie. I’ve got a pen in my flight suit."],
    apex: ["I want to open a flight school on the old bridge. They laughed at my learner’s permit.",
      "Beat me to the cup and I’ll sign it. Then we’ll go see who’s laughing."],
    paradox: ["If I bring you my licence from the future, does that count?",
      "Only if I see you win the tournament in the present."],
    relay: ["Dispatch says I need a full licence to fly rescue. There’s a queue out the door.",
      "Win it and I’ll sign. Till then you’re with me."],
    aurora: ["First thing I’ll do with my licence is fly Mum over the lights.",
      "She booked the window seat already. No pressure, rookie."],
  },
  {
    beacon: ["If I win, we can pay the rent. If the beacon comes back on, we can find the cheque book.",
      "It’s under the short leg of your workbench. Lift gently."],
    horizon: ["My double just paid the garage rent. Should I still try to win?",
      "Yes. Guess who your double’s charging for parking."],
    apex: ["The landlord offered to buy my tools. I need that prize money.",
      "I’ve hidden the good spanners. You’ll have to win with the bad ones."],
    paradox: ["Prize money by Monday or they take the garage. Is that clock going backwards?",
      "We’re saved. Unless we owe last month’s rent again."],
    relay: ["A flooded workshop is still a workshop. We win the rent money, we stay.",
      "I bought us two pairs of wellies. Yours go right up to the aerial."],
    aurora: ["Ten winters in that garage together. I won’t lose it over one month’s rent.",
      "Eleven. You spent the first one in a box marked ‘some assembly required’."],
  },
  {
    beacon: ["Mum always left a light on for the night run. I’ve still got her letter.",
      "Win the flight through Gate Nine. I’ll leave ours on for you."],
    horizon: ["If that’s Mum’s ship up there, I need the champion’s flight permit.",
      "I’ve fitted a second seat. Just in case."],
    apex: ["Every letter I send Mum comes back with a hole the size of that coin.",
      "Win the trip to Gate Nine. This one we deliver by hand."],
    paradox: ["Thirty years of birthday cards. One victory lap through Gate Nine to deliver them.",
      "I made room in the hold. Your mum’s getting the cakes too."],
    relay: ["One more night shift, Pip. Then I win that flight and take Mum her letter.",
      "Go on. I’ll cover your route. How hard can stairs be?"],
    aurora: ["I’ve got a letter for Mum and a race to win. Why can’t I get the envelope shut?",
      "Give it here. I’ll hold it still."],
  },
];

// The last flag and the cup can go to different pilots. Leave the actual
// outcome of the champion's choice to the story that follows.
const podium = [
  {
    both: ["The flag, the cup and a front row seat for your solo.", "Check the programme, darling. It says duet."],
    cup: "Your race, my cup. Where’s Ember? I’ve brought sheet music.",
    congratulations: [null, null, "Hiding behind the brass section. I’d leave her there, ace.",
      "She’s teaching the crowd your part!", "Last seen buying industrial ear protection.", "I delivered her to the stage personally."],
    reunion: ["You won the race, Ember. I won the cup. Here’s your sheet music.", "Three key changes? Oh, you really did take last year personally."],
    flag: "I won the last race and I still have to sing?",
    neither: "I had a whole revenge song ready. Even got my little girl to write a verse.",
    support: [null, "Move over, darling. We’re singing it together.",
      "I know a marching band that’ll back you up.", "I know the words! Your daughter taught me.",
      "I’ve disabled the pitch correction. She likes it better that way.", "I’ll get your little girl a front row seat."],
  },
  {
    both: ["Last flag, live mic. Ready for your big moment?", "I’ll hold the list. You read the names."],
    cup: "You won the race. I’ve got the cup. Can you keep them away from my mic?",
    congratulations: [null, null, "Stand behind me. Take your time with the names.",
      "Is now a good time to ask the judges to explain all the rules?", "They’re guarding a decoy. You’re live in three.",
      "I’ve got six parcels for the judges. All signed for individually."],
    reunion: ["Your race, my broadcast. Still want to sing?", "Just the last name. I used to know someone with that name."],
    flag: "I got the last flag. Could I borrow ten seconds of your speech?",
    neither: "They’ll turn off my mic in a minute. I’ve still got nine names to read.",
    support: ["I’ve got the list right here. I even practised the hard ones.", null,
      "Take my channel. I’ll read the ranks, you read the names.", "Use the school radio! They can’t reach the switch.",
      "Try it now. I’ve wired you into the public address system.", "I’ll fly you over the stands. Sing out the window."],
  },
  {
    both: ["Last race and the cup. Now I need a volunteer for Gate Nine—", "Already strapped in, sir."],
    cup: "You beat me to the line. I’ve got the cup. How about flying point for me?",
    congratulations: ["Follow me, old man. And this time, keep up.", "I’ll sing them in, Captain.", null, null,
      "I’ll bring a tow cable. Make that nine.", "I know the route by heart. Mum drew it on my ceiling."],
    reunion: ["I got the cup, rookie, but that last pass earned you something.", "Sir, you’ve signed my hand. The licence is underneath."],
    flag: "That last win came too late. I’ve still got nine people out there.",
    neither: "I can’t go back to those families empty-handed again.",
    support: ["You came back for me once. I think. Let me return the favour.", "We’ll go together. I know every family by name.", null,
      "You told me to stay on your wing, Captain. You never said when to stop.",
      "I’ve been picking up a signal. Nine of them, actually.", "Start with mine. Tell me about Mum."],
  },
  {
    both: ["I won the race AND the cup. Don’t tell me you’ve lost the pen.", "Hold still, rookie. I’m signing on your back."],
    cup: "I lost the last race. Does the cup still count for my licence?",
    congratulations: ["You bet. Just don’t show anyone how I took that corner.", "Darling, he’s already framing it.", null, null,
      "Playing recording. “In ink, Violet. I swear.”", "Express delivery. One licence. Sign here, please."],
    reunion: ["You beat me, Captain. Does the cup still count?", "Read the back of your licence. I signed it on the grid."],
    flag: "I won! Oh. It says race winner. I needed the cup.",
    neither: "Moss is putting his pen away. I really thought this was it.",
    support: ["You can practise in my ship. I’ll even take the limiter off.", "You should’ve heard him cheering for you, darling.",
      "You got me to check both mirrors, rookie. I’ll put that in your logbook.", null,
      "I’ve saved every lap. Let’s find that missing second.", "I’ve got a spare key to the practice track. Tonight?"],
  },
  {
    both: ["First place twice. We can afford rent and a new sign.", "Same as the old one, please. Both our names."],
    cup: "The last race is yours. The cup’s mine. We get to keep the garage!",
    congratulations: ["Perfect. I may have left a bit of my engine on the line.", "Opening night’s on me. How’s the acoustics?",
      "Good. That kettle’s older than I am.", "Can I still come in on Saturdays?", null, null],
    reunion: ["You took the flag. I took the cup. We’re staying, Sable.", "Come on, Pip. Let’s go put the kettle back on."],
    flag: "I won the last race. The landlord’s asking if that comes with a cheque.",
    neither: "I’d better start packing up the garage. Sable hates saying goodbye.",
    support: ["Call the landlord. I’m finally paying that invoice.", "How much to hire the garage for a concert? Tonight.",
      "I need a full rebuild. I’ll pay in advance.", "What if we rented half the garage for my school?", null,
      "You kept my ship flying for years. Let me carry you for a bit."],
  },
  {
    both: ["The flag. The cup. Pip, I can finally take Mum her letter.", "I’ve packed a pen. Give her all the time she needs to write back."],
    cup: "You got the flag, but the cup gets me one flight. I can take Mum her letter.",
    congratulations: ["I’ll cover your route. How hard can a few birthdays be?", "Take my good headphones. I put her tune on there.",
      "Tell her I kept my promise. She’ll know which one.", "Can I put a photo of us in there?", null, null],
    reunion: ["My flight, your victory lap. Who’s minding the garage?", "Put the sign on the door. Back in five minutes. Give or take thirty years."],
    flag: "First to the line. Still one flight short of Mum.",
    neither: "I can’t put Mum’s letter back in the sorting tray. Not again.",
    support: ["I know somebody with a spare seat. Well, a spare ship. Looks just like mine.",
      "Would you read it to her on the air? I’ve got a late show.", "Your mum got me through that gate once. My turn.",
      "Do you want me to wait with you?", "Give me the envelope. I’ll add a little map so she can find us.", null],
  },
];

function finalCall(player, winner, champion, names) {
  const personal = podium[player];
  if (player === champion && player === winner) return [partners[player], ...personal.both];
  if (player === champion) {
    if (winner === partners[player]) return [winner, ...personal.reunion];
    return [winner, personal.cup, personal.congratulations[winner]];
  }
  const rival = winner === player ? champion : winner;
  const line = winner === player ? personal.flag : personal.neither;
  const answer = personal.support[rival];
  const handoff = winner === champion || winner === player ? "" : names[champion] + " took the cup. ";
  return [rival, line, handoff + answer];
}

export function tournamentPanel(cup, round, player, lastFinish, champion, names) {
  const winner = round ? lastFinish[0] : undefined;
  const final = champion !== undefined;
  const [rival, line, reply] = final ? finalCall(player, winner, champion, names)
    : round === 0 ? [partners[player], ...grid[player][cup]]
    : [winner === player ? partners[player] : winner, ...calls[player][winner][round - 1]];
  return {
    caption: round ? "Race " + round + " · " + names[winner] + " wins" : "Grand Tournament",
    speaker: player, line, rival, reply, radio: true,
    mood: final && player !== champion ? "uneasy" : !round || player === winner ? "pose" : "idle",
    replyMood: rival === winner ? "pose" : "idle",
  };
}
