// Short arcade voices. Each contour is a sequence of glides in semitones.
const calls = {
  cheer: [[[0,7],[5,12]], [[-3,9],[7,4],[4,9]], [[4,1],[2,14]]],
  burst: [[[-5,7]], [[0,3],[3,9]], [[-2,10],[7,5]]],
  flinch: [[[6,-3]], [[9,2],[0,-4]], [[3,-7]]],
  wreck: [[[5,-3],[0,-10]], [[7,2],[1,-5],[-5,-9]], [[2,6],[5,-12]]],
};
// Fundamental, timbre, articulation and upper harmonic for each pilot.
const voices = [
  [235,"triangle",.10,2], [320,"sine",.12,3], [128,"triangle",.14,3],
  [395,"sine",.09,2], [285,"square",.076,2], [190,"triangle",.115,4],
];

export function createReactions(tone) {
  const last = new Map();
  let ready = 0;
  return function react(bus, at, pilot, mood, priority = false) {
    if (!priority && at < ready) return;
    ready = at + (mood === "flinch" ? .85 : 1.65);
    const variants = calls[mood];
    const key = pilot + mood;
    const previous = last.get(key);
    let take = Math.floor(Math.random() * (variants.length - Number(previous !== undefined)));
    if (previous !== undefined && take >= previous) take++;
    last.set(key, take);
    const [base, type, spacing, overtone] = voices[pilot] ?? voices[0];
    const pitch = offset => base * 2 ** (offset / 12);
    const level = mood === "flinch" ? .067 : .115;
    variants[take].forEach(([from, to], i, notes) => {
      const start = at + i * spacing;
      const duration = spacing * (i === notes.length - 1 ? 1.95 : 1.12);
      tone(bus, start, pitch(from), duration, level * (type === "square" ? .53 : 1), type, pitch(to), .54);
      tone(bus, start, pitch(from) * overtone, duration * .85, level * .39, "sine", pitch(to) * overtone);
    });
  };
}
