# @stowage/adapter-fs

## 0.7.1

### Patch Changes

- @stowage/core@0.7.1

## 0.7.0

### Minor Changes

- f9c788d: `delete` takes one key with options, `delete(key, options)`, beside the variadic form. Without `onlyIf` it deletes the key as `delete(key)` does, under the caller's signal: a signal already aborted rejects with `AbortError` before any request, and an invalid key is the report's `InvalidKey` entry. An option key the form does not list is `InvalidOption`. `adapter-fs`, `adapter-s3`, `adapter-azure-blob` and `adapter-gcs` refuse an `onlyIf` object as `Unsupported` naming `deleteIfUnchanged`, and any string as `InvalidOption` naming `onlyIf`, each with `attempts: 0` and before anything is sent or removed. `adapter-s3` and `adapter-fs` never declare `deleteIfUnchanged`: R2 drops the precondition of a delete in silence, and a file system reports no `etag` (ADR 0071, ADR 0072).
- 713177a: `adapter-fs` declares `writeIfAbsent`. `put` and `copy` with `onlyIf: "absent"` fill their temporary file as every write does, then link it to the key's path with `link(2)`, which refuses a name that holds anything, atomically against every other process. A `move` with `onlyIf: "absent"` links the source, or the file a symbolic link at the source resolves to, and then removes the source. A key that holds an object rejects with `PreconditionFailed` and keeps what it held; a directory or a link that resolves to no object below the root is `InvalidRequest`. On a file system without hard links, the `link` is `ProviderError` with `retryable: false`. `onlyIf: { etag }` stays `Unsupported` naming `writeIfUnchanged`, and writes without `onlyIf` keep ending in `rename` (ADR 0072).

### Patch Changes

- Updated dependencies [f9c788d]
- Updated dependencies [f9c788d]
- Updated dependencies [49c0158]
- Updated dependencies [ec7e2d8]
- Updated dependencies [2778693]
  - @stowage/core@0.7.0

## 0.6.0

### Minor Changes

- 966aa6c: `adapter-fs` refuses `cacheControl`, `contentDisposition` and `contentLanguage` as `Unsupported` naming `contentHeaders`, `""` included, with `attempts: 0` and before anything is written, where it refused them as unknown options before. It has nowhere to keep them and declares no `contentHeaders`; `stat` and `get` report none (ADR 0060).

### Patch Changes

- Updated dependencies [bbe946a]
- Updated dependencies [966aa6c]
- Updated dependencies [cc305a2]
  - @stowage/core@0.6.0

## 0.5.0

### Patch Changes

- @stowage/core@0.5.0

## 0.4.0

### Minor Changes

- 3daefb2: The spec states what `adapter-fs` already did in v0.3: an operation against a root that does not exist rejects with `NotFound` without `key`, the shape providers use when they distinctly report a missing bucket. An inaccessible root may instead return `AccessDenied`. A wrong root must never read as an absent object (spec 4.10, 6, ADR 0043).

### Patch Changes

- Updated dependencies [3daefb2]
- Updated dependencies [3daefb2]
- Updated dependencies [e506599]
  - @stowage/core@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [2a91517]
- Updated dependencies [40fc422]
- Updated dependencies [40fc422]
  - @stowage/core@0.3.0

## 0.2.0

### Minor Changes

- bb2f272: A `put`, `copy` or `move` that fails removes the directories it created on the way to the destination, where they stayed empty, so a listing with a delimiter shows no pseudo-directory that holds nothing. A directory that was there before the write stays (spec 6, #161). A `put` now creates its directories and its temporary file under the lock a `delete` prunes under, so a `put` running beside a `delete` in the same directory no longer fails with `NotFound` when the prune removed the directory it had just found.
- 42a6ad3: **Breaking:**

  - `userMetadata` narrows to user metadata keys that are ASCII identifiers, `[A-Za-z_][A-Za-z0-9_]*`. The new capability `userMetadataTokenKeys` promises what `userMetadata` promised in v0.1: a key may be any ASCII HTTP token, such as `content-hash`. `adapter-memory` and `adapter-s3` declare both names and lose nothing. A third-party adapter that stores keys beyond identifiers declares `userMetadataTokenKeys` to keep passing the metadata case, which the conformance suite now splits into `put/user-metadata` and `put/user-metadata-token-keys` (ADR 0020).
  - `adapter-memory` measures the 2 KB of user metadata as the encoding of spec 4.13 writes it, as `adapter-s3` already did. A value with a space at either end or holding `=?` now counts as the encoded words it travels in, so a set just below 2 KB as written can be refused with `InvalidRequest` where v0.1 took it.
  - `delete` promises batches with one request each and no longer a number: each adapter states its own batch size (ADR 0020). `adapter-s3` sends at most one `DeleteObjects` per 1000 keys, as before, plus at most one `DELETE` per key holding `U+FFFE` or `U+FFFF`, which XML carries neither raw nor as a reference. 1000 such keys now cost 1000 requests where v0.1 promised one (ADR 0027).
  - `S3Storage.presignPut` resolves with a `PresignedPut` of `@stowage/core`, `{ url, headers }`, where v0.1 resolved with the URL alone. The upload sends `PUT` with `headers` beside the body; on `adapter-s3` they hold `content-type`, and never `Content-Length`, which the runtime writes from the body. The conformance cases of `presignPut` upload with the headers they get back, so a third-party adapter declaring `presignedUrls` resolves with a `PresignedPut` to keep passing them (ADR 0022).
  - `adapter-fs` reports a name the file system refuses to create as `InvalidKey`, through the `EILSEQ` it now maps: `InvalidKey` on write, `NotFound` on read. APFS refuses every noncharacter, so on macOS `put` and the `to` of `copy` and `move` refuse a key holding `U+FFFE`, which spec 4.8 lets a writable key hold and which v0.1 promised on macOS. That write never succeeded there and was reported as `ProviderError`; the promise is withdrawn all the same. Linux holds such keys as before. A `move` names the destination key in that error, where it named the source (#161).
  - A key or a user metadata value holding a lone surrogate is now refused, where `adapter-memory` and `adapter-fs` used to accept it. A lone surrogate is no Unicode character and has no UTF-8 form, so `adapter-fs` stored such a key with `U+FFFD` in its place and `adapter-s3` failed with a `URIError`. `invalidKeyReason` refuses it as `InvalidKey` under `writable`, `addressable` and `prefix`, and `checkUserMetadata` refuses such a value with `InvalidRequest` before it measures the 2 KB (spec 4.3, 4.8, ADR 0010). The conformance suite adds a key holding a lone high and a lone low surrogate to `put/refused-keys`, such a value to `put/user-metadata-limits`, and the case `get/refused-keys`, which asserts the refused addressable list of spec 9.7 against `get`, `stat` and `exists` (#189).

### Patch Changes

- Updated dependencies [faed69a]
- Updated dependencies [f7d1413]
- Updated dependencies [42a6ad3]
  - @stowage/core@0.2.0

## 0.1.0

### Minor Changes

- a4dcc3d: The first release: the parity core, the memory, file system and S3 adapters, and the conformance suite, as `docs/spec.md` states them.

### Patch Changes

- Updated dependencies [a4dcc3d]
  - @stowage/core@0.1.0
