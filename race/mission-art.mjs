const colors = {
  cyan: { fill: "#235663", edge: "#81eaf4", symbol: "+" },
  amber: { fill: "#674329", edge: "#ffba69", symbol: "−" },
};

export function clipCourseDeck(ctx, course) {
  if (!course.gaps.length) return;
  const { x, y, width, height } = course.bounds;
  const deck = new Path2D();
  deck.rect(x, y, width, height);
  for (const gap of course.gaps) {
    if (gap.angle === undefined) {
      deck.rect(gap.start, y, gap.end - gap.start, height);
    } else {
      const opening = new Path2D();
      opening.rect(gap.start, -gap.width / 2, gap.end - gap.start, gap.width);
      deck.addPath(opening, new DOMMatrix().translate(gap.x, gap.y).rotate(gap.angle * 180 / Math.PI));
    }
  }
  ctx.clip(deck, "evenodd");
}

export function paintCourseFeatures(ctx, course) {
  const y = 540;
  const lane = course.radius - 11;
  for (const zone of course.zones) {
    const { start, end, polarity } = zone;
    const { fill, edge, symbol } = colors[polarity];
    if (start === undefined) {
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.rotate(zone.angle);
      ctx.fillStyle = fill;
      ctx.fillRect(-zone.length / 2, -zone.width / 2, zone.length, zone.width);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3;
      ctx.strokeRect(-zone.length / 2, -zone.width / 2, zone.length, zone.width);
      ctx.fillStyle = edge;
      ctx.font = "800 29px ui-monospace, monospace";
      ctx.textAlign = "center";
      for (const x of [-52, 0, 52]) ctx.fillText(symbol, x, 10);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = fill;
    ctx.fillRect(start, y - lane, end - start, lane * 2);
    ctx.fillStyle = edge;
    ctx.fillRect(start, y - lane, 4, lane * 2);
    ctx.fillRect(end - 4, y - lane, 4, lane * 2);
    ctx.font = "800 34px ui-monospace, monospace";
    ctx.textAlign = "center";
    for (let x = start + 48; x < end - 20; x += 86) {
      ctx.fillText(symbol, x, y - lane + 34);
      ctx.fillText(symbol, x, y + lane - 12);
    }
  }
  for (const gap of course.gaps) {
    ctx.save();
    ctx.translate(gap.x ?? 0, gap.y);
    ctx.rotate(gap.angle ?? 0);
    const minY = gap.width ? -gap.width / 2 : -lane;
    const maxY = gap.width ? Math.min(gap.width / 2, lane - gap.offset) : lane;
    const middle = (minY + maxY) / 2;
    ctx.fillStyle = "#567d87";
    ctx.fillRect(gap.start - 7, minY, 7, maxY - minY);
    ctx.fillRect(gap.end, minY, 7, maxY - minY);
    ctx.strokeStyle = "#91f4e2";
    ctx.lineWidth = 4;
    for (const rail of [minY + 6, maxY - 6]) {
      ctx.beginPath();
      ctx.moveTo(gap.start - 20, rail);
      ctx.lineTo(gap.start, rail);
      ctx.moveTo(gap.end, rail);
      ctx.lineTo(gap.end + 22, rail);
      ctx.stroke();
    }
    if (gap.width) {
      ctx.strokeStyle = "#e8fa91";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gap.start - 28, minY);
      ctx.lineTo(gap.end + 22, minY);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e8fa91";
    ctx.lineWidth = 5;
    for (const x of gap.width ? [] : [gap.start - 100, gap.start - 70, gap.start - 40]) {
      ctx.beginPath();
      ctx.moveTo(x - 8, middle - 13);
      ctx.lineTo(x + 6, middle);
      ctx.lineTo(x - 8, middle + 13);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const { x, y, radius } of course.bumpers) {
    ctx.fillStyle = "#121b29";
    ctx.strokeStyle = "#e99161";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#935a4c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  }
  for (const { x, width, top, bottom } of course.shutters) {
    ctx.fillStyle = "#653b836e";
    ctx.fillRect(x, top, width, bottom - top);
    ctx.strokeStyle = "#dfabfa";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, top, width, bottom - top);
    ctx.strokeStyle = "#986bb3";
    for (let y = top + 25; y < bottom - 10; y += 30) {
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.lineTo(x + width, y - 10);
      ctx.stroke();
    }
  }
}
