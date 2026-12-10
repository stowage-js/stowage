import { type DeleteReport, type ObjectStat, type Storage, StorageError } from "@stowage/core";
import { expect, test } from "vitest";

import { createKeyPrefix, selectHalf, startRun } from "../run.ts";
import { caseNamed, stubListing, stubStorage, stubTarget } from "../stubs.ts";

/**
 * A storage holding objects in a map whose `delete` refuses the first `refused` keys it is
 * handed, the way GCS answers a subrequest of a batch `503` past a thousand keys.
 */
const refusingStorage = (refused: number, retryable: boolean): Storage => {
  const held = new Map<string, number>();
  let refusals = refused;

  const deleteEach = async (keys: readonly string[]): Promise<DeleteReport> => {
    const failed: StorageError[] = [];

    for (const key of keys) {
      if (refusals > 0) {
        refusals -= 1;
        failed.push(
          new StorageError({
            code: "ProviderError",
            message: "server(s) are not responding",
            operation: "delete",
            bucket: "stub",
            provider: "stub",
            key,
            retryable,
            attempts: 1,
          }),
        );
      } else {
        held.delete(key);
      }
    }

    return { requested: keys.length, failed };
  };

  return stubStorage({
    put: async (key) => {
      held.set(key, 8);

      return describe(key);
    },
    list: (options) =>
      stubListing(
        [...held.keys()]
          .filter((key) => key.startsWith(options?.prefix ?? ""))
          .map((key) => describe(key)),
      ),
    delete: async (...keys: readonly unknown[]) => deleteEach(keys.filter(isKey)),
    deleteAll: async (prefix) =>
      deleteEach([...held.keys()].filter((key) => key.startsWith(prefix))),
  });
};

const isKey = (argument: unknown): argument is string => typeof argument === "string";

const describe = (key: string): ObjectStat => ({
  key,
  size: 8,
  etag: "stub",
  lastModified: new Date(0),
  contentType: "application/octet-stream",
  userMetadata: {},
});

const runAgainst = async (name: string, storage: Storage): Promise<void> => {
  const context = await startRun(stubTarget({ createStorage: () => storage }), createKeyPrefix());

  await selectHalf(caseNamed(name), context).run();
};

for (const name of ["delete/past-one-thousand", "deleteAll/past-one-thousand"]) {
  test(`\`${name}\` repeats the keys a provider refused as retryable`, async () => {
    await expect(runAgainst(name, refusingStorage(3, true))).resolves.toBeUndefined();
  });

  test(`\`${name}\` fails on a key refused as retryable on every repeat`, async () => {
    await expect(runAgainst(name, refusingStorage(Infinity, true))).rejects.toThrow(
      /reports the failure "server\(s\) are not responding"/,
    );
  });

  test(`\`${name}\` fails on a key refused as not retryable`, async () => {
    await expect(runAgainst(name, refusingStorage(1, false))).rejects.toThrow(
      /reports the failure "server\(s\) are not responding"/,
    );
  });
}
