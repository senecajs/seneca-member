/* Copyright (c) 2018-2026 voxgig and other contributors, MIT License */
'use strict'

const { test } = require('node:test')
const Assert = require('node:assert/strict')

const PluginValidator = require('seneca-plugin-validator')
const Seneca = require('seneca')
const Plugin = require('..')

test('plugin', PluginValidator(Plugin, module))

test('happy', (t, fin) => {
  happy(make_instance({ fin }), fin)
})

test('happy-doc', (t, fin) => {
  happy(make_instance({ fin, doc: true }), fin)
})

function happy(si, fin) {
  si.gate()
    .act(
      'role:member,add:member',
      {
        parent: 'p0',
        child: 'c0',
        kind: 'group',
        code: 'admin',
        tags: ['foo', 'bar'],
      },
      function (err, out) {
        Assert.equal(err, null)
        assert_member(out, {
          p: 'p0',
          c: 'c0',
          k: 'group',
          d: 'admin',
          t: ['foo', 'bar'],
        })
      }
    )
    .act(
      'role:member,is:member',
      { parent: 'p0', child: 'c0', kind: 'group' },
      function (err, out) {
        Assert.equal(err, null)
        Assert.ok(out.member)
        fin()
      }
    )
}

test('no-dups', async () => {
  var si = make_instance()
  var out = await si.post('role:member,add:member', {
    parent: 'p0',
    child: 'c0',
    kind: 'group',
    code: 'admin',
    tags: ['foo', 'bar'],
  })

  Assert.ok(out)
  assert_member(out, {
    p: 'p0',
    c: 'c0',
    k: 'group',
    d: 'admin',
    t: ['foo', 'bar'],
  })
  const id = out.id

  out = await si.post('role:member,add:member', {
    parent: 'p0',
    child: 'c0',
    kind: 'group',
    code: 'admin',
    tags: ['zed'],
  })

  Assert.ok(out)
  assert_member(out, { p: 'p0', c: 'c0', k: 'group', d: 'admin', t: ['zed'] })
  Assert.equal(out.id, id)
})

test('list-children', async () => {
  var si = await make_data0(make_instance())
  var out

  out = await si.post('role:member,list:children')
  Assert.deepEqual(out.items, ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6'])

  out = await si.post('role:member,list:children,parent:p0')
  Assert.deepEqual(out.items, ['c0', 'c1', 'c2', 'c3'])

  out = await si.post('role:member,list:children,parent:p3')
  Assert.deepEqual(out.items, ['c5', 'c6'])

  out = await si.post('role:member,list:children,parent:p0,kind:k0')
  Assert.deepEqual(out.items, ['c0', 'c1', 'c2'])

  out = await si.post('role:member,list:children,parent:p0,kind:k0,code:d0')
  Assert.deepEqual(out.items, ['c0', 'c1'])

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:d0,as:child-id'
  )
  Assert.deepEqual(out.items, ['c0', 'c1'])

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:d0,as:member-id'
  )
  Assert.deepEqual(out.items, ['m0', 'm1'])

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:d0,as:member'
  )
  Assert.deepEqual(
    out.items.map((x) => x.id),
    ['m0', 'm1']
  )

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:d0,as:child'
  )
  Assert.equal(out.items[0].toString(), '$-/-/bar;id=c0;{f2:100,f3:A}')
  Assert.equal(out.items[1].toString(), '$-/-/bar;id=c1;{f2:101,f3:B}')

  // just get child ids
  out = await si.post('role:member,list:children,parent:p0,kind:k0,code:d0')
  //console.log(out)
  Assert.deepEqual(out, { items: ['c0', 'c1'] })

  await Assert.rejects(
    si.post(
      'role:member,list:children,parent:p0,kind:k0,code:d0,as:not-a-valid-thing'
    ),
    { code: 'invalid_as' }
  )

  out = await si.post(
    'role:member,is:member,parent:p0,child:c0,as:child,fields:["f2"]'
  )
  Assert.deepEqual(out.q, { p: 'p0', c: ['c0'] })
  Assert.equal(
    out.member.toString(),
    '$-/sys/member;id=m0;{p:p0,c:c0,k:k0,d:d0,t:[t0],sv:0}'
  )
  Assert.equal(out.child.toString(), '$-/-/bar;id=c0;{f2:100}')

  // assume code is unique
  out = await si.post(
    'role:member,is:member,parent:p0,code:d0,as:child,fields:["f2"]'
  )
  Assert.deepEqual(out.q, { p: 'p0', d: 'd0' })
  Assert.equal(
    out.member.toString(),
    '$-/sys/member;id=m0;{p:p0,c:c0,k:k0,d:d0,t:[t0],sv:0}'
  )
  Assert.equal(out.child.toString(), '$-/-/bar;id=c0;{f2:100}')

  // child and code
  out = await si.post(
    'role:member,is:member,parent:p0,child:c0,code:d0,as:child,fields:["f2"]'
  )
  Assert.equal(
    out.member.toString(),
    '$-/sys/member;id=m0;{p:p0,c:c0,k:k0,d:d0,t:[t0],sv:0}'
  )

  // nothing can match this
  out = await si.post('role:member,is:member,parent:p0,as:child,fields:["f2"]')
  Assert.deepEqual(out, {
    q: { p: 'p0' },
    member: undefined,
    child: undefined,
    members: [],
    children: [],
    membership: {},
  })

  out = await si.post(
    'role:member,is:member,parent:p3,children:["c4","c5","c6"]'
  )
  //console.log(out)
  //Assert.equal(out.map(x => !!x.member), [false, true, true])
  Assert.deepEqual(out.membership, { c5: true, c6: true })

  out = await si.post('role:member,list:children,parent:not-a-parent')
  Assert.deepEqual(out.items, [])

  out = await si.post('role:member,list:children,parent:p0,kind:not-a-kind')
  Assert.deepEqual(out.items, [])

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:not-a-code'
  )
  Assert.deepEqual(out.items, [])
})

