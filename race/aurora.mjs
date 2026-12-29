import { currents } from "./currents.mjs";
import { bonusTerrain, relief, halo, part, parts } from "./relief.mjs";
import { dish } from "./storm.mjs";

const tau = Math.PI * 2;
function ring(ctx, radius, color, width, start = 0, end = tau) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(0, 0, radius, start, end);
  ctx.stroke();
}

function planet(ctx, time) {
  ctx.rotate(-.27);
  const surface = ctx.createLinearGradient(0,-95,0,95);
  surface.addColorStop(0, "#dbabac");
  surface.addColorStop(.4, "#a85d96");
  surface.addColorStop(1, "#37244e");
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.arc(0,0,95,0,tau);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha *= .54;
  part(ctx,parts.planet,216);
  ctx.restore();
  ctx.scale(1,.25);
  ring(ctx,148,"#cf8fac",19,-.88,Math.PI+.88);
  ring(ctx,166,"#ffdcac",3,-.96,Math.PI+.96);
  ring(ctx,148,"#fff9d6",6,1+Math.sin(time),1.25+Math.sin(time));
}

function ice(ctx, time) {
  ctx.translate(0,Math.sin(time)*6);
  if (part(ctx,parts.floe,233)) {
    ctx.translate(0,-12);
    ctx.scale(1,.55);
    ring(ctx,52,"#bbeced",3,time,time+.8);
    return;
  }
  ctx.fillStyle = "#315583";
  ctx.fill(new Path2D("M-99 -9 L-24 -65 82 -40 102 7 62 68 -74 40Z"));
  ctx.fillStyle = "#669cb6";
  ctx.fill(new Path2D("M-99 -9 L-24 -65 82 -40 102 7 46 36 -59 17Z"));
  ctx.fillStyle = "#bbeced";
  ctx.fill(new Path2D("M-24 -65 L-10 -25 -44 -16 3 12 46 36 14 10 -30 -14 0 -21Z"));
}

function clock(ctx, time) {
  part(ctx,parts.dial,214);
  ring(ctx,97,"#4c3549",21,.48,tau-.18);
  ring(ctx,108,"#efa56d",4,.48,tau-.18);
  ctx.fillStyle = "#ffca81";
  for (let i=1;i<12;i++) {
    ctx.rotate(tau/12);
    ctx.fillRect(-3,-102,6,i%3 ? 15 : 30);
  }
  ctx.rotate(tau/12);
  ctx.save();
  ctx.translate(17+Math.sin(time)*5,6);
  ring(ctx,97,"#b57152",18,-.16,.41);
  ctx.restore();
  ctx.rotate(-1.1 + time*.15);
  ctx.fillRect(-4,-53,8,66);
  ctx.rotate(2.4 + Math.floor(time)*tau/60);
  ctx.fillStyle = "#fff4d5";
  ctx.fillRect(-2,-85,4,103);
  ring(ctx,9,"#ff9348",6);
}

function portal(ctx,time) {
  ctx.rotate(time*.4);
  part(ctx,parts.iris,238);
  halo(ctx,"#ed9cff",0,0,126,.64+.24*Math.sin(time*2));
  for (let i=0;i<6;i++) {
    ctx.rotate(1.7);
    ring(ctx,108-i*15,i%2 ? "#8346a6" : "#c783e7",11,0,5);
    ring(ctx,108-i*15,"#ffdeae",5,0,.4);
  }
  ring(ctx,14+4*Math.sin(time*2),"#fff0dc",14);
}

const worlds = {
  "vulpine-orbit": ["#101b38",planet,[[484,701],[1670,650],[1000,492]]],
  "mirror-floe": ["#112e49",ice,[[280,950],[705,1030],[1440,1015],[1488,430],[480,415],[892,440],[1980,743]]],
  "split-second": ["#281b35",clock,[[585,983],[1092,423],[1638,711],[461,319]]],
  "lantern-gate": ["#1e163e",portal,[[529,935],[1160,904],[1850,883],[1409,347],[364,458],[903,218]]],
};

const constellation = [[-79,-22],[-47,-12],[-42,2],[5,-5],[18,-35],[26,-20],[47,-32],[45,-12],[68,1],[39,7],[20,20],[35,37],[8,23],[-21,18],[-54,36],[-36,10],[-58,12]];
function fox(ctx,time) {
  ctx.translate(0,7*Math.sin(time*1.6));
  ctx.beginPath();
  // Tail tips swing farther than the shoulders. Use the same deformation
  // for both the outline and its stars.
  const tail = x => Math.max(0,-x-21)*.33*Math.sin(time*2.7+x*.032);
  for (const [x,y] of constellation) ctx.lineTo(x,y+tail(x));
  ctx.closePath();
  ctx.strokeStyle = "#bdfbee";
  ctx.fillStyle = "#8fffea40";
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fffde2";
  for (const [x,y] of constellation) ctx.fillRect(x-2,y+tail(x)-2,4,4);
  ctx.fillRect(34,-8,6,3);
}

export function auroraBackdrop(ctx, track, camera, width, height, time) {
  const [sky, landmark, sites] = worlds[track.id];
  const left = camera.x-camera.screenX/camera.zoom;
  const top = camera.y-camera.screenY/camera.zoom;
  const w = width/camera.zoom, h = height/camera.zoom;
  ctx.save();
  ctx.fillStyle = sky;
  ctx.fillRect(left,top,w,h);
  relief(ctx,bonusTerrain[track.id],left,top,w,h,landmark===ice ? .42 : .22,time);
  for(let i=0;i<95;i++) {
    const x = ((i*431+i*i*41-left*.62)%w+w)%w;
    const y = ((i*177+i*i*31-top*.62)%h+h)%h;
    ctx.fillStyle = i%4 ? "#aacbff68" : "#fff3c994";
    ctx.fillRect(left+x,top+y,i%3+1,i%3+1);
  }
  const colors = landmark===planet ? ["#50ffb275","#ff7dba65"] :
    landmark===clock ? ["#f49b4844","#8aceff42"] :
    landmark===portal ? ["#b769ff55","#ff60824d"] : ["#4aeace66","#8bbdff60"];
  // Three translucent folds of light behind the scenery.
  for(let j=0;j<3;j++) {
    const base=top+h*(.12+j*.28);
    const gradient=ctx.createLinearGradient(0,base-140,0,base+60);
    gradient.addColorStop(0,"#487bd400");
    gradient.addColorStop(1,colors[j%2]);
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.moveTo(left,base-150);
    ctx.lineTo(left+w+24,base-150);
    for(let x=left+w+24;x>=left-24;x-=24) {
      ctx.lineTo(x,base+Math.sin(x*.009+j+time*.6)*48+Math.sin(x*.016-time*.4)*22);
    }
    ctx.fill();
  }
  currents(ctx,track.id,left,top,w,h,time);
  sites.forEach(([x,y],i)=>{
    if (x<left-200 || x>left+w+200 || y<top-185 || y>top+h+185) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=.83;
    if (landmark===ice && i%2) dish(ctx,time+i);
    else landmark(ctx,time+i);
    ctx.restore();
  });
  for (const [x,y] of [[826, track.id === "mirror-floe" ? 1080 : track.id === "vulpine-orbit" ? 814 : sites[0][1]+32],sites.at(-1)]) {
    ctx.save();
    ctx.translate(x,y-48);
    fox(ctx,time);
    ctx.restore();
  }
  ctx.restore();
}
