import { currents } from "./currents.mjs";
import { relief, prepareRelief, halo, part, parts } from "./relief.mjs";

// The road is a separate, opaque layer. These landmarks sit below it, so
// even the tallest silhouettes never hide a corner, gate or opponent.
const tau = Math.PI * 2;
const ink = "#070f24";
const shapes = new Map();
function shape(ctx, path, color, outline = 3) {
  if (!shapes.has(path)) shapes.set(path, new Path2D(path));
  const art = shapes.get(path);
  ctx.fillStyle = color;
  ctx.fill(art);
  if (outline) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke(art);
  }
}

function arc(ctx, r, color, weight, start = 0, end = tau) {
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.arc(0, 0, r, start, end);
  ctx.stroke();
}

function turbine(ctx, t, light) {
  shape(ctx, "M-32 84L-15 9H15L32 84Z", "#30405b");
  shape(ctx, "M-56 70H56L65 86H-65Z", "#516883");
  ctx.translate(0,-12);
  if (part(ctx,parts.housing,151)) {
    halo(ctx,light,0,0,54,.36+.14*Math.sin(t*3));
    ctx.rotate(t * 1.2);
    part(ctx,parts.rotor,148);
    arc(ctx,59,light,3,0,1.3);
    return;
  }
  arc(ctx,57,ink,18);
  arc(ctx,57,"#617391",10);
  arc(ctx,59,light,2);
  ctx.rotate(t * 1.2);
  for (let i=0; i<6; i++) {
    ctx.rotate(tau/6);
    shape(ctx,"M-5 -9L-17 -44Q0 -53 19 -44L6 -11Z","#344e6a",2);
    shape(ctx,"M-14 -43L4 -46L-4 -21Z",light,0);
  }
  arc(ctx,11,ink,14);
  arc(ctx,8,light,5);
}

function coil(ctx,t,light) {
  if (part(ctx,parts.coil,202)) {
    halo(ctx,light,0,56*Math.sin(t*2),49,.64);
    ctx.scale(1,.32);
    for(let i=0;i<5;i++) {
      ctx.save();
      ctx.translate(0,(i*24.46-46.55)/.32);
      arc(ctx,45-i*4,light,6,t*3+i,t*3+i+1.6);
      ctx.restore();
    }
    return;
  }
  shape(ctx,"M-48 61H48L63 81H-63Z M-18 60L-10 -69H10L18 60Z","#576484");
  shape(ctx,"M-6 59L-3 -61H4L6 59Z",light,0);
  for (let i=0;i<5;i++) {
    ctx.save();
    ctx.translate(0,43-i*23);
    ctx.scale(1,.32);
    const r=46-i*4;
    arc(ctx,r,ink,19);
    arc(ctx,r,"#b86a3f",11);
    arc(ctx,r,"#ffc077",4,.3,2.7);
    arc(ctx,r,light,7,t*3+i,t*3+i+1.6);
    ctx.restore();
  }
  arc(ctx,5,light,3);
}

function station(ctx,t,light) {
  ctx.rotate(-.27);
  if (part(ctx,parts.station,233)) {
    ctx.fillStyle=light;
    for (const x of [-109,27]) ctx.fillRect(x,Math.sin(t*1.6)*44,82,2);
    arc(ctx,19,light,4,t,t+1.9);
    return;
  }
  for (const side of [-1,1]) {
    ctx.save();
    ctx.scale(side,1);
    ctx.fillStyle="#7586a2";
    ctx.fillRect(0,-6,105,12);
    for(let i=0;i<3;i++) {
      ctx.translate(29,0);
      shape(ctx,"M0 -42H25V42H0Z","#304680");
      ctx.fillStyle="#6985b6";
      for(let y=-34;y<40;y+=12) ctx.fillRect(1,y,23,2);
      ctx.fillStyle=light;
      ctx.fillRect(1,Math.sin(t+i*.3)*34,23,3);
    }
    ctx.restore();
  }
  shape(ctx,"M-18 51V-42L0 -66L18 -42V51L0 63Z","#9aafbe");
  shape(ctx,"M0 -64L18 -42V51L0 63Z","#41577a",0);
  arc(ctx,18,ink,10);
  arc(ctx,18,light,4);
  arc(ctx,8,"#283150",12);
}