test('list-parents', async () => {
  var si = await make_data0(make_instance())
  var out

  out = await si.post('role:member,list:parents')
  Assert.deepEqual(out.items, ['p0', 'p1', 'p2', 'p3'])

  out = await si.post('role:member,list:parents,child:c0')
  Assert.deepEqual(out.items, ['p0', 'p1'])

  out = await si.post('role:member,list:parents,child:c2')
  Assert.deepEqual(out.items, ['p0', 'p2'])

  out = await si.post('role:member,list:parents,child:c0,kind:k0')
  Assert.deepEqual(out.items, ['p0', 'p1'])

  out = await si.post('role:member,list:parents,child:c0,kind:k0,code:d0')
  Assert.deepEqual(out.items, ['p0', 'p1'])

  out = await si.post(
    'role:member,list:parents,child:c0,kind:k0,code:d0,as:parent-id'
  )
  Assert.deepEqual(out.items, ['p0', 'p1'])

  out = await si.post(
    'role:member,list:parents,child:c0,kind:k0,code:d0,as:member-id'
  )
  Assert.deepEqual(out.items, ['m0', 'm4'])

  out = await si.post(
    'role:member,list:parents,child:c0,kind:k0,code:d0,as:member'
  )
  Assert.deepEqual(
    out.items.map((x) => x.id),
    ['m0', 'm4']
  )

  out = await si.post(
    'role:member,list:parents,child:c0,kind:k0,code:d0,as:parent'
  )
  Assert.equal(out.items[0].toString(), '$-/-/foo;id=p0;{f0:0,f1:a}')
  Assert.equal(out.items[1].toString(), '$-/-/foo;id=p1;{f0:1,f1:b}')

  out = await si.post('role:member,list:all,kind:k0,code:d0')
  Assert.equal(out.items.length, 4)
  //console.log(out)
})

