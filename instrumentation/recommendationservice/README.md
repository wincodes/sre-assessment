# Recommendation Service (Python) Instrumentation

Target service: `recommendationservice` (Python gRPC server).

## What is implemented

- Auto-instrumentation bootstrap for gRPC and HTTP libs
- Custom spans:
  - `compute-recommendations`
  - `rank-products-by-affinity`
- Span attributes:
  - `user.id`
  - `product.count`
  - `recommendation.strategy`
- Custom metric:
  - `recommendation.requests` counter
  - `recommendation.duration.ms` histogram

## Install dependencies

```bash
pip install opentelemetry-api opentelemetry-sdk
pip install opentelemetry-exporter-otlp-proto-http
pip install opentelemetry-instrumentation-grpc
pip install opentelemetry-instrumentation-requests
pip install opentelemetry-instrumentation-logging
```

## Integration steps

1. Import `otel_setup.py` in service startup and call `init_otel()`.
2. Wrap recommendation logic using helpers in `instrumentation_hooks.py`.
3. Ensure gRPC server interceptors are enabled.

## Kubernetes env patch

```bash
kubectl -n boutique patch deployment recommendationservice --patch-file instrumentation/recommendationservice/deployment-env-patch.yaml
```
