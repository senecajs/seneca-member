![Seneca](http://senecajs.org/files/assets/seneca-logo.png)

> A [Seneca.js][] plugin for generic membership relations between entities.

# seneca-member
[![npm version][npm-badge]][npm-url]
[![build][build-badge]][build-url]
[![Gitter][gitter-badge]][gitter-url]


NOTE: requires underlying entity store to support "value array" queries.


## Install

```sh
npm install seneca@^4 @seneca/entity seneca-member
```

Version 2 needs Seneca 4 and Node.js 24 or later. It stores the
memberships with the
[@seneca/entity](https://www.npmjs.com/package/@seneca/entity) plugin
(version 29 or later), as `sys/member` entities. With Seneca 3, use
`seneca-member@1`.


## Quick Example

```js
const Seneca = require('seneca')

Seneca()
  .use('@seneca/entity')
  .use('seneca-member')
  .act(
    {
      role: 'member',
      add: 'member',
      parent: 'p001',
      child: 'c001',
      kind: 'group',
      code: 'admin',
      tags: ['foo', 'bar']
    },
    function (err, out) {
      if (err) return console.error(err)
      console.log(out)

      this.act('role:member,list:children,parent:p001', function (err, out) {
        if (err) return console.error(err)
        console.log(out.items) // [ 'c001' ]
      })
    }
  )
```


## Usage

* The parameters of each message are validated. A message with a missing
  or invalid parameter fails with the error code `act_invalid_msg`, and
  `err.details.props` lists the invalid parameters. The rules are listed
  under [Action Descriptions](#action-descriptions).
* The `kinds` option, or the `role:member,add:kinds` message, names the
  parent (`p`) and child (`c`) entities of each kind of membership. They
  are needed to list the entities themselves, with `as: 'parent'` or
  `as: 'child'`:

```js
seneca.use('seneca-member', {
  kinds: {
    group: { p: 'sys/group', c: 'sys/user' }
  }
})
```



<!--START:action-list-->


## Action Patterns

* [role:member,add:kinds](#-rolememberaddkinds-)
* [role:member,add:member](#-rolememberaddmember-)
* [role:member,get:kinds](#-rolemembergetkinds-)
* [role:member,is:member](#-rolememberismember-)
* [role:member,list:all](#-rolememberlistall-)
* [role:member,list:children](#-rolememberlistchildren-)
* [role:member,list:parents](#-rolememberlistparents-)
* [role:member,remove:member](#-rolememberremovemember-)
* [role:member,update:member](#-rolememberupdatemember-)


<!--END:action-list-->

<!--START:action-desc-->


## Action Descriptions

### &laquo; `role:member,add:kinds` &raquo;

Add parent and child entity types.



#### Parameters


* __kinds__ : _object_ (optional)


----------
### &laquo; `role:member,add:member` &raquo;

Add child (id) to parent (id) under relationship `kind` (idempotent).



#### Parameters


* __parent__ : _string_ : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)
* __children__ : _array_ (optional) : Child entity identifiers (optional).


----------
### &laquo; `role:member,get:kinds` &raquo;

No description provided.



----------
### &laquo; `role:member,is:member` &raquo;

No description provided.



#### Parameters


* __parent__ : _string_ : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_ (optional)
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)


----------
### &laquo; `role:member,list:all` &raquo;

No description provided.



----------
### &laquo; `role:member,list:children` &raquo;

No description provided.



#### Parameters


* __parent__ : _string_ (optional) : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_ (optional)
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)


----------
### &laquo; `role:member,list:parents` &raquo;

No description provided.



#### Parameters


* __parent__ : _string_ (optional) : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_ (optional)
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)


----------
### &laquo; `role:member,remove:member` &raquo;

No description provided.



#### Parameters


* __parent__ : _string_ (optional) : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_ (optional)
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)
* __id__ : _string_ (optional)


----------
### &laquo; `role:member,update:member` &raquo;

No description provided.



#### Parameters


* __parent__ : _string_ (optional) : Parent entity identifier.
* __child__ : _string_ (optional) : Child entity identifier.
* __kind__ : _string_ (optional)
* __code__ : _string_ (optional)
* __tags__ : _array_ (optional)
* __id__ : _string_


----------


<!--END:action-desc-->



## License

Copyright (c) 2019-2026, Richard Rodger and other contributors.
Licensed under [MIT][].

[MIT]: ./LICENSE
[Seneca.js]: https://www.npmjs.com/package/seneca
[npm-badge]: https://img.shields.io/npm/v/seneca-member.svg
[npm-url]: https://npmjs.com/package/seneca-member
[build-badge]: https://github.com/senecajs/seneca-member/actions/workflows/build.yml/badge.svg
[build-url]: https://github.com/senecajs/seneca-member/actions/workflows/build.yml
[gitter-badge]: https://badges.gitter.im/Join%20Chat.svg
[gitter-url]: https://gitter.im/senecajs/seneca
[Senecajs org]: https://github.com/senecajs/
