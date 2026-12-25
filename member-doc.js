// NOTE: the message parameters are not described here. Seneca and @seneca/doc
// both read them from the rules in member.js.

module.exports = {
  messages: {
    add_kinds: {
      desc: 'Add parent and child entity types.',
    },

    add_member_multi: {
      desc: 'Add child (id) to parent (id) under relationship `kind` (idempotent).',
    },
  },
}
