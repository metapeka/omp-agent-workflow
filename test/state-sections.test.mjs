/**
 * Quality gate 0.7.1: распознавание ключевых разделов HANDOFF.md.
 * Проверка advisory — заголовки узнаются по синонимам, код-блоки не в счёт.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isForeignStateFormat, scanStateSections } from "../lib/state-sections.ts";

describe("state sections", () => {
	it("finds all six canonical Russian headings", () => {
		const sections = scanStateSections(
			"# Передача\n\n## Цель\n\n## Состояние\n\n## Решения\n\n" +
				"## Файлы\n\n## Проверки\n\n## Дальше\n",
		);
		assert.deepEqual(sections.missing, []);
		assert.equal(sections.found.length, 6);
	});

	it("recognises the «Сейчас» heading as state", () => {
		const sections = scanStateSections(
			"# HANDOFF\n## Цель\n## Сейчас (кратко)\n## Решения\n## Файлы\n## Проверки\n## Дальше\n",
		);
		assert.deepEqual(sections.missing, []);
	});

	it("accepts the English template and inline emphasis", () => {
		const sections = scanStateSections(
			"# Goal\n## **State**\n## Decisions\n## Files\n## Checks\n## Next steps\n",
		);
		assert.deepEqual(sections.missing, []);
	});

	it("recognises the synonyms already used by this project", () => {
		const sections = scanStateSections(
			"# Что готово\n## D11/D12\n## Где что лежит\n## Проверки\n## Следующие шаги\n",
		);
		assert.deepEqual(sections.missing, ["goal"]);
	});

	it("ignores headings inside fenced code blocks", () => {
		const sections = scanStateSections(
			"```md\n## Цель\n## Решения\n```\n\n## Проверки\n",
		);
		assert.deepEqual(sections.found, ["checks"]);
		assert.ok(sections.missing.includes("goal"));
		assert.ok(sections.missing.includes("decisions"));
	});

	it("recognises a foreign handoff template instead of calling it unknown", () => {
		const sections = scanStateSections(
			"# HANDOFF — ACPI OEMID\n" +
				"## 1. Что закрыто в этой сессии\n" +
				"## 2. Главные выводы (не переделывать)\n" +
				"## 3. Что включено прямо сейчас\n" +
				"## 4. Проверено как\n" +
				"## 5. Открыто\n" +
				"## 6. Ловушки\n" +
				"## 7. Что делать первым в новой сессии\n",
		);
		assert.deepEqual(sections.found, ["state", "decisions", "checks", "next"]);
		assert.deepEqual(sections.missing, ["goal", "files"]);
	});

	it("reports an unrecognised custom format as no headings at all", () => {
		const sections = scanStateSections("state: in progress\nfiles: none\n");
		assert.deepEqual(sections.found, []);
		assert.equal(sections.missing.length, 6);
		assert.equal(sections.headings, 0);
	});

	it("recognises the Chinese canonical template", () => {
		const sections = scanStateSections(
			"# 交接\n## 目标\n## 状态\n## 决策\n## 文件\n## 检查\n## 下一步\n",
		);
		assert.deepEqual(sections.missing, []);
		assert.equal(sections.headings, 7);
	});

	it("recognises English structural headings from a foreign template", () => {
		const sections = scanStateSections(
			"# HANDOFF\n## Snapshot\n## Gates\n## Map\n## Open work\n## Sharp edges\n",
		);
		assert.deepEqual(sections.found, ["state", "files", "checks", "next"]);
		assert.deepEqual(sections.missing, ["goal", "decisions"]);
	});

	it("does not let Roadmap count as the files section", () => {
		const sections = scanStateSections("# Roadmap\n## Next\n");
		assert.deepEqual(sections.found, ["next"]);
	});

	it("collapses a foreign template with many headings and one match", () => {
		const sections = scanStateSections(
			"# HANDOFF\n## Status\n## Контекст\n## Ритуал\n## Стенд\n## Легенда\n## Словарь\n",
		);
		assert.deepEqual(sections.found, ["state"]);
		assert.equal(sections.headings, 7);
		assert.equal(isForeignStateFormat(sections), true);
	});

	it("keeps per-section warnings for a short state file", () => {
		const sections = scanStateSections("# Передача\n## Цель\n");
		assert.equal(isForeignStateFormat(sections), false);
		assert.equal(sections.missing.length, 5);
	});
});
