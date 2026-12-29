import { halo, prop } from "./relief.mjs";

const { sin, cos, PI } = Math;
const tau = PI * 2;
const wrap = v => v - Math.floor(v);
const train = 0, ferry = 1, lantern = 2, cog = 3, coin = 4, tug = 5, buoy = 6, cabin = 7, crystal = 8;

function line(c, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function arc(c, x, y, radius, color, width, angle = 0, span = tau) {
  c.beginPath();
  c.arc(x, y, radius, angle, angle + span);
  line(c, color, width);
}

// Repeat in world space. Keep the same phase on either side of a camera pan,
// and bound work even when the entire circuit is visible in the picker.
function field(c, view, stepX, stepY, dx, dy, draw) {
  const {left, top, w, h} = view;
  const row = Math.ceil((top - dy - 260) / stepY);
  for (let j = row; j*stepY + dy <= top+h+260; j++) {
    const shift = dx + j * 173;
    const col = Math.ceil((left - shift - 260) / stepX);
    for (let i = col; i*stepX + shift <= left+w+260; i++) {
      const x = shift + i * stepX, y = dy + j * stepY;
      c.save();
      c.translate(x,y);
      draw(i * 37 + j * 19);
      c.restore();
    }
  }
}

// A fixed channel with independently advecting bands. The banks constrain
// the moving highlights, even where the stream narrows around a bend.
function current(c, view, t, fault) {
  const {left, top, w, h} = view;
  const color = fault ? "#ba85ff" : "#ffad43";
  const first = Math.floor(left / 12) * 12 - 12;
  for (let j = Math.floor((top-130)/370); j*370 < top+h+130; j++) {
    const y = x => j*370 + sin(x*.009+j*3)*72 + sin(x*.024+j)*21 + sin(x*.041)*9;
    const width = x => 23 + 9*cos(x*.016+j) + 4*sin(x*.053);
    c.beginPath();
    for (let x=first; x<=left+w+12; x+=12) c.lineTo(x,y(x));
    line(c,"#090d2099",80);
    line(c,fault ? "#763ddb77" : "#ff471b66",57);
    for (let k=-2; k<=2; k++) {
      const speed = 103 - Math.abs(k)*17;
      const strand = x => {
        const flow = x-speed*t;
        return y(x)+width(x)*(.39*k+.15*sin(flow*.06+j+k)+.08*sin(flow*.17));
      };
      c.beginPath();
      for (let x=first; x<=left+w+12; x+=12) c.lineTo(x,strand(x));
      line(c,k===0 ? color+"af" : color+"68",k===0 ? 9 : 5);
      // Sample highlights at their travelled distance, independent of the
      // start of the visible path. Flow is fastest in the channel centre.
      c.beginPath();
      const shift=t*speed+k*37;
      for (let i=Math.floor((left-shift-85)/98); i*98+shift<left+w+30; i++) {
        const x=i*98+shift+21*sin(i+k);
        c.moveTo(x,strand(x));
        for (let n=1;n<=4;n++) {
          const u=x+n*(7+5*cos(i*7+k));
          c.lineTo(u,strand(u));
        }
        if (!k && i%2) halo(c,color,x,y(x),52,.68);
      }
      line(c,k===0 ? "#fff3c8d0" : color+"cb",k===0 ? 3 : 1.8);
    }
  }
}

function crest(x,j,t,storm) {
  const swell = 19*sin(.013*x+j*5-t) + 6*sin(x*.042+j+t*1.7);
  return j*(storm ? 142 : 103) + t*(storm ? 64 : 32) + swell*(storm ? 1.65 : 1)
    + 2*sin(x*.15+t*3);
}

// Use the same incoming wave as the open sea. Droplets leave each pier
// corner as the crest reaches it, then fall back under gravity.
export function pierSpray(c,x,y,t) {
  const row = Math.round((y+60-t*64)/142);
  for (const sign of [-1,1]) {
    const age = (crest(x+sign*53,row,t,true)-y-92)/64;
    if (age<0 || age>1) continue;
    c.save();
    c.translate(sign*53,92);
    c.scale(sign,1);
    c.globalAlpha *= 1-age;
    c.fillStyle="#c7edff";
    for(let i=0;i<27;i++) {
      const vx=57+44*cos(i*71), vy=97+64*sin(i*43);
      c.fillRect(vx*age,-vy*age+154*age*age,2+i%3,3);
    }
    c.scale(1,.32);
    arc(c,0,0,12+73*age,"#c7edff94",5,0,PI);
    c.restore();
  }
}

function surf(c, view, t, storm) {
  const {left, top, w, h} = view;
  const gap = storm ? 142 : 103;
  const advance = (storm ? 64 : 32)*t;
  for (let j=Math.floor((top-advance-65)/gap); j*gap+advance<top+h+65; j++) {
    const drift = t*(j%2 ? 23 : -17);
    for(let i=Math.floor((left-drift-205)/209); i*209+drift<left+w+60; i++) {
      const seed=i*31+j*19;
      const x=i*209+drift+43*cos(seed);
      const length=108+59*sin(seed+t*1.36);
      const depth=(storm ? 31 : 17)*(1+.36*cos(seed+t*2));
      // Taper the translucent face of each breaker to both ends, then
      // scatter spray on its leading lip. The gaps open as crests subside.
      c.beginPath();
      for(let k=0;k<=16;k++) {
        const u=x+length*k/16;
        c.lineTo(u,crest(u,j,t,storm));
      }
      for(let k=15;k>0;k--) {
        const u=x+length*k/16;
        c.lineTo(u,crest(u,j,t,storm)-sin(k*PI/16)*depth);
      }
      c.fillStyle=storm ? "#8fcbff59" : "#20eac945";
      c.fill();
      c.beginPath();
      for(let k=0;k<22;k++) {
        const u=x+length*k/22;
        const v=crest(u,j,t,storm)+sin(k*23+seed+t*4)*3;
        c.moveTo(u,v);
        c.lineTo(u+sin(k*PI/22)*7,v-2*cos(seed+k));
        c.moveTo(u,v-8);
        c.lineTo(u+.6,v-8);
      }
      line(c,storm ? "#d6f4ffaf" : "#abfff59c",storm ? 2.4 : 1.7);
    }
  }
}

function boat(c,t,freight) {
  c.rotate(-.16);
  for (const sign of [-1,1]) {
    c.beginPath();
    for (let i=0; i<=14; i++) {
      c.lineTo(-18-i*10,sign*(12+i*2.6+sin(i-t*5)*2));
    }
    line(c,"#7adce938",9);
    c.setLineDash([13,5,3,8]);
    c.lineDashOffset = -56*t;
    line(c,"#b2f6ffba",2);
    c.setLineDash([]);
  }
  prop(c,freight ? tug : ferry,freight ? 84 : 73);
  halo(c,"#fff5b0",31,0,20,.84);
}

function transit(c,view,t,id) {
  const {left,top,w,h} = view;
  const lift = id==="masthead";
  const spacing = lift ? 346 : 262;
  for (let j=Math.floor((top-90)/spacing); j*spacing<top+h+90; j++) {
    const dir = j%2 ? 1 : -1;
    const y = x => j*spacing+(lift ? 0 : 39)+(lift ? 42 : 62)*sin(x*.006+j);
    c.beginPath();
    for (let x=Math.floor(left/16)*16; x<left+w+25; x+=16) c.lineTo(x,y(x));
    line(c,"#050d23be",lift ? 6 : 21);
    line(c,lift ? "#ebbb97a8" : "#3d99ae9c",lift ? 2 : 13);
    if (!lift) {
      c.beginPath();
      for(let x=Math.floor(left/14)*14; x<left+w+14; x+=14) {
        c.moveTo(x,y(x)-6);
        c.lineTo(x,y(x)+6);
      }
      line(c,"#071229cc",2);
      c.beginPath();
      for(let x=Math.floor(left/16)*16; x<left+w+25; x+=16) c.lineTo(x,y(x));
      line(c,"#13203c",6);
    }
    const speed = lift ? 51 : 157;
    const every = lift ? 330 : 493;
    for (let x=left-180+wrap((t*speed*dir+j*198-left+180)/every)*every; x<left+w+180; x+=every) {
      if (lift) {
        c.save();
        c.translate(x,y(x));
        c.rotate(.12*sin(t*2+x*.006));
        prop(c,cabin,65,0,26);
        c.restore();
        continue;
      }
      for (let i=0;i<3;i++) {
        const u=x-dir*i*53;
        c.save();
        c.translate(u,y(u));
        c.rotate(Math.atan(.372*cos(u*.006+j)));
        c.scale(dir,1);
        prop(c,train,54);
        if (!i) halo(c,"#67feff",25,0,36,.9);
        if (i===2) halo(c,"#ff5369",-25,0,17,.8);
        c.restore();
      }
    }
  }
}

function comet(c,t,color,size) {
  c.scale(size,size);
  for (let j=-1;j<=1;j++) {
    c.beginPath();
    for (let i=0;i<=12;i++) c.lineTo(-i*12,i*(j*.9+.55*sin(i*.36-t*3)));
    line(c,color+"65",j ? 2 : 6);
  }
  halo(c,color,0,0,41,.93);
  arc(c,0,0,3,"#fffadc",4);
}

function gears(c,t) {
  for (const [x,y,size,angle] of [[0,0,181,t*.43],[115,0,90,-t*.86+.17],[-12,120,105,-t*.74]]) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    prop(c,cog,size);
    c.restore();
  }
}

