// Static infield art is painted once into the course cache beneath the road.
const sights = {
  "lunar-mint": [[1350, 600, 238], [900, 750, 115]],
  "echo-basin": [[600, 600, 192], [1050, 600, 98], [1650, 600, 126]],
  "zero-hour": [[1350, 450, 180], [600, 750, 128]],
  "gate-nine": [[1350, 750, 164], [450, 450, 145]],
};
const sponsors = [
  "PIT STOP 42", "NO CAPES", "K-12 PARSEC EXPRESS", "SAVE POINT",
  "ALL YOUR BRAKES", "EXTRA LIFE", "NO CARRIER", "RESPAWN INSURANCE",
  "ONE MORE TURN", "TOWEL RENTAL", "FINISH LINE FIGHT CLUB", "NEW GAME +",
  "INSERT CREDIT", "SIDE B", "WING 09", "1.21 GW",
];

function emblem(ctx, id, edge) {
  function ring(radius, color, width, end = 2 * Math.PI) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, end);
    ctx.stroke();
  }
  ctx.fillStyle = "#10152d";
  ctx.beginPath();
  ctx.arc(0, 0, 98, 0, 2 * Math.PI);
  ctx.fill();
  ring(96, edge, 2);
  ctx.setLineDash([6, 6]);
  ring(89, edge, 6);
  ctx.setLineDash([]);
  if (id === "lunar-mint") {
    ring(73, "#d78b36", 16);
    ring(78, "#ffe187", 3);
    ctx.fillStyle = "#ffca62";
    ctx.fill(new Path2D("M0 -60 L15 -18 59 -18 23 9 37 52 0 25 -37 52 -23 9 -59 -18 -15 -18Z"));
  } else if (id === "echo-basin") {
    ctx.rotate(.6);
    ring(59, edge, 12, Math.PI);
    ctx.fillStyle = edge;
    ctx.fillRect(-3, -33, 6, 90);
    ctx.translate(0, -6);
    for (const r of [22, 38, 54]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, -2.35, -.79);
      ctx.strokeStyle = "#ff7187";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  } else if (id === "zero-hour") {
    ctx.fillStyle = "#ffd682";
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillRect(-3, -78, 6, 13);
    }
    ctx.fill(new Path2D("M-6 2 L0 -61 6 -4 47 28 0 6Z"));
  } else {
    ring(70, "#ff974d", 8);
    ring(62, "#fff283", 2);
    ctx.fillStyle = "#92f8ff";
    ctx.font = "italic 1000 68px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText("09", -3, 23);
  }
}

export function paintScenery(ctx, track, number) {
  if (track.open) return;
  for (const [x, y, size] of sights[track.id] ?? []) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    ctx.globalAlpha = .68;
    emblem(ctx, track.id, track.edge);
    ctx.restore();
  }
  for (const [i, fraction] of [.045, .36, .69].entries()) {
    const point = track.pointAt(track.length * fraction);
    const x = point.x + Math.sin(point.angle) * (track.radius + 53);
    const y = point.y - Math.cos(point.angle) * (track.radius + 53);
    if (track.nearestTrack(x, y).distance < track.radius + 43) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.cos(point.angle) < 0 ? point.angle + Math.PI : point.angle);
    ctx.fillStyle = "#0b1325";
    ctx.strokeStyle = track.edge;
    ctx.lineWidth = 3;
    ctx.fillRect(-92, -15, 184, 30);
    ctx.strokeRect(-92, -15, 184, 30);
    ctx.fillStyle = "#d4e5ef";
    ctx.font = "italic 900 16px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(track.signs?.[i] ?? sponsors[(number + 5 * i) % sponsors.length], 0, 6, 170);
    ctx.restore();
  }
}
