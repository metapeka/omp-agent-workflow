# Передача: OAW (`omp-agent-workflow`)

Дата: 2026-12-05. Репозиторий: `~/projects/omp-agent-workflow`, `main`.
OAW — короткое имя продукта; `workflow` — только режимы и ключи
(`workflowMode`, статус-ключ). Вики — `docs/README.md`; backlog — `TODO.md`.

## Цель

Context guard, ручной и автоматический handoff, оркестратор задач и
экономика сессий без обязательных внешних сервисов. Продукт живёт без
Orca; Orca — best-effort опция.

## Сейчас (кратко для новой сессии)

- Версия `1.0.4` в `main`, **не опубликована**: preflight закрывает свои
  находки квизом. Push/tag/release — только по разрешению владельца.
  Заметки — `docs/release-notes-1.0.4.md`.
- Что в 1.0.4: карточка первого коммита в репозитории без коммитов
  (раньше `git: нет коммитов` давал пустое меню), создание канонического
  `HANDOFF.md` и дописывание только недостающих разделов (чужой шаблон не
  трогается), подтверждение `/handoff-new` при блокерах (preflight first /
  proceed / cancel), `Сейчас` как раздел state, `omp-yoda --version` без
  supervisor. `npm run verify` — 428 тестов.
- Последний опубликованный релиз — `1.0.2` (`8208966`, `main` =
  `origin/main`, тег/release/tarball, CI и Pages зелёные). `1.0.3`
  (quality gate RU/EN/ZH) и `1.0.4` ждут публикации.
- Живьём проверено 2026-12-05 под OMP 19.4.4: extension load, статус-ключ
  (`YODA-SUP · SUP OFF · ⚠ HANDOFF`), session info, handoff-маркер
  `reason: context`, preflight-таблица и квиз (state create, первый
  коммит, `Ask · 0 of 2`), `/handoff-new` (карточка блокеров, отмена,
  preflight-first; happy path — новый JSONL с `parentSession` и
  `customType:"handoff"`), `/wrap`, off-выключатель, `doctor --json`,
  `economics --json`, `omp-cache-monitor costs --json`.