function fireworks(c,t,seed) {
  const a=wrap(t*.52+seed*.271);
  const color=seed%2 ? "#ff82ca" : "#79ffcb";
  c.translate(73*sin(seed),48*cos(seed));
  c.globalAlpha *= Math.sqrt(sin(PI*a));
  const r=105*(1-(1-a)**3);
  c.translate(0,59*a*a);
  halo(c,color,0,0,110,.38);
  c.beginPath();
  for(let i=0;i<22;i++) {
    const angle=i*tau/22+seed;
    const end=r*(i%2 ? 1 : .68);
    c.moveTo(cos(angle)*end,sin(angle)*end);
    c.lineTo(cos(angle)*end*.76,sin(angle)*end*.76);
  }
  line(c,color,2.4);
}

// These run between the distant relief and the near landmarks. Speeds are
// world units per second and all phases use the renderer's motion clock.
export function currents(c,id,left,top,w,h,t) {
  if (c.getTransform().a < .24 || !Number.isFinite(left+top+w+h+t)) return;
  c.save();
  c.lineCap="round";
  c.lineJoin="round";
  c.globalAlpha=.72;
  const view={left,top,w,h};
  switch (id) {
    case "masthead":
      field(c,view,364,214,t*63,-t*11,i=>{
        c.rotate(-.16);
        c.scale(1,.27);
        for(let j=-1;j<=1;j++) {
          const y=61*sin(i+j*3+t*.86);
          halo(c,"#ccbaff",j*80,y,139+24*cos(i+j+t),.29);
        }
      });
      transit(c,view,t,id);
      break;
    case "faraday":
      transit(c,view,t,id);
      break;
    case "cinder-switchback":
    case "rift-ridge":
      current(c,view,t,id==="rift-ridge");
      if (id==="rift-ridge") {
        field(c,view,262,272,0,0,i=>{
          c.translate(0,20*sin(i+t*1.6));
          c.rotate(.35*sin(i+t*.6));
          halo(c,"#cb86ff",0,0,80,.72);
          prop(c,crystal,59+16*sin(i));
        });
      }
      break;
    case "tidal-quay":
      surf(c,view,t,false);
      field(c,view,574,284,t*91,-t*15,i=>boat(c,t+i,false));
      break;
    case "breaker-span":
      surf(c,view,t,true);
      field(c,view,328,288,0,0,i=>{
        c.translate(3*cos(t*3+i),10*sin(t*3+i));
        c.scale(1,.63);
        arc(c,0,0,26+7*sin(t*3+i),"#c9eeff82",2);
        prop(c,buoy,41);
        halo(c,"#ffc669",0,0,48,.66+.31*sin(t*3+i));
      });
      break;
    case "gantry-row":
      field(c,view,483,231,t*48,-t*8,i=>boat(c,t+i,true));
      break;
    case "kepler":
      field(c,view,512,238,t*163,t*54,i=>{
        c.rotate(.32);
        comet(c,t+i,"#c7abff",.85+.22*sin(i));
      });
      break;
    case "periapsis":
    case "ion-causeway": {
      const weave=id==="periapsis";
      for (let j=Math.floor((top-110)/243); j*243<top+h+110; j++) {
        for (const sign of [-1,1]) {
          const color=weave ? (sign>0 ? "#afff81" : "#38e5c4") : (sign>0 ? "#75bbff" : "#d37cff");
          const y=x=>j*243+sign*(weave ? 62*sin(x*.016+j) : 26+8*sin(x*.05+t*3)+4*sin(.11*x-t*8));
          c.beginPath();
          for(let x=Math.floor(left/8)*8;x<left+w+8;x+=8) c.lineTo(x,y(x));
          line(c,color+"37",weave ? 17 : 10);
          line(c,color+"9b",2);
          for(let x=left-50+wrap((t*sign*163-left+50)/174)*174;x<left+w+50;x+=174) {
            c.beginPath();
            for(let k=0;k<=5;k++) c.lineTo(x-sign*4*k,y(x-sign*4*k));
            line(c,color,4);
            halo(c,color,x,y(x),39,.8);
          }
        }
      }
      break;
    }
    case "halo-run":
      field(c,view,432,277,0,0,i=>{
        c.rotate(-.43+.16*sin(t*.71+i));
        c.scale(1,.46);
        for(let j=0;j<3;j++) {
          const r=125+j*23, a=t*(1.17-j*.23)+i+j*2;
          arc(c,0,0,r,"#57cbff57",8);
          for (const phase of [a,a+PI]) {
            arc(c,0,0,r,"#c1fffe",5,phase-.75,.75);
            c.save();
            c.translate(r*cos(phase),r*sin(phase));
            c.scale(1,2.17);
            halo(c,"#78ffff",0,0,39,.84);
            arc(c,0,0,4,"#ecffff",4);
            c.restore();
          }
        }
      });
      break;
    case "eclipse-crown":
      // Sweeping shafts of twilight between the rooftops.
      field(c,view,393,425,0,0,i=>{
        c.rotate(.39+.18*sin(i+t*.64));
        const glow=c.createLinearGradient(0,-210,0,170);
        glow.addColorStop(0,"#fa4e5200");
        glow.addColorStop(.68,"#ffab554a");
        glow.addColorStop(1,"#ff906600");
        c.fillStyle=glow;
        c.fillRect(-53,-210,83,380);
        c.fillRect(42,-210,13,380);
        c.fillRect(62,-210,4,380);
      });
      break;
    case "solar-speedway":
      field(c,view,377,144,-t*112,t*27,i=>{
        c.rotate(PI-.23);
        comet(c,t+i,"#ffaf50",.62+.23*cos(i));
      });
      break;
    case "vector-park":
      field(c,view,293,225,0,0,i=>fireworks(c,t,i));
      break;
    case "lunar-mint":
      field(c,view,422,287,0,0,i=>{
        c.rotate(-.36);
        c.scale(1,.56);
        arc(c,0,0,122,"#f1ac466e",6);
        for (let k=0;k<6;k++) {
          const a=t*.9+i+k*tau/6;
          c.save();
          c.translate(cos(a)*122,sin(a)*122);
          c.scale(.16+.84*Math.abs(cos(t*3+k)),1.78);
          prop(c,coin,49);
          halo(c,"#ffe978",-6,-6,25,.45+.37*cos(t*3+k));
          c.restore();
        }
      });
      break;
    case "echo-basin":
      // Short-lived echoes ripple across the water between scanner stations.
      field(c,view,208,184,0,0,i=>{
        const phase=wrap(t*.84+i*.53);
        c.translate(42*sin(i),37*cos(i));
        c.globalAlpha=.82*sin(phase*PI);
        arc(c,0,0,6+phase*29,"#98fff1",2);
        halo(c,"#77ffe6",0,0,29,.83);
      });
      break;
    case "umbra-docks":
      // Cargo shuttles drift between mooring lights in staggered convoys.
      field(c,view,414,240,-t*48,t*31,i=>{
        c.rotate(PI-.57);
        for(let j=0;j<3;j++) {
          const x=-j*67, y=j*18*sin(i+t);
          halo(c,"#ff6cff",x-27,y,31,.8);
          prop(c,tug,66,x,y);
          c.fillStyle="#d584ff96";
          c.fillRect(x-57,y-1,31,2);
        }
      });
      break;
    case "gate-nine":
      field(c,view,435,244,0,0,i=>{
        const phase=wrap(t*.28+i*.38);
        c.rotate(.31);
        // Shipyard gates open, throw a tug forward and close behind it.
        c.save();
        c.scale(.41,1);
        const r=16+51*Math.sin(PI*phase);
        arc(c,0,0,r,"#dc79ff93",7);
        arc(c,0,0,r,"#ffc5ff",7,t*2,1.3);
        c.restore();
        c.globalAlpha*=Math.min(1,phase*6,(1-phase)*4);
        c.translate(25+phase*phase*210,0);
        c.scale(.38+phase,.38+phase);
        for(const y of [-20,20]) {
          halo(c,"#e670ff",-44,y,37,.9);
          c.fillStyle="#dc83ffc0";
          c.fillRect(-97+7*sin(t*6+i),y-1,59,3);
        }
        prop(c,tug,104);
      });
      break;
    case "zero-hour":
      field(c,view,397,297,0,0,i=>gears(c,t+i));
      break;
    case "copper-spine":
      // Travelling charges on the tower cables are drawn with the cables.
      field(c,view,327,268,0,0,i=>{
        c.rotate(-.35);
        for(let j=0;j<8;j++) {
          const x=j*13-46;
          c.save();
          c.translate(x,0);
          c.scale(.36,1);
          arc(c,0,0,53,"#efa054a3",7);
          arc(c,0,0,53,"#a3faff",6,t*3-j*.5+i,1.4);
          c.restore();
        }
        halo(c,"#91eeff",46*sin(t*2+i),0,59,.75);
      });
      break;
    case "vulpine-orbit":
      field(c,view,502,259,t*93,0,i=>{
        c.translate(0,41*sin(i+t*1.2));
        c.rotate(.4*cos(i+t*1.2));
        for(const sign of [-1,1]) {
          c.save();
          c.rotate(sign*.25);
          comet(c,t+i,sign>0 ? "#69ffca" : "#ffa1b4",1.24);
          c.restore();
        }
      });
      break;
    case "mirror-floe":
      field(c,view,203,182,-t*25,t*12,i=>{
        c.translate(51*cos(i),42*sin(i));
        c.rotate(.35*sin(t+i)+i);
        prop(c,crystal,49+23*cos(i));
        halo(c,"#94faff",0,-13,36,.48+.41*cos(t*2+i));
      });
      break;
    case "split-second":
      field(c,view,307,310,0,0,i=>{
        c.rotate(.72*sin(t*2+i));
        c.fillStyle="#ffc06c9e";
        c.fillRect(-3,-8,6,129);
        halo(c,"#ffae46",0,122,56,.68);
        prop(c,coin,64,0,122);
        prop(c,cog,61);
      });
      break;
    case "lantern-gate":
      field(c,view,163,173,0,-38*t,i=>{
        c.translate(39*sin(i+t*.91),37*cos(i));
        c.rotate(.19*sin(i+t*1.45));
        const size=41+22*cos(i);
        halo(c,"#ff733a",0,0,size*1.46,.7+.18*sin(i+t*4));
        prop(c,lantern,size);
      });
      break;
  }
  c.restore();
}
