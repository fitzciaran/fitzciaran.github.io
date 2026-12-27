import { cups } from "./arcade.mjs";
import { speechCues } from "./portrait-faces.mjs";

const nova = 0, ember = 1, moss = 2, violet = 3, pip = 4, sable = 5;

// Open channel before the Grand Tournament. Each exchange follows the
// first speaker's ship, even when somebody else takes over the radio.
const channel = {
  beacon: [
    [
      [nova, "I win the Grand Tournament, Ember sings MY anthem."],
      [ember, "Is this your idea of revenge, darling?"],
      [nova, "Last year you made me sing in front of six planets!"],
      [pip, "Seven. We fixed the relay."],
    ],
    [
      [violet, "Ember, how’d you pass Nova? You were both boosting!"],
      [ember, "I lift off the accelerator when I boost, darling. Otherwise I flood the jets."],
      [nova, "Wait. You went faster by doing LESS?"],
      [ember, "You should try it with the singing."],
    ],
    [
      [moss, "Who cleared the rookie for that jump?", "uneasy"],
      [violet, "You did! And if I win, you’ll sign my licence."],
      [moss, "Now, what I actually said was—"],
      [pip, "Playing recording. “In ink, Violet. I swear.”"],
    ],
    [
      [sable, "Pip, why’s there an auction notice on our garage?", "uneasy"],
      [pip, "Rent’s due Monday. If I win, we keep the place.", "uneasy"],
      [sable, "If I win, every credit’s yours."],
      [pip, "I already put your new engine in the budget.", "idle"],
    ],
  ],
  horizon: [
    [
      [ember, "Keep the money. I want the champion’s live broadcast."],
      [nova, "What, another encore?"],
      [ember, "Last time I sang the names of the missing, they cut my mic.", "uneasy"],
      [moss, "I heard all nine, kid.", "idle"],
    ],
    [
      [sable, "Moss, the winner still gets a victory lap through Gate Nine?"],
      [moss, "Only flight they’ve cleared in thirty years.", "idle"],
      [sable, "Then I need that win. I’ve got a letter for Mum.", "idle"],
    ],
    [
      [moss, "I lost my squadron in that gate. I win, I bring them home.", "idle"],
      [sable, "And if I beat you, Captain?"],
      [moss, "I’ll show you where to look.", "idle"],
      [violet, "Sir? There’s a seventh ship on my scope.", "uneasy"],
    ],
    [
      [pip, "Six entries. Seven ships. Counting again.", "uneasy"],
      [nova, "That’s my Kestrel! Hey, give it back!"],
      [ember, "Darling, what are you sitting in?"],
      [nova, "…Counting again.", "uneasy"],
    ],
  ],
  // The two unlockable cups are side trips. Every reel ends at Gate
  // Nine, where the incoming transmission leads back to Nova's bet.
  relay: [
    [
      [pip, "Storm’s knocked out the quay. Sable, where’s my spare battery?"],
      [sable, "On its way up the mast. With me attached."],
      [moss, "You two always work for free?"],
      [pip, "We’ve narrowed down the rent problem."],
    ],
    [
      [sable, "Pip, the cranes are swinging blind!", "uneasy"],
      [pip, "I see them. Take the next gap. I’ll count you in."],
      [sable, "Already through."],
      [pip, "One.", "uneasy"],
    ],
    [
      [violet, "Sable! You’re short of the landing—", "uneasy"],
      [sable, "Still holding boost. Foot’s off the accelerator."],
      [violet, "You cleared it!"],
      [sable, "So did most of the paint."],
    ],
    [
      [ember, "We’re back on air! Pip, say something for the folks at home."],
      [pip, "Garage open weekends. Reasonable rates."],
      [sable, "Oh, Pip. Look at the quay.", "idle"],
      [pip, "They’re flashing their lights at us.", "idle"],
    ],
  ],
  aurora: [
    [
      [sable, "That fox in the sky. Mum drew it on every parcel.", "idle"],
      [violet, "What’s it got in its mouth?"],
      [sable, "My letter. The one I haven’t sent yet.", "uneasy"],
    ],
    [
      [ember, "Sable, I know that tune the dishes are picking up—", "idle"],
      [sable, "Please don’t sing over it.", "uneasy"],
      [ember, "Of course. Here, take my headphones.", "idle"],
    ],
    [
      [nova, "The clock just skipped a second."],
      [pip, "It skipped three. You spent two admiring your reflection."],
      [nova, "Can I have those back?"],
      [ember, "You’d only do it again."],
    ],
    [
      [sable, "Mum used to hum that tune when I couldn’t sleep.", "idle"],
      [moss, "She did it over the squadron radio, too.", "idle"],
      [sable, "Did it work?"],
      [moss, "We had to wake the navigator."],
    ],
  ],
  apex: [
    [
      [nova, "Our mystery pilot just tossed a coin out the window."],
      [moss, "Does it have a nick in the rim?", "uneasy"],
      [violet, "Yep. And a tiny little—"],
      [moss, "Don’t put it in anything.", "dread"],
    ],
    [
      [violet, "Up, up, down, down… nope."],
      [pip, "You’re trying cheat codes on a coin?"],
      [violet, "It only lights up when I switch polarity. Watch the blue lane!"],
      [ember, "Shh. It’s playing something.", "uneasy"],
    ],
    [
      [moss, "That’s my voice. I gave that order thirty years ago.", "uneasy"],
      [sable, "Turn it up. Who’s asking you to go back?", "uneasy"],
      [nova, "Hang on. I know that kid.", "dread"],
    ],
    [
      [ember, "Nova? You’ve gone quiet.", "idle"],
      [nova, "That kid’s me. Moss, you said we’d never met.", "uneasy"],
      [moss, "I said you wouldn’t remember.", "idle"],
    ],
  ],
  paradox: [
    [
      [violet, "So, hypothetically, if the moon had a coin slot—"],
      [moss, "Rookie.", "uneasy"],
      [violet, "And it didn’t give change—"],
      [pip, "Why is the moon getting BIGGER?", "dread"],
    ],
    [
      [ember, "Nine voices under the echo. They’re counting down!", "uneasy"],
      [sable, "That’s Mum! Pip, can you get me a channel?", "uneasy"],
      [pip, "Already open. Take all the time you need.", "idle"],
    ],
    [
      [nova, "I let go of the accelerator, held boost… left my double standing!"],
      [ember, "And the second the boost ran out, you hit the gas."],
      [nova, "Slowed me right down. How’d you know?"],
      [ember, "I coasted past you. Again."],
    ],
    [
      [sable, "Mum says whatever we do, don’t let the seventh pilot win.", "dread"],
      [violet, "Captain, it’s hailing us.", "uneasy"],
      [moss, "Put it through.", "idle"],
      [pip, "Voice match… Nova. Transmission dated tomorrow.", "dread"],
    ],
  ],
};

function scene(cup, course, round) {
  let at = 0;
  const lines = channel[cup.id][round].map(([pilot, text, mood = "pose"]) => {
    const speech = speechCues(text, .12);
    const start = at;
    // Let a reply cut across a trailing dash. Otherwise leave a beat
    // after the mouth closes, and enough time to read longer words.
    const reading = Math.max(text.length / 17, speech.end);
    at += Math.max(1.6, reading + (text.endsWith("—") ? -.45 : .35));
    return { pilot, text, mood, speech, start };
  });
  return { cup, course, lines, end: at, duration: Math.max(11.5, at + 1.2) };
}

export function demoReel(availableTracks) {
  return Object.keys(channel).flatMap(id => {
    const cup = cups.find(c => c.id === id);
    return cup.courses.flatMap((course, round) => availableTracks.includes(course) ? [scene(cup, course, round)] : []);
  });
}
