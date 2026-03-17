(function initRum() {
  if (!window || !window.elasticApm) {
    return;
  }

  var sessionId = window.localStorage.getItem('session.id');
  if (!sessionId) {
    sessionId = Math.random().toString(36).slice(2);
    window.localStorage.setItem('session.id', sessionId);
  }

  var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent);
  var userClass = isMobile ? 'mobile' : 'desktop';

  var apm = window.elasticApm.init({
    serviceName: 'frontend-rum',
    serverUrl: window.__APM_SERVER_URL__ || 'http://apm-server.example.com:8200',
    environment: window.__APP_ENV__ || 'assessment',
    distributedTracing: true,
    distributedTracingOrigins: [window.location.origin],
    breakdownMetrics: true,
    pageLoadTraceId: window.__TRACE_ID__,
    pageLoadSpanId: window.__SPAN_ID__,
    pageLoadSampled: true,
  });

  apm.addLabels({
    page_route: window.location.pathname,
    session_id: sessionId,
    user_agent_class: userClass,
  });

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target) return;
    var text = (target.innerText || '').trim();
    if (text === 'Add to Cart' || text === 'Checkout') {
      var tx = apm.startTransaction('ui-click:' + text.toLowerCase().replace(/\s+/g, '-'), 'user-interaction');
      if (tx) {
        tx.addLabels({ click_target: text, page_route: window.location.pathname });
        setTimeout(function () { tx.end(); }, 50);
      }
    }
  });
})();
