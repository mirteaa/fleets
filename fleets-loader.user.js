// ==UserScript==
// @name         Fleet Creator (cached loader)
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Loads Fleet Creator from GitHub; caches it locally for up to 12 hours to reduce latency and GitHub load.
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

    const SRC_URL = 'https://raw.githubusercontent.com/mirteaa/fleets/main/fleets.js';
    const TTL_MS = 12 * 60 * 60 * 1000;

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
})();
