# SRE Observability Assessment

## 1) Prerequisites

- Kubernetes cluster with >= 2 nodes
- `kubectl`, `helm`, `jq`, `curl`
- Elastic Stack running and reachable:
  - Elasticsearch
  - Kibana
  - APM Server (OTLP intake enabled on `:8200`)
- Online Boutique deployed to namespace `boutique`

Set these env vars before running:

```bash
export NAMESPACE=boutique
export ELASTIC_APM_ENDPOINT="http://apm-server.apm.svc.cluster.local:8200"
export ELASTIC_APM_TOKEN="<secret-token-or-api-key>"
export ENVIRONMENT="assessment"
```

## 2) Section 1 - OpenTelemetry Collector (Agent + Gateway)

### 2.1 Install Collector Agent (DaemonSet)

```bash
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
helm repo update

helm upgrade --install otel-agent open-telemetry/opentelemetry-collector \
  -n observability --create-namespace \
  -f otel-collector/values-agent.yaml \
  --set "config.exporters.otlp.endpoint=otel-gateway-collector.observability.svc.cluster.local:4317" \
  --set "config.exporters.otlp.headers.Authorization=Bearer ${ELASTIC_APM_TOKEN}"
```

### 2.2 Install Collector Gateway (Deployment)

```bash
helm upgrade --install otel-gateway open-telemetry/opentelemetry-collector \
  -n observability \
  -f otel-collector/values-gateway.yaml \
  --set "config.exporters.otlphttp/apm.endpoint=${ELASTIC_APM_ENDPOINT}" \
  --set "config.exporters.otlphttp/apm.headers.Authorization=Bearer ${ELASTIC_APM_TOKEN}"
```

### 2.3 Validate Collector

```bash
kubectl get pods -n observability
kubectl get svc -n observability
kubectl logs -n observability deploy/otel-gateway-collector
kubectl logs -n observability ds/otel-agent-collector
```

Confirm in Kibana:

- APM Services populated (`Observability -> APM -> Services`)
- Metrics and logs present in `metrics-*` and `logs-*`

## 3) Section 1 - Service Instrumentation (Go + Python + Node.js)

Instrumented services:

- `frontend` (Go)
- `recommendationservice` (Python)
- `paymentservice` (Node.js)

### 3.1 Common Runtime Env Vars

Apply these to each deployment:

```yaml
env:
  - name: OTEL_SERVICE_NAME
    value: "<service-name>"
  - name: OTEL_RESOURCE_ATTRIBUTES
    value: "service.version=1.0.0,deployment.environment=assessment"
  - name: OTEL_EXPORTER_OTLP_ENDPOINT
    value: "http://$(NODE_IP):4318"
  - name: OTEL_EXPORTER_OTLP_PROTOCOL
    value: "http/protobuf"
  - name: OTEL_TRACES_SAMPLER
    value: "parentbased_traceidratio"
  - name: OTEL_TRACES_SAMPLER_ARG
    value: "1.0"
```

Use Downward API for node IP:

```yaml
  - name: NODE_IP
    valueFrom:
      fieldRef:
        fieldPath: status.hostIP
```

### 3.2 Apply Service Patches

- Go patch/snippets: `instrumentation/frontend/`
- Python patch/snippets: `instrumentation/recommendationservice/`
- Node.js patch/snippets: `instrumentation/paymentservice/`

Each includes:

- auto-instrumentation bootstrap
- >=2 business spans
- business attributes
- custom metrics (counter/histogram)
- gRPC propagation guidance

## 4) Section 1.3 - Distributed Trace Validation

Generate traffic with any script:

```bash
python3 scripts/generate-traffic.py --base-url http://frontend-external
node scripts/generate-traffic.js --base-url http://frontend-external
go run scripts/generate-traffic.go -base-url http://frontend-external
```

Validation checklist in Kibana:

1. `APM -> Traces`: locate checkout trace waterfall
2. Confirm at least 3 hops (`frontend -> recommendationservice -> paymentservice`)
3. Verify error transactions show span status and exception details
4. Open Service Map and confirm connected graph

## 5) Section 2 - RUM + Dashboards

### 5.1 RUM

Use `rum/apm-rum-init.js` and inject into frontend HTML/template as documented in `rum/README.md`.

Verify:

- Core Web Vitals in `Observability -> User Experience`
- browser-to-backend trace correlation in `APM -> Traces`

### 5.2 Import Dashboards

Saved objects are in:

- `dashboards/service-health.ndjson`
- `dashboards/rum-performance.ndjson`
- `dashboards/business-transactions.ndjson`

Import path:

`Kibana -> Stack Management -> Saved Objects -> Import`

## 6) Section 3 - Infrastructure Monitoring

Use configs under `infrastructure/`:

- Fleet policy examples
- PostgreSQL integration
- Redis integration
- NGINX integration
- Network policy log shipping
- Alerting rules export templates (NDJSON)

Validate:

- `Observability -> Infrastructure -> Inventory` shows both nodes
- PostgreSQL and Redis integration dashboards populated
- NGINX ingress metrics/logs visible
- Alerts firing on threshold breaches

## 7) Testing procedure

1. Deploy collector agent/gateway
2. Redeploy 3 instrumented services
3. Inject RUM and restart frontend
4. Generate load with scripts
5. Import dashboards and alert objects
6. Validate all views in Kibana

