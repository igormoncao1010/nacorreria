import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {action, fresh, route, tick} from '../sim.js'

function simulate(seed, riding, shifts) {
  const state = fresh(seed, 'Simulação')
  if (riding) action(state,'ride')
  let seconds = 0
  // Cada turno representa oito horas do jogo (16 minutos reais).
  const limit = shifts * 16 * 60
  while (seconds < limit) {
    if (state.phase === 'idle') action(state,'accept')
    const points = route(state,state.target)
    for (const point of points.slice(1)) {
      let distance
      while ((distance = Math.hypot(point.x-state.x,point.z-state.z)) > 0.25 && seconds < limit) {
        state.angle = Math.atan2(point.x-state.x, point.z-state.z)
        const dt = Math.min(0.5, distance / (riding ? 8.8 : 2.6))
        const before = state.distance
        tick(state,{forward:1},dt)
        assert.ok(state.distance > before,'Rota travada')
        seconds += dt
      }
    }
    action(state,'interact')
    if (state.hunger < 45) action(state,'eat')
  }
  assert.ok(Math.abs(state.balance - (100 + state.earned-state.expenses)) < 0.001)
  return {perfil:riding?'Bicicleta':'A pé',turnos:shifts,entregas:state.completed,km:+(state.distance/1000).toFixed(1),receita:state.earned,despesas:state.expenses,saldo:state.balance}
}

const shifts = Number(process.argv[2] || 30)
assert.ok(Number.isInteger(shifts) && shifts > 0 && shifts <=365,'Use de 1 a 365 turnos.')
const start = performance.now()
console.table([simulate('aurora',false,shifts),simulate('aurora',true,shifts)])
console.log('Tempo de CPU e espera no processo:',Math.round(performance.now()-start),'ms. Simulação sem renderização.')
