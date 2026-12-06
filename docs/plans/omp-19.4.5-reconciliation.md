# План: согласование OAW с OMP 19.4.5

Дата: 2026-12-06.
Статус: **записан, не выполняется**.
База: OAW `1.0.4`, OMP `19.4.5`.

Цель: убрать конкуренцию OAW с нативными механизмами OMP, закрыть
найденные коллизии и сохранить уникальный слой OAW. План не меняет
контракт marker/session 0.3 и не переписывает orchestrator.

## 1. Принятые решения

- **D1. Владелец компакции — OMP.** OAW оставляет себе warning/suggest,
  порог handoff и fresh-session rotation. Свой `ctx.compact` на пороге
  убирается; режим OAW отображается в настройки OMP
  `compaction.enabled`/`compaction.thresholdPercent` (или
  `compaction.thresholdTokens`).
  - `manual` → нативная авто-компакция выключена;
  - `assisted` → `compaction.enabled=true`, порог 60%;
  - `yoda`/`yoda-supervised` → `compaction.enabled=true`, порог 70%;
  - `off` → OMP defaults, OAW ничего не задаёт.
- **D2. `--preset` принадлежит OMP.** Наш launcher больше не перехватывает
  `--preset`; workflow-пресет задаётся `--workflow-preset`. Settings-ключ
  `workflowPreset` остаётся.
- **D3. F4 `--plan-yolo` закрывается как покрытый OMP.** Свой флаг не
  реализуем; `bin/omp-yoda` пробрасывает `--plan-yolo` в OMP.
- **D4. Orchestrator не переписывается в этом плане.** Детерминированный
  `AUTOPLAN.md`/`STATE.json`, одна текущая задача, ff-only merge и
  stop-gates остаются. Использование `task.isolation` и нативных бюджетов —
  отдельный spike после T1.

## 2. Задачи

### T1. P0 — один владелец компакции

**T1.0 Spike (блокирует T1.1).**
Найти штатный способ задать `compaction.enabled` и порог для конкретной
сессии на OMP 19.4.5: extension API (`ctx.*`), `omp config`/`--config`
overlay или env. Зафиксировать вывод в `docs/architecture.md`.
Критерий: способ работает без глобального изменения пользовательского
конфига; при отсутствии — launcher генерирует временный `--config` overlay.

**T1.1 Реализация.**
- В `lib/workflow-settings.ts`/`lib/presets.ts` оставить публичные ключи и
  вычисление порога, но перестать вызывать `ctx.compact` из `checkAuto`.
- При `session_start`/смене режима применять mapping D1.
- `handoffAtPercent` (55) не меняется и остаётся триггером OAW.
- Для `manual` нативная компакция должна быть выключена; `/compact`
  вручную продолжает работать.
- Если T1.0 не даёт per-session способа: launcher передаёт overlay только
  для запуска через `bin/omp-yoda`; прямой TUI без launcher документирует
  ограничение. Не менять глобальный конфиг владельца.

**T1.2 Тесты.**
- Unit: mapping `manual/assisted/yoda/off` → native settings.
- Unit/integration: в `manual` `ctx.compact` не вызывается; в `assisted`
  вызывается нативный порог, не собственный.
- Регрессия: 1M-модель, `yoda`: нативный порог 70% не проигрывает
  OMP-default 690k; `handoff` на 55% срабатывает раньше.
- Live TUI на 19.4.5: `manual` не компактит на 85%; `yoda` компактит на
  70%; `off` ведёт себя как OMP default.

**T1.3 Docs.**
`docs/contracts.md`, `docs/yoda-workflow.md`, `docs/operations.md`,
`README*`, `AGENTS.md`: таблица режимов, кто владеет компакцией, что
`manual` выключает нативную авто-компакцию.

### T2. P1 — развести `--preset`

- `bin/omp-yoda`: добавить `--workflow-preset <routine|plan|review|budget>`;
  `--preset <name>` пробрасывать в OMP без разбора.
- Ошибка `--workflow-preset deep` подсказывает допустимые значения;
  `--preset deep` уходит в OMP.
- Settings `workflowPreset` и env `OMP_WORKFLOW_PRESET` продолжают работать,
  если `--workflow-preset` не задан.
- Обновить help/README/`docs/commands.md`/`docs/contracts.md`/AGENTS.
- Тесты: argv launcher'а, Settings, env, конфликт флагов.

### T3. P1 — закрыть F4 `--plan-yolo`

- Убрать F4 из `TODO.md`/`ROADMAP.md`, записать «покрыто OMP
  `--plan-yolo`/`--plan-yolo-into`».
- Проверить, что `bin/omp-yoda --plan-yolo` доходит до OMP.
- Кода не добавлять.

### T4. P1 — обновить карту OMP API

