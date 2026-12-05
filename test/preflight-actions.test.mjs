/**
 * Меню preflight: проверки предлагаются только при запускаемых скриптах,
 * state — карточкой на каждый вид находки (нет файла / нет разделов).
 * Раньше `checks` стоял «всегда» и в репозитории без package.json давал
 * гарантированный `⦸ проверки: пропущено`; блокеры без действия вообще не
 * открывали диалог.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
	actionsForPreflight,
	readCheckScripts,
	runPreflight,
} from "../index.ts";

const STATE =
	"# Передача\n\n## Цель\n\n## Состояние\n\n## Решения\n\n## Файлы\n\n" +
	"## Проверки\n\n## Дальше\n";

function dir(files = {}) {
	const base = mkdtempSync(join(tmpdir(), "oaw-preflight-actions-"));
	for (const [name, body] of Object.entries(files)) {
		writeFileSync(join(base, name), body);
	}
	return base;
}

/** git-репозиторий без коммитов: HEAD ещё не существует. */
function unbornRepo(files = {}) {
	const base = dir(files);
	execFileSync("git", ["init", "-q", base]);
	return base;
}

describe("preflight actions", () => {
	it("offers checks when package.json has test or typecheck", () => {
		const cwd = dir({
			"HANDOFF.md": STATE,
			"package.json": JSON.stringify({ scripts: { test: "node -v" } }),
		});
		assert.deepEqual(
			actionsForPreflight(runPreflight(cwd, null), cwd).map(
				(action) => action.id,
			),
			["checks"],
		);
	});

	it("does not offer checks without package.json", () => {
		const cwd = dir({ "HANDOFF.md": STATE });
		assert.deepEqual(actionsForPreflight(runPreflight(cwd, null), cwd), []);
		assert.equal(readCheckScripts(cwd).problem, "missing");
	});

	it("does not offer checks when test/typecheck scripts are absent", () => {
		const cwd = dir({
			"HANDOFF.md": STATE,
			"package.json": JSON.stringify({ scripts: { build: "true" } }),
		});
		assert.deepEqual(actionsForPreflight(runPreflight(cwd, null), cwd), []);
	});

	it("offers checks for a broken package.json so the failure is visible", () => {
		const cwd = dir({ "HANDOFF.md": STATE, "package.json": "{oops" });
		assert.equal(readCheckScripts(cwd).problem, "invalid");
		assert.deepEqual(
			actionsForPreflight(runPreflight(cwd, null), cwd).map(
				(action) => action.id,
			),
			["checks"],
		);
	});

	it("offers to create a missing state file", () => {
		const cwd = dir();
		assert.deepEqual(
			actionsForPreflight(runPreflight(cwd, null), cwd).map(
				(action) => action.id,
			),
			["state"],
		);
	});

	it("offers the first commit in an unborn repository", () => {
		const cwd = unbornRepo({ "HANDOFF.md": STATE, "a.txt": "hi\n" });
		assert.deepEqual(
			actionsForPreflight(runPreflight(cwd, null), cwd).map(
				(action) => action.id,
			),
			["commit"],
		);
	});

	it("offers to append missing canonical sections", () => {
		const cwd = dir({ "HANDOFF.md": "# H\n\n## Цель\n" });
		assert.deepEqual(
			actionsForPreflight(runPreflight(cwd, null), cwd).map(
				(action) => action.id,
			),
			["state"],
		);
	});

	it("leaves a foreign template alone", () => {
		const cwd = dir({
			"HANDOFF.md":
				"# H\n## Альфа\n## Бета\n## Гамма\n## Дельта\n## Эпсилон\n## Дзета\n",
		});
		assert.deepEqual(actionsForPreflight(runPreflight(cwd, null), cwd), []);
	});
});