function moon(ctx,t,light) {
  ctx.rotate(-.35);
  ctx.save();
  ctx.scale(1,.32);
  arc(ctx,96,"#a98ab4",10);
  ctx.restore();
  arc(ctx,61,light,7);
  const surface=ctx.createRadialGradient(-26,-31,2,4,6,66);
  surface.addColorStop(0,light);
  surface.addColorStop(.55,"#655886");
  surface.addColorStop(1,"#1b1b42");
  ctx.fillStyle=surface;
  ctx.beginPath();
  ctx.arc(0,0,61,0,tau);
  ctx.fill();
  part(ctx,parts.planet,139);
  ctx.scale(1,.32);
  arc(ctx,96,"#d4b8af",9,0,Math.PI);
  const a=1.6+Math.sin(t*.8)*1.5;
  arc(ctx,96,"#fff9e0",14,a,a+.12);
}

function eclipse(ctx,t,light) {
  ctx.save();
  ctx.rotate(t*.38);
  for(let j=0;j<5;j++) {
    ctx.rotate(tau/5);
    halo(ctx,"#ffaf57",75+12*Math.sin(t*2+j),0,49,.55);
  }
  ctx.restore();
  ctx.rotate(t*.14);
  halo(ctx,"#ff6c29",0,0,123,.76+.18*Math.sin(t*2));
  for(let i=0;i<16;i++) {
    ctx.rotate(tau/16);
    shape(ctx,"M-8 -52L0 -87L6 -52Z",i%2 ? "#874467" : light,0);
  }
  arc(ctx,57,"#ea565e",16);
  arc(ctx,54,light,9);
  ctx.save();
  ctx.translate(13*Math.sin(t*.8),0);
  arc(ctx,26,"#10152c",52);
  ctx.restore();
  arc(ctx,55,"#fff5b4",6,t,t+.73);
}

function flare(ctx,t,light) {
  halo(ctx,"#ff6333",0,0,131,.87);
  for (let i=0;i<6;i++) {
    ctx.rotate(tau/6);
    ctx.save();
    ctx.translate(50,0);
    ctx.scale(1+.36*Math.sin(2*t+i),.64);
    arc(ctx,30,"#ff8b4bc9",4,-1.7,1.7);
    arc(ctx,25,light,2,-1.8,1.8);
    ctx.restore();
  }
  arc(ctx,29,"#ed6e37",58);
  arc(ctx,56,light,5);
  for(let i=0;i<4;i++) arc(ctx,16+i*9,"#ffbf6699",4,t+i*3,t+i*3+2.7);
}

// Reflected light breaks into shifting slivers below the beacon.
function harbourLight(ctx,t,light) {
  ctx.save();
  ctx.translate(0,81);
  ctx.scale(1,.32);
  for(let i=0;i<3;i++) {
    const age=(t*.57+i/3)%1;
    arc(ctx,34+age*61,light+"80",6*(1-age),.12,3);
  }
  ctx.restore();
  ctx.fillStyle=light;
  ctx.save();
  for(let k=0;k<16;k++) {
    const width=18+13*Math.cos(t*3+k*2);
    ctx.globalAlpha=.46*(1-k/16);
    ctx.fillRect(11*Math.sin(k*17+t*4)-width/2,91+6*k,width,2);
  }
  ctx.restore();
  beacon(ctx,t,light);
}

function sonar(ctx,t,light) {
  ctx.save();
  ctx.scale(1,.67);
  for(let j=0;j<4;j++) {
    const phase=(t*.54+j*.25)%1;
    ctx.globalAlpha=.78*(1-phase);
    arc(ctx,16+phase*197,light,3);
  }
  ctx.globalAlpha=.66;
  ctx.rotate(t*1.45);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.arc(0,0,179,-.48,0);
  ctx.fillStyle="#4cf6cf43";
  ctx.fill();
  ctx.lineTo(0,0);
  ctx.strokeStyle="#8effda";
  ctx.lineWidth=2;
  ctx.stroke();
  ctx.restore();
  part(ctx,parts.dial,71);
  halo(ctx,light,0,0,35,.76);
}

