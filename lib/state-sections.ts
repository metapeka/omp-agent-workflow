/**
 * Ключевые разделы `HANDOFF.md` (README: цель, состояние, решения, файлы,
 * проверки, следующий шаг). Проверка advisory: заголовки узнаются по
 * синонимам — русский канон, английские структурные слова и китайский
 * канон; содержимое код-блоков не считается.
 *
 * Два случая сворачиваются вызывающим в одну строку, чтобы чужой шаблон не
 * утонул в предупреждениях: нет ни одного узнаваемого раздела и «узнан один
 * раздел при шести и более заголовках» — файл ведётся по своему шаблону, а не
 * по шаблону OAW.
 */

export type StateSectionKey =
	| "goal"
	| "state"
	| "decisions"
	| "files"
	| "checks"
	| "next";

export const STATE_SECTION_ORDER: readonly StateSectionKey[] = [
	"goal",
	"state",
	"decisions",
	"files",
	"checks",
	"next",
];

export const STATE_SECTION_LABELS: Record<StateSectionKey, string> = {
	goal: "цель",
	state: "состояние",
	decisions: "решения",
	files: "файлы",
	checks: "проверки",
	next: "дальше",
};

/** Канонические заголовки: их пишет preflight, когда создаёт/дополняет state. */
export const STATE_SECTION_TITLES: Record<StateSectionKey, string> = {
	goal: "Цель",
	state: "Состояние",
	decisions: "Решения",
	files: "Файлы",
	checks: "Проверки",
	next: "Дальше",
};

/**
 * Синонимы сгруппированы по смыслу раздела, а не по языку. Короткие
 * английские слова держатся на границах слов (`\bmap\b`), иначе `Roadmap`
 * засчитывался бы как «файлы»; русские и китайские — подстрокой.
 */
const PATTERNS: Record<StateSectionKey, RegExp> = {
	goal: /цел|goal|purpose|objective|мисси|\baim\b|overview|target|目标|目的|目標/i,
	state: /состоян|готов|статус|прогресс|итог|закрыт|включен|state|status|progress|summary|snapshot|current|текущ|сейчас|状态|狀態|现况|現況|概况|概況/i,
	decisions: /решени|договор|вывод|decision|\badr\b|(?:^|\W)d\d+\b|决策|決策|决定|決定|结论|結論/i,
	files: /файл|где что|структур|layout|\bfiles?\b|\bpaths?\b|\bmodules?\b|компонент|\bmap\b|\btree\b|\bdirectory\b|文件|檔案|目录|目錄|结构|結構/i,
	checks: /проверк|проверен|тест|\bchecks?\b|\bchecked\b|\bchecklist\b|\btests?\b|\btesting\b|\bverif(?:y|ied|ication)\b|валидац|\bgates?\b|检查|檢查|测试|測試|验证|驗證/i,
	next: /следующ|дальше|открыт|что делать|\bnext\b|\btodo\b|roadmap|шаг|\bopen\b|outstanding|pending|\brisks?\b|sharp edges|ловушк|gotcha|caveat|pitfall|遗留|遺留|下一步|后续|後續|待办|待辦/i,
};

export interface StateSections {
	found: StateSectionKey[];
	missing: StateSectionKey[];
	/** ATX-заголовки вне fenced-блоков, включая титул: по нему решается свёртка. */
	headings: number;
}

/** Заголовки ATX вне fenced-блоков; инлайн-разметка срезается. */
function headings(text: string): string[] {
	const result: string[] = [];
	let fence: string | null = null;
	for (const line of text.split(/\r?\n/)) {
		const fenceLine = /^\s*(`{3,}|~{3,})/.exec(line);
		if (fenceLine) {
			const marker = fenceLine[1][0];
			if (fence === null) fence = marker;
			else if (fence === marker) fence = null;
			continue;
		}
		if (fence !== null) continue;
		const heading = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
		if (heading) result.push(heading[1].replace(/[`*_]/g, ""));
	}
	return result;
}

export function scanStateSections(text: string): StateSections {
	const list = headings(text);
	const found = new Set<StateSectionKey>();
	for (const heading of list) {
		for (const key of STATE_SECTION_ORDER) {
			if (PATTERNS[key].test(heading)) found.add(key);
		}
	}
	return {
		found: STATE_SECTION_ORDER.filter((key) => found.has(key)),
		missing: STATE_SECTION_ORDER.filter((key) => !found.has(key)),
		headings: list.length,
	};
}

/**
 * Файл ведётся по чужому шаблону: ни один раздел не узнан или при шести и
 * более заголовках узнан только один. Один такой случай — одна строка warn.
 */
export function isForeignStateFormat(sections: StateSections): boolean {
	return (
		sections.found.length === 0 ||
		(sections.found.length < 2 && sections.headings >= 6)
	);
}
