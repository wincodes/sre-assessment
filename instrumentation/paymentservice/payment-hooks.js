'use strict';

const { trace, metrics, SpanStatusCode } = require('@opentelemetry/api');

const tracer = trace.getTracer('paymentservice.business');
const meter = metrics.getMeter('paymentservice.metrics');

const attempts = meter.createCounter('payment.attempts', {
  description: 'Number of payment attempts',
});

const paymentDuration = meter.createHistogram('payment.processing.duration', {
  description: 'Payment processing time',
  unit: 'ms',
});

async function processPayment(paymentRequest, chargeFn) {
  const start = Date.now();
  return tracer.startActiveSpan('validate-payment-details', async (validateSpan) => {
    validateSpan.setAttribute('user.id', paymentRequest.userId || 'unknown');
    validateSpan.setAttribute('order.total', paymentRequest.amount || 0);
    validateSpan.setAttribute('payment.currency', paymentRequest.currency || 'USD');

    attempts.add(1, { currency: paymentRequest.currency || 'USD' });

    if (!paymentRequest.amount || paymentRequest.amount <= 0) {
      const err = new Error('Invalid payment amount');
      validateSpan.recordException(err);
      validateSpan.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      validateSpan.end();
      throw err;
    }
    validateSpan.end();

    return tracer.startActiveSpan('charge-payment-provider', async (chargeSpan) => {
      chargeSpan.setAttribute('payment.provider', 'mock-gateway');
      try {
        const result = await chargeFn(paymentRequest);
        paymentDuration.record(Date.now() - start, { status: 'success' });
        chargeSpan.setAttribute('payment.status', 'success');
        chargeSpan.end();
        return result;
      } catch (err) {
        paymentDuration.record(Date.now() - start, { status: 'failed' });
        chargeSpan.recordException(err);
        chargeSpan.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
        chargeSpan.end();
        throw err;
      }
    });
  });
}

module.exports = { processPayment };
