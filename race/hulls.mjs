export const hullNames = ["Kestrel", "Firefly", "Bulwark", "Needle", "Ratchet", "Postmark"];

const hulls = [
  "M22 0 L3 -6 -12 -16 -9 -6 -14 -4 -14 4 -9 6 -12 16 3 6Z",
  "M18 0 Q10 -9 2 -7 L12 -14 -13 -11 -16 -6 -10 -4 -10 4 -16 6 -13 11 12 14 2 7 Q10 9 18 0Z",
  "M17 -5 L8 -8 6 -13 -11 -13 -16 -9 -13 -5 -15 -3 -15 3 -13 5 -16 9 -11 13 6 13 8 8 17 5Z",
  "M23 0 L0 -5 -3 -13 -10 -16 -8 -7 -16 -4 -11 0 -16 4 -8 7 -10 16 -3 13 0 5Z",
  "M18 0 L12 -6 15 -12 6 -14 -10 -14 -17 -7 -12 -3 -12 3 -17 7 -10 14 6 14 15 12 12 6Z",
  "M22 0 L-7 -15 -3 -8 -19 -12 -12 0 -19 12 -3 8 -7 15Z",
].map(path => new Path2D(path));
// Each livery clips to the fuselage, including the swept wing tips.
const stripes = [
  "M-10 -14 L4 0 -10 14 -6 14 9 0 -6 -14Z",
  "M-4 -14 Q14 0 -4 14 L1 14 Q18 0 1 -14Z",
  "M-7 -14 H-4 V14 H-7Z M-2 -14 H0 V14 H-2Z",
  "M-8 -15 L13 0 -8 15 -7 10 5 0 -7 -10Z",
  "M0 -16 H5 L-4 0 5 16 H0 L-9 0Z",
  "M-16 -10 L9 0 -16 10 -12 5 1 0 -12 -5Z",
].map(path => new Path2D(path));
const canopy = new Path2D("M12 0 Q3 -6 -5 -4 L-8 0 -5 4 Q3 6 12 0Z");
const glint = new Path2D("M8 0 Q2 -3 -4 -3 L-5 -1Z");
const fins = [
  "M4 4 L-11 13 -7 6Z", "M9 12 L-12 10 -10 7Z",
  "M6 9 L3 12 -11 12 -13 9Z", "M-2 6 L-8 14 -6 6Z",
  "M12 11 L5 13 -10 13 -14 9 2 7Z",
  "M0 6 L-17 11 -10 4Z",
].map(path => new Path2D(path));

export const silhouette = pilot => hulls[pilot] ?? hulls[0];

// Local coordinates face right. Bank the fins into the turn and vector the twin jets.
export function drawHull(ctx, pilot, color, bank, boost, thrust, time) {
  const body = silhouette(pilot);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#071326";
  ctx.lineWidth = 2.6;
  ctx.stroke(body);
  ctx.fillStyle = color;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = "#05143145";
  ctx.fillRect(-17, 0, 40, 16);
  ctx.fillStyle = "#fffdea";
  ctx.fill(stripes[pilot] ?? stripes[0]);
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.rotate(bank * side * .14 + (boost ? .09 : 0));
    ctx.fillStyle = "#183048";
    ctx.fill(fins[pilot] ?? fins[0]);
    ctx.translate(-10, pilot === 2 || pilot === 4 ? 10 : 7);
    ctx.fillStyle = "#0a1830";
    ctx.fillRect(-4, -2, 8, 4);
    ctx.fillStyle = thrust ? "#f8ffff" : color;
    ctx.fillRect(-4, -1.3, 2, 2.6);
    if (thrust) {
      const length = (boost ? 27 : 8) + side * bank * 4 + Math.sin(time * 32 + side) * 2;
      ctx.fillStyle = boost ? "#83eeffce" : color + "bf";
      ctx.beginPath();
      ctx.moveTo(-4, -1.5);
      ctx.lineTo(-4 - length, bank * side * 3);
      ctx.lineTo(-4, 1.5);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = "#10223b";
  ctx.fill(canopy);
  ctx.fillStyle = "#ddfaff";
  ctx.fill(glint);
}
