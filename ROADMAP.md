# ROADMAP — omp-agent-workflow

Дата: 2026-11-27. Версия: `1.0.3` (в `main`, не опубликована). Статус: context guard, handoff, режимы,
orchestrator/subagent-петля, `/wrap`, supervisor singleton, additive
Orca-интеграция, Settings, handoff guards, kill switch, advisory
`next-session:`, CLI JSON v1 и `doctor`, `execution`, пресеты, метрики
preflight, flight recorder в запросе HANDOFF, табличный вывод preflight,
действие `push` в меню, цена границы из `costs --json`, отчёт
`omp-orchestrate economics` «до/после handoff» и его `--summary`
(0.7.2), каталог маркетплейса OMP и страница сравнения (0.7.3) готовы;
релиз 1.0.0 — установка из tarball проверена, релизные заметки написаны;
1.0.1 — WIP-снимок перед `force`-удалением и `omp-orchestrate refs`;
1.0.2 — preflight в чужом репозитории (меню без no-op проверок, итог без
диалога, синонимы разделов state); 1.0.3 — quality gate без ложных warn
на чужих языках (EN-структурные заголовки, ZH-канон, свёртка чужого
шаблона в одну строку `узнано N/6`); публикация в npm/marketplace — по
решению владельца.
Оперативный список — `TODO.md`.

## Принципы

- OMP first: Orca — опциональная среда (`terminal`, `worktree`, `status`),
  не зависимость. Любой Orca-вызов best-effort с fallback (D11).
- Детерминированная политика вместо «модель почувствовала»: пороги, границы
  задач, бюджеты и stop-gates.
- Один агент — один worktree; main остаётся известным хорошим состоянием.
- Handoff сохраняет решения и проверки, а не сырые логи.
- Продукт read-only по отношению к чужому коду: не греет кэш, не меняет
  промпты, не тратит деньги без задачи.

## Рынок и аналоги (2026-11-23)

Обзор публичных экосистем — [docs/research/market-landscape.md](docs/research/market-landscape.md)
([RU](docs/research/market-landscape.ru.md), [ZH](docs/research/market-landscape.zh-CN.md)).

- Прямого аналога нет; отдельные половины (guard/handoff и оркестрация)
  переполнены.
- OMP builtin уже содержит `/handoff`, авто-компакцию, `--max-cost` и
  `omp worktree add|list|clear`; наш продукт строится поверх.
- Уникальны: supervisor вне процесса, лестница режимов, детерминированный
  plan/state с бюджетами и stop-gates, cleanup guard с backup-ref.
- Следствие: не продавать handoff как дифференциатор; инвестировать в
  discovery (marketplace-каталог, сравнение) и в уникальную связку.

## Этап 0.1 — context guard (готово)

- Warning 35%, предложение HANDOFF 50%.
- `/handoff` — компакция с инструкциями сохранить цель, решения, файлы,
  проверки, блокеры и следующие шаги.
- Свой статус — только ключ `workflow` (0.5.12); native `context_pct` не
  дублируется.

## Этап 0.2 — automatic handoff (готово)

- Session info `.omp-handoff-session.json`: terminal handle, session file,
  cwd, pid.
- Marker `.omp-handoff-request.json`: reason, `sessionFile`.
- Supervisor читает marker, ждёт idle, отправляет `/handoff-new` через
  `orca terminal send`, затем continuation prompt.
- Cooldown 300 с и stale-marker guard против цикла.
- E2E в Orca: marker → supervisor → `/handoff-new` → новая сессия прочитала
  `HANDOFF.md`.

## Этап 0.3 — режимы Yoda (готово)

- `OMP_WORKFLOW_MODE=manual|assisted|yoda|yoda-supervised`.
- `yoda` — handoff 55%, auto-compaction fallback 70%.
- `yoda-supervised` — то же плюс внешний supervisor.
- `manual` выключает оба действия; `assisted` сохраняет прежнее поведение
  (auto 60%, без handoff).
