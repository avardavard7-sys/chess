import * as T from 'three'

// The full geometry and material stay intact. Only instances outside the
// current camera frustum are omitted from the GPU submission.
export function оптимизироватьПакеты(объекты) {
  const пакеты = []
  const матрица = new T.Matrix4(), проекция = new T.Matrix4(), обзор = new T.Frustum()
  for (const o of объекты) {
    if (!o.isInstancedMesh || o.count < 8) continue
    o.geometry.computeBoundingSphere()
    o.updateMatrixWorld(true)
    const исход = [], сферы = []
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, матрица)
      исход.push(матрица.clone())
      const sphere = o.geometry.boundingSphere.clone().applyMatrix4(матрица).applyMatrix4(o.matrixWorld)
      sphere.radius += 0.25
      сферы.push(sphere)
    }
    // The original, unmodified overall bound remains valid for all subsets.
    o.computeBoundingSphere()
    пакеты.push({o, исход, сферы, прошлые: исход.map((_,i)=>i), полные: true})
  }
  return (камера, отражения) => {
    камера.updateMatrixWorld()
    обзор.setFromProjectionMatrix(проекция.multiplyMatrices(камера.projectionMatrix, камера.matrixWorldInverse))
    for (const p of пакеты) {
      if (!p.o.visible) continue
      if (отражения && p.полные) continue
      const индексы = []
      for (let i = 0; i < p.исход.length; i++)
        if (отражения || обзор.intersectsSphere(p.сферы[i])) индексы.push(i)
      if (индексы.length === p.прошлые.length && индексы.every((v,i)=>v===p.прошлые[i])) continue
      for (let i = 0; i < индексы.length; i++) p.o.setMatrixAt(i,p.исход[индексы[i]])
      p.o.count = индексы.length
      p.o.instanceMatrix.needsUpdate = true
      p.прошлые = индексы
      p.полные = индексы.length === p.исход.length
    }
  }
}

// Avoid redundant work on high refresh-rate mobile displays, including iOS.
// A 30 Hz target leaves headroom for network, animation and the compositor.
export function периодКадра(мобильный) { return 1000 / (мобильный ? 30 : 60) }

// Remote avatars share the same models. Submit repeated opaque mesh parts in
// one instanced draw, while leaving their original scene graph for animation
// and picking. Materials, UVs, positions and triangles remain identical.
export function пакетыИгроков(сцена) {
  const пакеты = new Map()
  function добавить(тело) {
    const части = []
    тело.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return
      o.layers.set(2)
      части.push(o)
    })
    return части
  }
  function кадр(игроки) {
    for (const p of пакеты.values()) p.матрицы.length = 0
    for (const item of игроки) {
      if (!item.body.visible) continue
      item.body.updateMatrixWorld(true)
      for (const o of item.части) {
        if (!o.visible) continue
        const key = o.geometry.uuid + '/' + o.material.uuid
        if (!пакеты.has(key)) пакеты.set(key,{geo:o.geometry,mat:o.material,матрицы:[],mesh:null,размер:0})
        пакеты.get(key).матрицы.push(o.matrixWorld)
      }
    }
    for (const p of пакеты.values()) {
      const n = p.матрицы.length
      if (n > p.размер) {
        if (p.mesh) { сцена.remove(p.mesh); p.mesh.dispose() }
        p.размер = Math.max(16, 2 ** Math.ceil(Math.log2(n)))
        p.mesh = new T.InstancedMesh(p.geo,p.mat,p.размер)
        p.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        p.mesh.frustumCulled = false
        сцена.add(p.mesh)
      }
      if (!p.mesh) continue
      p.mesh.visible = n > 0
      p.mesh.count = n
      if (!n) continue
      for (let i=0;i<n;i++) p.mesh.setMatrixAt(i,p.матрицы[i])
      p.mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { добавить, кадр }
}
