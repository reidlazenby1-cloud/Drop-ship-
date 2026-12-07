/** Window event fired whenever install availability changes (prompt captured, app installed, card snoozed). */
export const INSTALL_CHANGE_EVENT = 'app:install'

/**
 * Inlined in the root layout so the event is caught even if it fires before React hydrates. Holding the event also
 * stops Chrome's own mini-infobar, so people see our prompt at a better moment instead of on first page load.
 * Lives outside the 'use client' module so the server layout gets the string itself, not a client reference.
 */
export const INSTALL_CAPTURE_SCRIPT = `(function(){var d=function(){window.dispatchEvent(new Event('${INSTALL_CHANGE_EVENT}'))};window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__appInstall=e;d()});window.addEventListener('appinstalled',function(){window.__appInstall=null;d()})})()`