// TODO: mem-store needs to support fields$
// TODO: add to standard entity tests
test('fields', async () => {
  var si = await make_data0(make_instance())
  var out

  out = await si.post(
    'role:member,list:children,parent:p0,kind:k0,code:d0,as:child',
    { fields: ['f2'] }
  )
  Assert.equal(out.items[0].toString(), '$-/-/bar;id=c0;{f2:100}')
  Assert.equal(out.items[1].toString(), '$-/-/bar;id=c1;{f2:101}')

  out = await si.post(
    'role:member,list:parents,child:c0,kind:k0,code:d0,as:parent',
    { fields: ['f1'] }
  )
  Assert.equal(out.items[0].toString(), '$-/-/foo;id=p0;{f1:a}')
  Assert.equal(out.items[1].toString(), '$-/-/foo;id=p1;{f1:b}')
})

test('bad-update', async () => {
  const si = make_instance().quiet()

  await Assert.rejects(
    si.post('role:member,add:member', {
      id: 'm0',
      parent: 'p0',
      child: 'c0',
    }),
    { code: 'act_invalid_msg' }
  )
})

test('update', async () => {
  const si = make_instance()

  const m0 = await si.post('role:member,add:member', {
    id: 'm0',
    parent: 'p0',
    child: 'c0',
    kind: 'k0',
    code: 'd0',
    tags: ['t0'],
  })

  Assert.equal(m0.d, 'd0')
  Assert.deepEqual(m0.t, ['t0'])

  const m0x = await si.post('role:member,update:member', {
    id: m0.id,
    code: 'd0x',
    tags: ['t0x'],
  })

  Assert.equal(m0x.d, 'd0x')
  Assert.deepEqual(m0x.t, ['t0x'])
  Assert.equal(m0x.p, 'p0')
  Assert.equal(m0x.c, 'c0')
  Assert.equal(m0x.k, 'k0')

  const m0x2 = await si.post('role:member,update:member', {
    id: m0.id,
    parent: 'p1',
    child: 'c1',
    kind: 'k1',
  })

  Assert.equal(m0x2.d, 'd0x')
  Assert.deepEqual(m0x2.t, ['t0x'])
  Assert.equal(m0x2.p, 'p1')
  Assert.equal(m0x2.c, 'c1')
  Assert.equal(m0x2.k, 'k1')

  var rmlist = await si.post('role:member,remove:member', { id: m0.id })
  Assert.equal(rmlist.items[0].id, m0.id)

  rmlist = await si.post('role:member,remove:member', { id: m0.id })
  Assert.equal(rmlist.items.length, 0)

  const m0xr = await si.post('role:member,update:member', { id: m0.id })

  Assert.equal(m0xr, null)
})

test('remove', async () => {
  const si = make_instance()

  const m0 = await si.post('role:member,add:member', {
    id: 'm0',
    parent: 'p0',
    child: 'c0',
    kind: 'k0',
    code: 'd0',
    tags: ['a', 'b'],
  })
  Assert.deepEqual(m0.data$(), {
    entity$: { zone: undefined, base: 'sys', name: 'member' },
    p: 'p0',
    c: 'c0',
    k: 'k0',
    d: 'd0',
    t: ['a', 'b'],
    sv: 0,
    id: 'm0',
  })

  const m1 = await si.post('role:member,add:member', {
    id: 'm1',
    parent: 'p0',
    child: 'c1',
    kind: 'k0',
    code: 'd0',
  })
  Assert.deepEqual(m1.data$(), {
    entity$: { zone: undefined, base: 'sys', name: 'member' },
    p: 'p0',
    c: 'c1',
    k: 'k0',
    d: 'd0',
    sv: 0,
    id: 'm1',
  })

  var list = await si.post('role:member,list:children,parent:p0')
  Assert.deepEqual(list.items, ['c0', 'c1'])

  // noop
  await si.post('role:member,remove:member,child:c0')
  Assert.deepEqual(list.items, ['c0', 'c1'])

  // noop
  await si.post('role:member,remove:member,kind:k0')
  Assert.deepEqual(list.items, ['c0', 'c1'])

  await si.post('role:member,remove:member,child:c0,kind:k0')

  list = await si.post('role:member,list:children,parent:p0')
  Assert.deepEqual(list.items, ['c1'])

  // multiple parents, specific code

  await si.post('role:member,add:member', {
    id: 'm2a',
    parent: 'p1',
    child: 'c2',
    kind: 'k1',
    code: 'd1',
  })
  await si.post('role:member,add:member', {
    id: 'm2b',
    parent: 'p2',
    child: 'c2',
    kind: 'k1',
    code: 'd1',
  })
  await si.post('role:member,add:member', {
    id: 'm2c',
    parent: 'p3',
    child: 'c3',
    kind: 'k1',
    code: 'd1',
  })

  list = await si.post('role:member,list:parents,child:c2,kind:k1,code:d1')
  Assert.deepEqual(list.items, ['p1', 'p2'])

  await si.post('role:member,remove:member,child:c2,kind:k1,code:d1')

  list = await si.post('role:member,list:children,parent:p1')
  Assert.deepEqual(list.items, [])

  list = await si.post('role:member,list:children,parent:p2')
  Assert.deepEqual(list.items, [])

  // won't delete if not enough info

  list = await si.post('role:member,list:children,parent:p3')
  Assert.deepEqual(list.items, ['c3'])

  await si.post(
    'role:member,remove:member,parent:p3,child:not-c3,kind:k1,code:d1'
  )

  list = await si.post('role:member,list:children,parent:p3')
  Assert.deepEqual(list.items, ['c3'])

  await si.post('role:member,remove:member,parent:p3,kind:k1,code:d1')

  list = await si.post('role:member,list:children,parent:p3')
  Assert.deepEqual(list.items, ['c3'])
})

