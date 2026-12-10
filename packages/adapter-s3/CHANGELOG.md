# @stowage/adapter-s3

## 0.7.1

### Patch Changes

- @stowage/core@0.7.1

## 0.7.0

### Minor Changes

- f9c788d: `delete` takes one key with options, `delete(key, options)`, beside the variadic form. Without `onlyIf` it deletes the key as `delete(key)` does, under the caller's signal: a signal already aborted rejects with `AbortError` before any request, and an invalid key is the report's `InvalidKey` entry. An option key the form does not list is `InvalidOption`. `adapter-fs`, `adapter-s3`, `adapter-azure-blob` and `adapter-gcs` refuse an `onlyIf` object as `Unsupported` naming `deleteIfUnchanged`, and any string as `InvalidOption` naming `onlyIf`, each with `attempts: 0` and before anything is sent or removed. `adapter-s3` and `adapter-fs` never declare `deleteIfUnchanged`: R2 drops the precondition of a delete in silence, and a file system reports no `etag` (ADR 0071, ADR 0072).
- 6f89d81: `adapter-s3` declares `writeIfAbsent`. `put` with `onlyIf: "absent"` sends `If-None-Match: *`, signed, on `PutObject`, and on a multipart upload on `CompleteMultipartUpload` alone: AWS ignores it on `CreateMultipartUpload` and refuses it on `UploadPart`, and R2 checks it at the start without carrying it to the commit. `copy` and `move` send it on `CopyObject` beside `cf-copy-destination-if-none-match: *`, since AWS holds the one and R2 the other; the delete of `from` in a `move` stays unconditional. `presignPut` signs it and hands it back in `headers` as `if-none-match`, and never as the query parameter R2 ignores. A key that holds an object rejects with `PreconditionFailed`, `key` set to `to` for `copy` and `move`, and so does AWS's `409 ConditionalRequestConflict` for a commit another writer overtook. A commit its precondition refused leaves the key as it was and aborts the upload, which AWS would otherwise let a later commit without the header complete. A refusal after an attempt without a response or with a `5xx` rejects with that earlier failure, since the repeat of a write that went through meets its own object; a conditional commit repeated after a `5xx` reads R2's `NoSuchUpload` the same way, and a commit that received no response is still not repeated (ADR 0071, ADR 0073, ADR 0074).
- 7fd3022: `adapter-s3` declares `writeIfUnchanged`. `put` with `onlyIf: { etag }` sends `If-Match` with the `etag` quoted as a strong tag, signed, on `PutObject`, and on a multipart upload on `CompleteMultipartUpload` alone. `copy` and `move` send it on `CopyObject` beside `cf-copy-destination-if-match` of the same value, since AWS holds the one and R2 the other. `presignPut` signs it and hands it back in `headers` as `if-match`. An object that changed rejects with `PreconditionFailed`, and so does a key that holds none: R2 answers `412`, AWS `404 NoSuchKey`. On `CopyObject` AWS answers a missing source the same way, so a `NoSuchKey` is `PreconditionFailed` only where its `<Key>` names `to`, and otherwise the missing source it was, `NotFound` against `from`. Since the capability promises `etag`, an answer that describes an object without `ETag`, a listing entry among them, is `ProviderError`. `deleteIfUnchanged` stays undeclared, since R2 drops the precondition of a delete in silence (ADR 0071).

### Patch Changes

- Updated dependencies [f9c788d]
- Updated dependencies [f9c788d]
- Updated dependencies [49c0158]
- Updated dependencies [ec7e2d8]
- Updated dependencies [2778693]
  - @stowage/core@0.7.0

## 0.6.0

### Minor Changes

