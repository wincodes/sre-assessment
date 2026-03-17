'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

function env(name, fallback) {
  return process.env[name] || fallback;
}

const endpoint = env('OTEL_EXPORTER_OTLP_ENDPOINT', 'http://127.0.0.1:4318');
const serviceName = env('OTEL_SERVICE_NAME', 'paymentservice');
const serviceVersion = env('SERVICE_VERSION', '1.0.0');
const environment = env('DEPLOYMENT_ENVIRONMENT', 'assessment');

const traceExporter = new OTLPTraceExporter({ url: `${endpoint}/v1/traces` });
const metricExporter = new OTLPMetricExporter({ url: `${endpoint}/v1/metrics` });

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: serviceName,
    [SemanticResourceAttributes.SERVICE_VERSION]: serviceVersion,
    'deployment.environment': environment,
  }),
  traceExporter,
  metricReader: new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 10000,
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start()
  .then(() => {
    process.stdout.write('OpenTelemetry initialized for paymentservice\n');
  })
  .catch((err) => {
    process.stderr.write(`OpenTelemetry init failed: ${err.message}\n`);
  });

process.on('SIGTERM', async () => {
  await sdk.shutdown();
  process.exit(0);
});

module.exports = { sdk };