- Открыто: публикация npm/marketplace (D10), живой прогон приёмки
  `external` (C1, `docs/acceptance-ensemble.md`; нужен ответ Ensemble),
  машиночитаемый `agent-team status --json`, ответ Orca по
  [stablyai/orca#47665](https://github.com/stablyai/orca/issues/47665).

## Состояние

- `main` на коммите 1.0.4 (ff-merge `feat/quiz-actions`), дерево чистое,
  кроме личного `PROJECT.md` (untracked, не трогать).
- 1.0.4 код: `index.ts` — `runPreflightFlow` (общий цикл
  таблица → квиз → действия → итог), `askHandoffBlockers`, карточки
  `state` (create/append), первый коммит через `symbolic-ref` (unborn
  HEAD), `performStateFix`; `lib/state-sections.ts` — `Сейчас` и
  `STATE_SECTION_TITLES`; `bin/omp-yoda` — `--version/--help` без
  supervisor; тесты — `preflight-actions`, `context-guard`,
  `state-sections`, `presets`.
- 1.0.3: quality gate без ложных warn — синонимы RU/EN/ZH,
  свёртка «≥ 6 заголовков при ≤ 1 узнанном» в строку `узнано N/6`.
- 1.0.2: preflight в чужом репозитории — `checks` только при
  `scripts.test`/`typecheck`, пустое меню печатает итог сразу.
- 1.0.1: WIP-патч перед `force`-удалением, `omp-orchestrate refs`,
  копия session JSONL до handoff (`lib/session-archive.ts`),
  `docs/recovery.md`.
- 1.0.0: tarball-установка, CLI под `node_modules` через шимы `bin/` +
  `lib/ts-loader.mjs` (Node ≥ 22.13), `test/package-run.test.mjs`.
- Версии 0.7.x: леджер субагентов (`STATE.budgets.costTotals`, spend в
  `status --json`), `economics --summary`, quality gate 0.7.1,
  spend-handoff (`handoffAtSpendUsd`), marketplace-каталог и
  `docs/comparison.md`, цена границы из `costs --json`.

## Решения (не переделывать)

- Контракт marker/session не меняется: `.omp-handoff-request.json`,
  `.omp-handoff-session.json` (карта по pid), supervisor singleton на
  каталог. `/handoff` — builtin OMP, свой не регистрируем.
- Handoff защищает от потери работы: копия session JSONL делается до
  переключения; сбой копии — warning, не блокер.
- Handoff не трогает git и рабочее дерево; uncommitted work переживает
  смену сессии, и это описывается в state.
- Preflight advisory: находка не блокирует `/handoff-new`, но у каждой
  есть карточка действия или ручной шаг. Чужой шаблон state не
  редактируется. Блокеры без авто-действия остаются ручными.
- Ротация — по контексту и по измеренному spend; проценты от окна
  активной модели, не абсолютные токены.
- Orca только опция (D11): OMP-путь работает без неё, Orca-вызовы
  best-effort с fallback. `execution: external` ведёт Ensemble, OAW
  отказывает `start/verify/finish/rebase` (`external-run`).
- Не парсить внутренности соседних продуктов: только JSON CLI
  (`costs --json`, `schemaVersion: 1`); нет CLI/другая схема — строк нет.
- Контракты и политика — `docs/contracts.md`, `docs/orchestrator.md`,
  `docs/guards.md`; публикация npm/marketplace и смена видимости — только
  решение владельца (D10).

## Файлы

- `index.ts` — context guard, handoff, preflight (flow, карточки, state
  fix), статус-ключ, settings.
- `orchestrator.ts` — extension-команды `/orchestrate`,
  `/orchestrate-stop`, `/wrap`, tool `orchestrator`.
- `lib/state-sections.ts` — синонимы разделов, foreign-формат,
  канонические заголовки.
- `lib/orchestrator/` — plan/state/ledger/wip/refs/wrap/economics.
- `lib/cli/` + `bin/` — `omp-orchestrate`, `omp-preset`,
  `omp-next-session`, `omp-yoda`, `omp-handoff-supervisor`.
- `lib/session-metrics.ts`, `lib/costs-client.ts`, `lib/session-archive.ts`.
- `docs/` — вики, guard-карта, recovery, acceptance, release notes.
- Тесты: `context-guard`, `preflight-actions`, `state-sections`,
  `presets`, `doctor`, `orchestrator*`, `wrap`, `package-run`.

## Проверки

```bash
npm run verify          # check:names + тесты + typecheck (428 тестов)
omp --no-extensions -e ./index.ts --no-session --mode json \
  -p 'Reply with exactly: OK'          # exit 0, stderr пуст
omp plugin list && omp plugin doctor
node bin/omp-orchestrate doctor --json # schemaVersion 1
node bin/omp-orchestrate status --json # без AUTOPLAN — exit 1
bin/omp-yoda --version                 # supervisor не поднимается
```

- Живой TUI (OMP 19.4.4): статус-ключ, `/handoff-preflight` (таблица,
  квиз, state create, первый коммит), `/handoff-new` (карточка блокеров,
  отмена, happy path), `/wrap`, `OMP_WORKFLOW_MODE=off`.
- `doctor --strict` падает только на размере state; этот файл держать
  < 24 000 символов (лимит встраивания — 32 000).

## Дальше

1. Публикация `v1.0.3` и `v1.0.4` (push, tag, release, tarball asset) —
   после разрешения владельца; npm/marketplace — отдельно (D10).
2. Живой прогон `execution: external` по `docs/acceptance-ensemble.md`;
   без JSON-статуса Ensemble C1 остаётся `warn`.
3. Повторить TUI-прогон, если меняются preflight/handoff/status-ключ.
4. Ответ Orca по #47665; до него cleanup worktree — только снаружи
   удаляемого каталога и без живых PTY (инцидент 2026-11-23).
5. F4 `--plan-yolo` — только после замера; opt-out quality gate маркером —
   решение владельца.
6. Не начинать работу без обновления этого файла и `TODO.md`.

## Риски

- OMP при `newSession` удаляет JSONL родителя. С 1.0.1 копия пишется в
  `$XDG_STATE_HOME/omp-agent-workflow/sessions/` (права 600) при запросе
  handoff и перед `/handoff-new`; сбой — warning. Копии не чистятся и
  содержат переписку — удалять вручную перед передачей машины.
- `AUTOPLAN.md` не в `RUNTIME_PATHS`: грязный план — блокер preflight с
  предложением коммита; локальный план — через `.gitignore`.
- CLI под `node_modules`: только strip-типы (без JSX/декораторов), без
  source map; установка без резолвимого OMP loader игнорирует Settings,
  работает env fallback.
- `costs --json` — отдельный CLI соседнего продукта; bin в PATH не
  добавляется. Нет команды/timeout/schema mismatch — строк нет, preflight
  не падает. Цена — фактический `usage.cost.total`, не ставка каталога.
- Spend-триггер видит только записанное в JSONL: провайдер без
  `usage.cost.total` даёт spend 0; offset-чтение привязано к пути файла,
  перезапись на месте — `restarted`, компакция — пересчёт.
- Preflight — эвристика: commit/merge меняют репозиторий (merge только
  ff-only в чистый `main` worktree, commit без `.omp-handoff-*`); quality
  gate может дать лишний/пропущенный раздел на нестандартном, но
  осмысленном state.
- Инцидент 2026-11-23: `orca worktree rm` из терминала внутри удаляемого
  worktree шлёт SIGTERM. Сначала выйти из сессии и закрыть PTY, затем
  удалять из base-репозитория; ветка остаётся, tip — в backup-ref.
