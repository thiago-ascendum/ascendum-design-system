// node --test automation/receiver/
// Every value here is made up. GitHub is never called: the global fetch is replaced.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import worker from "./worker.js";

const env = {
  FIGMA_PASSCODE: "test-passcode",
  FIGMA_FILE_KEY: "test-file-key",
  GITHUB_REPO: "example-org/example-repo",
  GITHUB_TOKEN: "test-token",
};

const publish = (extra = {}) => ({
  event_type: "LIBRARY_PUBLISH",
  passcode: env.FIGMA_PASSCODE,
  file_key: env.FIGMA_FILE_KEY,
  file_name: "Example library",
  timestamp: "2000-01-01T00:00:00Z",
  description: "New spacing",
  webhook_id: "1",
  triggered_by: { id: "secret-user-id", handle: "A designer" },
  created_components: [{ key: "a", name: "A" }],
  modified_variables: [{ key: "b", name: "B" }, { key: "c", name: "C" }],
  deleted_styles: [{ key: "d", name: "D" }],
  ...extra,
});

const send = (body, { method = "POST", path = "/figma", with: overrides = {} } = {}) =>
  worker.fetch(
    new Request(`http://localhost${path}`, {
      method,
      body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    }),
    { ...env, ...overrides },
  );

describe("Figma webhook receiver", () => {
  const realFetch = globalThis.fetch;
  let github;
  let logged;

  beforeEach(() => {
    github = mock.fn(async () => new Response(null, { status: 204 }));
    globalThis.fetch = github;
    logged = [];
    for (const level of ["log", "info", "warn", "error"]) mock.method(console, level, (...a) => logged.push(a.join(" ")));
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    mock.restoreAll();
  });

  const expectNoCall = async (response, status, body) => {
    assert.equal(response.status, status);
    if (body) assert.deepEqual(await response.json(), body);
    assert.equal(github.mock.callCount(), 0);
  };

  test("malformed and oversized variable lists never reach GitHub", async () => {
    for (const modified_variables of [null, {}, [null], [{}], [{name:" "}], [{name:"a".repeat(181)}]]) {
      await expectNoCall(await send(publish({ modified_variables })), 400);
    }
    await expectNoCall(await send(publish({ modified_variables: Array(400).fill({name:"a".repeat(180)}) })), 413);
  });

  test("wrong path is 404", async () => {
    await expectNoCall(await send(publish(), { path: "/other" }), 404);
    await expectNoCall(await send(publish(), { path: "/figma/extra" }), 404);
  });

  test("wrong method is 405", async () => {
    for (const method of ["GET", "PUT", "DELETE"]) await expectNoCall(await send(publish(), { method }), 405);
  });

  test("bad JSON, a non-object and an oversized body are 400", async () => {
    await expectNoCall(await send("{nope"), 400);
    await expectNoCall(await send(""), 400);
    await expectNoCall(await send("null"), 400);
    await expectNoCall(await send("[1]"), 400);
    await expectNoCall(await send(publish({ description: "x".repeat(1024 * 1024) })), 400);
  });

  test("wrong, missing or non-text passcode is 401", async () => {
    for (const passcode of ["wrong", "", undefined, 42, ["test-passcode"]]) {
      await expectNoCall(await send(publish({ passcode })), 401);
    }
  });

  test("an unset passcode rejects everything", async () => {
    await expectNoCall(await send(publish({ passcode: "" }), { with: { FIGMA_PASSCODE: "" } }), 401);
    await expectNoCall(await send(publish(), { with: { FIGMA_PASSCODE: undefined } }), 401);
  });

  test("ping answers 200", async () => {
    const res = await send({ event_type: "PING", passcode: env.FIGMA_PASSCODE });
    await expectNoCall(res, 200, { ok: true, ping: true });
  });

  test("ping with a wrong passcode is 401", async () => {
    await expectNoCall(await send({ event_type: "PING", passcode: "wrong" }), 401);
  });

  test("publish for the watched file dispatches to GitHub", async () => {
    const res = await send(publish());
    assert.equal(res.status, 202);
    assert.equal(github.mock.callCount(), 1);
    const [url, init] = github.mock.calls[0].arguments;
    assert.equal(url, "https://api.github.com/repos/example-org/example-repo/dispatches");
    assert.equal(init.method, "POST");
    assert.equal(init.headers.authorization, "Bearer test-token");
    assert.equal(init.headers.accept, "application/vnd.github+json");
    assert.ok(init.headers["user-agent"]);
    assert.deepEqual(JSON.parse(init.body), {
      event_type: "figma_library_publish",
      client_payload: {
        file_key: "test-file-key",
        file_name: "Example library",
        timestamp: "2000-01-01T00:00:00Z",
        description: "New spacing",
        triggered_by: "A designer",
        modified_names: ["B", "C"],
        counts: {
          components: { created: 1, modified: 0, deleted: 0 },
          styles: { created: 0, modified: 0, deleted: 1 },
          variables: { created: 0, modified: 2, deleted: 0 },
        },
        webhook_id: "1",
      },
    });
  });

  test("the payload and the answer carry no secret and no user id", async () => {
    const res = await send(publish({ extra_field: "not forwarded" }));
    const sent = github.mock.calls[0].arguments[1].body;
    const answer = await res.text();
    for (const secret of [env.FIGMA_PASSCODE, env.GITHUB_TOKEN, "secret-user-id", "not forwarded"]) {
      assert.ok(!sent.includes(secret), `payload contains ${secret}`);
      assert.ok(!answer.includes(secret), `answer contains ${secret}`);
    }
    assert.ok(Object.keys(JSON.parse(sent).client_payload).length <= 10);
  });

  test("another file is ignored", async () => {
    const res = await send(publish({ file_key: "other" }));
    await expectNoCall(res, 200, { ok: true, ignored: "another file" });
  });

  test("another event type is ignored", async () => {
    const res = await send(publish({ event_type: "FILE_UPDATE" }));
    await expectNoCall(res, 200, { ok: true, ignored: "event type" });
  });

  test("a missing setting is 500, not a silent ignore", async () => {
    for (const name of ["FIGMA_FILE_KEY", "GITHUB_REPO", "GITHUB_TOKEN"]) {
      await expectNoCall(await send(publish(), { with: { [name]: undefined } }), 500);
    }
  });

  test("a GitHub error is 502 with GitHub's status and no secrets", async () => {
    github.mock.mockImplementation(async () => new Response(`bad token ${env.GITHUB_TOKEN}`, { status: 401 }));
    const res = await send(publish());
    assert.equal(res.status, 502);
    const answer = await res.text();
    assert.equal(JSON.parse(answer).githubStatus, 401);
    for (const secret of [env.GITHUB_TOKEN, env.FIGMA_PASSCODE]) {
      assert.ok(!answer.includes(secret));
      assert.ok(!logged.join("\n").includes(secret));
    }
  });

  test("GitHub unreachable is 502 and logs no secrets", async () => {
    github.mock.mockImplementation(async () => {
      throw new Error(`network down ${env.GITHUB_TOKEN}`);
    });
    const res = await send(publish());
    assert.equal(res.status, 502);
    assert.ok(!(await res.text()).includes(env.GITHUB_TOKEN));
    assert.ok(!logged.join("\n").includes(env.GITHUB_TOKEN));
  });
});