- 7aaa81f: **Breaking:** the binding of `presignPut` is exact up to runs of spaces, the content type's included. SigV4 and GOOG4 collapse a run of spaces in a signed value before comparing, so a URL signed for `public, max-age=60` admits `public,  max-age=60`, and AWS, R2 and GCS store the two spaces as sent; the same holds for `Content-Type`. Flow 2 stated the binding as exact, which was never true of a value's whitespace. A client still reaches no other type, length, disposition, cache directive or language than the one signed. This narrows what flow 2 promised, a conflict with ADR 0017, and is withdrawn in a minor release as a measurement disproving a promise is (spec 3, 7.10, 8.9, 9.9, ADR 0063).
- bbe946a: `stat`, `get`, `copy` and `move` report `contentEncoding`, the content coding an object is stored with, from the `HEAD` or `GET` they already send, the `HEAD` of the destination for `copy` and `move`; `identity` and an empty value read as none. `put` reports none (ADR 0061).
- d99097f: `adapter-s3` declares `contentHeaders`. `put` sends `cacheControl`, `contentDisposition` and `contentLanguage` as `Cache-Control`, `Content-Disposition` and `Content-Language` on `PutObject` and on `CreateMultipartUpload`, and `put`, `stat`, `get`, `copy` and `move` report them as stored; an empty stored value reads as none. A value the checks of spec 4.3 refuse is refused before anything is sent, with `attempts: 0`, where it was `Unsupported` before (ADR 0058, ADR 0059).
- b8f641f: **Breaking:** `stat`, `exists` and the `HEAD` that describes the destination of `copy` and `move` follow a `HEAD` refused with a status from `400` to `499`, other than `408`, `429` and the `400` for a key above 1024 bytes, with a `GET` of the same key with `Range: bytes=0-0`, whose body names the code the `HEAD` cannot carry. Where that `GET` is refused with a code, the call rejects with its failure: a refused credential is `InvalidCredentials` or `Expired` as for `get`, where it was `AccessDenied` for a `403` and `ProviderError` for the `400` AWS answers an expired session token with. The `GET` is refreshed as any request is, and where it passes after its refresh the `HEAD` is sent once more, so an expired temporary credential the resolver renews now recovers on `stat` and `exists`. A hit still costs one request; an absent or denied key and a refused key pair cost two, a recovered expiry four. The `GET` that followed a `404` alone is now this rule, and where it names `NoSuchKey` the `NotFound` carries its `requestId`. This withdraws `AccessDenied` from these calls for a refused credential (spec 7.3, 7.9, ADR 0066).
- 3198fed: **Breaking:** A session token the provider cannot parse is `InvalidCredentials`, where it was `ProviderError` on AWS and `InvalidRequest` on R2. AWS answers it with `400 InvalidToken`, whose message travels word for word. R2 answers it with `400 InvalidArgument` and nothing but `X-Amz-Security-Token` as the message, so the message says "The session token is not one the provider accepts" in front of it, and a continued `list` no longer reads it as a `cursor` the provider refused. No refresh follows either answer, since a fresh credential does not replace a malformed token. This withdraws `InvalidRequest`, and `InvalidOption` naming `cursor`, from R2's answer to a session token it cannot parse (spec 7.3, 7.9).
- 7aaa81f: `presignPut` takes `cacheControl`, `contentDisposition` and `contentLanguage` as optional options. Each one given is checked as `put` checks it, the content type counted in the 2,048 bytes, before the credential is resolved, with `attempts: 0`; signed as `Cache-Control`, `Content-Disposition` or `Content-Language`; and returned in `headers` under that name in lower case, so the browser still sends `headers` as they come. AWS and R2 refuse an upload whose value differs from the signed one or leaves it out with `403`. A content header left out is not bound: whoever holds the URL may send it, and the provider stores it. Where the options are used, the bucket's CORS rule has to allow the headers they bind. A caller who passes none signs what it signed before (spec 7.10, ADR 0063).
- 23b5af4: A request whose credential carries a `sessionToken` and that the provider answers with `SignatureDoesNotMatch` is refreshed once: the resolver is called with `{ forceRefresh: true }` and the request is signed and sent again, without a delay and whatever `retry` says. This is how R2 answers a temporary credential past its `exp`, which until now failed after one attempt. Where the fresh credential is refused too, the failure is `InvalidCredentials` with `attempts: 2`, and its message says that the temporary credential expired or is not accepted. A credential without a `sessionToken` keeps the single attempt. `stat` and `exists` reach the refresh through the `GET` that follows a refused `HEAD` (spec 7.2, 7.3, ADR 0065, ADR 0066).

### Patch Changes

- 50e567b: An abort that lands while `adapter-s3` reads the error document of a refused request now rejects with the runtime's `AbortError`, as spec 4.10 promises, rather than with a `StorageError` built from the status. `adapter-azure-blob` and `adapter-gcs` already did so.
- Updated dependencies [bbe946a]
- Updated dependencies [966aa6c]
- Updated dependencies [cc305a2]
  - @stowage/core@0.6.0

## 0.5.0

### Patch Changes

