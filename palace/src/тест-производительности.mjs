import assert from 'node:assert/strict'
import * as T from 'three'
import {оптимизироватьПакеты,пакетыИгроков,периодКадра} from './производительность.js'
import {step} from './server.js'
import {шагОтправки, Сглаживание} from './плавност.js'
const scene = new T.Scene(), geo = new T.BoxGeometry(1,1,1), mat = new T.MeshBasicMaterial()
const batch = new T.InstancedMesh(geo,mat,10), m = new T.Matrix4()
for(let i=0;i<10;i++)batch.setMatrixAt(i,m.makeTranslation(i===0?0:100+i,0,-10))
scene.add(batch)
const camera = new T.PerspectiveCamera(60,1,.05,150)
const cull = оптимизироватьПакеты([batch])
cull(camera,false)
assert.equal(batch.count,1)
cull(camera,true)
assert.equal(batch.count,10)
batch.getMatrixAt(9,m)
assert.equal(m.elements[12],109)
const avatars = пакетыИгроков(scene)
const items = [0,1,2].map(i=>{const body=new T.Group();body.position.x=i;body.add(new T.Mesh(geo,mat));scene.add(body);return {body,части:avatars.добавить(body)}})
avatars.кадр(items)
const combined = scene.children.find(o=>o.isInstancedMesh && o!==batch)
assert.equal(combined.count,3)
assert.equal(items[0].части[0].layers.mask,4)
combined.getMatrixAt(2,m);assert.equal(m.elements[12],2)
items[1].body.visible=false;avatars.кадр(items);assert.equal(combined.count,2)
avatars.кадр([]);assert.equal(combined.visible,false)
assert.equal(периодКадра(true),1000/30)
assert.equal(периодКадра(false),1000/60)
let room={}, now=1000
for(let i=0;i<100;i++){const result=step({room,name:'test'+i,elo:1000,blocks:[]},'id'+i,{op:'join'},now++,100);room=result.nextroom}
assert.equal(room.users.length,100)
assert.throws(()=>step({room,name:'extra',elo:1000,blocks:[]},'extra',{op:'join'},now++,100),/Зал заполнен/)
const smooth=new Сглаживание()
for(let i=0;i<8;i++)smooth.принят('x',{x:i*2,y:0,z:0,face:0},i*шагОтправки(100),i*шагОтправки(100))
assert.ok(smooth.взят('x',7*шагОтправки(100)).ход>0)
console.log('PASS instance frustum, reflection restore, avatar batching/picking, frame cadence, 100 configured slots and motion interpolation')
