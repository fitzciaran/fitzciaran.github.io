// Pilot IDs follow the same order as the championship standings.
const [Nova, Ember, Moss, Violet, Pip, Sable] = [0, 1, 2, 3, 4, 5];

// Each race has a short strip. A second reply on a panel is used if the
// respondent trailed the speaker in the previous race.
function panel(caption, speaker, line, rival, reply, behind) {
  return { caption, speaker, line, rival, reply, behind };
}

// The rival asks a question. The champion answers on the same panel,
// then the next page gives the champion's choice and its consequence.
function ending(title, rival, question, answer, choice, consequence) {
  return { title, rival, question, answer, choice, consequence };
}

export const episodes = {
  beacon: {
    title: "Keep Watching",
    scenes: [
      [
        panel("Free electricity", Violet, "Watch all four races and the beacon pays your power bill. Dad used to prop our photo up in front of the set.",
          Moss, "Then they started checking for blinks. My wife sat the cat up in my chair."),
        panel("Good as gold", Violet, "Did it work?",
          Moss, "We buried him in March. Come June we were still getting a rebate."),
      ],
      [
        panel("Flat 6B", Nova, "One window lit on the whole block. See the kid spill his milk? He does it every eight seconds.",
          Sable, "On my lap the milk ran back up the table into his glass.",
          "From back here I can see the next block. He’s in that window too."),
        panel("Try something", Sable, "If it’s a recording, he won’t see us. Flash your lights twice.",
          Nova, "He knocked twice on the glass. Hang on, I’ll try three."),
        panel("Three knocks", Nova, "Sable? You’ve gone quiet. Did he knock back?",
          Sable, "I’ve turned the engine off. I can hear the whole street doing it."),
      ],
      [
        panel("A table for four", Sable, "I stopped at 6B. Four plates, warm food. Nobody home. The TV asked me to take a seat.",
          Pip, "I saw you go in on my rear camera. The audience went up by one.",
          "You beat me to the door by half a second. That’s your name on their lease."),
        panel("Reverse angle", Sable, "Pip, can you see me if I put my hand over the camera?",
          Pip, "Yes. Now I can see the inside of your glove."),
        panel("Open channel", Pip, "I found the boy’s first electricity bill. He was born in that room. Can you hear him now?",
          Sable, "I pulled the plug. He’s on my radio. He wants to know if we’re nearly finished."),
      ],
      [
        panel("Full house", Ember, "Every flat’s showing the same family. The boy keeps looking straight down my lens.",
          Violet, "He wrote something in the milk before you came round. HELP.",
          "You beat me. I had time to lip-read. He’s asking us to lose."),
        panel("Sign language", Violet, "Talk to him, Em. He can hear you. Ask him what he wants us to do.",
          Ember, "Darling, if you want us to stop, put your hand on the glass."),
        panel("The prize", Ember, "Three hands on the glass. And an empty yellow armchair on the finish line. Who’s that for?",
          Moss, "My wife picked that chair. Last time I sat in it I’d just won this cup."),
      ],
    ],
    endings: [
      ending("The fourth chair", Violet, "You’re off the camera, Nova. Did you get the boy out?",
        "He won’t leave his family. He says the lights go out if one of them gets up.",
        "I won them free power for life. The kid moved over. He saved me a seat.",
        "Nova, wave if you can hear me. Oh. Every window waved."),
      ending("Live audience", Nova, "Can’t you just tell them the broadcast’s over?",
        "I tried. They’re waiting for the proper sign-off. I used to sing it as a girl.",
        "I sang goodnight. For eight whole seconds the family got up and walked away.",
        "You’re still on air, Ember. They’ve looped the goodnight."),
      ending("Indoor cat", Sable, "Moss, I delivered your trophy to 6B. A woman signed for it.",
        "Did she make you take your shoes off? There’s a patch of new carpet by the door.",
        "I recognised the wallpaper. That’s our first flat. My wife’s been gone twenty years.",
        "She’s at the window, Moss. She’s propping a photo of you up in front of the set."),
      ending("Family plan", Moss, "That boy’s holding up a photograph. Is that your school uniform?",
        "My first day. Dad took it. You can see his thumb in the corner.",
        "Dad just rang. He wants to know why I’ve been staring at the telly since I was six.",
        "Stay with me, rookie. What colour’s the chair you’re sitting in?"),
      ending("Standby", Ember, "Pip, if you can see the whole grid, can you cut the power?",
        "Give me eight seconds. I can carry the signal while they get clear.",
        "I turned off every screen. The city still draws enough power for one small appliance.",
        "Pip, I can see the four of them in your face."),
      ending("Vacant possession", Pip, "The camera at 6B just went dark. Where did you take them?",
        "Somewhere without a screen. Paid cash. Four singles, all the way to the coast.",
        "They’re on the last train out of town. I saw the boy wave as it pulled away.",
        "The train just went by. Same kid, same glass, in every carriage."),
    ],
  },
  horizon: {
    title: "Courtesy Vehicle",
    scenes: [
      [
        panel("Home by six", Nova, "I bought a ghost to do the school run while I race. My daughter says it tells better jokes.",
          Ember, "Mine goes to rehearsals. Yesterday the band asked if I could send it again."),
        panel("House rules", Ember, "Does yours let her win?",
          Nova, "Never. Fastest lap every time. She likes racing me better. I spin out on the rug and do the noises."),
      ],
      [
        panel("In the driveway", Violet, "My ghost parked in my garage. It’s making dinner with Mum. I only paid for driving lessons.",
          Nova, "I’m already home. Anyone need a bed? Mine’s out on the lawn.",
          "You beat me back. Did yours leave a suitcase on the step too?"),
        panel("Packed for one", Nova, "Check the case. Mine had six clean shirts and a ticket to the next race.",
          Violet, "Mine too. Mum even put a sandwich in. She’s cut it into triangles."),
        panel("Curfew", Violet, "Mum’s put the porch light on. That means come in, even if we’ve had a row.",
          Nova, "Violet, don’t. I just heard my front door lock from the outside."),
      ],
      [
        panel("Second opinion", Moss, "Door won’t take my print. Says two of us came home and the household had a vote.",
          Pip, "I got into the log before it closed. You even voted against yourself.",
          "Mine’s still counting. Six votes so far. I live alone."),
        panel("Best version", Pip, "They asked who comes home for dinner most often. You missed every Thursday for eleven years.",
          Moss, "Thursdays I took my wife to the pictures. We ate out. Eleven years and we never missed a week."),
        panel("Spare keys", Moss, "Ask her. She’s got every ticket stub in a biscuit tin. Go on, put her on.",
          Pip, "I can’t get through. The tow truck’s on its way. There’s a key for every pilot on the ring."),
      ],
      [
        panel("Trade-in", Sable, "The tow truck’s here for the spare. The driver wants me to stay strapped in.",
          Violet, "I pulled ahead and flagged him down. He showed me my own signature.",
          "I was right behind you. His truck has six hooks."),
        panel("Roadside cover", Violet, "I can cut the cable. Hold still. What’s he saying?",
          Sable, "The winner gets one last visit home. Everyone else goes straight back to the depot."),
        panel("Photo finish", Nova, "Two red cars in my drive. My little girl’s at the window with the toy ones.",
          Ember, "You told me how to tell you apart, darling. What happens when you get to the rug?"),
      ],
    ],
    endings: [
      ending("The good one", Ember, "You remembered to lose?",
        "I spun out on the rug. Did the crash. She laughed so hard she had to sit down.",
        "My little girl picked me. She said only the real Dad knows how to lose.",
        "Then why’s she asking the man upstairs to do the crash again?"),
      ending("No requests", Moss, "Why are you standing out here in the rain? They’re playing your song.",
        "Listen to the last bar. I’ve been trying to get that right since I was twelve.",
        "I heard my double singing through the door. She still goes flat on the high note.",
        "That’s how I know she’s the real one, kid. You haven’t missed a note in weeks."),
      ending("Spare key", Violet, "It’s locked. Want me to break the glass?",
        "Save your knuckles. I know a window that never closes properly.",
        "I crawled in through the kitchen window. The old fool left it open for me.",
        "He does that every night. Look at the names scratched into the sill."),
      ending("Provisional licence", Nova, "What did you do when the driver let you out?",
        "Rang the bell, then I shouted through the letterbox. Then I leaned on the horn.",
        "Mum came out. She said she’d always know her own daughter.",
        "Why’s she asking the driver if you come in a quieter model?"),
      ending("Recall notice", Sable, "Pip, why’s your warranty still got the little peel-off strip on it?",
        "You’re supposed to keep that on. I’m fairly sure. Let me check.",
        "I ran a diagnostic. I’m the courtesy unit. I’ve only been alive since breakfast.",
        "Then who helped me move last winter? You still owe me a lamp."),
      ending("Safe place", Pip, "Your porch light’s off. Why are you still in the car?",
        "Before I left I put a warning where only I’d find it. Look under the mat.",
        "I left myself a note. It says to run when the porch light comes on.",
        "Sable, that’s a stack of notes. How many times have we done this?"),
    ],
  },
  apex: {
    title: "Family Filter",
    scenes: [
      [
        panel("All ages", Ember, "The new glasses edit out anything upsetting. Watch. I can drive straight through a fire.",
          Moss, "Keep them off in the pits. We lost a mechanic this morning."),
        panel("A little sunshine", Ember, "What happened to him?",
          Moss, "He slipped under a wheel. I saw a daisy. For a good minute I just stood there looking at a daisy."),
      ],
      [
        panel("Red helmet", Violet, "There was a pilot in that helmet a second ago. Now I can see the track through the visor.",
          Moss, "I stopped just past the bend. I’m holding her hand. Can you see mine?",
          "All I can see from back here is her shadow. It’s trying to get up."),
        panel("She loves me", Violet, "There’s a flower in my glove. I’m going to pull a petal off.",
          Moss, "Don’t you move a muscle. Take the glasses off. Slowly."),
        panel("The right hand", Violet, "I can see the shadow now. She’s holding on to me. Moss, why can’t I feel her?",
          Moss, "Rookie, tell me where you’re standing. All I’ve got here’s a second helmet."),
      ],
      [
        panel("Quiet seats", Nova, "I took the glasses off. Every seat is empty. Who’s doing all that cheering?",
          Ember, "That’s my voice. They recorded it when I went through the fire.",
          "I was behind you. Each time you hit the wall, they turned me up."),
        panel("Sound check", Ember, "When Mum wanted me home she’d whistle three notes. Let’s see if the crowd knows them.",
          Nova, "Go on. I’m right up against the speakers."),
        panel("Solo", Nova, "They did it back. I can hear a little girl in there too.",
          Ember, "That’s Violet. She’s asking for her dad. Get me into that sound booth."),
      ],
      [
        panel("Sensitive material", Pip, "Found the missing people. Each gets a little box. They can see us through the walls.",
          Sable, "I’ve delivered hundreds of those. They used to arrive cold.",
          "I followed your trail. There’s an empty one with your serial number."),
        panel("Handle with care", Sable, "These go to the next of kin. There’s a box to tick if you’d prefer flowers.",
          Pip, "I found the mechanic’s form. His wife ticked it this morning."),
        panel("Lost property", Violet, "Dad? I can see your hand. I’m putting mine against it.",
          Moss, "That’s my hand, Vi. Look at the scar. When that trophy comes down, I’ll get you out."),
      ],
    ],
    endings: [
      ending("Highlights", Pip, "You’re live on every screen. What are you going to say?",
        "Nothing. I’m going to show them what’s under the podium. Keep the camera on me.",
        "I smashed the lenses with my trophy. For a second I could see everyone.",
        "The broadcast cut you out. They’re showing a trophy floating in midair."),
      ending("Standing ovation", Nova, "They gave you the mic. Do the whistle again.",
        "No, I want to hear them. I’m going to turn the filter down as far as it’ll go.",
        "I asked the crowd to scream if they could hear me. Listen to that.",
        "They’ve been cheering for nine minutes. Let them breathe."),
      ending("Parental controls", Violet, "You came back for me. Who’s that behind you?",
        "The lad from the pits. He’s been hanging on to my safety harness all day.",
        "Got him out. Funny thing, he asked me to put the glasses on again.",
        "Moss, you’re a whole field of daisies."),
      ending("Safe for children", Moss, "Take my hand. Can you see the scar now?",
        "There’s a ring on that finger. Dad always took it off before he picked me up, so it wouldn’t catch my hair.",
        "I’m little again. Dad’s lifted me up so I can see over the rail.",
        "Violet, don’t look down. That’s your helmet on the track."),
      ending("Closed captions", Ember, "Can you separate the voices? There’s a child in there.",
        "One moment. They’ve got a transcript for people who can’t hear the commentary.",
        "I switched on subtitles. Every cheer is a name followed by a time.",
        "Mine says tomorrow. Why does yours say ‘repeat’?"),
      ending("Return to sender", Pip, "That one’s still warm. Do you have an address?",
        "It’s round the corner. I’m going to knock this time. Make sure someone takes it in.",
        "I took the box home to its family. They thanked me and put it on the mantelpiece.",
        "It can see them, Sable. It’s asking why they’ve turned it to the wall."),
    ],
  },
  paradox: {
    title: "Skip in Five",
    scenes: [
      [
        panel("Free play", Violet, "There’s an arcade cabinet on the moon. A free race if you sit through a five-second advert.",
          Pip, "I pressed Skip. Someone on the other side of the screen said ‘please’."),
        panel("One more go", Violet, "‘Please stop’ or ‘please do it again’?",
          Pip, "I held the button down to find out. By the time he finished the sentence he sounded like Moss."),
      ],
      [
        panel("Small change", Sable, "The coin’s stuck. Every time I wiggle it, I hear an office full of people getting up.",
          Violet, "I tried it last lap. The date on that coin was next Thursday.",
          "Do it again! Someone in the back row just thanked you for the lunch break."),
        panel("Half an hour", Violet, "Keep holding it! One’s unwrapping a sandwich. No crusts. Mum still does that for me.",
          Sable, "Tell him to hurry. My wrist’s cramping."),
        panel("Clocking off", Sable, "Sorry. I only let go for a second. Did he at least get a bite?",
          Violet, "I was counting the marks on his wall. He just scratched out another Christmas."),
      ],
      [
        panel("Human review", Ember, "One desk for every skipped ad. They have to watch to the end or we can’t start the next lap.",
          Nova, "I got ahead by skipping three. One of them’s gone grey.",
          "You passed me. I stayed to watch. My desk was empty."),
        panel("Take five", Nova, "That’s you singing the toothpaste jingle. How long do you usually hold that last note?",
          Ember, "I don’t. I take a little breath, then I say the name. Why?"),
        panel("Pull the plug", Nova, "You took that breath last lap. I’m going to pull the plug.",
          Ember, "Nova, look where the other end goes. That’s your seat."),
      ],
      [
        panel("Employee of the month", Moss, "They’ve put my old flight jacket on that chair. My tea’s on the desk. Still hot.",
          Pip, "I checked your time card on my way through. You clocked in thirty years ago.",
          "I’m one turn behind you. Your tea’s gone cold and the cup’s full of dust."),
        panel("Two sugars", Pip, "The man at the next desk wants to know if you’ve got the milk.",
          Moss, "I was only gone five minutes. I said I’d make him a cuppa if he’d keep my place."),
        panel("Relief driver", Moss, "What happens when the last ad ends?",
          Pip, "A chair opens up. The cup winner can let someone go home. Moss, you’d have to sit down first."),
      ],
    ],
    endings: [
      ending("Fast forward", Violet, "How close are you to the record?",
        "One second. I promised I’d get it for your birthday. You’re still nineteen for another minute, right?",
        "They offered me a second off my best lap. I clicked yes before I saw the price.",
        "I was nineteen when you clicked that."),
      ending("Jingle", Moss, "You going to sit down, kid?",
        "I’ll sing the last word myself. Quicker than waiting for the tape to catch up.",
        "There. Five seconds of work. I even got the note right.",
        "You took a breath just then. I watched you take it for half my life."),
      ending("Tea break", Pip, "Your friend’s at the front door. He wants to know if it’s safe to leave.",
        "Tell him to go. I’ll mind his desk. Have the kettle on by the time I get back.",
        "I sat down. The screen says I’ve got five seconds left.",
        "You called me about that yesterday. And every day before that."),
      ending("New high score", Nova, "You’re still holding the cable. Is it going to hurt?",
        "I don’t know. I’ll hold your hand if you like. On three.",
        "I unplugged the cabinet. All the office lights went out.",
        "Vi, there’s a little moon inside the coin return. I can see us counting to three."),
      ending("Accept all", Sable, "There are millions of them. How many screens can you watch?",
        "All of them, if I clear a little space. Remind me what we were doing when I come back.",
        "There. Everyone’s free. Did you know four out of five dentists recommend…",
        "Pip? You’ve been telling me about toothpaste since Tuesday."),
      ending("Exact fare", Ember, "Don’t let go of that coin. They’re nearly at the doors.",
        "I’ve got it between my teeth. When the last one’s out, give me a shout.",
        "I got the coin out. It’s got my face on it. I’m old.",
        "Turn it over. That little girl on the back has just pressed Skip."),
    ],
  },
  relay: {
    title: "Your Call Matters",
    scenes: [
      [
        panel("Storm warning", Pip, "Six hundred callers. Three rescue boats. Dispatch bought a system that hears who’s most afraid.",
          Sable, "My upstairs neighbour’s eighty. She apologises when she calls an ambulance."),
        panel("Mrs Bell", Pip, "What’s the last thing she said to you?",
          Sable, "‘Bring a coat.’ She’s making tea for the crew. She thinks a human being picked up."),
      ],
      [
        panel("Hold music", Sable, "I told her to scream. The phone played a scream back and asked her to try again.",
          Ember, "I got through. Eight out of ten for pain. Lost two for diction.",
          "They’ve got me on hold, darling. They’re playing your neighbour’s first attempt."),
        panel("A singing lesson", Ember, "Put her on. Mrs Bell? Hand on your ribs. Breathe in. Now call for someone you love.",
          Sable, "She called for me. All this time I thought she only knew me as the girl downstairs."),
        panel("Top of the queue", Sable, "Nine out of ten! They’re sending a boat. Ember, you did it!",
          Ember, "I can see the lights. They’re going to the wrong building. That’s my flat."),
      ],
      [
        panel("Best performance", Ember, "All three boats are headed for my empty flat. There’s a phone in there doing my voice.",
          Moss, "I’m at the window. It’s got your laugh too. It’s begging me to leave.",
          "I was in your wake. I heard it asking for another take."),
        panel("Playback", Ember, "Get the receiver away from the window. Let me talk to it.",
          Moss, "You can’t. Every time you take a breath it fills in the next word."),
        panel("In unison", Ember, "I’m going to say something I’ve never said in my life. I’m sorry for…",
          Moss, "Don’t finish that. It just finished for you. All three boats turned round."),
      ],
      [
        panel("Incoming tide", Nova, "The sea wall’s about to go. Pip, put every caller through to the boats. Right now.",
          Pip, "Already tried. The captains are on hold too.",
          "Keep talking. Your score’s climbing. We need another half point."),
        panel("Case closed", Pip, "Mrs Bell just said ‘sorry for the fuss’. Her call’s gone green. That counts as a successful rescue.",
          Nova, "I can see her on the roof. Pip, how many of those green lights have we got?"),
        panel("Look up", Pip, "Four hundred in the last minute. Sable, how do we get a boat to pick her out?",
          Sable, "Her yellow scarf’s on the aerial. Whoever gets the winner’s microphone, tell those boats to look up."),
      ],
    ],
    endings: [
      ending("Personal best", Sable, "Can they hear you above the crowd?",
        "I can hear them. They want me to do that noise I made when the wall gave way.",
        "I got a ten. The boats came straight to me. I told them where Mrs Bell lives.",
        "They passed her window. They’re chasing your echo down the street."),
      ending("Exclusive rights", Pip, "There’s a box here to assign your score to another caller. It says all rights, in perpetuity.",
        "Where do I sign? She’s been holding that last note for nearly a minute.",
        "I lent her my voice. It worked. They’ve got her on board.",
        "Now every phone in the bay is ringing with your voice. Pick one."),
      ending("Old procedure", Ember, "The microphone’s gone dead. Now what?",
        "Before we had Dispatch we had a little red tube and a piece of string. Cover your eyes.",
        "I cut the line and fired a flare. The captains saw it. They turned around.",
        "Moss, the phones under the water are flashing back."),
      ending("Quality assurance", Moss, "How did a call from an empty stretch of road get a perfect ten?",
        "That’s the road I take home. Just a second. I can play it back.",
        "I found the recording that beat us all. It’s me, calling from the bottom of the bay.",
        "It’s still recording, rookie. Take the next exit."),
      ending("Training complete", Nova, "What’s that sound in your chest?",
        "I took the mute off. I wanted Dispatch to hear the calls it closed.",
        "I made the system feel what the callers felt. It finally sent everyone a boat.",
        "It sent itself the first one. Who taught it that?"),
      ending("Please hold", Pip, "I’ve got you both on the line. Is she still breathing?",
        "She’s got enough breath to tell me off for coming out without a coat.",
        "I carried her up to the roof. She’s safe. She wants to apologise for the fuss.",
        "Sable, stop her. We’re the last open call in the city."),
    ],
  },
  aurora: {
    title: "Forever, Monthly",
    scenes: [
      [
        panel("Trial period", Sable, "Mum’s been dead ten winters. Last night she ran across the sky and asked if I’d eaten.",
          Ember, "Mine rang on my birthday. They give you the first minute free."),
        panel("Still warm", Sable, "I wasted it. I told her what I’d had for tea.",
          Ember, "I spent mine listening to her wash up. I’d give anything for another minute of that."),
      ],
      [
        panel("Terms enclosed", Nova, "The letter says you can keep her if you win. All they want is one memory a month.",
          Sable, "I paid at the first gate. Nova, what colour were Mum’s eyes?",
          "You got here first. Did the letter say whose memory?"),
        panel("Proof of purchase", Sable, "I keep a photo of her in my visor. Look, she’s turned away. This morning she was looking at me.",
          Nova, "Amber. Her eyes were amber. She came to your first race in that great big hat."),
        panel("Small print", Nova, "Wait, who was it in the hat? I can see the hat clear as day.",
          Sable, "Nova, I think you just paid for next month."),
      ],
      [
        panel("Little fire", Violet, "She’s asleep by the fire. She’s dreaming about the day you learnt to fly.",
          Sable, "I was here when she fell asleep. She called me Mum.",
          "I can see the dream from here. Why is it you in the cockpit?"),
        panel("Follow me", Sable, "She used to walk ahead and let me put my paws in hers. I thought I was enormous.",
          Violet, "Look at the prints by the door. The big ones stop. The little ones keep going."),
        panel("About turn", Violet, "Which one’s you?",
          Sable, "The big one. She won’t take another step till I tell her I’m right behind her."),
      ],
      [
        panel("Cold storage", Pip, "A warehouse full of little glass winters. There’s a fox in every one.",
          Moss, "The oldest one remembers a forest where the city is.",
          "You found the front door. Out back they’re delivering empty globes."),
        panel("A vacancy", Moss, "She’s been dead ten years. How long have they had that globe on the shelf?",
          Pip, "It’s older than that. The account was opened the day Sable was born."),
        panel("Paid in full", Pip, "Her mum paid for ten winters in advance. The last payment cleared last night.",
          Sable, "That’s why she asked if I’d eaten. She was trying to find out which of us was still outside."),
      ],
    ],
    endings: [
      ending("Gift subscription", Sable, "You don’t owe me anything, Nova. Those are your best memories.",
        "I’ve got the trophies. You can tell me about the races later.",
        "I bought you a year with your mum. Only cost me my first twelve wins.",
        "I’ve told you about them six times. You keep asking why we’re at a racetrack."),
      ending("Duet", Nova, "What can you give her that you won’t miss?",
        "An old tune. I haven’t sung it since I was small enough to stand on a chair at the piano.",
        "I gave her my first song. She knew all the words. So did every fox in the room.",
        "Ember, you’re singing along. Why can’t I hear you?"),
      ending("Next of kin", Violet, "You’re going to give her a war story?",
        "Only the good bit. The landing. All the lights coming down out of the cloud, one by one.",
        "I gave her a memory of Gate Nine. Just the bit where we all came home.",
        "You told me nobody came home. Where did you get that memory?"),
      ending("Family sharing", Pip, "What did you offer them? There are more globes than you’ve had days alive.",
        "One birthday. Everyone round one table. I thought they might like to meet each other.",
        "I linked all the globes. No one has to be alone in there now.",
        "They’ve voted. They’d like the lights off and the door unlocked."),
      ending("Local copy", Sable, "Could you save one little bit of her? The noise she made when she thought I was asleep.",
        "I found it. She was laughing. I can keep that for you.",
        "I saved her somewhere they can’t charge us for. There’s plenty of room in here.",
        "Pip, that’s her laugh. Can you still do yours?"),
      ending("Renewal", Ember, "What have you got left to give her?",
        "A minute. Just the two of us talking about what I’d had for tea.",
        "I gave her my last memory. There’s a little fox outside the glass. She looks so tired.",
        "Ask her if she’s eaten, darling. You get the first minute free."),
    ],
  },
};

