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
  const state=fresh();
  const vehicle=trafficAt(state.seed,state.x,state.z,0).cars[0];
  assert.ok(vehicle);
  state.x=vehicle.x;state.z=vehicle.z;
  tick(state,{},.03);
  assert.ok(state.collisionCooldown>0);
});

test('carros percorrem as ruas curvas das cidades',()=>{
  const state=fresh('primavera'),first=trafficAt(state.seed,state.x,state.z,0).cars[0];
  assert.ok(first)
  const later=trafficAt(state.seed,state.x,state.z,8).cars.find(car=>car.id===first.id)
  assert.ok(later)
  assert.ok(Math.hypot(later.x-first.x,later.z-first.z)>5)
  assert.ok(Number.isFinite(later.angle))
});