test('kinds', async () => {
  var si = await make_instance()
  var out

  out = await si.post('role:member,add:kinds', {
    kinds: { ak0: { p: 'p0', c: 'c0' }, ak1: { p: 'p0', c: 'c1' } },
  })
  Assert.ok(out)
  Assert.deepEqual(out, {
    kinds: {
      k0: { p: 'foo', c: 'bar' },
      k1: { p: 'foo', c: 'zed' },
      ak0: { p: 'p0', c: 'c0' },
      ak1: { p: 'p0', c: 'c1' },
    },
  })

  out = await si.post('role:member,get:kinds')
  Assert.ok(out)
  Assert.deepEqual(out, {
    kinds: {
      k0: { p: 'foo', c: 'bar' },
      k1: { p: 'foo', c: 'zed' },
      ak0: { p: 'p0', c: 'c0' },
      ak1: { p: 'p0', c: 'c1' },
    },
  })

  si.quiet()
  await Assert.rejects(
    si.post('role:member,add:kinds', {
      kinds: { k2: {} },
    }),
    (e) => {
      Assert.equal(e.code, 'act_invalid_msg')
      Assert.equal(e.details.pattern, 'add:kinds,role:member')
      Assert.deepEqual(invalid_paths(e), ['kinds.k2.p', 'kinds.k2.c'])
      return true
    }
  )
})

