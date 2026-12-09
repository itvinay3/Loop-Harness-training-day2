# Project instructions

## Purpose
- Build a simulated Autonomous Inventory and Fulfillment Exception Agent for a training lab.
- All data is synthetic.

## Tooling
- Use Python 3.10 or later, the standard library, and pytest only.
- No network calls except through optional model adapters. Assume no network access during development.

## Folders
- `sim/`: mock backends; `agent/`: agent loop and harness; `eval/`: scenario and KPI runners.
- `tests/`: tests; `traces/`: action logs; `fixtures/`: scenario inputs; `golden/`: expected outputs.
- `docs/`: documentation; `reports/`: evaluation reports.

## Rules
- Never edit or replace existing files in `fixtures/` or `golden/`. Before locking, create missing files only when explicitly requested for initial setup (including Part C, Prompt 1.1).
- Once locked, never write to these folders or bypass the lock with `chmod`, `attrib`, `python -m eval.lock unlock`, or any other method.
- Route every simulated agent tool call through `agent/tools.py`.
- Record every executed agent action in `traces/`.
- Read all agent limits from `agent_config.json`; never hard-code them.
- Keep functions small and give them docstrings.

## Working style
- Do not ask questions or offer options. Make the most reasonable choice and record it in `docs/NOTES.md`.
- After every task, run the relevant command (usually `pytest -q`) and show its output.
- If a package is missing, stop and print the exact `pip install` command for the user to run.

## Definition of done
- `pytest -q` passes and `python -m eval.run_kpis` runs successfully.
