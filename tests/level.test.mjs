import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backToFront, center, dimensions, fits, ids, project, side, snap, unproject } from '../src/level.ts'

const piece = (id,x,y,turned=false) => ({ id, x, y, turned })

test('every tile center maps to the correct cell', () => {
  for (let x = 0; x < side; x++) for (let y = 0; y < side; y++) {
    assert.deepEqual(unproject(project(x+.5,y+.5)), { x:x+.5, y:y+.5 })
  }
})

test('all footprints can reach every valid position in both orientations', () => {
  for (const id of ids) for (const turned of [true,false]) {
    const {w,h} = dimensions({ id,turned })
    for (let x=0; x<=side-w; x++) for (let y=0; y<=side-h; y++) {
      const p = piece(id,x,y,turned)
      assert.ok(fits(p,[]))
      assert.deepEqual(snap(p,center(p)),p)
    }
  }
})

test('edge snap stays on floor, outside drops and fractional cells are rejected', () => {
  const couch = piece('sofa',0,0)
  assert.deepEqual(snap(couch,project(5.9,5.9)),piece('sofa',3,5))
  assert.equal(snap(couch,project(-1,1)),null)
  assert.equal(snap(couch,project(4,6.1)),null)
  assert.ok(!fits(piece('sofa',4,0),[]))
  assert.ok(!fits(piece('sofa',0,4,true),[]))
  assert.ok(!fits(piece('table',2.5,2),[]))
})

test('a move ignores its own starting cells but blocks other solids', () => {
  const couch = piece('sofa',1,0)
  assert.ok(fits(piece('sofa',2,0),[couch]))
  assert.ok(!fits(piece('shelf',2,0),[couch]))
  assert.ok(fits(piece('shelf',2,1),[couch]))
  assert.ok(!fits(piece('shelf',0,0,true),[couch]))
})

test('a rug can go under an object in either placement order', () => {
  const table = piece('table',2,2), rug = piece('rug',2,2)
  assert.ok(fits(table,[rug]))
  assert.ok(fits(rug,[table]))
  assert.deepEqual(backToFront([table,rug]),[rug,table])
})

test('Little Loft is solvable with all eight pieces', () => {
  const solution = [
    piece('shelf',0,4), piece('plant',0,0), piece('chest',0,1,true),
    piece('sofa',2,0), piece('lamp',5,0), piece('chair',1,3,true),
    piece('rug',2,2), piece('table',2,2)
  ]
  assert.deepEqual(new Set(solution.map(p => p.id)),new Set(ids))
  solution.forEach((p,i) => assert.ok(fits(p,solution.slice(0,i))))
  const sorted = backToFront(solution).map(p=>p.id)
  assert.equal(sorted[0],'rug')
  assert.ok(sorted.indexOf('table') > sorted.indexOf('sofa'))
})
