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
		/operation-not-supported-in-this-environment/,
		/web storage must be enabled/,
		/3rd party cookies and data may be disabled/
	],
	denyUrls: [
		/beacon\.min\.js/,
		/cdn-cgi\/rum/,
		/extensions\//i,
		/^chrome:\/\//i,
		/^iabjs:\/\//,
		/navigation_performance_logger_android/
	]
});
