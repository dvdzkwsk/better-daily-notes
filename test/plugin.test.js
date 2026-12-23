// Runs the built main.js against a stand-in for the Obsidian runtime, which is
// not available outside the app.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const moment = createRequire(import.meta.url)("moment");

async function run(commandId, { dailyNotes, now = "2026-12-22T12:00:00" }) {
  const notices = [];
  const opened = [];
  const commands = new Map();

  class Plugin {
    app = {
      internalPlugins: {
        getEnabledPluginById: (id) => (id === "daily-notes" ? dailyNotes : null),
      },
      workspace: {
        getLeaf: () => ({ openFile: async (file, state) => opened.push({ file, state }) }),
      },
    };
    addCommand(command) {
      commands.set(command.id, command);
    }
  }
  class Notice {
    constructor(message) {
      notices.push(message);
    }
  }

  const obsidian = { Plugin, Notice, moment: () => moment(now) };
  const module = { exports: {} };
  const source = readFileSync(new URL("../main.js", import.meta.url), "utf8");
  new Function("module", "exports", "require", "console", source)(
    module,
    module.exports,
    (id) => {
      assert.equal(id, "obsidian");
      return obsidian;
    },
    { error() {} },
  );

  new module.exports.default().onload();
  await commands.get(commandId).callback();
  return { notices, opened };
}

const core = { getDailyNote: async (date) => `${date.format("YYYY-MM-DD")}.md` };

for (const [commandId, now, expected] of [
  ["open-yesterday", "2026-12-22T12:00:00", "2026-12-21.md"],
  ["open-tomorrow", "2026-12-22T12:00:00", "2026-12-23.md"],
  ["open-yesterday", "2027-01-01T00:05:00", "2026-12-31.md"],
  ["open-tomorrow", "2026-12-31T23:55:00", "2027-01-01.md"],
  ["open-tomorrow", "2028-02-28T12:00:00", "2028-02-29.md"],
]) {
  test(`${commandId} at ${now} opens ${expected}`, async () => {
    const { opened, notices } = await run(commandId, { dailyNotes: core, now });
    assert.deepEqual(opened, [{ file: expected, state: { state: { mode: "source" } } }]);
    assert.deepEqual(notices, []);
  });
}

test("explains what to do when core Daily notes is off", async () => {
  const { opened, notices } = await run("open-tomorrow", { dailyNotes: null });
  assert.deepEqual(opened, []);
  assert.match(notices[0], /Turn on the core Daily notes plugin/);
});

test("opens nothing when core cannot create the note", async () => {
  const { opened, notices } = await run("open-tomorrow", {
    dailyNotes: { getDailyNote: async () => null },
  });
  assert.deepEqual(opened, []);
  assert.deepEqual(notices, []); // Core has already shown its own notice.
});

test("reports an error when the core method is missing or throws", async () => {
  const failing = { getDailyNote: async () => { throw new Error("nope"); } };
  for (const dailyNotes of [{}, failing]) {
    const { opened, notices } = await run("open-tomorrow", { dailyNotes });
    assert.deepEqual(opened, []);
    assert.match(notices[0], /couldn't open the daily note/);
  }
});
