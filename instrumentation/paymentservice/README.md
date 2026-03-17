# Payment Service (Node.js) Instrumentation

Target service: `paymentservice` (Node.js).

## What is implemented

- Node auto-instrumentation via `@opentelemetry/auto-instrumentations-node`
- Custom spans:
  - `validate-payment-details`
  - `charge-payment-provider`
- Error recording and span status update on payment failure
- Custom metric:
  - `payment.attempts` counter
  - `payment.processing.duration` histogram

## Install dependencies

```bash
npm install @opentelemetry/api @opentelemetry/sdk-node
npm install @opentelemetry/auto-instrumentations-node
npm install @opentelemetry/exporter-trace-otlp-http
npm install @opentelemetry/exporter-metrics-otlp-http
npm install @opentelemetry/resources @opentelemetry/semantic-conventions
```

## Integration steps

1. Add `otel-init.js` and preload it before app start:
   - `node -r ./otel-init.js server.js`
2. Add business hooks from `payment-hooks.js` in payment path.
3. Redeploy service with env vars from `deployment-env-patch.yaml`.

## Kubernetes env patch

```bash
kubectl -n boutique patch deployment paymentservice --patch-file instrumentation/paymentservice/deployment-env-patch.yaml
```
