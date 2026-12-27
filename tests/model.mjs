import {sample,estimate,validate,make} from '../web/model.js'
import {toPascal,fromPascal} from '../web/pascal.js'
import assert from 'node:assert/strict'
const p=sample(),w=p.items.find(o=>o.k==='wall')
let row=estimate(p).find(r=>r.o===w)
assert.ok(Math.abs(row.net-17.98)<1e-8)
assert.equal(row.qty,19.42)
assert.equal(row.cost,18449)
assert.equal(estimate(p).find(r=>r.o.k==='yard').net,3.4*3.7)
assert.equal(estimate(p).find(r=>r.o.k==='trim').net,8.18)
assert.equal(estimate(p).find(r=>r.o.k==='roof').net,8.7*Math.hypot(6.7,3.6))
const clone=fromPascal(toPascal(p))
assert.equal(clone.items.length,p.items.length)
const total=x=>estimate(x).reduce((a,r)=>a+r.cost,0)
assert.equal(total(clone),total(p))
p.items.push(make('door',0,0,0,{parent:w.id}))
assert.throws(()=>validate(p),/пересекаются/)
p.items.at(-1).x=6
assert.throws(()=>validate(p),/пределы/)
assert.throws(()=>validate({format:'DJALKA-1'}))
console.log('PASS model, quantities, round trip and invalid files')
