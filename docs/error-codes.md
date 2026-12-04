# SKJS Error Codes

Canonical registry of every `SKJSCode(NNNN)` diagnostic code defined in SKJS.

> TypeScript codes (`TSCode(...)`) and ESLint/typescript-eslint rule names (`ESLintCode(...)`) are defined upstream and are not listed here. See [docs/writing-code.md](writing-code.md#error-messages) for error-code selection priority.

## Ordering & Allocation Rules

- **Ranges**:
  - **`1000–1999`**: Syntax, lexing, parsing, and module-syntax diagnostics
  - **`2000–2999`**: Semantic, type-checking, soundness, and lint diagnostics
  - **`5000–5999`**: Configuration and compiler-option diagnostics (reserved)
  - **`9000–9999`**: Unsupported TypeScript features (`9000–9050`) and internal errors (`9999`)
- **Natural ascending order**: Within each range, rows are sorted strictly by ascending integer value (`SKJS1001 < SKJS1002 < ...`).
- **Always append at `max + 1` (never backfill gaps)**: When adding a new `SKJSCode`, allocate `max + 1` in the appropriate range and append a new row at the bottom of that range's table in the same commit/PR. Do **not** reuse historical gaps: appending at the bottom ensures two concurrent PRs that claim the same number produce a visible git merge conflict in this file instead of silently duplicating a code across different `src/*.sk` files.
- **On rebase conflict**: If rebasing onto `main` conflicts in this file, keep `main`'s entry and renumber the PR's new code to the new `max + 1` across `src/`, comments, tests, `skjs-rules.md`, this file, and the commit message.

## `1xxx` — Syntax & Parsing

| Code | Source | Description |
| --- | --- | --- |
| `SKJS1001` | `src/Error.sk` | Unknown operator |
| `SKJS1002` | `src/Error.sk` | Unexpected modifier on an object literal method |
| `SKJS1003` | `src/Error.sk` | Expected a getter or setter definition |
| `SKJS1004` | `src/Error.sk` | A parameter list was expected |
| `SKJS1007` | `src/Error.sk` | Function expressions are not supported; use an arrow function |
| `SKJS1008` | `src/Error.sk` | Invalid numeric literal |
| `SKJS1009` | `src/TypeCheckClass.sk` | A method name must be a plain identifier |
| `SKJS1010` | `src/TypeCheckDef.sk` | Top-level `const` declarations cannot use destructuring |
| `SKJS1011` | `src/FileDefs.sk` | Relative imports require a `.js`, `.mjs`, or `.cjs` extension (unless `moduleResolution: "bundler"`) |

## `2xxx` — Semantic & Type Checking

| Code | Source | Description |
| --- | --- | --- |
| `SKJS2002` | `src/TypeCheckUtils.sk` | Expression expected to be of type `void` (or ignorable) |
| `SKJS2003` | `src/TypeCheckExpr.sk` | Unsound `as` cast: source type is not assignable to target type |
| `SKJS2010` | `src/TypeCheckStmt.sk` | `switch` statement must have at least one case |
| `SKJS2011` | `src/TypeCheckStmt.sk` | `switch` has a single branch; use an `if` statement instead |
| `SKJS2014` | `src/TypeCheckStmt.sk` | Unreachable `switch` case (already handled earlier or not in switched type) |
| `SKJS2016` | `src/TypeCheckStmt.sk` | Loop variable declaration must declare exactly one binding |
| `SKJS2017` | `src/TypeCheckStmt.sk` | Loop variable must be a simple `let` or `const` binding |
| `SKJS2018` | `src/TypeCheckStmt.sk` | `catch` clause variable may not have a type annotation |
| `SKJS2019` | `src/TEnv.sk`, `src/TypeCheckClass.sk` | Static field must be marked `readonly` |
| `SKJS2020` | `src/TEnv.sk`, `src/TypeCheckClass.sk` | Static field cannot be optional |
| `SKJS2021` | `src/TypeCheckDef.sk` | Optional type parameters are not supported for classes and functions |
| `SKJS2022` | `src/TEnv.sk` | A class name was expected here |
| `SKJS2024` | `src/TEnv.sk` | Unsupported field name syntax |
| `SKJS2025` | `src/TEnv.sk` | A `new` type annotation must take a function type |
| `SKJS2026` | `src/TEnv.sk`, `src/TypeCheckFun.sk` | `this` parameter cannot be a rest parameter |
| `SKJS2027` | `src/TEnv.sk`, `src/TypeCheckFun.sk` | `this` parameter cannot be optional |
| `SKJS2028` | `src/TEnv.sk` | `this` is not allowed in this binding position |
| `SKJS2029` | `src/TEnv.sk` | `unique symbol` type is only allowed on top-level `const`, `static readonly`, or imported `const` |
| `SKJS2030` | `src/TypeCheckDef.sk`, `src/TypeCheckExpr.sk` | Binding must have either a type annotation or an initializer |
| `SKJS2031` | `src/TypeCheckFun.sk` | `this` parameter cannot have a default value |
| `SKJS2035` | `src/TypeCheckExpr.sk` | Cannot use object destructuring on this type |
| `SKJS2036` | `src/TypeCheckExpr.sk` | Incompatible tuple size in destructuring |
| `SKJS2037` | `src/TypeCheckExpr.sk` | Unreachable default: element is always `undefined` |
| `SKJS2038` | `src/TypeCheckExpr.sk` | Only an object type can be spread here |
| `SKJS2039` | `src/TypeCheckExpr.sk` | Unary operator cannot be applied to this type |
| `SKJS2040` | `src/TypeCheckExpr.sk` | Comparison is always true/false (fresh object or non-overlapping operand types) |
| `SKJS2041` | `src/TypeCheckUtils.sk` | Operand is not of type `number` / numeric (`number` or `bigint`) |
| `SKJS2043` | `src/TypeCheckExpr.sk` | `async` is not allowed in this position |
| `SKJS2044` | `src/TypeCheckExpr.sk` | Unnecessary `as const` |
| `SKJS2045` | `src/TVariadicTyping.sk`, `src/TypeCheckExpr.sk` | Spread argument (`...`) must be of an array or iterable type |
| `SKJS2047` | `src/TVariadicTyping.sk` | Call includes an unknown-length spread argument |
| `SKJS2048` | `src/TVariadicTyping.sk` | Rest parameter constraint must use `ReadonlyArray` / `readonly T[]` |
| `SKJS2049` | `src/TypeCheckExpr.sk` | `in` check can never succeed for these operand types |
| `SKJS2051` | `src/TType.sk` | Invalid internal brand field value (`__SKJS_isArray` / `__SKJS_isFunction`) |
| `SKJS2052` | `src/TEnv.sk` | `typeof` operand must be an identifier or property access |
| `SKJS2054` | `src/TEnv.sk` | `-readonly` modifier can only appear in a mapped type |
| `SKJS2055` | `src/TypeCheckStmt.sk` | `switch` case expression must be a plain value (cannot throw/return/break) |
| `SKJS2056` | `src/TypeCheckStmt.sk` | `for`-loop variable initializer must be a plain value |
| `SKJS2057` | `src/TypeCheckDef.sk` | `unique symbol` type requires a `Symbol()` call as its initializer |
| `SKJS2058` | `src/TypeCheckExpr.sk` | Unsafe access to property whose declaration is unknown (could be private) |
| `SKJS2059` | `src/TypeCheckExpr.sk` | `__SKJS_show` / `__SKJS_show_expanded` assertion failure or invalid argument |
| `SKJS2060` | `src/TypeCheckExpr.sk` | Constant expression could have been simplified |
| `SKJS2061` | `src/TypeCheckUtils.sk` | Type annotations in parentheses are not valid in an expression; use `as` |
| `SKJS2062` | `src/TypeCheckDef.sk` | Top-level constant must have a primitive type, not an object |
| `SKJS2063` | `src/TypeCheckExpr.sk` | Unreachable default because element/field cannot be `undefined` |
| `SKJS2065` | `src/TypeCheckExpr.sk` | Cannot add a field to a local object after it has been used |
| `SKJS2067` | `src/TypeCheckFun.sk` | Modifier is not allowed on a function parameter |
| `SKJS2069` | `src/TypeCheckExpr.sk` | Cannot add a field to an object inside a loop |
| `SKJS2070` | `src/TypeCheckExpr.sk` | Relational comparison operand type error or mismatched operand kinds |
| `SKJS2071` | `src/TypeCheckExpr.sk` | `super` cannot be called with type arguments |
| `SKJS2072` | `src/TypeCheckExpr.sk` | Cannot spread an object with non-public members |
| `SKJS2073` | `src/TypeCheckExpr.sk` | Only `const` members are supported in this position |
| `SKJS2074` | `src/TypeCheckExpr.sk` | Comparison is always true/false because operands always hold the same single value |
| `SKJS2075` | `src/TypeCheckExpr.sk` | Shape method can only be called on the object it was accessed on |
| `SKJS2076` | `src/TypeCheckExpr.sk` | `this` is not available in this context |
| `SKJS2080` | `src/JSNumericString.sk` | Number literal overflows to `Infinity` / `-Infinity` |
| `SKJS2081` | `src/JSNumericString.sk` | Number literal underflows to `0` |
| `SKJS2082` | `src/JSNumericString.sk` | Number literal is rounded by IEEE-754 double precision |
| `SKJS2083` | `src/TEnv.sk`, `src/TypeCheckFun.sk` | Overload signature shadowed by an earlier overload; also used for assertion body not establishing asserted predicate (historical collision) |
| `SKJS2084` | `src/TypeCheckFun.sk` | Asserted parameter cannot have a default value |
| `SKJS2085` | `src/TypeCheckFun.sk` | Bodied type predicate verification failure |
| `SKJS2086` | `src/TypeCheckFun.sk` | Type predicate parameter cannot have a default initializer |
| `SKJS2087` | `src/TypeCheckScope.sk` | Cannot reassign asserted parameter |
| `SKJS2088` | `src/TypeCheckScope.sk` | Cannot reassign type predicate parameter |
| `SKJS2090` | `src/TEnv.sk` | Applying `keyof` to `unknown` always yields `never` |
| `SKJS2091` | `src/TEnv.sk` | Cannot infer a concrete type for an unannotated binding in `typeof` |
| `SKJS2092` | `src/FileDefs.sk` | Identifier starting with `SKJS_` or `__SKJS_` is reserved for SKJS internals and cannot be used outside `@types/skjs` |

## `5xxx` — Options & Configuration

Reserved for SKJS-specific configuration/option diagnostics (none allocated yet).

## `9xxx` — Unsupported Features & Internal Errors

| Code | Source | Description |
| --- | --- | --- |
| `SKJS9002` | `src/TypeCheckFun.sk` | Unsupported method modifier |
| `SKJS9003` | `src/FileDefs.sk` | Qualified name access is not yet supported |
| `SKJS9004` | `src/FileDefs.sk` | Export form is not yet supported |
| `SKJS9005` | `src/FileDefs.sk` | Exporting a destructuring binding is not yet supported |
| `SKJS9006` | `src/FileDefs.sk` | `declare global` blocks are not yet supported |
| `SKJS9007` | `src/FileDefs.sk` | Namespace (`module`) declarations are not yet supported |
| `SKJS9008` | `src/TEnv.sk`, `src/TypeCheckClass.sk` | Unsupported field modifier |
| `SKJS9009` | `src/TypeCheckExpr.sk` | Object union branch count over-approximated to open object |
| `SKJS9010` | `src/TypeCheckExpr.sk` | Regular expression literals are not yet supported |
| `SKJS9011` | `src/TypeCheckExpr.sk` | Spread elements are not yet supported in this position |
| `SKJS9014` | `src/TEnv.sk` | `abstract` type modifier is not yet supported |
| `SKJS9016` | `src/TEnv.sk` | Empty array/tuple type literals are not yet supported |
| `SKJS9017` | `src/TEnv.sk` | `infer` keyword is not yet supported |
| `SKJS9018` | `src/TEnv.sk` | Template literal type has non-finite interpolation |
| `SKJS9019` | `src/TEnv.sk` | `import(...)` type syntax is not yet supported |
| `SKJS9020` | `src/TEnv.sk` | Conditional types (`T extends U ? X : Y`) are not yet supported (in abstract form) |
| `SKJS9022` | `src/TEnv.sk` | Named tuple elements are not yet supported |
| `SKJS9023` | `src/TEnv.sk` | Optional tuple elements are not yet supported |
| `SKJS9024` | `src/TEnv.sk` | Tuple rest/spread elements are not yet supported |
| `SKJS9026` | `src/Error.sk` | Computed method names are not yet supported |
| `SKJS9029` | `src/TEnv.sk` | Mapped type (or `as` clause) produces an abstract key type |
| `SKJS9030` | `src/TEnv.sk` | Unsupported mapped type key shape |
| `SKJS9031` | `src/TEnv.sk` | Type predicate subject must be a parameter of the enclosing function or `this` |
| `SKJS9032` | `src/TEnv.sk` | Type predicate (`x is T`) is only supported as top-level return type of a declared function/method |
| `SKJS9033` | `src/Error.sk`, `src/TEnv.sk` | Unpaired surrogate escape sequences are not supported; also used for `Closed<T>` requiring a statically known object type (historical collision) |
| `SKJS9034` | `src/TEnv.sk`, `src/TypeCheckExpr.sk` | `keyof` / indexed access on an abstract type is not yet supported |
| `SKJS9035` | `src/TEnv.sk` | Get and set accessors are not supported; use an ordinary method or data field |
| `SKJS9036` | `src/TVariadicTyping.sk` | Fixed rest-parameter shape could not be established without changing inference |
| `SKJS9037` | `src/TTypeMaterialization.sk` | Type projection or expansion could not be established without changing inference |
| `SKJS9038` | `src/TTypeObservation.sk` | Selected array-literal representation must be an array or tuple of matching length |
| `SKJS9039` | `src/TypeCheckClass.sk` | Definite assignment assertion (`!`) on a class field is not supported |
| `SKJS9050` | `src/TypeCheckEnv.sk`, `src/TypingError.sk` | Generic unsupported feature (`notSupported` helper) |
| `SKJS9999` | `src/FileDefs.sk`, `src/TypeCheckExpr.sk`, `src/TypeCheckUtils.sk` | Internal checker error |
