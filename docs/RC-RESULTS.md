# RC.2 verification evidence

1.0.0-rc.2 / native 0.9.42, based on RC.1. Both SDK source trees include the same runtime and designer changes.

| Check | 26.2.01 | 26.3.01 |
| --- | --- | --- |
| Strict TypeScript compile with SDK stubs | PASS | PASS |
| Runtime tests with mock SDK | 117/117 | 117/117 |
| Combined workflow tests incl. duplicate AR join rows | PASS | PASS |
| Native SDK compilation and server deployment | NOT RUN | NOT RUN |
| Native metadata restoration and group 1 lookup on real Helix | NOT RUN | NOT RUN |
| Live server authorization and atomic writes | NOT RUN | NOT RUN |

The native Administrator test checks the `User` DataPage query restricted to `$USER$`, group 1 vs 11 and 1001, missing access, ambiguous results and revalidation on write. The mocked SDK cannot prove the live data representation or access permissions. Prior RC.1 evidence is retained in [RC-RESULTS-rc.1.md](RC-RESULTS-rc.1.md); it is not a new test result for RC.2. See [acceptance](ACCEPTANCE-1.0.md).
