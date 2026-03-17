import time
from typing import List

from opentelemetry import metrics, trace
from opentelemetry.trace import Status, StatusCode

tracer = trace.get_tracer("recommendationservice.business")
meter = metrics.get_meter("recommendationservice.metrics")

request_counter = meter.create_counter(
    name="recommendation.requests",
    description="Number of recommendation requests",
)
duration_histogram = meter.create_histogram(
    name="recommendation.duration.ms",
    description="Recommendation compute latency",
    unit="ms",
)


def compute_recommendations(user_id: str, products: List[str]) -> List[str]:
    start = time.time()
    with tracer.start_as_current_span("compute-recommendations") as span:
        span.set_attribute("user.id", user_id)
        span.set_attribute("product.count", len(products))
        span.set_attribute("recommendation.strategy", "affinity-v1")

        request_counter.add(1, {"recommendation.strategy": "affinity-v1"})
        if not products:
            span.record_exception(ValueError("empty product list"))
            span.set_status(Status(StatusCode.ERROR, "no_products"))
            return []

        ranked = rank_products_by_affinity(user_id, products)
        duration_ms = (time.time() - start) * 1000
        duration_histogram.record(duration_ms, {"recommendation.strategy": "affinity-v1"})
        return ranked


def rank_products_by_affinity(user_id: str, products: List[str]) -> List[str]:
    with tracer.start_as_current_span("rank-products-by-affinity") as span:
        span.set_attribute("user.id", user_id)
        span.set_attribute("candidate.count", len(products))
        # Example ranking placeholder. Replace with real model/rules output.
        return sorted(products)[:5]
