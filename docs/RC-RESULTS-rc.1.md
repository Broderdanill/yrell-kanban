# RC.1 verification evidence

Source candidate: 1.0.0-rc.1, native bundle 0.9.41, based on 0.9.40. Both SDK trees contain identical runtime/designer source, tests and app/library definitions (SDK toolchain configuration stays separate).

| Check | 26.2.01 | 26.3.01 |
| --- | --- | --- |
| Complete `bash test.sh` offline suite | PASS (exit 0) | PASS (exit 0) |
| Runtime tests with mock SDK | 113/113 | 113/113 |
| Strict TypeScript against SDK stubs | PASS | PASS |
| Aggregate diagnostics test | PASS | PASS |
| Bounded server paging benchmark | PASS | PASS |
| Chromium board scroll and sticky geometry | PASS | PASS |
| Chromium design system | PASS | PASS |
| Chromium repeated native mouse drags and reorder | PASS | PASS |
| Native SDK build | NOT RUN | NOT RUN |
| Native deployment | NOT RUN (ZIP-only workflow) | NOT RUN |
| Live server authorization/atomic writes | NOT RUN | NOT RUN |
| Live performance and memory profiling | NOT RUN | NOT RUN |
| Dependency vulnerability audit of generated native projects | NOT RUN | NOT RUN |
| Full accessibility acceptance | NOT RUN | NOT RUN |

## Simulated primary query benchmark (both SDKs)

Seven configured columns, 50 cards per column, page cap 100. Returned rows include lookahead sentinels. No reference catalogue or database latency measured.

| Matching server records | Initial cards | Initial DataPage calls | Initial rows returned | Peak simultaneous calls | Cards after one additional page |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 100 | 7 | 100 | 4 | 100 |
| 500 | 350 | 7 | 357 | 4 | 372 |
| 5,000 | 350 | 7 | 357 | 4 | 400 |
| 25,000 | 350 | 7 | 357 | 4 | 400 |
| 100,000 | 350 | 7 | 357 | 4 | 400 |

## Review scope

Targeted review of the primary paging, native adapter, component lifecycle, console logging, projection cache, reorder event cleanup, server authorization contract, build/installer versioning, and documentation. No high-risk functional refactor. Existing known limitations (dynamic board authorization, atomic concurrency, offset drift, technical/manual order limits) are explicitly retained as acceptance items. This is not a comprehensive third-party security or accessibility audit. No proprietary SDK or Helix server is available in this test environment.

See ACCEPTANCE-1.0.md and SERVER-AUTHORIZATION.md for the production gates.
