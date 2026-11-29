import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,tick,restore} from '../sim.js';
import {trafficAt,signalAt} from '../traffic.js';

test('radar multa veículo motorizado e isenta bicicleta',()=>{
  const state=fresh();state.ownedVehicles.push('motorcycle');state.vehicle='motorcycle';state.riding=true;state.x=3;state.z=30;state.speed=9;
  tick(state,{forward:1},.5);
  assert.equal(state.fines,30);
  assert.equal(state.violations,1);
  assert.equal(restore(state).fines,30);
  const bicycle=fresh();bicycle.riding=true;bicycle.x=3;bicycle.z=30;bicycle.speed=9;
  tick(bicycle,{forward:1},.5);
  assert.equal(bicycle.fines,0);
});

test('veículos e pedestres compartilham posições com a simulação',()=>{
  const state=fresh();state.x=3;state.z=0;
  const vehicle=trafficAt(state.seed,state.x,state.z,0).cars.find(car=>Math.abs(car.x-state.x)<1);
  assert.ok(vehicle);
  state.z=vehicle.z;
  tick(state,{},.03);
  assert.ok(state.collisionCooldown>0);
});

test('carros esperam o vermelho e avançam quando abre o sinal',()=>{
  const at=time=>trafficAt('primavera',3,0,time).cars.find(car=>car.id==='v:0:-1');
  assert.equal(signalAt(0,0,18).verticalGreen,false);
  assert.equal(at(18).z,-5);
  assert.equal(at(22).z,-5);
  assert.ok(at(26).z>0);
});