- @stowage/core@0.5.0

## 0.4.0

### Minor Changes

- 3daefb2: **Breaking:** `adapter-s3` and `adapter-azure-blob` no longer answer a missing bucket like a missing object. `exists` in a bucket AWS names as missing, or in a missing container, answered `false`, the `NotFound` of every operation named the key, and `adapter-azure-blob` reported one `failed` entry per key from `delete`, so a wrong bucket name read as an absent object. Now S3's `NoSuchBucket` and Azure's `ContainerNotFound` are `NotFound` without `key` on every operation, `delete` and `deleteAll` included, and `exists` answers `false` for a `NotFound` carrying `key` alone and rethrows every other failure. On `adapter-s3` a `HEAD` cannot tell the two apart, so a `404` to the `HEAD` of `stat` or `exists` is followed by one `GET` of the same key with `Range: bytes=0-0`: an absent key costs two requests, and one that exists still costs one. Only a body naming `NoSuchBucket` changes the answer, and a `GET` that receives no response rejects with `NetworkError`. On R2 under a token scoped to other buckets, a missing bucket stays `AccessDenied`. On `adapter-azure-blob` a Blob Batch whose subresponses name `ContainerNotFound` rejects the whole `delete`, and `deleteAll` with it, with that `NotFound`; a subresponse answered `404 BlobNotFound` still counts as deleted. This narrows what spec 4.10 promised for two released adapters, a conflict with ADR 0017, under which taking a promise out of the spec takes it from the caller whether or not a line of code moves (spec 4.10, 7.2, 7.9, 8.4, 8.8, ADR 0043).

  **Breaking:** `adapter-s3` and `adapter-azure-blob` no longer read a range of an object another tool stored with a content coding. Such a range read a truncated prefix on Node where it started at zero and a broken body where it started later, a broken body on Bun and `workerd`, and the stored bytes on Deno. Where the answer to a ranged `get` names a `Content-Encoding` other than `identity`, the body is canceled and `get` rejects with `ProviderError` naming the coding, also where the range covers the whole object, as on `adapter-gcs`. A start at or beyond the stored size stays `InvalidRequest`, since the `416` names no coding. A `get` without `range` still reads what `fetch` hands over, which may be longer than `size`, the stored size. `rangeReads` stays declared, since every object stowage writes honors a range. This narrows what spec 4.3 promised for two released adapters, that `range` is honored wherever `rangeReads` is declared, a conflict with ADR 0017, under which taking a promise out of the spec takes it from the caller whether or not a line of code moves (spec 4.3, 4.4, 7.2, 8.2, ADR 0044).

  **Breaking:** `adapter-s3` no longer promises `Expired` for an expired credential on R2, nor the repeat with `forceRefresh: true` that follows `Expired`. Spec 7.9 mapped R2's `ExpiredRequest` to `Expired` provisionally, and a probe disproved it: R2 answers an expired credential, a temporary credential past its `exp` included, with `403 SignatureDoesNotMatch`, the answer to a wrong secret. `adapter-s3` reads that as `InvalidCredentials` with `attempts: 1`, and the resolver is not called again with `forceRefresh: true` for it, so a resolver that hands out R2's temporary credentials renews them before their `exp`. `ExpiredRequest` stays mapped to `Expired`, which R2 sends for an expired presigned URL. No code changes, and the promise is withdrawn all the same: this narrows what spec 7.9 promised for a released adapter, a conflict with ADR 0017, under which taking a promise out of the spec takes it from the caller whether or not a line of code moves (spec 7.2, 7.9, 14, ADR 0045).

### Patch Changes

- Updated dependencies [3daefb2]
- Updated dependencies [3daefb2]
- Updated dependencies [e506599]
  - @stowage/core@0.4.0

## 0.3.0

### Minor Changes

- db64da9: A completion the GCS XML API refuses with `404 NoSuchPart`, for a part the upload does not hold, is `InvalidRequest`, as AWS's and R2's `InvalidPart` is, where it was `NotFound`. The GCS XML API stays a compatible endpoint that is not promised: spec 7.9 admits its string because it names a condition a promised provider names otherwise and was observed there (ADR 0041).

### Patch Changes

- Updated dependencies [2a91517]
- Updated dependencies [40fc422]
- Updated dependencies [40fc422]
  - @stowage/core@0.3.0

## 0.2.0

### Minor Changes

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
