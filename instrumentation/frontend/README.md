# Frontend (Go) Instrumentation

Target service: `frontend` (Go HTTP server with downstream gRPC calls).

## What is implemented

- HTTP auto/manual tracing middleware
- gRPC client tracing for downstream calls
- Custom spans:
  - `validate-cart-contents`
  - `render-homepage-template`
- Custom attributes:
  - `user.id`
  - `product.count`
  - `order.total`
- Custom metric:
  - `frontend.checkout.requests` (counter)
  - `frontend.page.render.duration` (histogram)

## Required dependencies

```bash
go get go.opentelemetry.io/otel
go get go.opentelemetry.io/otel/sdk
go get go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp
go get go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp
go get go.opentelemetry.io/contrib/instrumentation/google.golang.org/grpc/otelgrpc
go get google.golang.org/grpc
```

## Integration points

1. Add `otel.go` from this folder to frontend source tree.
2. In `main.go`, call `setupOpenTelemetry(ctx)` on startup and `shutdown(ctx)` on exit.
3. Wrap HTTP mux handlers with `otelhttp.NewHandler`.
4. Build gRPC clients with `grpc.WithUnaryInterceptor(otelgrpc.UnaryClientInterceptor())`.
5. Use custom span helpers shown in `otel.go`.

## Kubernetes deployment patch

Apply `deployment-env-patch.yaml` to frontend deployment:

```bash
kubectl -n boutique patch deployment frontend --patch-file instrumentation/frontend/deployment-env-patch.yaml
```