function attraction(ctx,t,light) {
  shape(ctx,"M-53 77L-7 -14H7L53 77H34L0 18L-34 77Z","#667c91");
  ctx.translate(0,-16);
  ctx.rotate(t*.29);
  arc(ctx,62,"#625399",9);
  arc(ctx,60,light,3);
  for(let i=0;i<10;i++) {
    ctx.rotate(tau/10);
    ctx.fillStyle="#7c72a2";
    ctx.fillRect(-2,-62,4,62);
    ctx.save();
    ctx.translate(0,-62);
    ctx.rotate(-t*.29-(i+1)*tau/10);
    shape(ctx,"M-10 2H10L8 16H-8Z",i%2 ? "#ffac6f" : light,2);
    ctx.fillStyle="#182240";
    ctx.fillRect(-6,4,12,6);
    ctx.restore();
  }
  arc(ctx,9,"#d996fa",9);
}

function skiff(ctx,t,light) {
  ctx.rotate(-.24);
  ctx.translate(22*Math.sin(t*.71),4*Math.cos(t*1.6));
  ctx.fillStyle="#8dd7ec55";
  for (let i=0;i<10;i++) ctx.fillRect(-75-(i*13+t*38)%65,(i%2?1:-1)*(12+i*2),28,2);
  if (part(ctx,parts.skiff,209)) {
    ctx.fillStyle=light;
    ctx.globalAlpha*=.68+.31*Math.sin(t*3);
    ctx.fillRect(-57,-15,5,30);
    return;
  }
  shape(ctx,"M-84 -32H39L93 0L39 32H-84L-75 0Z","#7184a1");
  shape(ctx,"M-76 -25H32L70 0L32 25H-76Z","#253750");
  for(let i=0;i<4;i++) {
    ctx.fillStyle=i%2 ? "#c0684e" : "#488495";
    ctx.fillRect(-39+i*19,-20,16,40);
    ctx.fillStyle="#ffedd14d";
    for(let y=-18;y<19;y+=6) ctx.fillRect(-37+i*19,y,12,2);
  }
  shape(ctx,"M-64 -19H-45V19H-64Z","#b7cfda");
  ctx.fillStyle=light;
  ctx.fillRect(-53,-15,6,30);
}

function vent(ctx,t,light) {
  if (part(ctx,parts.vent,231)) {
    ctx.translate(0,-14);
    halo(ctx,light,0,0,85,.84+.15*Math.sin(t*3));
    ctx.save();
    ctx.scale(1,.65);
    arc(ctx,16+3*Math.sin(t*3),light,9);
    ctx.restore();
  } else {
    shape(ctx,"M-94 57L-55 14L-38 -32L3 -20L31 -41L54 5L99 53L32 73L-38 68Z","#52304a");
    shape(ctx,"M-38 -32L3 -20L-19 2L5 12L-48 61L-13 12L-36 4L-20 -17Z M31 -41L24 -4L56 31L32 19L22 40L16 0Z",light,0);
    shape(ctx,"M-94 57L-34 22L-51 63L22 40L32 73L-38 68Z","#241e37");
  }
  ctx.fillStyle=light;
  for(let i=0;i<14;i++) {
    const age=(t*.63+i*.27)%1;
    ctx.fillRect(Math.sin(i*37)*age*54,-18-age*80,5*(1-age),7*(1-age));
  }
}

function beacon(ctx,t,light) {
  if (!part(ctx,parts.beacon,207)) {
    shape(ctx,"M-36 83L-17 -34H17L36 83Z","#c7866a");
    shape(ctx,"M-24 13H24L28 36H-28Z","#f3d9b4");
    shape(ctx,"M-35 -31V-42H35V-31Z M-32 -69L0 -90L32 -69Z","#435278");
    shape(ctx,"M-19 -69H19V-42H-19Z",light);
  }
  ctx.translate(0,-55);
  halo(ctx,light,0,0,66,.66+.25*Math.sin(t*1.8));
  ctx.rotate(t*.9);
  shape(ctx,"M0 0L145 -27V27Z",light+"45",0);
}