- `docs/architecture.md`: статус OMP `19.4.5`, заменить факты 19.1.0.
- Внести: `compaction.enabled=true`, порог 85%/690k, methodOrder с
  `handoff`, `/handoff` = compaction, `/schedule`, `--goal`, `--plan-yolo`,
  `--preset`, `task.maxRecursionDepth=1`, `task.isolation` off/apply=true,
  breaking changes 19.2–19.4 (extension UI, tool concurrency/effects).
- Добавить smoke-чек-лист совместимости:
  `npm run verify`; extension load; `/handoff-preflight`; `/handoff-new`;
  `bin/omp-yoda --version`.

### T5. P2 — предупреждение о `worktree.onExit Force Remove`

- В `docs/wrap.md`/`docs/guards.md` описать, что OMP умеет удалять worktree
  с незакоммиченными изменениями.
- `/wrap` guard (merged/clean/current/live + backup-ref) не ослаблять.
- Опционально: warning в `/wrap`/`doctor`, если OMP-настройка force remove
  включена. Решение — после проверки доступности настройки из extension.

### T6. P2 — перепроверить риск JSONL родителя

- На OMP 19.4.5 проверить `/new` и extension-путь `ctx.newSession()`:
  сохраняется ли JSONL родителя.
- Обновить `HANDOFF.md`/`docs/recovery.md`/`lib/session-archive.ts`
  комментарий: копия остаётся страховкой, но обоснование должно совпадать
  с фактическим поведением.
- Тест: handoff-new → существует ли родительский JSONL; копия создана.

### T7. P2 — spike по субстрату OMP (без реализации)

- Сравнить наш worktree-цикл с `task.isolation` (`apply=false`, branch
  merge) по критериям: gated merge, review до merge, cleanup, backup-ref.
- Зафиксировать решение: оставить свой цикл или перейти на OMP для
  изоляции. Реализация — только отдельным планом.
- Проверить `--max-cost`/`--max-time` как backstop; run-ledger OAW остаётся
  источником run-global бюджета.

## 3. Порядок

1. T1.0 spike.
2. T2, T3, T4 — параллельно (разные файлы).
3. T1.1–T1.3 после T1.0.
4. T5, T6 — параллельно после T4.
5. T7 — после T1, без кода.

## 4. Проверки

```bash
npm run verify                      # check:names + тесты + typecheck
omp --no-extensions -e ./index.ts --no-session --mode json \
  -p 'Reply with exactly: OK'       # exit 0, stderr пуст
bin/omp-yoda --version
bin/omp-yoda --preset deep -p 'ok'  # --preset уходит в OMP
bin/omp-yoda --workflow-preset budget -p 'ok'
```

Live TUI на OMP 19.4.5: режимы `manual/assisted/yoda/off`, порог 1M,
`/handoff-preflight`, `/handoff-new`, `/wrap`.

## 5. Файлы

- `index.ts` — убрать собственный auto-compact, применить native mapping.
- `lib/workflow-settings.ts`, `lib/presets.ts` — отображение режимов.
- `bin/omp-yoda` — `--workflow-preset`, проброс `--preset`.
- `package.json` — ключи Settings, если нужен новый.
- `test/context-guard.test.mjs`, `test/presets.test.mjs`,
  `test/package-run.test.mjs` + новые launcher-тесты.
- `README.md`, `README.ru.md`, `README.zh-CN.md`, `AGENTS.md`,
  `HANDOFF.md`, `TODO.md`, `ROADMAP.md`.
- `docs/architecture.md`, `contracts.md`, `yoda-workflow.md`,
  `operations.md`, `commands.md`, `wrap.md`, `guards.md`, `recovery.md`.

## 6. Риски и откат

- **Нет per-session API** для native compaction → overlay только в
  launcher; прямой TUI без launcher сохраняет OMP default. Решение
  фиксируется в T1.0, не обходится глобальным конфигом.
- **Порог OMP** может игнорировать `thresholdPercent` из-за cap 690k.
  Проверить на 1M до реализации; при необходимости использовать
  `thresholdTokens`.
- **Тесты** сейчас мокают `ctx.compact`; после удаления собственного
  прохода их нужно переписать, иначе они продолжат «проверять» мёртвый код.
- **CLI-переименование** `--preset` → `--workflow-preset` видимо
  пользователю; без алиаса, ошибка с подсказкой.
- Откат: T1/T2 — revert коммитов; контракт marker/session не меняется.

## 7. Вне рамок

- Новые функции orchestrator, plan/goal loop, compaction methods.
- npm/marketplace-публикация и push без разрешения владельца.
- Обязательная зависимость от Orca.
- Изменение `.omp-handoff-request.json` / `.omp-handoff-session.json`.

## 8. Чек-лист

- [ ] T1.0 spike по native compaction
- [ ] T1.1 mapping режимов
- [ ] T1.2 тесты порогов/режимов
- [ ] T1.3 docs режимов
- [ ] T2 `--workflow-preset`
- [ ] T3 F4 закрыт
- [ ] T4 OMP 19.4.5 в architecture
- [ ] T5 предупреждение force remove
- [ ] T6 проверка JSONL родителя
- [ ] T7 spike по task.isolation
