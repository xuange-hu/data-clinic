# Changelog

## 0.1.2

- Friendlier CLI errors: `Input file not found: <path>` for a missing file,
  `Input is not a file: <path>` for a directory, and `HTML report already exists: <path>`
  instead of a raw EEXIST before scanning.

## 0.1.1

- Add `--fail-on-warning` so CI users can choose to fail on heuristic privacy findings and other warnings.

## 0.1.0

- Scan JSONL records for malformed rows, missing fields, duplicates, and split leakage.
- Check string values across nested JSON fields for common email and credential patterns.
- Export a local HTML report without including matched source values.