function iris(ctx,t,light) {
  ctx.rotate(t*.32);
  if (part(ctx,parts.iris,181)) {
    arc(ctx,49,light,3);
    halo(ctx,light,0,0,74,.45+.21*Math.cos(t*2));
  } else {
    arc(ctx,64,ink,28);
    arc(ctx,62,"#465479",19);
    arc(ctx,49,light,4);
    for(let i=0;i<8;i++) {
      ctx.rotate(tau/8);
      shape(ctx,"M-9 -81H9L15 -59L5 -47H-7Z","#7485ac");
      arc(ctx,62,light,5,.25,.58);
    }
  }
  for(let i=0;i<3;i++) {
    const age=(t*.53+i/3)%1;
    arc(ctx,8+38*age,light+"80",4*(1-age));
  }
}

// Landmarks, ambient layer, sky tint and signal colour.
const settings = {
  faraday: [turbine, coil, "city", "#092340", "#5ae7e2"],
  "ion-causeway": [coil, station, "grid", "#19183f", "#9acaff"],
  kepler: [station, moon, "orbit", "#351f4c", "#e7aeff"],
  "eclipse-crown": [eclipse, beacon, "city", "#351631", "#ffbc6a"],
  "solar-speedway": [flare, station, "suns", "#481c27", "#ffda77"],
  "tidal-quay": [skiff, harbourLight, "water", "#045658", "#8ef4ec"],
  "halo-run": [moon, iris, "orbit", "#072f44", "#9deaff"],
  "umbra-docks": [skiff, station, "city", "#361956", "#d18cff"],
  "vector-park": [attraction, turbine, "city", "#092e35", "#76f9bc"],
  "periapsis": [iris, moon, "grid", "#0c3935", "#9efea4"],
  "cinder-switchback": [vent, coil, "embers", "#401929", "#ff864e"],
  "rift-ridge": [vent, turbine, "embers", "#281f4d", "#a886ff"],
  "lunar-mint": [moon, turbine, "orbit", "#302640", "#ffdb87"],
  "echo-basin": [sonar, station, "water", "#12334a", "#95e6ff"],
  "zero-hour": [iris, coil, "grid", "#411c2f", "#ffb365"],
  "gate-nine": [station, iris, "city", "#341d4b", "#f79aff"],
};

const tileSize = 560;
function makeTile(kind, light) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = tileSize;
  const ctx = tile.getContext("2d");
  let seed = 891;
  const roll = max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * max);
  };
  if (kind === "city") {
    for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
      if(roll(4)===0) continue;
      const x=i*70+3, y=j*70+3, w=34+roll(28), h=30+roll(31);
      ctx.fillStyle=ink;
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle=light+"28";
      ctx.fillRect(x+3,y+3,w-6,h-15);
      ctx.fillStyle=ink;
      ctx.fillRect(x+6,y+6,11,7);
      ctx.fillStyle=light+"83";
      for(let k=4;k<w-6;k+=7) if(roll(3)) ctx.fillRect(x+k,y+h-8,4,3);
    }
  } else if (kind === "grid") {
    ctx.fillStyle=light+"32";
    for(let k=0;k<tileSize;k+=56) {
      ctx.fillRect(0,k,tileSize,1);
      ctx.fillRect(k,0,1,tileSize);
    }
  } else if (kind === "embers") {
    for(let i=0;i<65;i++) {
      ctx.save();
      ctx.translate(roll(tileSize),roll(tileSize));
      ctx.rotate(roll(20));
      shape(ctx,"M-36 33L-23 -29L6 -46L42 11L24 42Z",ink,0);
      shape(ctx,"M-36 33L-23 -29L6 -46L-8 -8Z",light+"49",0);
      ctx.restore();
    }
  } else {
    for(let i=0;i<300;i++) {
      ctx.fillStyle=light+(i%4 ? "39" : "83");
      ctx.fillRect(roll(tileSize),roll(tileSize),kind === "water" ? 9+roll(45) : 1+roll(3),2);
    }
  }
  return tile;
}

