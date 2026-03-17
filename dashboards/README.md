# Dashboard Build Specifications

The NDJSON files are baseline dashboard containers. Build or import panel assets with the specs below.

## 1) Service Health Overview

Data source:

- `traces-apm*`, `apm-*`, `metrics-*`

Panels:

1. Request Rate by Service (Lens line)
   - KQL: `processor.event: "transaction"`
   - X: `@timestamp`
   - Y: `count()`
   - Break down: `service.name`
2. Error Rate by Service (Lens line)
   - Formula: `count(kql='event.outcome:"failure"') / count()`
3. p95 Duration by Service (Lens line)
   - Field: `transaction.duration.us` percentile 95
4. Apdex by Service (Lens formula)
   - `satisfied + tolerated/2` over total based on threshold `T=300ms`
5. Dependency View (Service map link panel)
6. Error anomaly panel (ML job or threshold fallback)

## 2) Frontend RUM Performance

Data source:

- `apm-*`, `traces-apm*`, `logs-*`

Panels:

1. LCP/FID/CLS/TTFB gauges (Lens gauge)
2. Page load phase breakdown (Lens stacked bar from transaction marks)
3. Route p50/p90/p99 (Lens table)
4. Geo latency map (Maps using `client.geo.location`)
5. JS error table grouped by `error.exception.message`
6. Session error rate (Lens line)

## 3) Business Transaction Monitoring

Data source:

- `traces-apm*`, `metrics-*`

Panels:

1. Funnel by transaction names:
   - browse -> add to cart -> checkout -> payment -> confirmation
2. p95 checkout latency vs order completion (dual axis)
3. Cart abandonment:
   - formula: `cart_additions - completed_checkouts`
4. Custom business metrics:
   - `frontend.checkout.requests`
   - `recommendation.requests`
   - `payment.attempts`

## Recommended Controls

- `service.name` dropdown
- `deployment.environment` dropdown
- time range quick select
- transaction name filter
