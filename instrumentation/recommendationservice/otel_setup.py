import os
from typing import Callable

from opentelemetry import metrics, trace
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.grpc import GrpcInstrumentorClient, GrpcInstrumentorServer
from opentelemetry.instrumentation.logging import LoggingInstrumentor
from opentelemetry.instrumentation.requests import RequestsInstrumentor
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor


def _env(name: str, fallback: str) -> str:
    value = os.getenv(name)
    return value if value else fallback


def init_otel() -> Callable[[], None]:
    endpoint = _env("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:4318")
    resource = Resource.create(
        {
            "service.name": _env("OTEL_SERVICE_NAME", "recommendationservice"),
            "service.version": _env("SERVICE_VERSION", "1.0.0"),
            "deployment.environment": _env("DEPLOYMENT_ENVIRONMENT", "assessment"),
        }
    )

    trace_provider = TracerProvider(resource=resource)
    trace_provider.add_span_processor(
        BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{endpoint}/v1/traces"))
    )
    trace.set_tracer_provider(trace_provider)

    metric_reader = PeriodicExportingMetricReader(
        OTLPMetricExporter(endpoint=f"{endpoint}/v1/metrics"), export_interval_millis=10000
    )
    metric_provider = MeterProvider(resource=resource, metric_readers=[metric_reader])
    metrics.set_meter_provider(metric_provider)

    GrpcInstrumentorServer().instrument()
    GrpcInstrumentorClient().instrument()
    RequestsInstrumentor().instrument()
    LoggingInstrumentor().instrument(set_logging_format=True)

    def shutdown() -> None:
        metric_provider.shutdown()
        trace_provider.shutdown()

    return shutdown
