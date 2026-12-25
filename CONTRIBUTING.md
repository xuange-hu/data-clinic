# Contributing

Thanks for helping improve DataClinic. Keep the offline workflow, finding locations, and privacy guarantees clear.

## Development

```sh
npm test
node src/cli.js scan examples/data.jsonl --html report.html
```

Add regression tests for behavior changes. Never add real personal data or credentials to fixtures. Reports must not expose matched source values. Avoid runtime dependencies unless their need and license are documented.

## Pull requests

Describe the user problem, the behavior change, and the commands used to verify it. Document any new finding codes or CLI options in both language guides.