- Launcher `bin/omp-yoda`.

## Этап 0.4 — standalone project (готово)

- [x] Отдельный git-репозиторий `~/projects/omp-agent-workflow`.
- [x] Регистрация проекта в Orca.
- [x] Перенос launcher в `bin/omp-yoda`.
- [x] `AGENTS.md`, `ROADMAP.md`, `HANDOFF.md`, CI.
- [x] Remote/GitHub: публичный репозиторий, CI, release `v0.5.14`.
- [x] Английский README + китайский и русский переводы, диаграммы, скриншоты.
- [ ] npm/marketplace — только по решению владельца.

## Этап 0.5 — orchestrator и subagent-петля (готово)

Дизайн и контракт: `docs/orchestrator.md`; решения — `docs/decisions.md`.

- [x] Дизайн: `AUTOPLAN.md` (JSON-блоки), `STATE.json`, действия, политика,
      бюджеты, stop-gates, handoff на границе.
- [x] Зафиксированы факты OMP API и ограничения — `docs/architecture.md`.
- [x] Этап A: `plan.ts`, `state.ts`, `budgets.ts`, `policy.ts` + unit-тесты.
- [x] Этап B: `cost.ts`, `worktrees.ts`, `actions.ts`,
      `bin/omp-orchestrate` + integration.
- [x] Этап C: `orchestrator.ts` (tool, `/orchestrate`, hooks), второй entry.
- [x] Этап D: E2E acceptance на 3 задачи, handoff на границе, stop-gate,
      версия `0.5.0`. Live TUI E2E: T1/T2 → handoff → T3 → plan-done.
- Orchestrator (main) читает `AUTOPLAN.md`/`HANDOFF.md`, выбирает задачу,
  спавнит implementer/verifier/reviewer/scout, мержит и обновляет state.
- `STATE.json`: current task, branch, commit, status, context %, spend, last
  handoff, stop reason; не коммитится.
- Бюджеты: `maxTasksPerSession`, `maxSpendUsd`, `maxMinutes`.
- Handoff на границе задачи; аварийная компакция на 70% (0.3).
- Acceptance: N задач подряд с тестами/typecheck; handoff не теряет state;
  stop-gate останавливает работу с причиной.

## Этап 0.5.1 — wrap wizard (готово)

- [x] `/wrap` в `orchestrator.ts` + `lib/orchestrator/wrap.ts`.
- [x] Карточки: handoff, update `HANDOFF.md`, cleanup merged worktree,
      следующий worktree, ретро-review; publish отключён.
- [x] Safety: только merged+clean+не текущий worktree, без live-процесса,
      повторная проверка под lock, без `--force`/`-D`.
- [x] Тесты core/extension; docs `docs/wrap.md`.
- Текущий worktree не удаляется из процесса: инструкция после выхода.

## Этап 0.5.2 — supervisor singleton (готово)

- [x] Lock-dir `.omp-handoff-supervisor.lock/` рядом с marker; `owner.json`
      (`pid`, `dir`, `startedAt`).
- [x] Второй supervisor для того же `--dir` выходит с кодом 0, marker цел.
- [x] Stale lock по мёртвому pid перехватывается; lock снимается на
      exit/SIGINT/SIGTERM/SIGHUP.
- [x] Тесты: live lock, stale reclaim, normal exit; runbook и артефакты.

## Этап 0.5.3 — additive Orca-интеграция (готово)

- [x] `/wrap` cleanup: live-терминалы Orca через `orca terminal list --json`
      (connected, не orphaned) вместе с `/proc` fallback.
- [x] Supervisor preflight: `orca terminal show --terminal <handle> --json`;
      мёртвый handle → ошибка, marker сохранён.
