import { currents, pierSpray } from "./currents.mjs";
import { bonusTerrain, relief, halo, part, parts } from "./relief.mjs";

// The storm layer lives behind the cached road, including the open jump gaps.
const paths = new Map();
function plate(ctx, d, fill, stroke = "#071124", width = 3) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const path = paths.get(d);
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function tower(ctx, time) {
  plate(ctx, "M-45 89 L-6 -62 H6 L45 89 H24 L0 -5 -24 89Z", "#495979");
  plate(ctx, "M-62 -40 L0 -59 62 -40 60 -34 -60 -34Z M-76 -8 L0 -27 76 -8 75 0 -75 0Z", "#d39238");
  plate(ctx, "M-33 72 L20 32 -17 10 M33 72 L-20 32 17 10", "transparent", "#8298aa", 4);
  for (const x of [-55,55,-69,69]) {
    const y = Math.abs(x) === 55 ? -32 : 2;
    ctx.fillStyle = "#81edff";
    for (let i=0;i<4;i++) ctx.fillRect(x-4,y+i*4,8,2);
  }
  ctx.fillStyle = "#ff684d";
  ctx.fillRect(-4,-68,8,8);
  halo(ctx,"#ff684d",0,-64,40,.6+.36*Math.sin(time*4));
  ctx.globalAlpha *= .4 + .25 * Math.sin(time*4);
  ctx.beginPath();
  ctx.arc(0,-64,12,0,Math.PI*2);
  ctx.fill();
}

function crane(ctx, time) {
  plate(ctx,"M-66 86 L-40 -75 H-23 L-5 86 H-22 L-31 -26 -48 86Z", "#b25231");
  plate(ctx,"M-94 -54 H-48 L-34 -101 -17 -54 H96 V-37 H-94Z", "#f5ab45");
  plate(ctx,"M-92 -53 L-34 -96 92 -53 M-83 -51 L-67 -38 -48 -51 -30 -38 -12 -51 6 -38 25 -51 43 -38 61 -51 80 -38", "transparent", "#592b32", 3);
  plate(ctx,"M-56 -38 H-9 V-12 H-56Z", "#d89d4e");
  ctx.fillStyle = "#183451";
  ctx.fillRect(-49,-34,32,14);
  const x = 43+28*Math.sin(time*.7), y = 19+22*Math.cos(time);
  // Warning lamp and the elongated reflection below the crane foot.
  halo(ctx,"#ff9142",-32,-96,33,.54+.4*Math.sin(time*3));
  ctx.save();
  ctx.fillStyle="#ffab51";
  for (let k=0;k<19;k++) {
    ctx.globalAlpha=.72*(1-k/19);
    const w=17+15*Math.cos(time*3+k*2);
    ctx.fillRect(-32-w/2+11*Math.sin(k*17+time*4),91+5*k,w,2);
  }
  ctx.restore();
  ctx.fillStyle = "#8ea0ab";
  for (const dx of [-13,13]) ctx.fillRect(x+dx,-39,2,39+y);
  ctx.translate(x,y);
  if (part(ctx,parts.cargo,74,0,16)) return;
  plate(ctx,"M-32 0 H32 V33 H-32Z","#9f443b");
  ctx.fillStyle="#ed8661";
  for(let i=-26;i<30;i+=8) ctx.fillRect(i,4,3,24);
}

function pier(ctx, time) {
  plate(ctx,"M-60 92 V-50 L-31 -81 H31 L60 -50 V92Z","#293554");
  plate(ctx,"M-48 92 L-45 -48 -16 -68 -12 92Z M48 92 L45 -48 16 -68 12 92Z","#495579");
  part(ctx,parts.grille,121,0,-13);
  part(ctx,parts.grille,121,0,45);
  ctx.fillStyle="#101e36";
  for (let i=-40;i<90;i+=28) ctx.fillRect(-53,i,106,12);
  for (let i=0;i<5;i++) {
    ctx.fillStyle = "rgba(151,213,255," + (.48+.36*Math.sin(time*4-i)) + ")";
    ctx.fillRect(-30,-36+i*28,60,3);
  }
}