// Each message parameter rule. Seneca checks them without any other plugin.
test('rules', async () => {
  const si = await make_data0(make_instance())
  si.quiet()

  const field_rules = {
    parent: 'string',
    child: 'string',
    kind: 'string',
    code: 'string',
    tags: 'strings',
  }

  const kind_def = { p: 'foo', c: 'bar' }

  const specs = [
    {
      pattern: 'role:member,add:member',
      base: { parent: 'p9', child: 'c9', kind: 'k9' },
      required: ['parent', 'kind'],
      rules: { ...field_rules, children: 'strings' },
    },
    {
      pattern: 'role:member,is:member',
      base: { parent: 'p0' },
      required: ['parent'],
      rules: field_rules,
    },
    {
      pattern: 'role:member,remove:member',
      base: {},
      required: [],
      rules: { ...field_rules, id: 'string' },
    },
    {
      pattern: 'role:member,update:member',
      base: { id: 'not-an-id' },
      required: ['id'],
      rules: { ...field_rules, id: 'string' },
    },
    {
      pattern: 'role:member,list:children',
      base: {},
      required: [],
      rules: field_rules,
    },
    {
      pattern: 'role:member,list:parents',
      base: {},
      required: [],
      rules: field_rules,
    },
    {
      pattern: 'role:member,add:kinds',
      base: {},
      required: [],
      rules: { kinds: 'kinds' },
    },
  ]

  const good = {
    string: ['x9'],
    strings: [[], ['x9'], ['x9', 'y9']],
    kinds: [{}, { k9: kind_def }],
  }

  const bad = {
    string: [1, true, null, '', {}, []],
    strings: ['x9', null, {}, [1], [''], ['x9', null]],
    kinds: [
      'x9',
      null,
      { k9: null },
      { k9: 'x9' },
      { k9: { p: 'foo' } },
      { k9: { c: 'bar' } },
      { k9: { ...kind_def, p: 1 } },
      { k9: { ...kind_def, c: '' } },
      { k9: { ...kind_def, x: 1 } },
      { k8: kind_def, k9: {} },
    ],
  }

  async function valid(pattern, msg) {
    await si.post(pattern, msg)
  }

  async function invalid(pattern, msg, param) {
    const desc = pattern + ' ' + JSON.stringify(msg)
    await Assert.rejects(
      si.post(pattern, msg),
      (e) => {
        Assert.equal(e.code, 'act_invalid_msg', desc)
        for (const path of invalid_paths(e)) {
          Assert.equal(path.split('.')[0], param, desc)
        }
        return true
      },
      desc
    )
  }

  for (const { pattern, base, required, rules } of specs) {
    await valid(pattern, base)

    // An undefined parameter is the same as a missing one, and parameters
    // without a rule are allowed.
    for (const param of Object.keys(rules)) {
      if (!required.includes(param)) {
        await valid(pattern, { ...base, [param]: undefined })
      }
    }
    await valid(pattern, { ...base, other: { x: 1 } })

    for (const param of required) {
      const { [param]: _, ...msg } = base
      await invalid(pattern, msg, param)
      await invalid(pattern, { ...base, [param]: undefined }, param)
    }

    for (const [param, type] of Object.entries(rules)) {
      for (const value of good[type]) {
        await valid(pattern, { ...base, [param]: value })
      }
      for (const value of bad[type]) {
        await invalid(pattern, { ...base, [param]: value }, param)
      }
    }
  }

  // These messages have no rules.
  await valid('role:member,get:kinds', { parent: 1 })
  await valid('role:member,list:all', { tags: 1 })
})

test('remove-items', async () => {
  const si = await make_data0(make_instance())

  // Every removed member, for one child and for many.
  let out = await si.post('role:member,remove:member,child:c0,kind:k0')
  Assert.deepEqual(
    out.items.map((x) => x.id),
    ['m0', 'm4']
  )

  out = await si.post('role:member,remove:member,kind:k0', {
    children: ['c1', 'c4', 'not-a-child'],
  })
  Assert.deepEqual(
    out.map((x) => x.items.map((x) => x.id)),
    [['m1'], ['m5'], []]
  )

  out = await si.post('role:member,list:all,kind:k0')
  Assert.deepEqual(
    out.items.map((x) => x.id),
    ['m2']
  )
})

test('doc', async () => {
  const si = make_instance({ doc: true })
  await si.ready()

  // The function names in member-doc.js are those of the actions.
  Assert.equal(
    si.find('role:member,add:kinds').desc,
    'Add parent and child entity types.'
  )
  Assert.equal(
    si.find('role:member,add:member').desc,
    'Add child (id) to parent (id) under relationship `kind` (idempotent).'
  )
})

test('intern', async () => {
  Assert.ok(Plugin.intern)

  Assert.deepEqual(await Plugin.intern.load_items(null, null, []), [])

  Assert.equal(Plugin.intern.is_single_member({}), false)
  Assert.equal(Plugin.intern.is_single_member({ children: [] }), false)
  Assert.equal(Plugin.intern.is_single_member({ child: 1 }), true)
  Assert.equal(Plugin.intern.is_single_member({ code: 2 }), true)
  Assert.equal(Plugin.intern.is_single_member({ child: 1, code: 2 }), true)

  Assert.equal(Plugin.intern.is_single_remove({}), false)
  Assert.equal(Plugin.intern.is_single_remove({ children: [] }), false)
  Assert.equal(Plugin.intern.is_single_remove({ child: 1 }), true)
  Assert.equal(Plugin.intern.is_single_remove({ code: 2 }), true)
  Assert.equal(Plugin.intern.is_single_remove({ child: 1, code: 2 }), true)
  Assert.equal(Plugin.intern.is_single_remove({ id: 'id0' }), true)
})

