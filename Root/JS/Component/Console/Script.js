// var auth_processed;
// var map_processed;
var target_id;
// var pendingEntry_lat_lng;

function initLoad () {
	if(!initLoadDone && document.readyState === 'interactive') {
		firebaseInit();
		initApp();
		setupControls();
		setTargetIndex();
		initLoadDone = true;
	}
};

function initApp() {
	var auth = typeof getFirebaseAuth == 'function' ? getFirebaseAuth() : (
		typeof firebase == 'object' && firebase && typeof firebase.auth == 'function' ? firebase.auth() : null
	);
	if(!auth) {
		if(typeof showRestrictedBlock == 'function')
			showRestrictedBlock();
		return;
	}
	auth.getRedirectResult().then(function(result) {
		if (result.credential) {
			// This gives you a Google Access Token. You can use it to access the Google API.
			//var token = result.credential.accessToken;
			queryPendingList();
		}
		else if (typeof getFirebaseCurrentUser == 'function' ? getFirebaseCurrentUser() : auth.currentUser) {
			// User already signed in.
			// Update your UI, hide the sign in button.
			queryPendingList();
		} else {
			showRestrictedBlock();
			// No user signed in, update your UI, show the sign in button.
			var provider = new firebase.auth.GoogleAuthProvider();
			auth.signInWithRedirect(provider);
		}
		var user = result.user;
	}).catch(function(error) {
		if(typeof isFirebaseIndexedDbClosingError == 'function' && isFirebaseIndexedDbClosingError(error)) {
			recoverFirebaseIndexedDbConnection(error);
			return;
		}
		if(typeof isFirebaseAuthUnsupportedEnvironmentError == 'function'
			&& isFirebaseAuthUnsupportedEnvironmentError(error)) {
			if(typeof showRestrictedBlock == 'function')
				showRestrictedBlock();
			return;
		}
		var errorCode = error.code;
		var errorMessage = error.message;
		// The email of the user's account used.
		var email = error.email;
		// The firebase.auth.AuthCredential type that was used.
		var credential = error.credential;
		// ...
	});
}

function initMap() {
	if(auth_processed)
		initialize();
	else
		map_processed = true;
}

function setupControls() {

	view_data_index.addEventListener('click', function(e) {
		showDetails();
	});

	details_close.addEventListener('click', function(e) {
		hideDetails();
	});

	data_previous.addEventListener('click', function(e) {
		previousRow();
	});

	data_reject.addEventListener('click', function(e) {
		process_entry(data[data_index].id);
		deleteRow();
//		updateRow();
	});

	data_next.addEventListener('click', function(e) {
		nextRow();
	});

	data_process_checkbox.addEventListener('change', function() {
		if(this.checked) {
			var entry = data[data_index];
			syncMarkEntry(entry.lat_lng);
		}
		else {

		}
	});

	submit_city_button.addEventListener('click', function() {
		if(city_lat.value != '' && city_lng.value != '')
			if(city_submit_panel.checkValidity()) {
				submit_city (
					city_gpid.value,
					parseFloat(city_lat.value),
					parseFloat(city_lng.value),
					city_name.value.trim(),
					city_accent.value.trim(),
					city_group.value.trim(),
					city_country.value.trim()
				);
				if(data_process_checkbox.checked)
					process_entry(data[data_index].id);
				showNotification("Request submitted");
				clearForm();
			}
			else
				showNotification("Check form data");
		else
			showNotification("Did you not select a search result?");
	});

}