- [x] Launcher: warning, если Orca runtime недоступен; OMP всё равно стартует.
- [x] `ORCA_CLI_COMMAND` учитывается в `/wrap` и launcher.
- [x] D11: OMP first, Orca additive; anti-goals зафиксированы.

## Этап 0.5.4 — Settings (готово)

- [x] `omp.settings` в manifest: 9 ключей (mode, пороги, cooldown, Orca,
      supervisor).
- [x] `lib/workflow-settings.ts`: Settings > env > режим/дефолт; 0 = off.
- [x] Extension читает на `session_start`; `/wrap` учитывает `orcaEnabled`.
- [x] Launcher читает настройки, пропускает supervisor при выключении,
      передаёт `OMP_ORCA_*`/`OMP_SUPERVISOR_ENABLED`.
- [x] Supervisor: `orcaEnabled`/`supervisorEnabled` gate, `orcaPreflight`.
- [x] D12, тесты settings (6) и supervisor (2); docs.

## Этап 0.5.5 — Settings для supervisor (готово)

- [x] `continuePrompt` — настраиваемый текст новой сессии (`/handoff-new`,
      continuation prompt supervisor'а).
- [x] `supervisorRetries` — попытки send/preflight (env/CLI).
- [x] `supervisorLogLevel` — `quiet`/`info`/`debug`; lifecycle-логи под гейтом.
- [x] Launcher передаёт настройки через `OMP_HANDOFF_PROMPT`,
      `OMP_SUPERVISOR_RETRIES`, `OMP_SUPERVISOR_LOG_LEVEL`.
- [x] Тесты settings/supervisor; docs.

## Этап 0.5.6 — `/handoff-preflight` (готово)

- [x] Read-only команда: `HANDOFF.md`, чистое дерево, ветка/upstream,
      влитие в `main`, stale marker.
- [x] Блокеры и warnings разделены; ничего не пишет и не чинит.
- [x] Тесты на временных git-репозиториях; docs (README, contracts,
      operations, architecture).

## Этап 0.5.7 — preflight hardening (готово)

- [x] Ошибка git-репозитория отличается от «не репозиторий»; нет коммитов —
      отдельный блокер.
- [x] Ошибка `rev-list` upstream даёт warning, а не тихо пропадает.
- [x] `/handoff-preflight [файл]` учитывает аргумент, как `/handoff-new`.
- [x] git-вызовы с timeout 10 с; блокеры advisory (явно в docs).
- [x] Тесты: upstream ahead/behind/synced, detached, merged, custom state.

## Этап 0.5.8 — state в новую сессию (готово)

- [x] `/handoff-new` встраивает содержимое state-файла в custom message
      вместе с `continuePrompt`, а не передаёт только prompt.
- [x] Лимит 64 000 символов; при превышении — маркер обрезки с полным
      размером и путём файла; surrogate pair не разрывается.
      (0.5.15: снижен до 32 000 символов после замера `omp toks`.)
- [x] Ошибка чтения — fallback: prompt + просьба прочитать файл самому.
- [x] Тесты: контент в message, обрезка, альтернативный `[файл]`, fallback.
- [x] Документировано: `cwd` новой сессии — `ctx.cwd`.

## Этап 0.5.9 — чек-лист preflight (готово)

- [x] `/handoff-preflight` показывает интерактивный чек-лист: задача,
      коммиты, merge, worktree, `HANDOFF.md`, тесты/typecheck.
- [x] Неотмеченные пункты выводятся перед таблицей с уровнем warning.
- [x] Отмена диалога останавливает команду; без `askDialog` меню
      пропускается, таблица выводится сразу.
- [x] Команда по-прежнему read-only и останавливается после таблицы;
      `/handoff-new` запускается отдельно.
- [x] Тесты: чек-лист, все пункты отмечены, отмена; docs и версия.

## Этап 0.5.10 — действия preflight (готово)

- [x] `/handoff-preflight` — меню действий «Сделать / Пропустить»: проверки,
      commit, ff-merge.
- [x] Проверки: `npm run test`/`typecheck`, если скрипты есть.
- [x] Commit: `git add -A` + сообщение из `input`; merge: только
      `--ff-only` в чистый `main` worktree.
- [x] Упавшие проверки блокируют выбранные commit/merge в этом запуске.
- [x] Вручную/агентом: завершить задачу, обновить `HANDOFF.md`, убрать
      worktree после выхода.
- [x] Отмена меню останавливает команду; без `askDialog` — read-only
      таблица, как раньше.
- [x] Тесты: меню, проверки, commit, ff-merge, блокировка при провале,
      отмена; docs и версия.

## Этап 0.5.11 — preflight: проверка → меню → итог (готово)

- [x] Сначала read-only таблица и вердикт, затем меню.
- [x] В меню только незакрытые действия: checks всегда, commit при грязном
      дереве, merge при невлитой ветке.
- [x] Предвыбрано «Сделать»; «Пропустить» ничего не меняет.
- [x] Итог разбит на «действия», «вручную/агентом», «итог» с свежей
      таблицей и вердиктом.
- [x] Runtime-файлы `.omp-handoff-*` игнорируются в статусе и коммите.
- [x] Тесты: порядок, динамическое меню, runtime-файлы, итоговый формат.

## Этап 0.5.12 — ключ `workflow` в статус-строке (готово)

- [x] `statusEnabled` — 13-й ключ Settings, env `OMP_STATUS_ENABLED`.
- [x] Ключ `workflow`: `YODA`/`YODA-SUP` по режиму, `⚠ HANDOFF` по порогу
      или marker текущей сессии.
- [x] Stale marker другой сессии игнорируется; статус пересчитывается на
      `session_start`/`session_switch`, `turn_end`/`agent_end`,
      `session_compact`.
- [x] `statusEnabled=false` очищает ключ; native `context_pct` не дублируется.
- [x] Тесты, typecheck, README/вики/runbook.

## Этап 0.5.13 — P2-статус: supervisor и задача (готово)

- [x] `SUP OFF` в `yoda-supervised`, если lock/pid supervisor'а не найден.
- [x] `T2 verify` — `STATE.json.run.active` + `current`; статусы
      `run`/`verify`/`review`/`fail`.
- [x] Порядок: режим → `SUP OFF` → задача → `⚠ HANDOFF`; один ключ.
- [x] Тесты на live/dead supervisor, active/inactive run; docs.

## Этап 0.5.14 — безопасный cleanup worktree (готово)

- [x] `removeWorktree`: merged, clean (или явный `force`), не base/current,
      нет процессов с cwd внутри и живых терминалов Orca.
- [x] Без `--delete-branch`/`--force` по умолчанию; ветка остаётся, tip —
      `refs/omp-worktree-backup/*`; явное удаление — только `git branch -d`.
- [x] Retry failed-задачи: `force` + `requireMerged: false`; старая ветка
      переименовывается в `<branch>-failed-<timestamp>`, retry — с чистой.
- [x] Причина: `orca worktree rm` останавливает PTY target (SIGTERM живой
      сессии); зафиксировано в HANDOFF и D13.
- [x] Тесты (`test/worktree-remove.test.mjs`), typecheck, AGENTS/README/docs.

## Этап 0.5.15 — handoff guards (готово)

- [x] State 32 000 символов вместо 64 000: `omp toks` на русском даёт
      2.1–3.0 символа/токен, прежний комментарий «≈16k токенов» занижал
      расход в 1.3–1.9 раза.
- [x] `yoda-supervised`: на пороге handoff проверять lock/pid supervisor'а и
      каталог lock; warning с командой запуска, один раз на порог.
- [x] Пустой `ORCA_TERMINAL_HANDLE` → `null` в session info и warning, что
      automatic handoff не сработает.
- [x] Повтор запроса HANDOFF через 2 завершённых хода без marker; максимум
      3 запроса, затем статус `⚠ HANDOFF` без новых ходов.
- [x] README/AGENTS/docs: проценты относительны окна модели, примеры для
      1M и 100k.
- [x] Тесты на warning/retry/terminal handle, типаж-чек, docs.

## Этап 0.5.16 — session info по сессиям (готово)

- [x] `.omp-handoff-session.json` — карта `{sessions}`; merge по `pid`,
  живые чужие записи сохраняются, мёртвые вычищаются.
- [x] Lock `.omp-handoff-session.lock/` и атомарная запись temp+rename.
- [x] Supervisor выбирает запись по `marker.sessionFile`, dead pid не
  перехватывает marker живой сессии; flat 0.5.15 читается.
- [x] `lib/session-info.ts`, тесты двух сессий и одноразового запуска,
  typecheck, docs/contracts.

## Этап 0.5.17 — fallback-компакция (готово)

- [x] `checkAuto` больше не блокируется навсегда после запроса handoff:
  ждёт только неисчерпанные повторы или marker у живого supervisor.
- [x] После 3 запросов без marker или при marker без живого supervisor
  компакция срабатывает на `autoCompactPercent`.
- [x] Тесты: fallback после повторов и блокировка при живом supervisor;
  typecheck, docs.

## Этап 0.5.18 — kill switch (готово)

- [x] `workflowMode: off` в Settings и `OMP_WORKFLOW_MODE=off`; env `off`
  побеждает Settings, явные пороги игнорируются.
- [x] В off плагин молчит: без статус-ключа, предупреждений, session info,
  handoff-запросов и авто-компакции; команды остаются явными действиями.
- [x] `bin/omp-yoda` при off делает `exec omp` без supervisor и без
  env-порогов.
- [x] Тесты: разрешение настроек, тишина статуса, отсутствие side effects;
  docs/contracts, README (EN/RU/ZH), yoda-workflow.

## Этап 0.5.19 — advisory `next-session:` (готово)

- [x] `lib/next-session.ts`: fail-closed разбор строки (`v=1`, `ts` 24 ч,
      модель по `omp models --json`, `thinking` → `auto` вне каталога,
      `mode`/`reason` с валидацией, неизвестные ключи сохраняются).
- [x] `bin/omp-next-session` + `bin/omp-yoda`: `--model`/`--thinking`
      добавляются при старте; явные флаги пользователя выигрывают,
      непроверенная модель не применяется; пустой вывод — no-op.
- [x] `/handoff-preflight` показывает строку и валидность, ничего не
      переключает; модель внутри сессии не меняется.
- [x] D14: Settings-ключ и статус-строка не меняются; F2-пресеты —
      отдельное решение.
- [x] Тесты: 9 специфицированных кейсов + CLI/launcher; docs/contracts.

## Этап 0.5.20 — CLI JSON v1 и `doctor` (готово)

- [x] `status --json` получает верхнее `schemaVersion: 1`; стабильные поля
      зафиксированы в `docs/contracts.md`.
- [x] `bin/omp-orchestrate doctor [--json] [--strict]`: 16 read-only
      проверок в фиксированном порядке, каждый проб ≤ 2 с, без сети;
      отсутствие Orca/agent-team/cache-monitor — warn/skip; битые
      настройки/план/state — fail.
- [x] `--strict` повышает warn до fail; exit 0 без fail, 1 с fail;
      `--json` — `schemaVersion`/`ok`/`summary`/`checks[]`.
- [x] Тесты: golden-порядок и уровни, PATH-шимы, no-Orca exit 0, strict,
      битые входы, `off`, ensemble two-owners, CLI, отсутствие путей в
      `detail`.

## Этап 0.5.21 — `execution: omp|external` (готово)

- [x] `plan.execution`: без поля — `omp` и прежний hash; `external` —
  владелец задач Ensemble; неизвестное значение — `PlanError`.
- [x] `start/verify/finish/rebase` при `external` → stop `external-run`
  до lock/state/worktree; `status`/`next`/`doctor`/handoff работают.
- [x] `doctor`: external без активного прогона — warn; активный — pass;
  вместе с `STATE.run.active` — `two owners`.
- [x] Тесты: legacy hash, explicit-значения, отказы четырёх действий без
  state/worktree, CLI start, doctor warn/pass; D15 и docs.

## Этап 0.5.22 — пресеты запуска (готово)

- [x] `lib/presets.ts`: `routine`/`plan`/`review`/`budget` — модель,
  thinking, пороги, continue prompt; единственная таблица значений.
- [x] Settings `workflowPreset` (14-й ключ) и `--preset` launcher'а; env
  fallback `OMP_WORKFLOW_PRESET`, launcher-override `OMP_PRESET_OVERRIDE`.
- [x] Приоритет Settings > env > пресет > режим; явный `--preset` важнее
  Settings и отменяет advisory; модель — только по `omp models --json`.
- [x] Тесты: таблица, приоритеты, `off`, флаги, CLI; docs и D16.

## Этап 0.5.23 — F3 метрики preflight (готово)

- [x] `lib/session-metrics.ts`: чанковое чтение root session JSONL,
      `message.assistant.usage` только (служебные `model_usage` — не чат),
      cache hit, reasoning share, spend.
- [x] Preflight: размер state против 32k (warn > 24k), строки `usage`,
      прогресс плана с gate/deps, attempts, run spend против бюджета;
      отсутствие `AUTOPLAN.md` — pass.
- [x] Цена границы — вынесена в 0.6.0: реализация в preflight через
      `omp-cache-monitor costs --json` (медиана холодных/тёплых ходов).
- [x] Тесты (`test/session-metrics.test.mjs`), docs и CHANGELOG.

## Этап 0.5.24 — flight recorder в запросе HANDOFF (готово)

- [x] `workingTreeSnapshot()` (read-only, 3 git-вызова с timeout 3 с):
      ветка, короткий HEAD, до 6 незакоммиченных путей, остальное — «и ещё
      N»; runtime `.omp-handoff-*` исключены; чистое дерево — «изменений
      нет»; вне git — строка опускается.
- [x] Снимок вставляется в текст запроса HANDOFF; контракт marker/session
      не меняется, в новую сессию снимок не попадает.
- [x] Тесты: грязное/чистое дерево, вне git, исключение runtime-файлов.
- [x] `docs/guards.md` — карта защит и точек в цикле; вики, `handoff-flow`,
      FAQ, contracts, README EN/RU/ZH, CHANGELOG.

## Этап 0.5.25 — табличный вывод preflight (готово)

- [x] Вариант C: таблица `GROUP  ST  DETAIL` с шириной колонки по
      содержимому, переносом длинных деталей и вердиктом отдельной строкой.
- [x] Вариант D как fallback уже 70 колонок: группы с иконками, вердикт и
      счётчики сверху, без выравнивания.
- [x] Глифы из `theme.symbol` (unicode/nerd/ascii), unicode-фолбэк для
      headless; действия и вердикт используют тот же набор (`✔ ⦸ ✘`).
- [x] Тесты: таблица, группы, ascii, перенос, ширина колонок; assertions
      команд не зависят от режима рендера. Docs: `commands.md`, FAQ, вики.

## Этап 0.5.26 — push в меню preflight (готово)

- [x] Действие `push` предлагается только при наличии upstream и
      незапушенных коммитов; `git push` без `--force`, timeout 120 с.
- [x] Отказ remote — ошибка без сдвига ref; нет upstream — действия нет,
      warning остаётся; push только по явному выбору в меню.
- [x] Упавшие проверки или commit пропускают push в этом запуске.
- [x] Тесты: успешный push сверяет remote ref с HEAD, synced — без
      действия, rejected — ref на месте, skip после провала проверок.

## Этап 0.6 — экономика handoff (P2)

- [x] `omp-cache-monitor costs --json` v1 — реализовано в cache-monitor
      0.11.0 (`5c9eeb8`); OAW не парсит его внутренности.
- [x] Цена границы в `/handoff-preflight` (0.6.0): медиана холодных ходов
      (`cacheRead == 0` после первого) против тёплых, разрез по моделям при
      >1 модели, graceful skip без CLI.
- [x] Стоимость компакции и влияние на hit rate «до/после handoff» — 0.6.1:
      `omp-orchestrate economics` (цепочка по `parentSession`, граница только
      у ребёнка с маркером `handoff`, окна ходов, hit rate, цена первого хода,
      `recoveryTurns`, детектор компакций по JSONL). Компакций в локальных
      данных нет (`compactionEpoch` = 0) — вывод data-gated: детектор есть,
      отчёт честно пишет «нет записей»; деньги компакций не выдумываются.
- [x] JSON `schemaVersion: 1` и graceful skip без cache-monitor (exit 0) —
      контракт CLI, как у `doctor`.
- Не добавлять TTL или warming без данных провайдера.

## Этап 0.7 — продукт после 0.6 (план 2026-11-27)

Основание — `docs/research/market-landscape.md` и
`omp-cache-monitor/docs/research/cache-extensions.md`. Берём только
проверяемые пробелы; визуальные, платные и недоказуемые на текущем
провайдере фичи отклонены.

- [x] **0.7.0 Spend-aware handoff.** Settings `handoffAtSpendUsd` (15-й
      ключ) и env `OMP_HANDOFF_AT_USD`; `0`/`off` = выключено. Триггер
      handoff по фактическому `usage.cost.total` сессии (инкрементальные
      offsets, без полного перечитывания JSONL каждый ход); тот же
      cooldown, supervisor и `⚠ HANDOFF`; причина в marker — `spend`.
      Деньги только измеренные, не оценка по прайсу.
- [x] **0.7.1 Quality gate в preflight.** Advisory-warning, если в
      `HANDOFF.md` нет ключевых секций (цель/состояние/решения/файлы/
      проверки/дальше) или после обновления state была компакция. Ничего
      не блокирует, кастомные форматы не ломаются.
- [x] **0.7.2 `economics --summary`.** Агрегат по всей цепочке: сессии,
      handoff'ы, границы, измеренный spend, медиана цены хода, средняя цена
      первого хода на границе (с отношением к обычному ходу) и тренд hit
      rate по окнам «до/после»; аддитивное поле `summary` в JSON, блок
      `Сводка:` в тексте, без флага отчёт прежний; поверх готового
      `omp-orchestrate economics`.
- [x] **0.7.3 Discovery.** `.omp-plugin/marketplace.json` (каталог
      `metapeka-omp`, `source: "./"`, версия сверяется тестом с
      `package.json`) и страница сравнения `docs/comparison.md`
      (EN/RU/ZH): против встроенных средств OMP и ближайших плагинов,
      «что выбрать», самопроверка, установка из маркетплейса; ссылки из
      README EN/RU/ZH и вики. npm/marketplace-публикация не выполнялась —
      только с явного разрешения владельца.
- [x] **0.7.4 Ledger субагентов.** Леджер: вклад каждого session-файла в
      `STATE.budgets.costTotals` (root, вложенные subagent-сессии, сессии
      после handoff), `spendUsd` = Σ вкладов; перезапись на месте
      (компакция) заменяет вклад вместо двойного счёта; хвост прошлой
      сессии дочитывается при смене `run.sessionFile`. `status --json`
      отдаёт аддитивный `spend{measured,spentUsd,limitUsd,remainingUsd,
      exceeded,files[]}`, preflight — ту же проекцию; `next` совпадает с
      гейтом; `start`/`finish` ставят stop `budget-spend`.

Не делаем в 0.7: TTL-countdown без данных провайдера; warming/optimizer
(не read-only, платно); `/compact` payback (ложная модель); TUI-дашборды;
cross-harness handoff; PR-автоматизацию; уведомления.

## Этап 1.0 — release (готово, кроме публикации)

- [x] Английский README; переведён также на русский и китайский.
- [x] Установка из tarball: `npm pack` → распаковка →
      `omp plugin link <dir>/package`. Проверено на 1.0.0: `omp plugin
      list` — 1.0.0, Settings — 15 ключей, `omp plugin doctor --json` — ok,
      extension load — exit 0, `bin/omp-orchestrate doctor --json` —
      exit 0, `bin/omp-yoda --version` — exit 0, `bin/omp-preset
      --preset plan --flags` печатает модель и thinking. В пакет входят
      `.omp-plugin/marketplace.json` и `CONTRIBUTING.md` (83 файла).
- [x] CLI под `node_modules` (Node не снимает типы с файлов там —
      `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`): тела CLI — в
      `lib/cli/*.ts`, шимы `bin/` регистрируют `lib/ts-loader.mjs`
      (`node:module.stripTypeScriptTypes`); один код-путь для клона,
      tarball и `node_modules`, Node ≥ 22.13; тест
      `test/package-run.test.mjs` (3).
- [x] Релизные заметки — `docs/release-notes-1.0.0.md` + запись
      `[1.0.0]` в `CHANGELOG.md`; README EN/RU/ZH получили раздел tarball
      и ссылку на заметки.
- [x] Push `main`, тег и GitHub release `v1.0.0` — опубликованы
      2026-11-27; CI зелёный, Pages задеплоен.
- [x] Живая проверка 1.0.0: TUI (`/handoff-preflight` таблица + меню,
      `/wrap` карточки, `YODA-SUP`, `⚠ HANDOFF`) и automatic handoff E2E
      (marker → `/handoff-new` → continuation, 1.2 с; HANDOFF вложен,
      обрезка 32k).
- [x] CI: один гейт `npm run verify` (теперь `check:names` тоже в CI).
- [x] Release asset: tarball 1.0.0 (83 файла, sha256) приложен к релизу;
      README EN/RU/ZH, runbook и release notes скачивают его, `npm pack` —
      альтернатива из клона.
- [x] Release 1.0.1: WIP-снимок перед `force`-удалением,
      `omp-orchestrate refs`, копия session JSONL до handoff,
      `docs/recovery.md`; тег/release, tarball asset — 2026-11-27.
- [x] Release 1.0.2: preflight в чужом репозитории (меню без no-op
      проверок, итог без диалога, синонимы разделов state); тег/release,
      tarball asset — 2026-11-27.
- [x] 1.0.3: quality gate без ложных warn на чужих языках (EN-структурные
      заголовки, ZH-канон, свёртка чужого шаблона в одну строку
      `узнано N/6`); тесты, docs, заметки
      `docs/release-notes-1.0.3.md`; **не опубликован**.
- [ ] npm/marketplace-публикация — только с явного разрешения владельца
      (D10); следующий отдельный разговор.
- [ ] Push/tag/release `v1.0.3` — по разрешению владельца.

## Назначение агентов

| Задача | Агент |
|---|---|
| Research API/конкурентов | `scout` |
| Реализация в worktree | `task` |
| Ревью поведенческих изменений | `reviewer` |
| Механические правки/данные | `sonic` |
| Top-level план и merge | main |

## Риски

- `ctx.newSession()` доступен только в command context; event-handler не
  может начать новую сессию.
- `getContextUsage()` может вернуть `null` сразу после компакции.
- Supervisor зависит от terminal handle Orca; вне Orca automatic handoff
  недоступен.
- Пороги — эвристика, а не измеренная граница модели.
