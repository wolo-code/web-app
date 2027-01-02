Sentry.init({
	dsn: 'https://<?php echo $config['sentry_key'] ?>@<?php echo $config['sentry_ingest_sub_id'] ?>.ingest.sentry.io/<?php echo $config['sentry_id'] ?>',
	ignoreErrors: [
		'Network Error',
		'NetworkError',
		'Failed to fetch',
		'Load failed',
		'auth/network-request-failed',
		'Unexpected token \'<\'',
		'Unexpected token <',
		'Unexpected token =',
		/Unexpected token ['<]/,
		/this\.i\.at is not a function/,
		/t\.entries\.at is not a function/,
		/Failed to (?:update|register) a ServiceWorker/,
		/Service Worker system has shutdown/,
		'installations/request-failed',
		/installations\//i,
		/firebaseui/i,
		/firebase ui/i,
		/database connection is closing/,
		/database connection is closed/,
		'Database deleted by request of the user',
		/Java object is gone$/,
		/Java exception was raised during method invocation$/,
		/WebViewJavascriptBridge/,
		'QuotaExceededError',
		/QuotaExceededError/,
		/exceeded the quota/,
		/The quota has been exceeded/,
		/Persistent storage maximum size reached/,
		/Storage mechanism: Storage unavailable/
	],
	beforeSend: function(event, hint) {
		var original = hint && hint.originalException;
		var name = original && original.name ? String(original.name) : '';
		var value = '';
		if(event && event.exception && event.exception.values && event.exception.values[0])
			value = String(event.exception.values[0].type || '') + ' ' + String(event.exception.values[0].value || '');
		if(name == 'QuotaExceededError' || name == 'NS_ERROR_DOM_QUOTA_REACHED')
			return null;
		if(value.indexOf('QuotaExceededError') != -1)
			return null;
		return event;
	},
	denyUrls: [
		/beacon\.min\.js/,
		/cdn-cgi\/rum/,
		/extensions\//i,
		/^chrome:\/\//i,
		/^iabjs:\/\//,
		/navigation_performance_logger_android/
	]
});
