import assert from "node:assert/strict";
import { test } from "node:test";
import { withReadRetry } from "../src/lib/supabase/read-retry.ts";

const ROWS = "https://x.test/rest/v1/diary_entries";
const LIMITS = [40, 40, 80];

/** Answers each try with the next step. "hang" never answers, like a dropped connection. */
function server(...steps) {
  const calls = [];
  const send = async (url, init = {}) => {
    const step = steps[Math.min(calls.length, steps.length - 1)];
    calls.push(init.method ?? "GET");
    if (step === "fail") throw new TypeError("fetch failed");
    const aborted = new Promise((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(init.signal.reason));
    });
    aborted.catch(() => {}); // The time limit still fires after a finished answer.
    if (step === "hang") return aborted;
    if (step === "half") {
      return new Response(new ReadableStream({
        start(stream) {
          stream.enqueue(new TextEncoder().encode("[{"));
          aborted.catch((error) => stream.error(error));
        },
      }));
    }
    return new Response(step === 204 ? null : `status ${step}`, { status: step, headers: { "x-test": "kept" } });
  };
  return { calls, read: withReadRetry(send, LIMITS) };
}

for (const problem of ["hang", "half", "fail", 503, 520]) {
  test(`read: tries again after ${problem}`, async () => {
    const { calls, read } = server(problem, 200);
    const response = await read(ROWS);
    assert.equal(await response.text(), "status 200");
    assert.equal(response.headers.get("x-test"), "kept");
    assert.equal(calls.length, 2);
  });
}

test("read: gives up after three tries", async () => {
  const { calls, read } = server("hang");
  await assert.rejects(read(ROWS), { name: "TimeoutError" });
  assert.equal(calls.length, 3);
});

test("read: real answers are not repeated", async () => {
  for (const status of [200, 204, 400, 401, 404, 500]) {
    const { calls, read } = server(status);
    assert.equal((await read(ROWS)).status, status);
    assert.equal(calls.length, 1);
  }
});

test("read: stops when the caller cancels", async () => {
  const { calls, read } = server("hang");
  const cancel = new AbortController();
  const result = read(ROWS, { signal: cancel.signal });
  cancel.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(calls.length, 1);
});

test("private links are tried again", async () => {
  for (const path of ["diary-media", "diary-media/me/page/voice"]) {
    const { calls, read } = server("hang", 200);
    await read(`https://x.test/storage/v1/object/sign/${path}`, { method: "POST" });
    assert.equal(calls.length, 2);
  }
});

test("saving, deleting and signing in are never repeated", async () => {
  const writes = [
    ["POST", ROWS],
    ["PATCH", ROWS],
    ["DELETE", ROWS],
    ["POST", "https://x.test/rest/v1/rpc/seal_capsule"],
    ["POST", "https://x.test/storage/v1/object/diary-media/me/page/photo-0"],
    ["POST", "https://x.test/auth/v1/signup"],
    ["POST", "https://x.test/auth/v1/token?grant_type=refresh_token"],
  ];
  for (const [method, url] of writes) {
    const { calls, read } = server("fail", 200);
    await assert.rejects(read(url, { method }));
    assert.equal(calls.length, 1, `${method} ${url}`);
  }
});