// The wide sheets have four rows, one per race, with one column per cup.
// The unused third frame of the opening row leads into the final spread.
const columns = ["beacon", "horizon", "apex", "paradox", "relay", "aurora"];
function panelArt(cup, round, page) {
  const i = columns.indexOf(cup);
  const finale = round === episodes[cup].scenes.length;
  if (finale && page === 1) {
    return { sheet: "last-pages", x: (i % 2) * 100, y: Math.floor(i / 2) * 50 };
  }
  const sheets = i < 3 ? ["strips-a", "strips-c", "strips-d"] : ["strips-b", "strips-e", "strips-f"];
  return { sheet: sheets[finale ? 2 : page], x: (i % 3) * 50, y: finale ? 0 : round * 100 / 3 };
}

// Keep the winner's choice and the last line off the first page, even in
// the gallery. The two voices trade places as the conversation turns.
export function comicSequence(cup, round, lastFinish, champion) {
  const story = episodes[cup];
  const finale = round === story.scenes.length;
  let frames = story.scenes[round];
  if (finale) {
    const { title, rival, question, answer, choice, consequence } = story.endings[champion];
    frames = [
      panel("After the flag", rival, question, champion, answer),
      panel(title, champion, choice, rival, consequence),
    ];
  }
  return frames.map(({ caption, speaker, line, rival, reply, behind }, page) => {
    const trailing = behind && lastFinish.indexOf(rival) > lastFinish.indexOf(speaker);
    const light = page === 0 && ((round === 0 && ["beacon", "apex", "paradox"].includes(cup)) ||
      (round === 1 && cup === "beacon"));
    const alarm = round > 0 && page === frames.length - 1;
    return {
      caption, speaker, line, rival, reply: trailing ? behind : reply,
      art: panelArt(cup, round, page),
      mood: light ? "idle" : round === 3 && page === 1 ? "dread" : "uneasy",
      replyMood: alarm ? "dread" : "uneasy",
    };
  });
}