export function dish(ctx,time) {
  plate(ctx,"M-44 85 L-12 0 H12 L44 85Z","#73608d");
  plate(ctx,"M-64 70 H64 V92 H-64Z","#202440");
  ctx.rotate(-.43 + .19 * Math.sin(time));
  plate(ctx,"M-86 -47 Q0 94 86 -47 Q0 -11 -86 -47Z","#ab99b9");
  plate(ctx,"M-83 -47 Q0 -85 83 -47 Q0 -10 -83 -47Z","#544574");
  plate(ctx,"M-55 -41 L0 -85 55 -41 0 -79Z","#ddbf78");
  for(let i=0;i<3;i++) {
    const phase=(time*.65+i/3)%1;
    ctx.strokeStyle="rgba(251,218,122,"+(1-phase)+")";
    ctx.beginPath();
    ctx.arc(0,-72,20+phase*60,-2.16,-.98);
    ctx.stroke();
  }
}

const sites = {
  "copper-spine": [tower, [[455,710],[810,704],[1210,676],[1570,437],[1090,193],[590,113]]],
  "gantry-row": [crane, [[490,850],[1080,860],[1770,713],[1300,579],[450,410],[1930,328]]],
  "breaker-span": [pier, [[460,875],[750,875],[1040,875],[1340,875],[1710,786],[1680,476],[487,470]]],
  masthead: [dish, [[706,935],[1490,966],[1880,859],[925,425],[460,419],[1870,358]]],
};

export function stormBackdrop(ctx, track, camera, width, height, time) {
  const [draw, anchors] = sites[track.id];
  const harbour = track.id === "gantry-row";
  const gorge = track.id === "masthead";
  const left = camera.x-camera.screenX/camera.zoom;
  const top = camera.y-camera.screenY/camera.zoom;
  const w = width/camera.zoom, h = height/camera.zoom;
  ctx.save();
  ctx.fillStyle = harbour ? "#092839" : gorge ? "#281c3d" : draw===tower ? "#3d2331" : "#101c39";
  ctx.fillRect(left,top,w,h);
  relief(ctx,bonusTerrain[track.id],left,top,w,h,gorge ? .23 : .45,time ?? 0);
  // Long ripples in the port, layers of fractured rock in the gorge.
  for(let i=0;i<110;i++) {
    const y = top + (((i*137 + i*i*73) - top*.73)%h+h)%h;
    const x = left + (((i*437 + i*i*17) - left*.73 + (gorge ? 0 : time*10))%w+w)%w;
    ctx.fillStyle = harbour ? "#55b8d72e" : gorge ? "#85609640" : "#758cc328";
    if (gorge) {
      ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(x+35+i%7*9,y-50-i%5*11);ctx.lineTo(x+23,y+42);
      ctx.fill();
    } else ctx.fillRect(x,y,harbour ? 22+i%7*9 : 4,2);
  }
  currents(ctx,track.id,left,top,w,h,time ?? 0);
  if (draw === tower || draw === pier) {
    ctx.strokeStyle = draw === tower ? "#9e7858" : "#63718b";
    ctx.lineWidth = 3;
    for(const dy of [-34,-25,0]) {
      ctx.beginPath();
      anchors.slice(0,draw === tower ? 6 : 5).forEach(([x,y],i) => {
        if (!i) ctx.moveTo(x,y+dy);
        else ctx.quadraticCurveTo((x+anchors[i-1][0])/2,y+dy+70,x,y+dy);
      });
      ctx.stroke();
      if (draw === tower) {
        ctx.save();
        ctx.setLineDash([24,9,6,125]);
        ctx.strokeStyle = "#b5faff";
        ctx.lineDashOffset = -time*171+dy*3;
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  anchors.forEach(([x,y],i)=>{
    if(x<left-180 || x>left+w+180 || y<top-200 || y>top+h+180) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=.85;
    draw(ctx,time+i);
    if (draw===pier) pierSpray(ctx,x,y,time ?? 0);
    ctx.restore();
  });
  // Rain stays below the road so it never softens the lane indicators.
  if (time !== null) {
    ctx.strokeStyle = "#9bcfff38";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for(let i=0;i<145;i++) {
      const x=left+((i*331-time*130-left*.55)%w+w)%w;
      const y=top+((i*191+time*470-top*.55)%h+h)%h;
      ctx.moveTo(x,y);ctx.lineTo(x-6,y+21);
    }
    ctx.stroke();
  }
  ctx.restore();
}
