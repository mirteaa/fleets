// ==UserScript==
// @name         Fleet Creator (cached loader)
// @namespace    http://tampermonkey.net/
// @version      1.1.0
// @description  Loads Fleet Creator from GitHub; caches it locally for up to 12 hours to reduce latency and GitHub load. On Chrome, installs the full script directly as a userscript.
// @author       mirte
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      raw.githubusercontent.com
// @connect      publish.x.com
// @connect      x.com
// @connect      twitter.com
// @connect      pbs.twimg.com
// @connect      cdn.syndication.twimg.com
// @connect      wttr.in
// @connect      api.bigdatacloud.net
// @updateURL    https://raw.githubusercontent.com/mirteaa/fleets/main/fleets-loader.user.js
// @downloadURL  https://raw.githubusercontent.com/mirteaa/fleets/main/fleets-loader.user.js
// ==/UserScript==

(function () {
    'use strict';

    const DIRECT_URL = 'https://raw.githubusercontent.com/mirteaa/fleets/main/fleets.user.js';
    const SRC_URL = 'https://raw.githubusercontent.com/mirteaa/fleets/main/fleets.js';
    const TTL_MS = 12 * 60 * 60 * 1000;

    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const isChrome = !/Edg\//.test(ua) && /Chrome\/|Chromium\/|CriOS\//.test(ua);

    // Chrome blocks scripts loaded at runtime, so point Chrome users at the full
    // userscript for a one-time native install. The button hides once installed.
    if (isChrome) {
        if (!window.__fleetCreatorInstalled) {
            showChromeInstallButton(DIRECT_URL);
        }
        return;
    }

    const run = (code) => { if (code) eval(code); };
    const cached = GM_getValue('fleet_src', '');

    if (cached && Date.now() - GM_getValue('fleet_src_t', 0) < TTL_MS) {
        run(cached);
        return;
    }

    GM_xmlhttpRequest({
        method: 'GET',
        url: SRC_URL,
        timeout: 15000,
        onload: (r) => {
            if (r.responseText && r.responseText.indexOf('@version') !== -1) {
                GM_setValue('fleet_src', r.responseText);
                GM_setValue('fleet_src_t', Date.now());
                run(r.responseText);
            } else {
                run(cached);
            }
        },
        onerror: () => run(cached)
    });

    function showChromeInstallButton(url) {
        if (!document.body || document.getElementById('fleet-chrome-install')) return;
        const wrap = document.createElement('div');
        wrap.id = 'fleet-chrome-install';
        wrap.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647;text-align:center;background:#0f1419;border:2px solid #1d9bf0;border-radius:16px;padding:30px 38px;box-shadow:0 8px 40px rgba(0,0,0,.6);color:#e7e9ea;font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;';
        wrap.innerHTML =
            '<div style="font-size:22px;font-weight:800;margin-bottom:8px;">Fleet Creator needs a one-time install</div>' +
            '<div style="font-size:14px;color:#8b98a5;margin-bottom:20px;">Chrome blocks scripts that load at runtime. Click below to install the full Fleet Creator as a normal Tampermonkey userscript — you only do this once.</div>' +
            '<button type="button" style="background:#1d9bf0;color:#fff;border:none;border-radius:999px;padding:16px 34px;font-size:18px;font-weight:800;cursor:pointer;">Add Fleet Creator to Tampermonkey</button>';
        const btn = wrap.querySelector('button');
        btn.addEventListener('click', () => { window.location.href = url; });
        document.body.appendChild(wrap);
    }
})();
