import assert from 'node:assert/strict'
import { relations, friendsInHall, schoolDirectory } from './school.js'
const list = [
  { id: 'ab', user_id: 'a', friend_id: 'b', status: 'accepted' },
  { id: 'ca', user_id: 'c', friend_id: 'a', status: 'accepted' },
  { id: 'da', user_id: 'd', friend_id: 'a', status: 'pending' },
  { id: 'ae', user_id: 'a', friend_id: 'e', status: 'pending' },
  { id: 'ba', user_id: 'b', friend_id: 'a', status: 'pending' },
  { id: 'ef', user_id: 'e', friend_id: 'f', status: 'accepted' },
]
const profiles = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({
  id,
  username: 'Ученик ' + id,
  elo_rating: 1200,
}))
const school = relations('a', list, profiles)
assert.equal(school.length, 4)
assert.equal(school.find((x) => x.uid === 'd').status, 'incoming')
assert.equal(school.find((x) => x.uid === 'e').status, 'outgoing')
assert.equal(friendsInHall(school, []).length, 2)
assert.equal(friendsInHall(school, [], '  УЧЕНИК B ')[0].uid, 'b')
const people = [
  { uid: 'c', id: 21, online: true },
  { uid: 'b', id: 2, online: false },
  { uid: 'e', id: 4, online: true },
]
assert.deepEqual(
  friendsInHall(school, people).map((x) => x.player?.id),
  [21, undefined],
)
assert.equal(friendsInHall(school, [{ uid: 'b', id: 514, online: true }])[0].player.id, 514)
assert.equal(relations('a', list, []).find((f) => f.uid === 'c').name, 'Игрок школы')
const tables = {
  friendships: structuredClone(list),
  messages: [],
  profiles,
  game_invites: [
    {
      guest_id: 'a',
      status: 'waiting',
      host_id: 'b',
      invite_code: 'ABCD23',
      created_at: new Date().toISOString(),
    },
  ],
}
let fail = false
const db = {
  from(table) {
    let op = 'read',
      values,
      filters = []
    const query = {
      select() {
        return query
      },
      or() {
        return query
      },
      limit() {
        return query
      },
      order() {
        return query
      },
      eq(k, v) {
        filters.push((x) => x[k] === v)
        return query
      },
      in(k, vs) {
        filters.push((x) => vs.includes(x[k]))
        return query
      },
      insert(v) {
        op = 'insert'
        values = v
        return query
      },
      delete() {
        op = 'delete'
        return query
      },
      update(v) {
        op = 'update'
        values = v
        return query
      },
      then(resolve) {
        if (fail) return resolve({ error: Error('offline') })
        const data = tables[table].filter((x) => filters.every((f) => f(x)))
        if (op === 'insert') tables[table].push({ id: String(tables[table].length), ...values })
        if (op === 'delete') tables[table] = tables[table].filter((x) => !data.includes(x))
        if (op === 'update') for (const x of data) Object.assign(x, values)
        resolve({ data, error: null })
      },
    }
    return query
  },
}
const dir = schoolDirectory(db, 'a')
await dir.refresh()
assert.equal(dir.invites[0].invite_code, 'ABCD23')
assert.equal(await dir.change('e', 'accept'), false)
assert.equal(await dir.change('d', 'accept'), true)
assert.equal(dir.get('d').status, 'friend')
assert.equal(await dir.change('d', 'request'), false)
assert.equal(await dir.change('a', 'request'), false)
assert.equal(await dir.change('f', 'request'), true)
assert.equal(dir.get('f').status, 'outgoing')
await assert.rejects(() => dir.write('f', 'не друг'))
await dir.write('b', 'Привет')
assert.deepEqual(tables.messages[0], { id: '0', sender_id: 'a', receiver_id: 'b', text: 'Привет' })
const other = schoolDirectory(db, 'f')
await other.refresh()
assert.equal(other.get('a').status, 'incoming')
assert.equal(await other.change('a', 'decline'), true)
await dir.refresh(true)
assert(!dir.get('f'))
fail = true
await dir.refresh(true)
assert.equal(dir.error, true)
assert.equal(dir.get('b').status, 'friend')
fail = false
await dir.refresh(true)
assert.equal(dir.error, false)
console.log(
  'PASS school friendships, offline contacts, room rejoin, search, request direction, chat, recovery',
)
