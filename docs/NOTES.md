# Implementation notes

- Explicitly requested initial seeding, such as creating the fixture JSON files in Part C, Prompt 1.1, is allowed before locking. Create only missing files; never overwrite existing fixtures or golden outputs. If either folder is locked, leave it untouched.
- Run `node architecture/predict.js [key=value ...]` to print the architecture KPI forecast. Overrides apply only to the current invocation, and target checks use unrounded values.
