# Architecture Decisions

## 1) Collector Topology: Agent + Gateway

- **Decision**: Deploy OpenTelemetry Collector as:
  - DaemonSet agents on every node
  - Central gateway Deployment
- **Why**:
  - Node-local collection for hostmetrics and low-latency OTLP intake
  - Centralized tail sampling and exporter control
  - Better horizontal scaling of ingest path
- **Trade-off**:
  - Slightly higher operational complexity vs single collector

## 2) Sampling Policy

- **Decision**: Tail-based sampling at gateway with policy:
  - always sample errors
  - always sample long-latency traces
  - probabilistic sampling for healthy traffic (~10%)
- **Why**:
  - Preserve critical debugging traces
  - Reduce telemetry cost on normal traffic
- **Trade-off**:
  - Trace completion delay due to tail sampling decision window

## 3) Export Protocol

- **Decision**: OTLP/HTTP exporter to Elastic APM OTLP endpoint
- **Why**:
  - Simpler proxy/network compatibility
  - Works cleanly with APM Server intake
- **Trade-off**:
  - Slight overhead compared to gRPC in some environments

## 4) Multi-Language Instrumentation

- **Decision**: Instrument `frontend` (Go), `recommendationservice` (Python), `paymentservice` (Node.js)
- **Why**:
  - Covers required polyglot depth
  - Demonstrates both auto and manual instrumentation patterns

## 5) Metrics Strategy

- **Decision**: Add business metrics per service (counter/histogram)
- **Why**:
  - Enables business + technical correlation dashboards
  - Supports cart/checkout conversion and payment quality tracking

## 6) RUM Agent Choice

- **Decision**: Elastic APM RUM JS agent for browser telemetry
- **Why**:
  - Native Kibana UX integration
  - Straightforward distributed tracing correlation
- **Trade-off**:
  - Slight vendor coupling compared to generic OTel Web SDK

## 7) Infrastructure Monitoring Approach

- **Decision**: Fleet-managed Elastic Agent integrations preferred, with fallback templates for Beats/OTel
- **Why**:
  - Centralized policy management
  - Easier lifecycle and integration dashboard support

## 8) Alerting Design

- **Decision**: Start with threshold alerts then evolve to anomaly detection
- **Why**:
  - Deterministic baseline for assessment
  - Quick to validate and tune
- **Trade-off**:
  - Threshold-only alerts can be noisier under seasonal traffic patterns
