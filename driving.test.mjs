import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepVehicle, nearestOnSegment, pointInPolygon } from './driving.mjs';
const fresh = () => ({ x:0,z:0,heading:0,speed:0,steer:0,distance:0 });
const input = overrides => ({forward:false,reverse:false,left:false,right:false,brake:false,boost:false,...overrides});
function run(car, controls, seconds, onRoad=true) {for(let i=0;i<seconds*120;i++)stepVehicle(car,input(controls),1/120,onRoad);return car;}
test('accelerates north, observes speed limit, and records actual travel',()=>{const car=run(fresh(),{forward:true},8);assert.equal(car.speed,27);assert(car.z<-100);assert.equal(car.x,0);assert(Math.abs(car.distance+car.z)<.001);});
test('braking stops without causing reverse motion',()=>{const car=run(fresh(),{forward:true},3);run(car,{brake:true},2);assert.equal(car.speed,0);assert.equal(car.heading,0);});
test('reverse and steering work in both directions',()=>{const forward=run(fresh(),{forward:true,right:true},2),reverse=run(fresh(),{reverse:true,right:true},2);assert(forward.heading>0);assert(reverse.heading<0);assert(reverse.speed<0);});
test('grass slows the car and boost increases road speed',()=>{assert.equal(run(fresh(),{forward:true,boost:true},10).speed,39);assert.equal(run(fresh(),{forward:true,boost:true},5,false).speed,9);});
test('road projection handles bends and zero-length segments',()=>{const a={x:0,z:0},b={x:0,z:10};assert.equal(nearestOnSegment(3,5,a,b).distance,3);assert.equal(nearestOnSegment(0,20,a,b).z,10);assert.equal(nearestOnSegment(3,4,a,a).distance,5);});
test('collision footprint respects concave buildings',()=>{const p=[{x:0,z:0},{x:10,z:0},{x:10,z:4},{x:4,z:4},{x:4,z:10},{x:0,z:10}];assert(pointInPolygon(2,8,p));assert(!pointInPolygon(8,8,p));assert(!pointInPolygon(15,3,p));});
