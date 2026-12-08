# Performance — measurement and diagnostics

## Enable opt-in diagnostics

In the browser's DevTools Console on the Helix origin:

```js
sessionStorage.setItem('yk.performance', '1');
location.reload();
```

Filter the console for `[YK performance]`. Disable and reload with:

```js
sessionStorage.removeItem('yk.performance');
location.reload();
```

Counters are cumulative per runtime component instance: pageCalls, returnedRows, pageMs (sum of call durations, not elapsed wall time), pageErrors, activePages, peakPages, recordReads, recordWrites, recordMs, recordErrors, projections and projectionMs. DataPage includes catalogue/related/primary requests and control rows. Load/page reports capture the completed read pipeline; the next Angular render or avatar completion may occur afterward, so these are not total render timings. Compare deltas between reports. No raw record contents, qualifications, identifiers or tokens are captured by these metrics. Logging is off by default. Existing user-facing errors and platform/network traces may contain confidential data; sanitize before sharing.

## Reproducible offline benchmark

Run `bash test.sh` in either SDK source tree; it includes `paging-benchmark.test.cjs` and diagnostics unit tests. The benchmark synthesizes only the requested page, not the full dataset, for 100, 500, 5,000, 25,000 and 100,000 matching records. It asserts the transport and memory caps, no duplicate IDs, bounded initial reads and independent subsequent page requests. The printed timing is for the local simulation, not database or browser rendering latency.

## Live measurement

Use DevTools Network and Performance with an ordinary user and realistic RLS. Record cold and warm opens, first and repeated tab visits, Ladda fler, textsökning, dragging and reorder. Collect the number of primary page calls separately from reference queries, response bytes, latency, scripting/layout/paint and retained heap. Repeat after changing boards and destroying the view. Measure on 100/500/5,000/25,000/100,000 matching server rows; do not render all records at once. For cached tab switches and drag, expect zero new primary queries. For visual updates aim for <100 ms on a normal board; this is a target, not a measured SLA. Compare against 0.9.40 using the same browser, data, device and user. Record median and p95 over repeated trials. Review database indexes and execution plans for qualification plus stable sort (including RLS), and avoid count-all queries.

See [SERVER-PAGING.md](SERVER-PAGING.md), [MAINTAINER.md](MAINTAINER.md) and [acceptance](ACCEPTANCE-1.0.md). No claim of live performance or absence of memory leaks until these tests have been run.

## RC.10 — tags and performance

See [RC.10 release notes](RELEASE-1.0.0-rc.10.md) for the new Tags display mode and the bounded relation target reuse.