async function make_data0(si) {
  const foo_ent = si.entity('foo')
  const bar_ent = si.entity('bar')
  const zed_ent = si.entity('zed')

  await foo_ent.make$().data$({ id$: 'p0', f0: 0, f1: 'a' }).save$()
  await foo_ent.make$().data$({ id$: 'p1', f0: 1, f1: 'b' }).save$()
  await foo_ent.make$().data$({ id$: 'p2', f0: 2, f1: 'c' }).save$()

  await bar_ent.make$().data$({ id$: 'c0', f2: 100, f3: 'A' }).save$()
  await bar_ent.make$().data$({ id$: 'c1', f2: 101, f3: 'B' }).save$()
  await bar_ent.make$().data$({ id$: 'c2', f2: 102, f3: 'C' }).save$()
  await bar_ent.make$().data$({ id$: 'c3', f2: 103, f3: 'D' }).save$()

  await zed_ent.make$().data$({ id$: 'c4', f4: 1000, f5: 'aa' }).save$()

  const m0 = await si.post('role:member,add:member', {
    id: 'm0',
    parent: 'p0',
    child: 'c0',
    kind: 'k0',
    code: 'd0',
    tags: ['t0'],
  })

  const m1 = await si.post('role:member,add:member', {
    id: 'm1',
    parent: 'p0',
    child: 'c1',
    kind: 'k0',
    code: 'd0',
    tags: ['t0', 't1'],
  })

  const m2 = await si.post('role:member,add:member', {
    id: 'm2',
    parent: 'p0',
    child: 'c2',
    kind: 'k0',
    code: 'd1',
    tags: ['t1', 't2'],
  })

  const m3 = await si.post('role:member,add:member', {
    id: 'm3',
    parent: 'p0',
    child: 'c3',
    kind: 'k1',
    code: 'd2',
    tags: ['t0'],
  })

  const m4 = await si.post('role:member,add:member', {
    id: 'm4',
    parent: 'p1',
    child: 'c0',
    kind: 'k0',
    code: 'd0',
    tags: ['t0'],
  })

  const m5 = await si.post('role:member,add:member', {
    id: 'm5',
    parent: 'p1',
    child: 'c4',
    kind: 'k0',
    code: 'd0',
    tags: ['t1'],
  })

  const m6 = await si.post('role:member,add:member', {
    id: 'm6',
    parent: 'p2',
    child: 'c2',
    kind: 'k2',
    code: 'd3',
    tags: ['t3'],
  })

  var ma0 = await si.post('role:member,add:member', {
    parent: 'p3',
    children: ['c5', 'c6'],
    kind: 'k3',
    code: 'd4',
    tags: ['t4', 't5'],
  })
  Assert.equal(ma0.length, 2)

  Assert.equal(
    await si.post('role:member,add:member', {
      parent: '~',
      kind: '~',
      code: '~',
    }),
    null
  )

  Assert.ok(m0)
  Assert.ok(m1)
  Assert.ok(m2)
  Assert.ok(m3)
  Assert.ok(m4)
  Assert.ok(m5)
  Assert.ok(m6)

  return si
}

// Checks the fields of a sys/member entity that are named in `fields`.
function assert_member(member, fields) {
  for (const name of Object.keys(fields)) {
    Assert.deepEqual(member[name], fields[name], name)
  }
}

// The parameters that validation rejected.
function invalid_paths(err) {
  return err.details.props.map((prop) => prop.path)
}

function make_instance(flags) {
  flags = flags || {}
  var si = Seneca().test(flags.fin)

  if (flags.doc) {
    si.use('@seneca/doc')
  }

  return si.use('@seneca/entity').use('..', {
    kinds: {
      k0: {
        p: 'foo',
        c: 'bar',
      },
      k1: {
        p: 'foo',
        c: 'zed',
      },
    },
  })
}
