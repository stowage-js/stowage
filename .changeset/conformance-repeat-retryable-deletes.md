---
"@stowage/conformance": patch
---

`delete/past-one-thousand` and `deleteAll/past-one-thousand` delete a key the report holds as `retryable` again, up to three times a second apart, before they expect no failure, as spec 4.7 leaves the repeat to the caller. GCS answers some subrequests of a batch `503` past a thousand keys, which failed the cases on a run that met it. A failure that is not `retryable`, or one still there after the third repeat, fails the case as before.
