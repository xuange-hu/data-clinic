# DataClinic

[![ci](https://github.com/xuange-hu/data-clinic/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xuange-hu/data-clinic/actions/workflows/ci.yml) [![v1](https://img.shields.io/badge/tag-v1-blue)](https://github.com/xuange-hu/data-clinic/releases/tag/v1) [![tests](https://img.shields.io/badge/tests-7%20passed-brightgreen)](https://github.com/xuange-hu/data-clinic/actions/workflows/ci.yml)

Local JSONL quality checks for AI training and evaluation data. Reports contain line numbers and finding types, not source values. No network or model calls are made.

## Quick start

Requirements: Node.js 22.20 or newer. There are no runtime dependencies.

~~~sh
git clone https://github.com/xuange-hu/data-clinic.git
cd data-clinic
npm test
~~~

## Scan a dataset

~~~sh
node src/cli.js scan examples/data.jsonl --html report.html
~~~

The sample deliberately contains a train/test leakage, so this command writes the report and exits with code 1. JSON is printed to stdout. Exit codes are 0 when no errors are found, 1 when data errors are found, and 2 for invalid invocation or I/O errors. Add `--fail-on-warning` to also return 1 for findings with warning severity. HTML output must be a new file.

Each record defaults to fields named `text`, `split`, and `label`. Override them with `--text`, `--split`, and `--label`. Text is normalized for duplicate detection; duplicates across splits are reported as leakage. Approximate token overlap is reported as a warning; set `--near` to a value from 0 to 1, or 0 to disable it.

Email and common credential checks inspect string values throughout each JSON record, including nested fields. Reports identify the line and finding type and never include the matched value. Checks are heuristic and cannot establish that a dataset is safe.

## Scope compared with splitcheck

[splitcheck](https://github.com/jmweb-org/splitcheck) focuses on overlap between dataset files and supports formats including CSV, Parquet, JSON Lines, and text. DataClinic currently supports JSONL only. It also checks nested JSON string values for common email and credential patterns and omits matched values from reports. Use the tool whose format support and checks fit your dataset.

## Privacy and limits

All processing is local. The CLI currently reads JSONL files up to 20 MB into memory. Approximate matching caps candidate comparisons and may miss matches. The project focuses on JSONL and does not currently inspect CSV, images, or binary formats.

## Development

~~~sh
npm test
~~~

See the [Chinese quick start](docs/zh-CN.md). Contributions and bug reports are welcome through GitHub Issues. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

MIT licensed.
