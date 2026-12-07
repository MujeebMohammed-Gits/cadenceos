# Module 11 — Metrics, Monte Carlo Forecasting & DORA

Tools: `flow_metrics_engine`, `monte_carlo_delivery_forecaster`,
`dora_and_devops_metrics_aggregator`.

Purpose: Cycle/Lead Time P50/P85/P95, Throughput, WIP, Flow Efficiency,
Aging WIP; seeded 10,000-trial throughput simulations for completion-date /
throughput forecasting with cold-start fallback; DORA (deployment frequency,
lead time, CFR, MTTR) + Elite/High/Medium/Low tier.

HITL + audit-logged. Cold start returns fallbackUsed=true with a conservative
forecast.
