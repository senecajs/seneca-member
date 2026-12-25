# Changes

## 2.0.0 2026-12-25

First entry of this change log. Earlier versions are on npm and in the git
history.

* Seneca 4: the peer dependency is `seneca` `^4.0.0`. Seneca 3 users stay
  on `seneca-member@1`.
* Node.js 24 or later (`engines.node` `>=24`, was `>=8`).
* `@seneca/entity` `^29.0.0` is a peer dependency. The plugin always needed
  an entity plugin, but did not declare it. Load `@seneca/entity` by its
  full name.
* Do not load `seneca-promisify` any more: Seneca 4 has promises built in.
* Breaking: messages are always validated, by Seneca 4 itself. In 1.x, the
  rules had an effect only if the application also loaded `seneca-joi` (and
  `seneca-doc`, with a file that was not in the npm package, for `add:kinds`,
  `add:member` and `update:member`). Now a message with an invalid parameter
  fails with `act_invalid_msg` without any other plugin. The rules are the
  same as before:
  * `parent`, `child`, `kind` and `code` are strings, and `tags` is an array
    of strings, in `add:member`, `is:member`, `remove:member`,
    `update:member`, `list:children` and `list:parents`. They are optional,
    except as listed here. Numeric identifiers are therefore refused, and so
    are `null` and the empty string.
  * `add:member` needs `parent` and `kind`. `children` is an optional array
    of strings.
  * `update:member` needs `id`, a string.
  * `add:kinds`: `kinds` is an optional object, and each kind in it is an
    object with the strings `p` and `c` and nothing else.
  * Other parameters are allowed, and are not checked.

  To turn message validation off in an application, use the Seneca option
  `valid: { message: false }`.
* Breaking: `is:member` needs `parent`, and `remove:member` checks its
  parameters (`id` is an optional string). These two rules were written for
  1.x, but under names that matched no action, so they never had an effect.
* The text of a validation error is that of Seneca 4. Test `err.code`
  (`act_invalid_msg`), and read `err.details.props` for the parameters that
  were refused.
* The dependency `@hapi/joi` is removed, and `seneca-joi` and `seneca-doc`
  are not needed for validation.
* Fix: `remove:member` returns the members that it removed in `items`. For a
  removal by `child` and `kind`, each item was the whole list of the members
  that were found.
* The package now ships `member-doc.js`, which gives the message
  descriptions to `@seneca/doc`.
* README: install and quick example for Seneca 4. The old quick example used
  a message, `cmd:add`, that does not exist.
* Tests run on the Node.js test runner (`node:test`) with
  `node:assert/strict`. `@hapi/lab` and `@hapi/code` are removed. The 12
  tests are the same, 3 new ones check every validation rule, the removed
  items and the message descriptions, and `npm test` still fails below 80%
  line coverage. The repository has an `.nvmrc` that selects Node.js 24.
* `repository`, `bugs` and `homepage` point to `senecajs/seneca-member`, and
  `publishConfig` sets public access. `package-lock.json`, the Travis CI
  file, the `coveralls` script and the committed coverage report are removed.
