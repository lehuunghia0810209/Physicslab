import test from 'node:test';
import assert from 'node:assert/strict';
import { createInclinedPlane } from '../src/core/inclined.js';
import { createInclineRelease, TRACK_LENGTH } from '../src/core/incline-release.js';

test('Release cart from mid-track: position, velocity, and end stop derive from the SAME acceleration',()=>{
 const model=createInclinedPlane({angle:45,mass:4,gravity:9.81,mu:0});
 const run=createInclineRelease(model,4);
 const s=run.at(.5);
 assert.ok(Math.abs(s.distance-.5*model.acceleration*.25)<1e-9);
 assert.ok(Math.abs(s.position-(4+s.distance))<1e-9);
 assert.ok(Math.abs(s.velocity-model.acceleration*.5)<1e-9);
 const end=run.at(run.duration+99);
 assert.ok(end.atEnd);assert.equal(end.position,TRACK_LENGTH);assert.equal(end.velocity,0);
});
test('Static friction prevents the cart from moving after release',()=>{
 const model=createInclinedPlane({angle:10,mass:4,gravity:9.81,mu:.8});
 const run=createInclineRelease(model,3);
 assert.equal(run.at(4).position,3);assert.equal(run.at(4).distance,0);
});
test('Release cart never leaves the track and invalid inputs are rejected',()=>{
 const model=createInclinedPlane({angle:35,mass:4,gravity:9.81,mu:.1});
 for(const initial of [0,3,8,10]){
  const run=createInclineRelease(model,initial);
  for(const t of [0,.1,1,100]) { const state=run.at(t);assert.ok(state.position>=initial && state.position<=10);assert.ok(Number.isFinite(state.velocity)); }
 }
 assert.throws(()=>createInclineRelease(model,-.1),RangeError);
 assert.throws(()=>createInclineRelease(model,10.1),RangeError);
 assert.throws(()=>createInclineRelease(model,NaN),RangeError);
});
test('Block resting on the end-stop: v = 0, a = 0, ΣF = 0 and friction + stop reaction balance P·sinθ',()=>{
 const model=createInclinedPlane({angle:35,mass:4,gravity:9.81,mu:.25});
 const run=createInclineRelease(model,6);
 const sliding=run.at(run.duration*.5);
 assert.equal(sliding.frictionKind,'kinetic');assert.equal(sliding.stopForce,0);
 assert.ok(Math.abs(sliding.acceleration-model.acceleration)<1e-12&&sliding.velocity>0);
 const end=run.at(run.duration);
 assert.ok(end.atEnd);assert.equal(end.velocity,0);assert.equal(end.acceleration,0);assert.equal(end.netForce,0);
 assert.equal(end.frictionKind,'static');
 assert.ok(end.friction<=model.parameters.mu*model.normal+1e-9,'static friction within μN');
 assert.ok(Math.abs(end.friction+end.stopForce-model.gravityComponent)<1e-9,'F_msn + Q = P·sinθ');
 const held=createInclineRelease(createInclinedPlane({angle:10,mass:4,gravity:9.81,mu:.8}),3).at(2);
 assert.equal(held.frictionKind,'static');assert.equal(held.stopForce,0);assert.equal(held.acceleration,0);
});

test('Impact is shown: at t_impact v = √(2as); afterwards the block rests on the stop',()=>{
 const model=createInclinedPlane({angle:30,mass:4,gravity:9.81,mu:.25});
 const run=createInclineRelease(model,0);
 const impact=Math.sqrt(2*TRACK_LENGTH/model.acceleration);
 assert.ok(Math.abs(run.duration-(impact+.8))<1e-12);
 const hit=run.at(impact);
 assert.ok(!hit.atEnd && Math.abs(hit.velocity-Math.sqrt(2*model.acceleration*TRACK_LENGTH))<1e-9);
 const rest=run.at(impact+.4);
 assert.ok(rest.atEnd && rest.velocity===0 && rest.position===TRACK_LENGTH);
});
