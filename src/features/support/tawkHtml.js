import { TAWK_PROPERTY_ID, TAWK_WIDGET_ID } from '@/config';

// JSON for an inline <script>: "<" escaped so a value can't close the script tag.
const inline = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * A blank page that loads the Tawk widget, signs the seller in and opens the chat full screen.
 * Messages back to the app: loaded, status, login_error, agent_message, minimized.
 */
export function tawkHtml({ login, background }) {
    const visitor = { userId: login.userId, name: login.name, hash: login.hash };
    if (login.email)
        visitor.email = login.email; // never send an empty email to tawk.to
    return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>html,body{margin:0;height:100%;background:${background};}</style>
</head><body>
<script>
  var post = function (m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
  // Tawk reloads the widget after login() and fires onLoad again. Sign in once per page,
  // otherwise every onLoad logs in again and the chat flickers in a loop.
  var KEY = 'hamads.tawk.login', ME = ${inline(login.userId)};
  var signedIn = function () { try { return sessionStorage.getItem(KEY) === ME; } catch (e) { return window.__tawkSignedIn === ME; } };
  var markSignedIn = function () { window.__tawkSignedIn = ME; try { sessionStorage.setItem(KEY, ME); } catch (e) {} };
  var tagged = false;
  var afterLogin = function () {
    if (!tagged) {
      tagged = true;
      Tawk_API.setAttributes({ role: ${inline(login.role ?? 'seller')} }, function () {});
      Tawk_API.addTags([${inline(login.role ?? 'seller')}], function () {});
    }
    Tawk_API.maximize();
  };
  Tawk_API.onLoad = function () {
    post({ type: 'loaded' });
    try { post({ type: 'status', status: Tawk_API.getStatus() }); } catch (e) {}
    if (signedIn()) { afterLogin(); return; }
    markSignedIn();
    Tawk_API.login(${inline(visitor)}, function (error) {
      if (error) {
        try { sessionStorage.removeItem(KEY); } catch (e) {}
        window.__tawkSignedIn = null;
        post({ type: 'login_error', error: typeof error === 'string' ? error : (error && (error.message || JSON.stringify(error))) || String(error) });
        return;
      }
      afterLogin();
    });
  };
  Tawk_API.onStatusChange = function (status) { post({ type: 'status', status: status }); };
  Tawk_API.onChatMessageAgent = function () { post({ type: 'agent_message' }); };
  Tawk_API.onChatMinimized = function () { post({ type: 'minimized' }); };
  (function () {
    var s1 = document.createElement('script'), s0 = document.getElementsByTagName('script')[0];
    s1.async = true;
    s1.src = 'https://embed.tawk.to/${TAWK_PROPERTY_ID}/${TAWK_WIDGET_ID}';
    s1.charset = 'UTF-8';
    s1.setAttribute('crossorigin', '*');
    s0.parentNode.insertBefore(s1, s0);
  })();
</script>
</body></html>`;
}
