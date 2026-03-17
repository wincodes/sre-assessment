# RUM Implementation Guide

This setup uses Elastic APM RUM Agent in the Online Boutique frontend.

## Install package

If frontend has a Node build pipeline:

```bash
npm install @elastic/apm-rum
```

If frontend serves static assets, include built script bundle and initialize in page template.

## Inject initialization

Use `apm-rum-init.js` and load it early on page startup.

Example template script include:

```html
<script src="/static/apm-rum-init.js"></script>
```

## Required APM Server config (CORS)

Set on APM Server:

- `apm-server.rum.enabled: true`
- `apm-server.rum.allow_origins: ["*"]` (or exact frontend origin in production)
- `apm-server.rum.allow_headers: ["traceparent", "tracestate", "elastic-apm-traceparent"]`

## Validation

1. Open frontend in browser.
2. Trigger page load and click `Add to Cart` and `Checkout`.
3. In Kibana:
   - `Observability -> User Experience` for LCP, CLS, FID, TTFB
   - `APM -> Traces` for browser-to-backend correlated trace