// Plan once, rejecting positions inside neighbouring hairpins. Outer landmarks
// remain visible even on narrow circuits with very little infield.
export function planLandmarks(track) {
  if (!settings[track.id]) return [];
  const sites=[];
  for(let i=0;i<16;i++) {
    const p=track.pointAt(track.length*(i+.58)/16);
    for(const side of i%2 ? [-1,1] : [1,-1]) {
      const d=side*(track.radius+134);
      const x=p.x-Math.sin(p.angle)*d, y=p.y+Math.cos(p.angle)*d;
      if (track.nearestTrack(x,y).distance < track.radius+92 ||
          sites.some(s => Math.hypot(s.x-x,s.y-y)<270)) continue;
      sites.push({x,y,scale:i%3===0 ? 1 : .72, variant:(i + Math.floor(i/2))%2});
      break;
    }
  }
  return sites;
}

export function makeBackdrop(track) {
  const theme=settings[track.id];
  const terrain=prepareRelief(track.id,theme?.[2]);
  if (!theme) return null;
  const [,,kind,sky,light]=theme;
  let tile;
  const sites=planLandmarks(track);
  return (ctx,camera,width,height,time) => {
    const w=width/camera.zoom, h=height/camera.zoom;
    const left=camera.x-camera.screenX/camera.zoom, top=camera.y-camera.screenY/camera.zoom;
    ctx.save();
    ctx.fillStyle=sky+"ac";
    ctx.fillRect(left,top,w,h);
    const wrap=(v,n)=>((v%n)+n)%n;
    const dx=wrap(left*.6-(kind==="water"?time*14:0),tileSize);
    const dy=wrap(top*.6,tileSize);
    const opacity = kind==="city" || kind==="water" ? .47 : kind==="embers" ? .31+.04*Math.sin(time*2) : .26;
    const painted = relief(ctx,terrain,left,top,w,h,opacity,time);
    if (!painted || kind==="orbit" || kind==="suns") {
      tile ??= makeTile(kind,light);
      ctx.globalAlpha=.6;
      for(let x=left-dx;x<left+w;x+=tileSize) {
        for(let y=top-dy;y<top+h;y+=tileSize) ctx.drawImage(tile,x,y);
      }
    }
    ctx.fillStyle=light;
    for(let i=0;i<36;i++) {
      const x=left+wrap(i*317-left*.77+(kind==="embers"?0:time*(i%2?54:-37)),w);
      const y=top+wrap(i*i*139-top*.77-(kind==="embers"?time*47:0),h);
      ctx.globalAlpha=.23+.17*Math.sin(i+time*2);
      if (kind==="water") {
        const length=11+10*Math.sin(i+time*3);
        ctx.fillRect(x-length,y,length*2,1.5);
        ctx.fillRect(x-4,y+4,length*.7,1);
      } else ctx.fillRect(x,y,kind==="city"?13:4,kind==="embers"?8:2);
    }
    if (track.id==="kepler" || track.id==="halo-run") {
      ctx.globalAlpha=.72;
      for(let i=0;i<5;i++) {
        ctx.save();
        ctx.translate(left+wrap(i*471-left*.78+time*8,w+200)-100,
          top+wrap(i*319-top*.78,h+200)-100);
        ctx.rotate(i+time*.12);
        part(ctx,parts.rocks,100+i*19);
        ctx.restore();
      }
    }
    if (kind==="suns") {
      ctx.save();
      ctx.translate(left+w*.77,top+h*.2);
      ctx.globalAlpha=.78;
      arc(ctx,60,"#ff9944",119);
      arc(ctx,115,"#ffbb7a",3);
      arc(ctx,124,"#ff776655",6);
      ctx.rotate(.21*Math.sin(time*.74));
      ctx.translate(154,10);
      arc(ctx,26,"#ffda88",51);
      arc(ctx,56,"#ffd77882",4);
      ctx.restore();
    }
    currents(ctx,track.id,left,top,w,h,time);
    ctx.globalAlpha=.86;
    for (const [i,site] of sites.entries()) {
      if(site.x<left-220 || site.x>left+w+220 || site.y<top-220 || site.y>top+h+220) continue;
      ctx.save();
      ctx.translate(site.x,site.y);
      ctx.scale(site.scale,site.scale);
      theme[site.variant](ctx,time+i,light);
      ctx.restore();
    }
    ctx.restore();
  };
}
