import test from "node:test";
import assert from "node:assert/strict";
import { createRaceRadio, radioText } from "./radio.mjs";
import { createArcadeRace, cups } from "./arcade.mjs";

const pilot = { pilot:0, slot:0, name:"Nova", crossed:3, laps:0, progress:800, x:800, y:0, vx:350, vy:0 };
const rival = gap => ({ ...pilot, pilot:3, slot:1, name:"Violet", progress:800+gap, x:800+gap, vx:400 });

test("calling a pass requires a clear change of side and respects the cooldown", () => {
  const radio=createRaceRadio();
  radio(pilot,[rival(32)],3,2);
  assert.equal(radio(pilot,[rival(-2)],3.1,1),undefined);
  const event=radio(pilot,[rival(-24)],3.2,1);
  assert.equal(event.type,"lead");
  assert.equal(radio(pilot,[rival(22)],3.3,2),undefined);
  assert.equal(radio(pilot,[rival(43)],5.3,2),undefined);
  assert.equal(radioText(event,false)[1],"Passed Violet");
});

test("recovery, removal, knockout and interrupted routes cannot earn a pass", () => {
  for(const state of [{ recoveryUntil:5 },{ eliminatedAt:3 },{ missedGate:true },{ fall:{} },{ finish:3 }]) {
    const radio=createRaceRadio();
    radio(pilot,[rival(50)],3,2);
    assert.equal(radio(pilot,[{ ...rival(-25), ...state }],3.1,1),undefined);
    assert.equal(radio(pilot,[rival(-39)],3.2,1),undefined);
  }
  const radio=createRaceRadio();
  radio(pilot,[rival(50)],3,2);
  assert.equal(radio(pilot,[],3.1,1),undefined);
  assert.equal(radio(pilot,[rival(-24)],3.7,1),undefined);
});

test("pressure requires closing speed and the final lap takes priority just once", () => {
  const radio=createRaceRadio();
  radio(pilot,[rival(-80)],10,1);
  assert.equal(radio(pilot,[rival(-85)],10.1,1),undefined);
  assert.equal(radio(pilot,[rival(-77)],10.2,1).type,"closing");
  const final={ ...pilot, laps:2 };
  assert.equal(radio(final,[],10.3,1).type,"final");
  assert.equal(radio(final,[],13,1),undefined);
  assert.equal(createRaceRadio()(final,[],18,1).type,"final");
});

test("a full six-pilot field generates spaced calls through the final lap", () => {
  const cup=cups[0], radio=createRaceRadio();
  const race=createArcadeRace({ start:0, course:cup.courses[0], cup, pilot:0, difficulty:1,
    names:["Nova","Ember","Moss","Violet","Pip","Sable"], exhibition:true });
  const calls=new Set();
  for(let i=1;i<=750 && !race.result;i++) {
    const { player, rivals, elapsed }=race.advance(i*100,.1);
    const place=1+rivals.filter(r=>r.progress>player.progress).length;
    const call=radio(player,rivals,elapsed,place);
    if(call) calls.add(call);
  }
  assert.ok(race.result);
  assert.equal([...calls].filter(c=>c.type==="final").length,1);
  assert.ok([...calls].some(c=>c.type!=="final"));
  for(const event of calls) assert.ok(radioText(event,true).every(Boolean));
});
