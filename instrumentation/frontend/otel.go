package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"time"

	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
	"go.opentelemetry.io/otel/metric"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/trace"
)

var (
	frontendTracer trace.Tracer
	frontendMeter  metric.Meter

	checkoutCounter      metric.Int64Counter
	pageRenderHistogram  metric.Float64Histogram
)

func setupOpenTelemetry(ctx context.Context) (func(context.Context) error, error) {
	serviceName := envOr("OTEL_SERVICE_NAME", "frontend")
	serviceVersion := envOr("SERVICE_VERSION", "1.0.0")
	environment := envOr("DEPLOYMENT_ENVIRONMENT", "assessment")
	otlpEndpoint := envOr("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:4318")

	res, err := resource.New(ctx,
		resource.WithAttributes(
			semconv.ServiceName(serviceName),
			semconv.ServiceVersion(serviceVersion),
			attribute.String("deployment.environment", environment),
		),
	)
	if err != nil {
		return nil, fmt.Errorf("resource: %w", err)
	}

	traceExp, err := otlptracehttp.New(ctx,
		otlptracehttp.WithEndpointURL(otlpEndpoint+"/v1/traces"),
		otlptracehttp.WithInsecure(),
	)
	if err != nil {
		return nil, fmt.Errorf("trace exporter: %w", err)
	}

	metricExp, err := otlpmetrichttp.New(ctx,
		otlpmetrichttp.WithEndpointURL(otlpEndpoint+"/v1/metrics"),
		otlpmetrichttp.WithInsecure(),
	)
	if err != nil {
		return nil, fmt.Errorf("metric exporter: %w", err)
	}

	tracerProvider := sdktrace.NewTracerProvider(
		sdktrace.WithSampler(sdktrace.ParentBased(sdktrace.TraceIDRatioBased(1.0))),
		sdktrace.WithBatcher(traceExp),
		sdktrace.WithResource(res),
	)
	meterProvider := sdkmetric.NewMeterProvider(
		sdkmetric.WithReader(sdkmetric.NewPeriodicReader(metricExp, sdkmetric.WithInterval(10*time.Second))),
		sdkmetric.WithResource(res),
	)

	otel.SetTracerProvider(tracerProvider)
	otel.SetMeterProvider(meterProvider)

	frontendTracer = otel.Tracer("frontend.business")
	frontendMeter = otel.Meter("frontend.metrics")

	checkoutCounter, err = frontendMeter.Int64Counter("frontend.checkout.requests",
		metric.WithDescription("Count of checkout operations from frontend"),
	)
	if err != nil {
		return nil, fmt.Errorf("counter: %w", err)
	}
	pageRenderHistogram, err = frontendMeter.Float64Histogram("frontend.page.render.duration",
		metric.WithDescription("Page render duration in milliseconds"),
		metric.WithUnit("ms"),
	)
	if err != nil {
		return nil, fmt.Errorf("histogram: %w", err)
	}

	return func(ctx context.Context) error {
		var shutdownErr error
		if err := tracerProvider.Shutdown(ctx); err != nil {
			shutdownErr = err
		}
		if err := meterProvider.Shutdown(ctx); err != nil && shutdownErr == nil {
			shutdownErr = err
		}
		return shutdownErr
	}, nil
}

func wrapHTTPHandler(route string, h http.Handler) http.Handler {
	return otelhttp.NewHandler(h, route)
}

func recordCheckout(ctx context.Context, userID string, orderTotal float64, productCount int) {
	_, span := frontendTracer.Start(ctx, "validate-cart-contents")
	span.SetAttributes(
		attribute.String("user.id", userID),
		attribute.Float64("order.total", orderTotal),
		attribute.Int("product.count", productCount),
	)
	if productCount == 0 {
		span.RecordError(fmt.Errorf("empty cart cannot be checked out"))
		span.SetStatus(codes.Error, "validation_error")
	}
	span.End()

	checkoutCounter.Add(ctx, 1, metric.WithAttributes(
		attribute.String("user.id", userID),
	))
}

func recordRender(ctx context.Context, route string, start time.Time, productCount int) {
	_, span := frontendTracer.Start(ctx, "render-homepage-template")
	durationMS := float64(time.Since(start).Milliseconds())
	span.SetAttributes(
		attribute.String("page.route", route),
		attribute.Float64("render.duration.ms", durationMS),
		attribute.Int("product.count", productCount),
	)
	span.End()

	pageRenderHistogram.Record(ctx, durationMS, metric.WithAttributes(
		attribute.String("page.route", route),
	))
}

func envOr(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}
