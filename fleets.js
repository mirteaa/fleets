// ==UserScript==
// @name         X.com (Twitter) Fleet Creator
// @namespace    http://tampermonkey.net/
// @version      1.46
// @description  Adds a canvas-based "Fleet" editor to the X posting ribbon with DM links, rotatable stickers, AMA, @ mention & # hashtag stickers, tweet embedding, weather & location stickers, drag-to-trash, an hourly "Remove Fleets" button that deletes #fleet tweets older than 24 hours, and bugfixes.
// @author       Your Name
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      publish.x.com
// @connect      x.com
// @connect      twitter.com
// @connect      pbs.twimg.com
// @connect      cdn.syndication.twimg.com
// @connect      wttr.in
// @connect      api.bigdatacloud.net
// ==/UserScript==
(function () {
    'use strict';

    // Auto-delete constants. Declared before the worker branch below (same IIFE scope,
    // so `const` would be in the temporal dead zone if referenced first).
    const FLEET_REMINDER_MINUTE = 0;
    const WORKER_FLAG = '&auto_delete_worker=true';
    const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
    const FLEET_DELETE_HANDLE_FALLBACK = 'mirteaaa';

    // ==========================================
    // WORKER MODE: The current tab is the search
    // page; delete old #fleet tweets, then return
    // to the page we came from.
    // ==========================================
    if (window.location.href.includes(WORKER_FLAG)) {
        console.log('Fleet Creator: Worker tab active. Waiting 5 seconds for search results...');
        setTimeout(runWorkerCycle, 5000);

        async function runWorkerCycle() {
            let tweets = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
            if (tweets.length === 0) {
                console.log('Fleet Creator: No tweets found. Search may not be indexed yet.');
            }

            for (let tweet of tweets) {
                let textDiv = tweet.querySelector('[data-testid="tweetText"]');
                let text = textDiv ? textDiv.innerText.toLowerCase() : "";
                if (!text.includes('#fleet')) continue;

                let timeElement = tweet.querySelector('time');
                if (!timeElement) continue;

                let tweetTime = new Date(timeElement.getAttribute('datetime')).getTime();
                let ageInMs = Date.now() - tweetTime;
                if (ageInMs <= TWENTY_FOUR_HOURS_MS) continue;

                let caret = tweet.querySelector('[data-testid="caret"]');
                if (caret) {
                    caret.click();
                    await delay(600);

                    const menuItems = document.querySelectorAll('[data-testid="Dropdown"] div[role="menuitem"]');
                    let deleteOption = Array.from(menuItems).find(item =>
                        item.innerText.includes('Delete') || item.innerText.includes('Supprimer')
                    );

                    if (deleteOption) {
                        deleteOption.click();
                        await delay(600);

                        const confirmButton = document.querySelector('[data-testid="confirmationSheetConfirm"]');
                        if (confirmButton) {
                            confirmButton.click();
                            console.log('Fleet Creator: Deleted a #fleet tweet older than 24 hours.');
                            await delay(2000);
                        }
                    } else {
                        document.body.click();
                        await delay(400);
                    }
                }
            }

            console.log('Fleet Creator: Scan complete. Returning to previous page...');
            await delay(3000);
            const backTo = document.referrer && document.referrer.indexOf(location.origin) === 0
                ? document.referrer
                : '/home';
            location.replace(backTo);
        }

        function delay(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        return;
    }

    // (Kept without HTML per your instructions)
    const fleetBtnHTML = `
        <div class="css-175oi2r r-1awozwy r-sdzlij r-1pi2tsx r-1777fci r-1ny4l3l">
            <div class="css-175oi2r r-1awozwy r-aqfbo4 r-1777fci r-j7vere r-godvqt r-z2knda r-4zbufd r-1jodnrb">
                <button aria-label="Add Fleet" role="button" class="css-175oi2r r-sdzlij r-1phboty r-rs99b7 r-lrvibr r-2yi16 r-1qi8awa r-1loqt21 r-o7ynqc r-6416eg r-1ny4l3l" style="background-color: rgba(0, 0, 0, 0); border-color: rgba(0, 0, 0, 0);" type="button">
                    <div dir="ltr" class="css-146c3p1 r-qvutc0 r-37j5jr r-q4m81j r-a023e6 r-rjixqe r-b88u0q r-1awozwy r-6koalj r-18u37iz r-16y2uox r-bcqeeo r-1777fci" style="color: rgb(29, 155, 240);">
                        <svg viewBox="0 0 24 24" aria-hidden="true" class="r-4qtqp9 r-yyyyoo r-dnmrzs r-bnwqim r-lrvibr r-m6rgpd r-1otekoa r-175dae4 r-1cciapn" style="fill: currentcolor;">
                            <g>
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                                <path fill="white" d="M13 17H11v-4H7v-2h4V7h2v4h4v2h-4z"/>
                            </g>
                        </svg>
                        <div class="css-175oi2r r-xoduu5">
                            <span class="css-1jxf684 r-dnmrzs r-1udh08x r-1udbk01 r-3s2u2q r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3 r-a023e6 r-rjixqe" style="border-bottom: 2px solid rgb(239, 243, 244);"></span>
                        </div>
                    </div>
                </button>
            </div>
        </div>
    `;

    const BACKGROUNDS = [
        'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/bg_fleets_1_small.png',
        'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/bg_fleets_2_small.png',
        'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/bg_fleets_3_small.png',
        'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/bg_fleets_4_small.png',
        'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/bg_fleets_5_small.png'
    ];

    const STICKER_URL_BASE = 'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/frames/';

    // Glossy Twemoji (Twitter Emoji Stickers, Emoji 13.1) - 3,450 stickers hosted in assets/emoji.
    // To switch back to the Emojipedia CDN, point this at: 'https://em-content.zobj.net/source/twitter/348/'
    const EMOJI_URL_BASE = 'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/assets/emoji/';
    const EMOJI_MANIFEST_URL = EMOJI_URL_BASE + 'manifest.json';

    // Interactive stickers (AMA, etc.) hosted in assets/interactive
    const INTERACTIVE_URL_BASE = 'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/assets/interactive/';

    // Lebassis logo used in the sticker credits footer (hosted in-repo so no extra @connect is needed)
    const LEBASSIS_LOGO_URL = 'https://raw.githubusercontent.com/mirteaa/fleets/refs/heads/main/assets/lebassis_logo.png';

    const STICKERS = [
        'careseason', 'cringe-2', 'ezgif-4-04d9c4896145', 'ezgif-4-3eed15ee1906-1', 'ezgif-4-4b8d5cc8a6cd',
        'ezgif-4-4e7fd3987c89', 'ezgif-4-737063c55cfe', 'ezgif-4-8b642fd8878b', 'ezgif-4-b1c7d2a0f349',
        'ezgif-4-b51dbadafb6d', 'ezgif-4-ced0212dde79', 'ezgif-4-d051ccae3121', 'ezgif-4-dc1178ac5bad',
        'ezgif-4-e301f7a1dbb3', 'ezgif-4-ec508c56e16c', 'feelings', 'igotthis', 'meh', 'mhm', 'moody',
        'same-energy1', 'takeiteasy', 'worthy',
        'sticker-01', 'sticker-02', 'sticker-03', 'sticker-04', 'sticker-05', 'sticker-06',
        'sticker-07', 'sticker-08', 'sticker-09', 'sticker-10', 'sticker-11', 'sticker-12'
    ];

    // Pre-fill the array so the backgrounds stay in the exact correct order
    const loadedImages = new Array(BACKGROUNDS.length);

    BACKGROUNDS.forEach((u, index) => {
        // Use Tampermonkey's API to bypass Twitter's Content Security Policy
        GM_xmlhttpRequest({
            method: 'GET',
            url: u,
            responseType: 'blob', // Download it as a raw file, not a web element
            onload: function (response) {
                if (response.status === 200) {
                    // Create a local URL for the downloaded blob
                    const blobUrl = URL.createObjectURL(response.response);

                    const i = new Image();
                    // No crossOrigin needed because it's now a local file!
                    i.onload = () => {
                        loadedImages[index] = i; // Save to the correct slot
                        if (document.getElementById('fleet-canvas')) {
                            drawCanvas();
                        }
                    };
                    i.src = blobUrl;
                } else {
                    console.error(`Fleet script failed to download image ${u}. Status: ${response.status}`);
                }
            },
            onerror: function (err) {
                console.error(`Fleet script network error when fetching ${u}:`, err);
            }
        });
    });

    const stickerImages = {};

    function loadSticker(name, onReady) {
        if (stickerImages[name]) { if (onReady) onReady(stickerImages[name]); return; }
        GM_xmlhttpRequest({
            method: 'GET',
            url: STICKER_URL_BASE + encodeURIComponent(name) + '.png',
            responseType: 'blob',
            onload: function (response) {
                if (response.status === 200) {
                    const blobUrl = URL.createObjectURL(response.response);
                    const img = new Image();
                    img.onload = () => {
                        stickerImages[name] = img;
                        if (onReady) onReady(img);
                    };
                    img.src = blobUrl;
                } else {
                    console.error(`Fleet script failed to download sticker ${name}. Status: ${response.status}`);
                }
            },
            onerror: function (err) {
                console.error(`Fleet script network error when fetching sticker ${name}:`, err);
            }
        });
    }

    const emojiImages = {};
    let emojiManifest = null;

    let lebassisLogoImg = null;

    function loadLebassisLogo(onReady) {
        if (lebassisLogoImg) { if (onReady) onReady(lebassisLogoImg); return; }
        GM_xmlhttpRequest({
            method: 'GET',
            url: LEBASSIS_LOGO_URL,
            responseType: 'blob',
            onload: function (response) {
                if (response.status === 200) {
                    const blobUrl = URL.createObjectURL(response.response);
                    const img = new Image();
                    img.onload = () => {
                        lebassisLogoImg = img;
                        if (onReady) onReady(img);
                    };
                    img.src = blobUrl;
                } else {
                    console.error(`Fleet script failed to download lebassis logo. Status: ${response.status}`);
                }
            },
            onerror: function (err) {
                console.error(`Fleet script network error when fetching lebassis logo:`, err);
            }
        });
    }

    function loadEmoji(file, onReady) {
        if (emojiImages[file]) { if (onReady) onReady(emojiImages[file]); return; }
        GM_xmlhttpRequest({
            method: 'GET',
            url: EMOJI_URL_BASE + encodeURIComponent(file),
            responseType: 'blob',
            onload: function (response) {
                if (response.status === 200) {
                    const blobUrl = URL.createObjectURL(response.response);
                    const img = new Image();
                    img.onload = () => {
                        emojiImages[file] = img;
                        if (onReady) onReady(img);
                    };
                    img.src = blobUrl;
                } else {
                    console.error(`Fleet script failed to download emoji ${file}. Status: ${response.status}`);
                }
            },
            onerror: function (err) {
                console.error(`Fleet script network error when fetching emoji ${file}:`, err);
            }
        });
    }

    const interactiveImages = {};

    function loadInteractive(file, onReady) {
        if (interactiveImages[file]) { if (onReady) onReady(interactiveImages[file]); return; }
        GM_xmlhttpRequest({
            method: 'GET',
            url: INTERACTIVE_URL_BASE + encodeURIComponent(file),
            responseType: 'blob',
            onload: function (response) {
                if (response.status === 200) {
                    const blobUrl = URL.createObjectURL(response.response);
                    const img = new Image();
                    img.onload = () => {
                        interactiveImages[file] = img;
                        if (onReady) onReady(img);
                    };
                    img.src = blobUrl;
                } else {
                    console.error(`Fleet script failed to download interactive ${file}. Status: ${response.status}`);
                }
            },
            onerror: function (err) {
                console.error(`Fleet script network error when fetching interactive ${file}:`, err);
            }
        });
    }

    let currentBgIndex = 0;
    let editorModal = null;
    let DM_LINK_ENABLED = JSON.parse(localStorage.getItem('fleet_dm_enabled') || 'false');
    let MANUAL_DM_USER_ID = localStorage.getItem('fleet_dm_userid') || null;
    let textItems = [], selectedItemId = null, idCounter = 1;
    let isDragging = false, dragOffset = { x: 0, y: 0 }, potentialClick = false;
    let imageItems = [], selectedItemType = 'text', isResizing = false, resizeItemId = null, resizeStart = null, resizeItemType = 'image';
    let isRotating = false, rotateItemId = null, rotateItemType = 'image', rotateStart = null;
    let pinch = null;
    let trashActive = false;
    let pendingQuestionImgId = null;
    let dmUiUpdate = null;
    let weatherTileRenderFn = null;
    let locationTileRenderFn = null;

    // Safety lock to prevent memory leaks from opening/closing modal
    let windowMouseUpAttached = false;
    let windowMouseMoveAttached = false;

    function getTwitterUserId() {
        if (MANUAL_DM_USER_ID) return MANUAL_DM_USER_ID;
        try {
            const c = document.cookie.match(/twid=(?:["']?u%3D|(?:"|')?u=)?(\d+)/);
            if (c && c[1]) return c[1];
            const acc = document.querySelector('div[data-testid="SideNav_AccountSwitcher_Button"]');
            if (acc) {
                const du = acc.getAttribute('data-user-id');
                if (du && /^\d+$/.test(du)) return du;
                const tid = (acc.getAttribute('data-testid') || '').split('-')[0];
                if (tid && /^\d+$/.test(tid)) return tid;
            }
            const p = document.querySelector('a[href^="/i/profile"]');
            if (p) {
                const m = (p.getAttribute('href') || '').match(/\/i\/profile\/(\d+)/);
                if (m && m[1]) return m[1];
            }
        } catch (e) {
            console.debug('getTwitterUserId error', e);
        }
        return null;
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function wrapText(ctx, text, maxWidth) {
        const words = String(text || '').split(/\s+/);
        const lines = [];
        let cur = '';
        for (const wd of words) {
            const test = cur ? cur + ' ' + wd : wd;
            if (cur && ctx.measureText(test).width > maxWidth) { lines.push(cur); cur = wd; }
            else cur = test;
        }
        if (cur) lines.push(cur);
        return lines;
    }

    // Word-wrap with hard breaks so no line ever exceeds maxWidth (single words
    // wider than the box are broken apart), then cap the result to maxLines and
    // ellipsize the last kept line if text was cut off.
    function wrapLines(ctx, text, maxWidth, maxLines) {
        const s = String(text || '').trim();
        const lines = [];
        let cur = '';
        const push = (line) => { if (line) lines.push(line); };
        for (const wd of s.split(/\s+/).filter(Boolean)) {
            if (ctx.measureText(wd).width > maxWidth) {
                push(cur); cur = '';
                let chunk = '';
                for (const ch of wd) {
                    if (chunk && ctx.measureText(chunk + ch).width > maxWidth) { push(chunk); chunk = ch; }
                    else chunk += ch;
                }
                if (chunk) cur = chunk;
                continue;
            }
            const test = cur ? cur + ' ' + wd : wd;
            if (cur && ctx.measureText(test).width > maxWidth) { push(cur); cur = wd; }
            else cur = test;
        }
        push(cur);
        if (lines.length <= maxLines) return lines;
        const kept = lines.slice(0, maxLines);
        let last = kept[maxLines - 1];
        while (last.length > 1 && ctx.measureText(last + '\u2026').width > maxWidth) last = last.slice(0, -1);
        kept[maxLines - 1] = last + '\u2026';
        return kept;
    }

    function ellipsizeText(ctx, str, maxW) {
        const s = String(str || '');
        if (ctx.measureText(s).width <= maxW) return s;
        let t = s;
        while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
        return t + '…';
    }

    const TEXT_BG_COLORS = ['#1C86EC', '#FECD0A', '#F4006D', '#6335FF', '#FC6408', '#17B069', '#fff', '#000'];

    function textFontFamily(font) {
        return (font === 'serif') ? 'Georgia, "Times New Roman", Times, serif' : 'sans-serif';
    }

    function textWrapWidth(canvasW) {
        return Math.max(100, canvasW - 120);
    }

    function textColorOnBg(bg) {
        return (bg === '#FECD0A' || bg === '#fff') ? '#0f1419' : '#ffffff';
    }

    function textBlockBox(ctx, it, wrapW) {
        const m = measureTextItem(ctx, it, wrapW);
        const pad = Math.round(m.size * 0.3);
        const vPad = Math.round(m.size * 0.12);
        return { w: m.width + pad * 2, h: m.height + vPad * 2, m: m, pad: pad, vPad: vPad, xOff: (it.align === 'left' ? pad : 0) };
    }

    // Instagram-style text background: one rounded box per line, boxes stacked
    // without gaps and bridged at the seams so they read as one connected block.
    function drawTextBg(ctx, lines, m, item) {
        const size = m.size, lh = m.lh, totalH = m.height, maxW = m.width;
        const hPad = Math.round(size * 0.3);
        const vPad = Math.round(size * 0.12);
        const radius = Math.round(size * 0.22);
        const leftX = -maxW / 2;
        ctx.fillStyle = item.bg;
        for (let i = 0; i < lines.length; i++) {
            const lw = ctx.measureText(lines[i] || '').width;
            const bx = item.align === 'left' ? leftX : -lw / 2 - hPad;
            roundRect(ctx, bx, -totalH / 2 + i * lh - vPad, lw + hPad * 2, lh + vPad * 2, radius);
            ctx.fill();
        }
        for (let i = 0; i < lines.length - 1; i++) {
            const lw1 = ctx.measureText(lines[i] || '').width;
            const lw2 = ctx.measureText(lines[i + 1] || '').width;
            const b1 = item.align === 'left' ? leftX : -lw1 / 2 - hPad;
            const b2 = item.align === 'left' ? leftX : -lw2 / 2 - hPad;
            const l = Math.max(b1, b2), r = Math.min(b1 + lw1 + hPad * 2, b2 + lw2 + hPad * 2);
            if (r > l) ctx.fillRect(l, -totalH / 2 + (i + 1) * lh, r - l, vPad * 2);
        }
    }

    function isPillType(type) {
        return type === 'mention' || type === 'hashtag';
    }

    function measureTextItem(ctx, it, wrapW) {
        const isPill = isPillType(it.type);
        const size = it.fontSize || (isPill ? 42 : 82);
        ctx.font = (it.font === 'serif' ? 'normal' : 'bold') + ' ' + size + 'px ' + textFontFamily(it.font);
        const raw = it.text ? it.text.split('\n') : [];
        const lines = [];
        if (!isPill && wrapW) {
            for (const para of raw) {
                const wl = wrapLines(ctx, para, wrapW, 40);
                for (const l of wl) lines.push(l);
            }
        } else {
            for (const l of raw) lines.push(l);
        }
        let width = 0;
        for (let l of lines) { const m = ctx.measureText(l || ''); if (m.width > width) width = m.width; }
        const lh = Math.round(size * 1.1);
        return { width: width, height: lines.length * lh, size: size, lh: lh, lines: lines };
    }

    function mentionPillSize(ctx, it) {
        const m = measureTextItem(ctx, it);
        const pad = Math.round(m.size * 0.45);
        return { w: m.width + pad * 2, h: Math.round(m.size * 1.75) };
    }

    function textItemBounds(ctx, it, wrapW) {
        if (isPillType(it.type)) return mentionPillSize(ctx, it);
        const box = textBlockBox(ctx, it, wrapW);
        return { w: box.w, h: box.h };
    }

    function drawRotateHandle(ctx, halfH, xOff) {
        ctx.beginPath();
        ctx.arc(xOff || 0, halfH + 26, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#1d9bf0';
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    function drawAMAStickerShape(ctx, w, h, amaText) {
        const s = Math.min(w, h) / 500;
        const dark = currentBgIndex === 1;
        const cardFill = dark ? 'rgba(15,20,25,0.55)' : 'rgba(255,255,255,0.50)';
        const pillFill = dark ? 'rgba(15,20,25,0.65)' : 'rgba(255,255,255,0.60)';
        const fg = dark ? '#FFFFFF' : '#0f1419';
        const font = (px) => 'bold ' + (px * s).toFixed(2) + 'px Helvetica, Arial, sans-serif';
        ctx.save();
        ctx.translate(-w / 2, -h / 2);
        ctx.fillStyle = cardFill;
        roundRect(ctx, 28 * s, 73 * s, 444 * s, 246 * s, 50 * s);
        ctx.fill();
        ctx.fillStyle = pillFill;
        roundRect(ctx, 28 * s, 327 * s, 336 * s, 100 * s, 50 * s);
        ctx.fill();
        ctx.strokeStyle = fg;
        ctx.lineWidth = 3.29 * s;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeRect(55.58 * s, 365.58 * s, 36.84 * s, 23.68 * s);
        ctx.beginPath();
        ctx.moveTo(55.58 * s, 365.58 * s);
        ctx.lineTo(74 * s, 378.74 * s);
        ctx.lineTo(92.42 * s, 365.58 * s);
        ctx.stroke();
        ctx.fillStyle = fg;
        ctx.font = font(40);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('Reply by DM', 102.98 * s, 392 * s);
        ctx.font = font(42);
        const lines = wrapText(ctx, amaText || 'Ask me anything', 388 * s).slice(0, 3);
        lines.forEach((line, i) => ctx.fillText(line, 56 * s, (138 + i * 50) * s));
        ctx.restore();
    }

    // Q&A sticker layout (in 500-unit design space). The sticker is 500 wide and
    // its height grows to fit the text. The title wraps to at most 3 lines and
    // the question to at most 5; both keep a 400-unit measure centered in the
    // sticker so no line can ever touch the sides or rounded corners. Line
    // counts are scale-independent (font size and width scale together), so the
    // layout is computed once at scale 1 and reused for drawing and placement.
    function qaLayout(title, question) {
        const m = document.createElement('canvas').getContext('2d');
        const textW = 400;
        m.font = 'bold 40px Helvetica, Arial, sans-serif';
        const titleLines = wrapLines(m, title || 'Soooo ask me smnn\u2026.', textW, 3);
        m.font = 'normal 40px Helvetica, Arial, sans-serif';
        const qLines = wrapLines(m, question || 'Ask me anything', textW, 5);
        const lh = 48;
        const pad = 50;
        const headerH = titleLines.length * lh + pad;
        const bodyH = qLines.length * lh + pad;
        return { titleLines, qLines, lh, headerH, bodyH, totalH: headerH + bodyH };
    }

    // Q&A sticker ("Frame 3 Copy 3/4.svg"): gradient header with a centered bold
    // title on top, and a light or dark body that grows to fit the wrapped
    // question below. Height adapts to the amount of text.
    function drawQAStickerShape(ctx, w, h, qa) {
        const s = w / 500;
        const layout = qaLayout(qa.title, qa.text);
        const R = 50 * s;
        const headerH = layout.headerH * s;
        const totalH = layout.totalH * s;
        const dark = qa.bg === 'dark';
        const bodyFill = dark ? '#171E2D' : '#FFFFFF';
        const bodyFg = dark ? '#FFFFFF' : '#000000';
        const fontB = (px) => 'bold ' + (px * s).toFixed(2) + 'px Helvetica, Arial, sans-serif';
        const fontN = (px) => 'normal ' + (px * s).toFixed(2) + 'px Helvetica, Arial, sans-serif';
        ctx.save();
        ctx.translate(-w / 2, -h / 2);

        const grad = ctx.createLinearGradient(0, 0, 500 * s, headerH);
        grad.addColorStop(0, '#E5006B');
        grad.addColorStop(1, '#FA641C');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(R, 0);
        ctx.lineTo(500 * s - R, 0);
        ctx.arcTo(500 * s, 0, 500 * s, R, R);
        ctx.lineTo(500 * s, headerH);
        ctx.lineTo(0, headerH);
        ctx.lineTo(0, R);
        ctx.arcTo(0, 0, R, 0, R);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = fontB(40);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const tlh = layout.lh * s;
        const titleBlockH = layout.titleLines.length * tlh;
        const titleBase = (headerH - titleBlockH) / 2 + tlh * 0.8;
        layout.titleLines.forEach((line, i) => ctx.fillText(line, 250 * s, titleBase + i * tlh));

        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.moveTo(0, headerH);
        ctx.lineTo(500 * s, headerH);
        ctx.lineTo(500 * s, totalH - R);
        ctx.arcTo(500 * s, totalH, 500 * s - R, totalH, R);
        ctx.lineTo(R, totalH);
        ctx.arcTo(0, totalH, 0, totalH - R, R);
        ctx.lineTo(0, headerH);
        ctx.closePath();
        ctx.fill();

        ctx.font = fontN(40);
        ctx.fillStyle = bodyFg;
        ctx.textAlign = 'center';
        const lh = layout.lh * s;
        const blockH = layout.qLines.length * lh;
        const firstBase = headerH + (layout.bodyH * s - blockH) / 2 + lh * 0.8;
        layout.qLines.forEach((line, i) => ctx.fillText(line, 250 * s, firstBase + i * lh));
        ctx.restore();
    }

    function weatherPillMetrics(ctx, wea, w) {
        const s = w / 500;
        const curT = (wea && wea.tempC !== undefined && wea.tempC !== null) ? Math.round(wea.tempC) + '\u00B0C' : '--\u00B0C';
        const tPx = 40 * s;
        ctx.font = '500 ' + tPx.toFixed(2) + 'px Unbounded, Helvetica, Arial, sans-serif';
        const tw = ctx.measureText(curT).width;
        const pad = 42 * s;
        return { text: curT, tPx, pillW: tw + pad * 2, pillH: 50 * s, pillCy: 250 * s };
    }

    function drawWeatherStickerShape(ctx, w, h, wea, dark) {
        const s = w / 500;
        const m = weatherPillMetrics(ctx, wea, w);
        const pillFill = dark ? 'rgba(15,20,25,0.60)' : 'rgba(255,255,255,0.60)';
        const fg = dark ? '#FFFFFF' : '#0F1419';
        ctx.save();
        ctx.translate(-w / 2, -h / 2);
        ctx.fillStyle = pillFill;
        roundRect(ctx, 250 * s - m.pillW / 2, m.pillCy - m.pillH / 2, m.pillW, m.pillH, m.pillH / 2);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(m.text, 250 * s, m.pillCy + m.tPx * 0.375);
        ctx.restore();
    }

    function imageItemBounds(ctx, it, w, h) {
        if (it && it.kind === 'weather') {
            const m = weatherPillMetrics(ctx, it, w);
            return { w: m.pillW, h: m.pillH };
        }
        if (it && it.kind === 'location') {
            const m = locationPillMetrics(ctx, it, w);
            return { w: m.pillW, h: m.pillH };
        }
        return { w: w, h: h };
    }

    function locationPillMetrics(ctx, loc, w) {
        const s = w / 500;
        const tPx = 40 * s;
        ctx.font = '500 ' + tPx.toFixed(2) + 'px Unbounded, Helvetica, Arial, sans-serif';
        const name = (loc && loc.name) ? String(loc.name) : '--';
        const tw = ctx.measureText(name).width;
        const pinW = 28 * s;
        const gap = 12 * s;
        const pad = 42 * s;
        return { text: name, tPx, pinW, gap, pad, pillW: tw + pinW + gap + pad * 2, pillH: 50 * s, pillCy: 250 * s };
    }

    function drawLocationPin(ctx, cx, cy, size, color) {
        const s = size / 24;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10 * s);
        ctx.bezierCurveTo(cx - 3.87 * s, cy - 10 * s, cx - 7 * s, cy - 6.87 * s, cx - 7 * s, cy - 3 * s);
        ctx.bezierCurveTo(cx - 7 * s, cy + 2.25 * s, cx, cy + 10 * s, cx, cy + 10 * s);
        ctx.bezierCurveTo(cx, cy + 10 * s, cx + 7 * s, cy + 2.25 * s, cx + 7 * s, cy - 3 * s);
        ctx.bezierCurveTo(cx + 7 * s, cy - 6.87 * s, cx + 3.87 * s, cy - 10 * s, cx, cy - 10 * s);
        ctx.closePath();
        ctx.arc(cx, cy - 3 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill('evenodd');
    }

    function drawLocationStickerShape(ctx, w, h, loc, dark) {
        const s = w / 500;
        const m = locationPillMetrics(ctx, loc, w);
        const pillFill = dark ? 'rgba(15,20,25,0.60)' : 'rgba(255,255,255,0.60)';
        const fg = dark ? '#FFFFFF' : '#0F1419';
        ctx.save();
        ctx.translate(-w / 2, -h / 2);
        ctx.fillStyle = pillFill;
        roundRect(ctx, 250 * s - m.pillW / 2, m.pillCy - m.pillH / 2, m.pillW, m.pillH, m.pillH / 2);
        ctx.fill();
        const pinCx = 250 * s - m.pillW / 2 + m.pad + m.pinW / 2;
        drawLocationPin(ctx, pinCx, m.pillCy, m.pinW, fg);
        ctx.fillStyle = fg;
        ctx.font = '500 ' + m.tPx.toFixed(2) + 'px Unbounded, Helvetica, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(m.text, pinCx + m.pinW / 2 + m.gap, m.pillCy + m.tPx * 0.375);
        ctx.restore();
    }

    function canvasPoint(clientX, clientY) {
        const c = document.getElementById('fleet-canvas');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { x: (clientX - r.left) * (c.width / r.width), y: (clientY - r.top) * (c.height / r.height) };
    }

    function countAMAStickers() {
        return imageItems.filter(i => i.kind === 'ama' || i.ama === true).length;
    }

    function setDMLink(on) {
        DM_LINK_ENABLED = on;
        localStorage.setItem('fleet_dm_enabled', JSON.stringify(on));
        if (typeof dmUiUpdate === 'function') dmUiUpdate();
        drawCanvas();
    }

    function showTrash(show) {
        const el = document.getElementById('fleet-trash-zone');
        if (!el) return;
        el.style.display = show ? 'flex' : 'none';
        if (show) {
            const c = document.getElementById('fleet-canvas');
            const p = el.parentElement;
            if (c && p) {
                const cr = c.getBoundingClientRect();
                const pr = p.getBoundingClientRect();
                const size = el.offsetWidth || 64;
                el.style.left = Math.round(cr.left - pr.left + cr.width / 2) + 'px';
                el.style.top = Math.round(cr.top - pr.top + cr.height - size / 2) + 'px';
            }
        }
    }

    function handleTrashDrop(clientX, clientY) {
        if (!trashActive) return;
        const el = document.getElementById('fleet-trash-zone');
        if (el) {
            const r = el.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const rad = r.width / 2;
            if (Math.hypot(clientX - cx, clientY - cy) > rad) return;
        }
        if (selectedItemId == null) return;
        let removedAma = false;
        if (selectedItemType === 'image') {
            const idx = imageItems.findIndex(i => i.id === selectedItemId);
            if (idx !== -1) {
                removedAma = (imageItems[idx].kind === 'ama' || imageItems[idx].ama === true);
                imageItems.splice(idx, 1);
            }
        } else if (selectedItemType === 'text') {
            const idx = textItems.findIndex(t => t.id === selectedItemId);
            if (idx !== -1) textItems.splice(idx, 1);
        }
        if (removedAma && countAMAStickers() === 0) setDMLink(false);
        selectedItemId = null;
        trashActive = false;
        showTrash(false);
        drawCanvas();
    }

    function startPinch(e) {
        const c = document.getElementById('fleet-canvas');
        if (!c || e.touches.length < 2) return;
        const t1 = e.touches[0], t2 = e.touches[1];
        isDragging = false; isResizing = false; isRotating = false; potentialClick = false;
        const pt = canvasPoint((t1.clientX + t2.clientX) / 2, (t1.clientY + t2.clientY) / 2);
        if (!pt) return;
        let target = null, targetIsImage = true;
        for (let i = imageItems.length - 1; i >= 0; i--) {
            const it = imageItems[i];
            const w = it.w || (it.img && it.img.naturalWidth) || 0, hh = it.h || (it.img && it.img.naturalHeight) || 0;
            const x = (it.x != null) ? it.x : c.width / 2, y = (it.y != null ? it.y : (c.height - hh) / 2) + hh / 2;
            const rot = it.rot || 0;
            const dx = pt.x - x, dy = pt.y - y;
            const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
            const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
            if (lx >= -w / 2 && lx <= w / 2 && ly >= -hh / 2 && ly <= hh / 2) { target = it; break; }
        }
        if (!target && selectedItemType === 'image') target = imageItems.find(i => i.id === selectedItemId) || null;
        if (!target) {
            const ctxc = c.getContext('2d');
            const ww = textWrapWidth(c.width);
            for (let i = textItems.length - 1; i >= 0; i--) {
                const it = textItems[i];
                const m = measureTextItem(ctxc, it, ww);
                const box = isPillType(it.type) ? mentionPillSize(ctxc, it) : textBlockBox(ctxc, it, ww);
                const hw = box.w / 2;
                const hh = box.h / 2;
                const px = (it.x != null) ? it.x : c.width / 2, py = (it.y != null) ? it.y : (c.height - m.height) / 2;
                const rot = it.rot || 0;
                const dx = pt.x - (px + (box.xOff || 0)), dy = pt.y - (py + m.height / 2);
                const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                if (lx >= -hw && lx <= hw && ly >= -hh && ly <= hh) { target = it; targetIsImage = false; break; }
            }
        }
        if (!target && selectedItemType === 'text') { const f = textItems.find(i => i.id === selectedItemId); if (f) { target = f; targetIsImage = false; } }
        if (!target) return;
        selectedItemId = target.id; selectedItemType = targetIsImage ? 'image' : 'text';
        const dist = Math.max(1, Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY));
        const lastAngle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);
        if (targetIsImage) {
            const w = target.w || (target.img && target.img.naturalWidth) || 0, hh = target.h || (target.img && target.img.naturalHeight) || 0;
            pinch = { id: target.id, dist: dist, lastAngle: lastAngle, w: w, h: hh, rot: target.rot || 0, type: 'image' };
        } else {
            const m = measureTextItem(c.getContext('2d'), target, textWrapWidth(c.width));
            pinch = { id: target.id, dist: dist, lastAngle: lastAngle, fontSize: m.size, lh: m.lh, rot: target.rot || 0, type: 'text' };
        }
        e.preventDefault();
    }

    function updatePinch(e) {
        if (!pinch) return;
        const c = document.getElementById('fleet-canvas');
        if (!c || e.touches.length < 2) return;
        const t1 = e.touches[0], t2 = e.touches[1];
        const it = (pinch.type === 'image')
            ? imageItems.find(i => i.id === pinch.id)
            : textItems.find(i => i.id === pinch.id);
        if (!it) { pinch = null; return; }
        const dist = Math.max(1, Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY));
        const angle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);
        const sc = dist / pinch.dist;
        if (pinch.type === 'image') {
            it.w = Math.max(4, Math.round(pinch.w * sc));
            it.h = Math.max(4, Math.round(pinch.h * sc));
        } else {
            it.fontSize = Math.max(4, Math.round(pinch.fontSize * sc));
        }
        let delta = angle - pinch.lastAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        pinch.lastAngle = angle;
        pinch.rot += delta;
        it.rot = pinch.rot;
        scheduleDraw();
        e.preventDefault();
    }

    function drawTweetCard(name, handle, text, url, media) {
        // Layout matches "Frame 3 Copy 2.svg": white rounded card, square avatar
        // top-left, bold name + gray handle to its right, tweet text below, and
        // the optional media image filling the bottom of the card.
        const W = 900;
        const S = W / 408;
        let photos = null, avatar = null;
        if (Array.isArray(media)) photos = media;
        else if (media && typeof media === 'object') { photos = media.photos || null; avatar = media.avatar || null; }
        const arr = Array.isArray(photos) ? photos : [];
        const iw = 390 * S;
        const ihs = arr.map(i => Math.max(160, Math.round(iw * (i.naturalHeight / Math.max(1, i.naturalWidth)))));

        const textFont = 20 * S;
        const textMaxW = W - 12 * S;
        const lh = 24 * S;
        const c = document.createElement('canvas');
        const g = c.getContext('2d');
        g.font = 'normal ' + textFont + 'px Helvetica, Arial, sans-serif';
        const lines = wrapText(g, text, textMaxW);
        const lastBase = 86 * S + (lines.length ? (lines.length - 1) * lh : 0);
        const imageTop = lastBase + 13 * S;
        const imgBlockH = ihs.length ? ihs.reduce((a, b) => a + b, 0) + 8 * S * Math.max(0, ihs.length - 1) : 0;
        let H = Math.round((ihs.length ? imageTop + imgBlockH : lastBase + 13 * S) + 10 * S);
        H = Math.max(H, Math.round(81 * S));
        c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        const radius = 19 * S;
        ctx.fillStyle = 'rgba(255,255,255,0.97)';
        roundRect(ctx, 0, 0, W, H, radius); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2;
        roundRect(ctx, 0, 0, W, H, radius); ctx.stroke();

        const avX = 6 * S, avY = 7 * S, avS = 54 * S;
        if (avatar && avatar.naturalWidth) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(avX + avS / 2, avY + avS / 2, avS / 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(avatar, avX, avY, avS, avS);
            ctx.restore();
        } else {
            ctx.fillStyle = '#1d9bf0';
            ctx.beginPath();
            ctx.arc(avX + avS / 2, avY + avS / 2, avS / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold ' + Math.round(avS * 0.55) + 'px Helvetica, Arial, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText((name || '?').charAt(0).toUpperCase(), avX + avS / 2, avY + avS / 2 + 2);
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        }

        const nameX = 71 * S;
        const maxNameW = Math.max(80, W - 6 * S - nameX);
        ctx.font = 'bold ' + textFont + 'px Helvetica, Arial, sans-serif';
        ctx.fillStyle = '#353535';
        ctx.fillText(ellipsizeText(ctx, name || 'Unknown', maxNameW), nameX, 29 * S);
        ctx.font = 'normal ' + textFont + 'px Helvetica, Arial, sans-serif';
        ctx.fillStyle = '#44505A';
        ctx.fillText(ellipsizeText(ctx, handle || '', maxNameW), nameX, 53 * S);

        ctx.fillStyle = '#000000';
        lines.forEach((l, i) => ctx.fillText(l, 6 * S, 86 * S + i * lh));

        let fy = imageTop;
        arr.forEach((img, i) => {
            const ih = ihs[i];
            ctx.drawImage(img, 9 * S, fy, iw, ih);
            fy += ih + (i < arr.length - 1 ? 8 * S : 0);
        });
        return c;
    }

    function loadRemoteImage(src, onDone) {
        let done = false;
        const fire = (img) => { if (!done) { done = true; onDone(img); } };
        GM_xmlhttpRequest({
            method: 'GET',
            url: src,
            responseType: 'blob',
            onload: function (ir) {
                if (ir.status !== 200 || !ir.response) return fire(null);
                const img = new Image();
                img.onload = () => fire(img);
                img.onerror = () => fire(null);
                img.src = URL.createObjectURL(ir.response);
            },
            onerror: () => fire(null)
        });
    }

    function scrapeTweetImage(tweetUrl, onDone) {
        let done = false;
        const fire = (img) => { if (!done) { done = true; onDone(img); } };
        GM_xmlhttpRequest({
            method: 'GET',
            url: tweetUrl,
            onload: function (res) {
                const m = String(res.responseText || '').match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
                    || String(res.responseText || '').match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
                if (!m || !m[1]) return fire(null);
                loadRemoteImage(String(m[1]).replace(/[?#].*$/, ''), fire);
            },
            onerror: () => fire(null)
        });
    }

    function fetchTweetMedia(tweetUrl, onDone) {
        let done = false;
        const fire = (media) => { if (!done) { done = true; onDone(media); } };
        const scrape = (url) => scrapeTweetImage(url, (img) => fire({ photos: img ? [img] : null, avatar: null }));
        const id = String(tweetUrl).match(/\/status\/(\d+)/);
        if (!id) return scrape(tweetUrl);
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://cdn.syndication.twimg.com/tweet-result?id=' + id[1] + '&lang=en&token=' + Math.floor(Number(id[1]) / 4194304).toString(36),
            onload: function (res) {
                let data = null;
                try { data = JSON.parse(res.responseText); } catch (e) { data = null; }
                const photos = (data && Array.isArray(data.mediaDetails)) ? data.mediaDetails.filter(m => m && m.type === 'photo') : [];
                const avatarSrc = (data && data.user && data.user.profile_image_url_https) ? String(data.user.profile_image_url_https).replace(/_normal\./, '_400x400.') : null;
                const result = { photos: null, avatar: null };
                let pending = (photos.length ? 1 : 0) + (avatarSrc ? 1 : 0);
                if (!pending) return fire(result);
                const check = () => { if (--pending === 0) fire(result); };
                if (avatarSrc) loadRemoteImage(avatarSrc, (img) => { result.avatar = img; check(); });
                if (photos.length) {
                    const imgs = new Array(photos.length);
                    let pp = photos.length;
                    photos.forEach((m, i) => {
                        loadRemoteImage(m.media_url_https, (img) => {
                            imgs[i] = img;
                            if (--pp === 0) { result.photos = imgs.filter(Boolean); check(); }
                        });
                    });
                }
            },
            onerror: () => scrape(tweetUrl)
        });
    }

    function embedTweet(tweetUrl, onDone) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://publish.x.com/oembed?url=' + encodeURIComponent(tweetUrl) + '&dnt=true&omit_script=true',
            onload: function (response) {
                const finish = (card) => {
                    const c = document.getElementById('fleet-canvas');
                    const sc = Math.min(1, (c ? c.width * 0.55 : 900) / card.width, (c ? c.height * 0.6 : 1080) / card.height);
                    const item = { id: 'img' + (idCounter++), img: card, x: null, y: null, w: Math.round(card.width * sc), h: Math.round(card.height * sc) };
                    imageItems.push(item);
                    selectedItemId = item.id; selectedItemType = 'image';
                    drawCanvas();
                    if (onDone) onDone();
                };
                try {
                    const data = JSON.parse(response.responseText);
                    let name = data.author_name || 'Unknown', handle = '';
                    const mm = String(data.author_name || '').match(/^(.+?)\s*\(@([\w]+)\)/);
                    if (mm) { name = mm[1].trim(); handle = '@' + mm[2]; }
                    else {
                        const seg = String(data.author_url || '').replace(/\/+$/, '').split('/').pop();
                        if (seg && !/^(?:status|i)\/?$/.test(seg)) handle = '@' + seg;
                    }
                    let text = '';
                    const pm = String(data.html || '').match(/<p[^>]*>([\s\S]*?)<\/p>/);
                    if (pm) text = pm[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
                    text = text.replace(/\s+(?:pic\.)?twitter\.com\/[A-Za-z0-9]+$/i, '');
                    fetchTweetMedia(tweetUrl, (media) => {
                        finish(drawTweetCard(name, handle, text, tweetUrl, media));
                    });
                } catch (e) {
                    console.error('embedTweet parse error', e);
                    alert('Could not load that tweet. Make sure the link is public.');
                    if (onDone) onDone();
                }
            },
            onerror: function () {
                alert('Network error while embedding the tweet.');
                if (onDone) onDone();
            }
        });
    }

    function injectFleetButton() {
        if (document.getElementById('fleet-creator-wrapper')) return;
        const mediaButton = document.querySelector('button[aria-label="Add photos or video"]');
        if (!mediaButton) return;

        const ribbon = mediaButton.closest('[role="tablist"]');
        if (!ribbon) return;

        if (ribbon.querySelector('#fleet-creator-wrapper')) return;

        const fleetWrapper = document.createElement('div');
        fleetWrapper.id = 'fleet-creator-wrapper';
        fleetWrapper.setAttribute('role', 'presentation');
        fleetWrapper.className = 'css-175oi2r r-14tvyh0 r-cpa5s6';
        fleetWrapper.innerHTML = fleetBtnHTML;

        const clickTarget = fleetWrapper.querySelector('button');
        if (clickTarget) {
            clickTarget.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (typeof openFleetEditor === 'function') openFleetEditor();
            });
        }

        ribbon.appendChild(fleetWrapper);
    }

    const observer = new MutationObserver(() => injectFleetButton());
    observer.observe(document.body, { childList: true, subtree: true });

    function openFleetEditor() {
        if (document.getElementById('fleet-modal')) return;

        editorModal = document.createElement('div');
        editorModal.id = 'fleet-modal';
        // HTML remains empty as requested
        editorModal.innerHTML = `
                    <style>
                /* Responsive Wrapper Styles */
                #fleet-modal {
                    position: fixed; inset: 0; z-index: 9999;
                    display: flex; flex-direction: column; justify-content: center; align-items: center;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                    background-color: #000; /* Mobile default: Solid black */
                }
                #fleet-container {
                    width: 100%; height: 100%; max-width: 500px;
                    display: flex; flex-direction: column; position: relative;
                    background: #000;
                }
                /* Desktop/Tablet Window Override */
                @media (min-width: 600px) {
                    #fleet-modal {
                        background-color: rgba(0, 0, 0, 0.75); /* Dimmed transparent backdrop */
                        padding: 20px;
                    }
                    #fleet-container {
                        height: auto; max-height: 85vh; min-height: 650px;
                        border-radius: 16px;
                        border: 1px solid #333;
                        box-shadow: 0 10px 40px rgba(0,0,0,0.6);
                        overflow: hidden; /* Keeps sliding modals clipped inside the rounded corners */
                    }
                }
            </style>

            <div id="fleet-container">

                <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; border-bottom: 1px solid #222;">
                    <button id="fleet-close" style="background: none; border: none; color: white; font-size: 28px; cursor: pointer; padding: 0; line-height: 0.5;">&times;</button>
                    <button id="fleet-post-btn" style="background: #1d9bf0; color: white; border: none; padding: 8px 20px; border-radius: 999px; font-weight: bold; cursor: pointer; font-size: 15px;">Post</button>
                </div>

                <div style="flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #111; position: relative;">
                    <canvas id="fleet-canvas" width="1080" height="1080" style="width: 100%; aspect-ratio: 1/1; object-fit: contain; box-shadow: 0 4px 20px rgba(0,0,0,0.6);"></canvas>
                    <div id="fleet-trash-zone" style="pointer-events:none; position:absolute; width:64px; height:64px; border-radius:50%; display:none; align-items:center; justify-content:center; background:rgba(220,38,38,0.85); color:#fff; z-index:5; transform:translate(-50%, -50%); transition: background 0.15s, transform 0.15s;">
                        <span style="font-size:26px;">&#128465;</span>
                    </div>
                </div>

                <div style="height: 1px; background: #333; width: 100%;"></div>

                <div style="display: flex; justify-content: space-around; align-items: center; padding: 20px 10px; background: #000; padding-bottom: max(20px, env(safe-area-inset-bottom));">

                    <button id="fleet-bg-cycle" style="background: none; border: none; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer;">
                        <div id="bg-preview" style="width: 28px; height: 28px; border-radius: 50%; border: 2px solid white; background-size: cover; background-image: url('${BACKGROUNDS[currentBgIndex]}')"></div>
                        <span style="color: white; font-size: 13px; font-weight: 500;">Background</span>
                    </button>

                    <button id="fleet-add-text" style="background: none; border: none; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer;">
                        <div style="width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: white; font-size: 22px; font-weight: bold; font-family: serif;">T</div>
                        <span style="color: white; font-size: 13px; font-weight: 500;">Text</span>
                    </button>

                    <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                        <button id="fleet-add-image" style="background: none; border: none; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer;">
<svg viewBox="0 0 24 24" aria-hidden="true" style="width: 28px; height: 28px; fill: white; transition: fill 0.2s;"><g><path d="M15 7c1.105 0 2 .895 2 2s-.895 2-2 2-2-.895-2-2 .895-2 2-2z"></path><path clip-rule="evenodd" d="M14.1 2.5c1.103 0 1.991-.001 2.709.058.728.06 1.368.185 1.96.487.941.48 1.707 1.245 2.186 2.185.302.593.428 1.233.487 1.961.059.718.058 1.606.058 2.71V14.1c0 1.103.001 1.991-.058 2.709-.06.728-.185 1.368-.487 1.96-.48.941-1.245 1.707-2.185 2.186-.593.302-1.233.428-1.961.487-.718.059-1.606.058-2.71.058H9.9c-1.103 0-1.991.001-2.709-.058-.728-.06-1.368-.185-1.96-.487-.941-.48-1.707-1.245-2.186-2.185-.302-.593-.428-1.233-.487-1.961-.059-.718-.058-1.606-.058-2.71V9.9c0-1.103-.001-1.991.058-2.709.06-.728.185-1.368.487-1.96.48-.941 1.245-1.707 2.185-2.186.593-.302 1.233-.428 1.961-.487.718-.059 1.606-.058 2.71-.058H14.1zM4.506 15.442c.006.473.017.865.045 1.203.05.606.142.954.276 1.217.288.565.746 1.023 1.31 1.31.264.135.612.228 1.217.277.617.05 1.41.051 2.546.051h4.2c.36 0 .685-.003.981-.005L7.96 12.373l-3.453 3.07zM9.9 4.5c-1.136 0-1.929 0-2.546.05-.605.05-.953.143-1.216.277-.565.288-1.023.746-1.31 1.31-.135.264-.228.612-.277 1.217C4.5 7.971 4.5 8.764 4.5 9.9v2.873l3.54-3.147 9.63 9.63c.07-.026.133-.053.192-.083.565-.288 1.023-.746 1.31-1.31.135-.264.228-.612.277-1.218.05-.616.051-1.409.051-2.545V9.9c0-1.136 0-1.929-.05-2.546-.05-.605-.143-.953-.277-1.216-.288-.565-.746-1.023-1.31-1.31-.264-.135-.612-.228-1.218-.277C16.03 4.5 15.236 4.5 14.1 4.5H9.9z" fill-rule="evenodd"></path></g></svg>                            <span style="color: white; font-size: 13px; font-weight: 500;">Image</span>
                        </button>
                        <input id="fleet-file-input" type="file" accept="image/*" style="display:none"/>
                    </div>

                    <button id="fleet-add-sticker" style="background: none; border: none; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer;">
                        <svg viewBox="0 0 24 24" aria-hidden="true" style="width: 28px; height: 28px; fill: white; transition: fill 0.2s;"><g><path d="M9 11c.6 0 1 .45 1 1s-.4 1-1 1-1-.45-1-1 .4-1 1-1zm6 0c.6 0 1 .45 1 1s-.4 1-1 1-1-.45-1-1 .4-1 1-1zm-3 5c2.5 0 4.7-1.1 6.1-2.9l.9.6c-1.7 2.3-4.3 3.8-7 3.8s-5.3-1.5-7-3.8l.9-.6C7.3 14.9 9.5 16 12 16zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></g></svg>
                        <span style="color: white; font-size: 13px; font-weight: 500;">Sticker</span>
                    </button>

                    <button id="fleet-dm-menu-btn" style="background: none; border: none; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer;">
                        <svg id="dm-icon" viewBox="0 0 24 24" style="width: 28px; height: 28px; fill: ${DM_LINK_ENABLED ? '#1d9bf0' : 'white'}; transition: fill 0.2s;"><path d="M1.998 5.5c0-1.381 1.119-2.5 2.5-2.5h15c1.381 0 2.5 1.119 2.5 2.5v13c0 1.381-1.119 2.5-2.5 2.5h-15c-1.381 0-2.5-1.119-2.5-2.5v-13zm2.5-.5c-.276 0-.5.224-.5.5v2.764l8 3.638 8-3.636V5.5c0-.276-.224-.5-.5-.5h-15zm15.5 5.463l-8 3.636-8-3.638V18.5c0 .276.224.5.5.5h15c.276 0 .5-.224.5-.5v-8.037z"/></svg>
                        <span id="dm-label" style="color: ${DM_LINK_ENABLED ? '#1d9bf0' : 'white'}; font-size: 13px; font-weight: 500; transition: color 0.2s;">DM: ${DM_LINK_ENABLED ? 'ON' : 'OFF'}</span>
                    </button>
                </div>

                <div id="fleet-input-modal" style="display:none; position:absolute; inset:0; background:rgba(0,0,0,0.85); flex-direction:column; align-items:center; justify-content:center; padding:20px; z-index: 10;">
                    <textarea id="fleet-input" placeholder="Type text..." style="width:100%; max-width: 400px; height:120px; padding:12px; border-radius:12px; border:2px solid #333; background:#000; color:white; font-size:20px; resize:none; font-family:sans-serif; text-align:center;"></textarea>
                    <div style="display:flex; gap:8px; margin-top:14px; align-items:center; flex-wrap:wrap; justify-content:center;">
                        <button id="text-font-toggle" title="Switch font family" style="background:#222; color:white; border:2px solid #333; padding:8px 16px; border-radius:20px; font-size:13px; font-weight:bold; cursor:pointer;">Sans</button>
                        <button id="text-align-toggle" title="Switch text alignment" style="background:#222; color:white; border:2px solid #333; padding:8px 16px; border-radius:20px; font-size:13px; font-weight:bold; cursor:pointer;">Center</button>
                        <button id="text-bg-toggle" title="Toggle text background" style="background:#1C86EC; color:white; border:2px solid #333; padding:8px 16px; border-radius:20px; font-size:13px; font-weight:bold; cursor:pointer;">Background</button>
                    </div>
                    <div id="text-bg-colors" style="display:none; gap:8px; margin-top:10px; align-items:center; justify-content:center; flex-wrap:wrap;">
                        ${TEXT_BG_COLORS.map(c => '<button class="fleet-bg-swatch" data-color="' + c + '" style="width:26px;height:26px;border-radius:50%;background:' + c + ';border:none;cursor:pointer;padding:0;outline:2px solid transparent;outline-offset:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.35);"></button>').join('')}
                    </div>
                    <div style="display:flex; gap:12px; margin-top:16px;">
                        <button id="fleet-input-cancel" style="background:#222; color:white; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Cancel</button>
                        <button id="fleet-input-save" style="background:white; color:black; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Done</button>
                    </div>
                </div>

                <div id="fleet-dm-modal" style="display:none; position:absolute; bottom:0; left:0; width:100%; background:#16181c; padding:24px 20px; box-sizing:border-box; z-index:10; border-top:1px solid #333; transform:translateY(100%); transition:transform 0.2s ease-out;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
                        <h3 style="color:white; margin:0; font-size:18px;">DM Link Settings</h3>
                        <button id="dm-modal-close" style="background:none; border:none; color:#888; font-size:24px; cursor:pointer; padding:0;">&times;</button>
                    </div>

                    <button id="fleet-dm-toggle" style="width:100%; padding:14px; border-radius:12px; cursor:pointer; font-size:16px; font-weight:bold; border:none; transition:0.2s; background:${DM_LINK_ENABLED ? '#1d9bf0' : '#333'}; color:white;">
                        ${DM_LINK_ENABLED ? 'Disable DM Link' : 'Enable DM Link'}
                    </button>

                    <div style="margin-top:20px; padding:16px; background:#000; border-radius:12px; border:1px solid #333;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <span id="fleet-dm-id-display" style="color:#aaa; font-size:13px;">ID: (not detected)</span>
                            <button id="fleet-detect-id" style="background:#222; color:white; border:none; padding:6px 12px; border-radius:6px; font-size:12px; cursor:pointer;">Auto-Detect</button>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <input id="fleet-dm-id-input" placeholder="Manual Override ID" style="flex:1; padding:10px; border-radius:8px; border:1px solid #333; background:#111; color:white; font-size:14px;"/>
                            <button id="fleet-dm-id-save" style="background:#1d9bf0; color:white; border:none; padding:0 16px; border-radius:8px; cursor:pointer; font-weight:bold;">Save</button>
                        </div>
                    </div>
                </div>

                <div id="fleet-embed-modal" style="display:none; position:absolute; inset:0; background:rgba(0,0,0,0.85); flex-direction:column; align-items:center; justify-content:center; padding:20px; z-index:11;">
                    <h3 style="color:white; margin:0 0 8px; font-size:18px;">Embed a Tweet</h3>
                    <p style="color:#888; margin:0 0 12px; font-size:13px; text-align:center;">Open a tweet&rsquo;s Share menu &gt; &ldquo;Copy link&rdquo;, then paste the link here.</p>
                    <textarea id="fleet-embed-input" placeholder="https://x.com/username/status/1234567890" style="width:100%; max-width:420px; height:64px; padding:12px; border-radius:12px; border:2px solid #333; background:#000; color:white; font-size:14px; resize:none; font-family:sans-serif; box-sizing:border-box;"></textarea>
                    <div style="display:flex; gap:12px; margin-top:16px;">
                        <button id="fleet-embed-cancel" style="background:#222; color:white; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Cancel</button>
                        <button id="fleet-embed-save" style="background:white; color:black; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Embed</button>
                    </div>
                </div>

                <div id="fleet-qa-modal" style="display:none; position:absolute; inset:0; background:rgba(0,0,0,0.85); flex-direction:column; align-items:center; justify-content:center; padding:20px; z-index:12;">
                    <h3 style="color:white; margin:0 0 4px; font-size:18px;">Q&amp;A Sticker</h3>
                    <p style="color:#888; margin:0 0 12px; font-size:13px; text-align:center;">Add a title and a question, then pick a background.</p>
                    <input id="fleet-qa-title" type="text" placeholder="Title (e.g. Soooo ask me smnn&hellip;.)" style="width:100%; max-width:420px; padding:12px; border-radius:12px; border:2px solid #333; background:#000; color:white; font-size:16px; box-sizing:border-box; font-family:sans-serif; text-align:center; outline:none;"/>
                    <textarea id="fleet-qa-text" placeholder="Question..." style="width:100%; max-width:420px; height:100px; margin-top:10px; padding:12px; border-radius:12px; border:2px solid #333; background:#000; color:white; font-size:16px; resize:none; font-family:sans-serif; text-align:center; box-sizing:border-box; outline:none;"></textarea>
                    <div style="display:flex; gap:12px; margin-top:14px; align-items:center;">
                        <span style="color:#888; font-size:13px; margin-right:2px;">Background:</span>
                        <button type="button" data-bg="light" class="qa-color-btn" style="background:#FFFFFF; color:#000000; border:2px solid #888; width:46px; height:46px; border-radius:12px; cursor:pointer; font-weight:bold; font-size:16px; display:flex; align-items:center; justify-content:center;">Aa</button>
                        <button type="button" data-bg="dark" class="qa-color-btn" style="background:#171E2D; color:#FFFFFF; border:2px solid #888; width:46px; height:46px; border-radius:12px; cursor:pointer; font-weight:bold; font-size:16px; display:flex; align-items:center; justify-content:center;">Aa</button>
                    </div>
                    <div style="display:flex; gap:12px; margin-top:16px;">
                        <button id="fleet-qa-cancel" style="background:#222; color:white; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Cancel</button>
                        <button id="fleet-qa-save" style="background:white; color:black; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Add</button>
                    </div>
                </div>

                <div id="fleet-straw-modal" style="display:none; position:absolute; inset:0; background:rgba(0,0,0,0.85); flex-direction:column; align-items:center; justify-content:center; padding:20px; z-index:13;">
                    <h3 style="color:white; margin:0 0 12px; font-size:18px;">straw draw</h3>
                    <canvas id="fleet-straw-canvas" width="500" height="500" style="width:min(500px, 100%); aspect-ratio:1/1; background:#ffffff; border:4px solid #ff3b30; border-radius:4px; cursor:crosshair; touch-action:none; box-sizing:border-box;"></canvas>
                    <div style="display:flex; gap:10px; margin-top:14px; align-items:center; justify-content:center; flex-wrap:wrap;">
                        <input id="fleet-straw-color" type="color" value="#000000" title="Color" style="width:46px; height:42px; border:none; background:none; padding:0; cursor:pointer;"/>
                        <button id="fleet-straw-size-s" class="straw-size-btn" data-size="8" style="background:#222; color:white; border:2px solid #1d9bf0; width:44px; height:44px; border-radius:8px; cursor:pointer; font-weight:bold; font-size:15px;">8</button>
                        <button id="fleet-straw-size-m" class="straw-size-btn" data-size="24" style="background:#222; color:white; border:2px solid #333; width:44px; height:44px; border-radius:8px; cursor:pointer; font-weight:bold; font-size:15px;">24</button>
                        <button id="fleet-straw-size-l" class="straw-size-btn" data-size="48" style="background:#222; color:white; border:2px solid #333; width:44px; height:44px; border-radius:8px; cursor:pointer; font-weight:bold; font-size:15px;">48</button>
                        <button id="fleet-straw-undo" style="background:#222; color:white; border:2px solid #333; padding:10px 16px; border-radius:8px; cursor:pointer; font-weight:bold; font-size:14px;">Undo</button>
                        <button id="fleet-straw-clear" style="background:#222; color:white; border:2px solid #333; padding:10px 16px; border-radius:8px; cursor:pointer; font-weight:bold; font-size:14px;">Clear</button>
                    </div>
                    <div style="display:flex; gap:12px; margin-top:16px;">
                        <button id="fleet-straw-cancel" style="background:#222; color:white; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Cancel</button>
                        <button id="fleet-straw-done" style="background:white; color:black; border:none; padding:10px 24px; border-radius:20px; font-size:16px; font-weight:bold; cursor:pointer;">Add to Fleet</button>
                    </div>
                </div>

                <div id="fleet-sticker-modal" style="display:none; position:absolute; inset:0; background:rgba(0,0,0,0.85); flex-direction:column; padding:20px; z-index:10; box-sizing:border-box;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                        <div style="display:flex; gap:10px;">
                            <button id="sticker-tab-gif" style="background:transparent; color:#888; border:1px solid #333; padding:8px 16px; border-radius:999px; font-weight:bold; font-size:14px; cursor:pointer;">Stickers</button>
                            <button id="sticker-tab-emoji" style="background:transparent; color:#888; border:1px solid #333; padding:8px 16px; border-radius:999px; font-weight:bold; font-size:14px; cursor:pointer;">Emoji</button>
                            <button id="sticker-tab-ama" style="background:transparent; color:#888; border:1px solid #333; padding:8px 16px; border-radius:999px; font-weight:bold; font-size:14px; cursor:pointer;">Interactive</button>
                        </div>
                        <button id="sticker-modal-close" style="background:none; border:none; color:#888; font-size:24px; cursor:pointer; padding:0;">&times;</button>
                    </div>
                    <div id="emoji-search-wrap" style="display:none; margin-bottom:12px;">
                        <input id="emoji-search" type="text" placeholder="Search emoji, e.g. :grin: or grin" style="width:100%; padding:10px 14px; border-radius:10px; border:1px solid #333; background:#111; color:white; font-size:14px; box-sizing:border-box; outline:none;" />
                    </div>
                    <div id="fleet-sticker-grid" style="display:flex; flex-wrap:wrap; gap:12px; overflow-y:auto; overflow-x:hidden; justify-content:center; align-content:flex-start; align-items:center; flex:1; min-height:0; padding:4px;"></div>
                    <div id="sticker-credits" style="display:none; margin-top:14px; border-top:1px solid #2f3336; padding-top:14px; flex-direction:column; align-items:center; gap:8px; text-align:center; font-size:12px; color:#8899a6; line-height:1.5;">
                        <div style="background:#fff; border-radius:10px; padding:10px 18px; display:inline-flex; align-items:center; justify-content:center;">
                            <img id="lebassis-logo" alt="Lebassis logo" style="max-width:170px; max-height:44px; display:block;" />
                        </div>
                        <div><strong style="color:#e7e9ea;">Stickers</strong> — Lebassis &middot; <strong style="color:#e7e9ea;">Animation</strong> — Andr&eacute; Portnoy</div>
                        <div style="max-width:560px;">Twitter Team: Audrey Davis, Katrina Lofaro, Wandie Kabule, Xiaoli Liu, Joshua Harris, Michelle Willems</div>
                        <div style="display:flex; gap:14px; flex-wrap:wrap; justify-content:center;">
                            <a href="https://www.audreydavis.com/twitterfleets" target="_blank" rel="noopener" style="color:#1d9bf0; text-decoration:none;">audreydavis.com/twitterfleets</a>
                            <a href="https://lebassis.com/project/twitter-fleets" target="_blank" rel="noopener" style="color:#1d9bf0; text-decoration:none;">lebassis.com/project/twitter-fleets</a>
                        </div>
                        <div style="display:flex; gap:14px; flex-wrap:wrap; justify-content:center; color:#aab8c2;">
                            <span>@audgeyaudgey</span>
                            <span>@lebassis</span>
                        </div>
                    </div>
                    <div id="fleet-emoji-grid" style="display:none; flex-wrap:wrap; gap:10px; overflow-y:auto; justify-content:center; align-content:flex-start; flex:1; min-height:0; align-items:center;"></div>
                    <div id="fleet-ama-grid" style="display:none; flex-wrap:wrap; gap:12px; overflow-y:auto; overflow-x:hidden; justify-content:center; align-content:flex-start; align-items:center; flex:1; min-height:0; padding:4px;">
                        <button id="ama-add-sticker" title="AMA Sticker" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-question" title="Ask Me Anything" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-mention" title="@ Mention bubble" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-hashtag" title="# Hashtag bubble" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-embed" title="Embed a Tweet" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-qa" title="Q&amp;A Sticker" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-straw" title="straw draw" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-weather" title="Local weather" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                        <button id="ama-add-location" title="Current location" style="background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; flex-direction:column; align-items:stretch; justify-content:center; padding:0; cursor:pointer; overflow:hidden;"></button>
                    </div>
                </div>

            </div>
        `;
        document.body.appendChild(editorModal);

        // --- Event Listener Assignments ---
        // Wrapped in safe checks so the script doesn't crash if the HTML is missing
        const bgCycleBtn = document.getElementById('fleet-bg-cycle');
        const bgPreview = document.getElementById('bg-preview');
        const dmMenuBtn = document.getElementById('fleet-dm-menu-btn');
        const dmModal = document.getElementById('fleet-dm-modal');
        const dmIcon = document.getElementById('dm-icon');
        const dmLabel = document.getElementById('dm-label');

        if (dmMenuBtn && dmModal) {
            dmMenuBtn.onclick = () => {
                dmModal.style.display = 'block';
                setTimeout(() => { dmModal.style.transform = 'translateY(0)'; }, 10);
            };
        }

        const dmModalClose = document.getElementById('dm-modal-close');
        if (dmModalClose && dmModal) {
            dmModalClose.onclick = () => {
                dmModal.style.transform = 'translateY(100%)';
                setTimeout(() => { dmModal.style.display = 'none'; }, 200);
            };
        }

        (function () {
            const dt = document.getElementById('fleet-dm-toggle'), db = document.getElementById('fleet-detect-id'), disp = document.getElementById('fleet-dm-id-display'), inp = document.getElementById('fleet-dm-id-input'), sv = document.getElementById('fleet-dm-id-save');
            const upd = () => {
                if (dmIcon) dmIcon.style.fill = DM_LINK_ENABLED ? '#1d9bf0' : 'white';
                if (dmLabel) {
                    dmLabel.style.color = DM_LINK_ENABLED ? '#1d9bf0' : 'white';
                    dmLabel.innerText = `DM: ${DM_LINK_ENABLED ? 'ON' : 'OFF'}`;
                }
                if (!dt) return;
                dt.style.background = DM_LINK_ENABLED ? '#1d9bf0' : '#333';
                dt.innerText = DM_LINK_ENABLED ? 'Disable DM Link' : 'Enable DM Link';
            };
            const show = (want) => {
                if (!disp) return;
                if (MANUAL_DM_USER_ID) { disp.innerText = 'ID: ' + MANUAL_DM_USER_ID + ' (manual)'; if (inp) inp.value = MANUAL_DM_USER_ID; return; }
                if (!want) { disp.innerText = 'ID: (not detected)'; if (inp) inp.value = ''; return; }
                const id = getTwitterUserId(); disp.innerText = id ? ('ID: ' + id + ' (detected)') : 'ID: (not detected)';
            };
            if (dt) dt.onclick = () => { DM_LINK_ENABLED = !DM_LINK_ENABLED; localStorage.setItem('fleet_dm_enabled', JSON.stringify(DM_LINK_ENABLED)); upd(); drawCanvas(); }; if (db) db.onclick = () => show(true);
            if (sv) sv.onclick = () => { const v = inp && inp.value ? inp.value.trim() : ''; if (/^[0-9]+$/.test(v)) { MANUAL_DM_USER_ID = v; localStorage.setItem('fleet_dm_userid', v); upd(); show(true); } else alert('Invalid ID.'); };
            dmUiUpdate = upd;
            upd(); show(false);
        })();

        const fleetClose = document.getElementById('fleet-close');
        if (fleetClose) fleetClose.onclick = () => editorModal.remove();

        const postBtn = document.getElementById('fleet-post-btn');
        if (postBtn) postBtn.onclick = attachAndPostFleet;

        if (bgCycleBtn && bgPreview) {
            bgCycleBtn.onclick = () => {
                currentBgIndex = (currentBgIndex + 1) % BACKGROUNDS.length;
                bgPreview.style.backgroundImage = `url('${BACKGROUNDS[currentBgIndex]}')`;
                drawCanvas();
            };
        }

        const canvas = document.getElementById('fleet-canvas');
        if (canvas && !canvas.dataset.listenersAttached) {
            canvas.dataset.listenersAttached = '1';
            const r2c = (e, c) => { const r = c.getBoundingClientRect(); const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY; const sx = c.width / r.width, sy = c.height / r.height; return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy } };

            // Hit Test Logic
            const hit = (pt, ctx) => {
                const ww = textWrapWidth(canvas.width);
                for (let i = textItems.length - 1; i >= 0; i--) {
                    const it = textItems[i];
                    const m = measureTextItem(ctx, it, ww);
                    const box = isPillType(it.type) ? mentionPillSize(ctx, it) : textBlockBox(ctx, it, ww);
                    const hw = box.w / 2;
                    const hh = box.h / 2;
                    const px = (it.x != null) ? it.x : canvas.width / 2;
                    const py = (it.y != null) ? it.y : (canvas.height - m.height) / 2;
                    const rot = it.rot || 0;
                    const dx = pt.x - (px + (box.xOff || 0)), dy = pt.y - (py + m.height / 2);
                    const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                    const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                    if (lx >= -hw && lx <= hw && ly >= -hh && ly <= hh) return { type: 'text', item: it };
                }
                for (let i = imageItems.length - 1; i >= 0; i--) {
                    const it = imageItems[i];
                    const w = it.w || (it.img && it.img.naturalWidth) || 0, h = it.h || (it.img && it.img.naturalHeight) || 0;
                    const x = (it.x != null) ? it.x : canvas.width / 2, cy = (it.y != null) ? it.y + h / 2 : canvas.height / 2;
                    const rot = it.rot || 0;
                    const dx = pt.x - x, dy = pt.y - cy;
                    const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                    const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                    if (lx >= -w / 2 && lx <= w / 2 && ly >= -h / 2 && ly <= h / 2) return { type: 'image', item: it };
                }
                return null;
            };

            const nearRotateHandle = (pt) => {
                if (selectedItemId == null) return false;
                const isImg = selectedItemType === 'image';
                const it = isImg
                    ? imageItems.find(i => i.id === selectedItemId)
                    : textItems.find(i => i.id === selectedItemId);
                if (!it) return false;
                const ctxc = canvas.getContext('2d');
                const iw = isImg ? (it.w || (it.img && it.img.naturalWidth) || 0) : 0;
                const ih = isImg ? (it.h || (it.img && it.img.naturalHeight) || 0) : 0;
                const bh = isImg ? imageItemBounds(ctxc, it, iw, ih).h : measureTextItem(ctxc, it, textWrapWidth(canvas.width)).height;
                const xOff = isImg ? 0 : ((it.align === 'left') ? Math.round(it.fontSize || 0) * 0.3 : 0);
                const ix = (it.x != null) ? it.x : canvas.width / 2;
                const cy = (it.y != null) ? it.y + ih / 2 : canvas.height / 2;
                const rot = it.rot || 0;
                const dx = pt.x - (ix + xOff), dy = pt.y - cy;
                const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                return Math.hypot(lx, ly - (bh / 2 + 26)) <= 26;
            };

            let startPoint = null;

            canvas.addEventListener('mousedown', e => {
                potentialClick = true; startPoint = { x: e.clientX, y: e.clientY }; const ctx = canvas.getContext('2d'); ctx.font = 'bold 82px sans-serif'; const pt = r2c(e, canvas);
                if (selectedItemId != null) {
                    if (selectedItemType === 'image') {
                        const sit = imageItems.find(i => i.id === selectedItemId);
                        if (sit) {
                            const sw = sit.w || (sit.img && sit.img.naturalWidth) || 0, sh = sit.h || (sit.img && sit.img.naturalHeight) || 0;
                            const sBh = imageItemBounds(ctx, sit, sw, sh).h;
                            const sx = (sit.x != null) ? sit.x : canvas.width / 2, sy = (sit.y != null) ? sit.y : (canvas.height - sh) / 2;
                            const srot = sit.rot || 0;
                            const sdx = pt.x - sx, sdy = pt.y - (sy + sh / 2);
                            const slx = sdx * Math.cos(srot) + sdy * Math.sin(srot);
                            const sly = -sdx * Math.sin(srot) + sdy * Math.cos(srot);
                            if (Math.hypot(slx, sly - (sBh / 2 + 26)) <= 26) {
                                isRotating = true; rotateItemId = sit.id; rotateItemType = 'image';
                                rotateStart = { rot: srot, lastAngle: Math.atan2(sdy, sdx) };
                                return;
                            }
                        }
                    } else {
                        const sit = textItems.find(i => i.id === selectedItemId);
                        if (sit) {
                            const m = measureTextItem(ctx, sit, textWrapWidth(canvas.width));
                            const sx = (sit.x != null) ? sit.x : canvas.width / 2, sy = (sit.y != null) ? sit.y : (canvas.height - m.height) / 2;
                            const srot = sit.rot || 0;
                            const sdx = pt.x - sx, sdy = pt.y - (sy + m.height / 2);
                            const slx = sdx * Math.cos(srot) + sdy * Math.sin(srot);
                            const sly = -sdx * Math.sin(srot) + sdy * Math.cos(srot);
                            if (Math.hypot(slx, sly - (m.height / 2 + 26)) <= 26) {
                                isRotating = true; rotateItemId = sit.id; rotateItemType = 'text';
                                rotateStart = { rot: srot, lastAngle: Math.atan2(sdy, sdx) };
                                return;
                            }
                        }
                    }
                }
                const h = hit(pt, ctx);
                if (h) {
                    selectedItemId = h.item.id; selectedItemType = h.type;
                    if (h.type === 'image') {
                        const it = h.item, w = it.w || (it.img && it.img.naturalWidth) || 0, hh = it.h || (it.img && it.img.naturalHeight) || 0;
                        const b = imageItemBounds(ctx, it, w, hh);
                        const bw = b.w, bh = b.h;
                        const ix = (it.x != null) ? it.x : canvas.width / 2, topY = (it.y != null) ? it.y : (canvas.height - hh) / 2;
                        const rot = it.rot || 0;
                        const dx = pt.x - ix, dy = pt.y - (topY + hh / 2);
                        const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                        const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                        const handle = 20, near = (px, py) => Math.hypot(lx - px, ly - py) <= handle;
                        if (near(bw / 2, bh / 2) || near(-bw / 2, bh / 2) || near(bw / 2, -bh / 2) || near(-bw / 2, -bh / 2)) {
                            isResizing = true; resizeItemId = it.id;
                            const cy = topY + hh / 2;
                            resizeStart = { w: w, h: hh, cx: ix, cy: cy, origDist: Math.hypot(bw / 2, bh / 2) };
                        } else {
                            isDragging = true; dragOffset.x = dx; dragOffset.y = pt.y - topY;
                        }
                    } else {
                        const it = h.item;
                        const ww = textWrapWidth(canvas.width);
                        const mm = measureTextItem(ctx, it, ww);
                        const tb = textItemBounds(ctx, it, ww);
                        const bw = tb.w, bh = tb.h;
                        const ix = (it.x != null) ? it.x : canvas.width / 2;
                        const iy = (it.y != null) ? it.y : (canvas.height - mm.height) / 2;
                        const cy = iy + mm.height / 2;
                        const rot = it.rot || 0;
                        const dx = pt.x - (ix + (tb.xOff || 0)), dy = pt.y - cy;
                        const lx = dx * Math.cos(rot) + dy * Math.sin(rot);
                        const ly = -dx * Math.sin(rot) + dy * Math.cos(rot);
                        const handle = 20, near = (px, py) => Math.hypot(lx - px, ly - py) <= handle;
                        if (near(bw / 2, bh / 2) || near(-bw / 2, bh / 2) || near(bw / 2, -bh / 2) || near(-bw / 2, -bh / 2)) {
                            isResizing = true; resizeItemId = it.id; resizeItemType = 'text';
                            resizeStart = { w: bw, h: bh, cx: ix + (tb.xOff || 0), cy: cy, origDist: Math.hypot(bw / 2, bh / 2), fontSize: mm.size };
                        } else {
                            isDragging = true; dragOffset.x = dx; dragOffset.y = pt.y - iy;
                        }
                    }
                    if (isDragging) showTrash(true);
                } else { selectedItemId = null; selectedItemType = 'text'; }
            });

            canvas.addEventListener('mousemove', e => {
                const ctx = canvas.getContext('2d'); ctx.font = 'bold 82px sans-serif'; const pt = r2c(e, canvas);
                if (isRotating && rotateItemId != null) {
                    potentialClick = false;
                    const it = (rotateItemType === 'image')
                        ? imageItems.find(i => i.id === rotateItemId)
                        : textItems.find(i => i.id === rotateItemId);
                    if (it && rotateStart) {
                        const hh = rotateItemType === 'image' ? (it.h || (it.img && it.img.naturalHeight) || 0) : measureTextItem(ctx, it, textWrapWidth(canvas.width)).height;
                        const ix = (it.x != null) ? it.x : canvas.width / 2, iy = (it.y != null ? it.y : (canvas.height - hh) / 2) + hh / 2;
                        const cur = Math.atan2(pt.y - iy, pt.x - ix);
                        let delta = cur - rotateStart.lastAngle;
                        if (delta > Math.PI) delta -= Math.PI * 2;
                        if (delta < -Math.PI) delta += Math.PI * 2;
                        rotateStart.lastAngle = cur;
                        rotateStart.rot += delta;
                        it.rot = rotateStart.rot;
                        scheduleDraw();
                    }
                } else if (isResizing && resizeItemId != null) {
                    potentialClick = false;
                    if (resizeItemType === 'text') {
                        const it = textItems.find(i => i.id === resizeItemId);
                        if (it && resizeStart) {
                            const dist = Math.hypot(pt.x - resizeStart.cx, pt.y - resizeStart.cy);
                            const scale = dist / Math.max(1, resizeStart.origDist);
                            it.fontSize = Math.max(4, Math.round(resizeStart.fontSize * scale));
                            scheduleDraw();
                        }
                    } else {
                        const it = imageItems.find(i => i.id === resizeItemId);
                        if (it && resizeStart) {
                            const dist = Math.hypot(pt.x - resizeStart.cx, pt.y - resizeStart.cy);
                            const scale = dist / Math.max(1, resizeStart.origDist);
                            it.w = Math.max(4, Math.round(resizeStart.w * scale));
                            it.h = Math.max(4, Math.round(resizeStart.h * scale));
                            it.x = resizeStart.cx; it.y = resizeStart.cy - it.h / 2;
                            scheduleDraw();
                        }
                    }
                } else if (isDragging && selectedItemId != null) {
                    potentialClick = false;
                    if (selectedItemType === 'image') {
                        const it = imageItems.find(ii => ii.id === selectedItemId);
                        if (it) {
                            it.x = pt.x - dragOffset.x; it.y = pt.y - dragOffset.y;
                            scheduleDraw();
                        }
                    } else {
                        const it = textItems.find(ii => ii.id === selectedItemId);
                        if (it) {
                            it.x = pt.x - dragOffset.x; it.y = pt.y - dragOffset.y;
                            scheduleDraw();
                        }
                    }
                } else {
                    const h = hit(pt, ctx);
                    canvas.style.cursor = h ? 'pointer' : (nearRotateHandle(pt) ? 'grab' : 'default');
                }
                if (startPoint && Math.hypot(e.clientX - startPoint.x, e.clientY - startPoint.y) > 6) potentialClick = false;
            });

            // Fix #3: Prevent duplicate window event listeners memory leak
            if (!windowMouseUpAttached) {
                window.addEventListener('mouseup', e => {
                    if (!potentialClick) handleTrashDrop(e.clientX, e.clientY);
                    showTrash(false);
                    const localCanvas = document.getElementById('fleet-canvas');
                    if (potentialClick && localCanvas) {
                        const ctx = localCanvas.getContext('2d'); ctx.font = 'bold 82px sans-serif';
                        const pt = r2c(e, localCanvas);
                        const h = hit(pt, ctx);
                        if (h && h.type === 'text') openEditorForItem(h.item);
                    }
                    isDragging = false; isResizing = false; isRotating = false;
                    resizeItemId = null; resizeStart = null; resizeItemType = 'image';
                    rotateItemId = null; rotateStart = null; rotateItemType = 'image';
                    potentialClick = false; startPoint = null; trashActive = false;
                });
                windowMouseUpAttached = true;
            }
            if (!windowMouseMoveAttached) {
                window.addEventListener('mousemove', e => {
                    const trashEl = document.getElementById('fleet-trash-zone');
                    if (!trashEl || trashEl.style.display !== 'flex') return;
                    if (isDragging || isRotating || isResizing) {
                        const r = trashEl.getBoundingClientRect();
                        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                        const rad = r.width / 2;
                        trashActive = Math.hypot(e.clientX - cx, e.clientY - cy) <= rad;
                        trashEl.style.background = trashActive ? '#dc2626' : 'rgba(220,38,38,0.85)';
                    }
                });
                windowMouseMoveAttached = true;
            }

            canvas.addEventListener('mouseleave', () => { canvas.style.cursor = 'default'; });
            canvas.addEventListener('touchstart', e => {
                if (e.touches.length >= 2) { e.preventDefault(); startPinch(e); return; }
                const t = e.touches[0];
                canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: t.clientX, clientY: t.clientY }));
                e.preventDefault();
            }, { passive: false });
            canvas.addEventListener('touchmove', e => {
                if (e.touches.length >= 2 && pinch) { updatePinch(e); return; }
                if (pinch) pinch = null;
                const t = e.touches[0];
                canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: t.clientX, clientY: t.clientY }));
                e.preventDefault();
            }, { passive: false });
            canvas.addEventListener('touchend', e => {
                if (pinch) pinch = null;
                if (!e.touches.length) {
                    const t = e.changedTouches[0];
                    if (!potentialClick) handleTrashDrop(t.clientX, t.clientY);
                    showTrash(false);
                    trashActive = false;
                }
                isDragging = false; isResizing = false; isRotating = false; potentialClick = false;
                resizeItemId = null; resizeStart = null; resizeItemType = 'image';
            }, { passive: false });
        }

        const inputModal = document.getElementById('fleet-input-modal');
        const fleetInput = document.getElementById('fleet-input');
        const textFontBtn = document.getElementById('text-font-toggle');
        const textAlignBtn = document.getElementById('text-align-toggle');
        const textBgBtn = document.getElementById('text-bg-toggle');
        const textBgColors = document.getElementById('text-bg-colors');
        let lastTextStyle = { font: 'sans', align: 'center', bg: null };

        const applyTextControls = (it) => {
            if (!it) return;
            const pill = isPillType(it.type);
            const font = it.font || 'sans', align = it.align || 'center', bg = it.bg || null;
            if (textFontBtn) textFontBtn.textContent = font === 'serif' ? 'Serif' : 'Sans';
            if (textAlignBtn) {
                textAlignBtn.textContent = align === 'left' ? 'Left' : 'Center';
                textAlignBtn.style.display = pill ? 'none' : 'inline-block';
            }
            if (textBgBtn) {
                textBgBtn.style.background = bg || '#333';
                textBgBtn.style.color = bg ? textColorOnBg(bg) : 'white';
                textBgBtn.style.display = pill ? 'none' : 'inline-block';
            }
            if (textBgColors) {
                textBgColors.style.display = (pill || !bg) ? 'none' : 'flex';
                const sw = textBgColors.querySelectorAll('.fleet-bg-swatch');
                for (const el of sw) el.style.outline = (bg && el.dataset.color === bg) ? '2px solid #fff' : '2px solid transparent';
            }
        };

        const updateSelectedText = (fn) => {
            if (selectedItemId != null && selectedItemType === 'text') {
                const it = textItems.find(i => i.id === selectedItemId);
                if (!it) return;
                fn(it);
                lastTextStyle = { font: it.font || 'sans', align: it.align || 'center', bg: it.bg || null };
                applyTextControls(it);
                scheduleDraw();
            }
        };

        if (textFontBtn) textFontBtn.onclick = () => updateSelectedText(it => { it.font = (it.font === 'serif') ? 'sans' : 'serif'; });
        if (textAlignBtn) textAlignBtn.onclick = () => updateSelectedText(it => { it.align = (it.align === 'left') ? 'center' : 'left'; });
        if (textBgBtn) textBgBtn.onclick = () => updateSelectedText(it => {
            if (it.bg) { it.bg = null; lastTextStyle.bg = null; }
            else { it.bg = lastTextStyle.bg || '#1C86EC'; lastTextStyle.bg = it.bg; }
        });
        if (textBgColors) textBgColors.addEventListener('click', (e) => {
            const sw = e.target.closest('.fleet-bg-swatch');
            if (!sw) return;
            updateSelectedText(it => { it.bg = sw.dataset.color; lastTextStyle.bg = sw.dataset.color; });
        });

        const openEditorForItem = (item) => {
            if (!fleetInput || !inputModal) return;
            fleetInput.value = item ? (item.text || '') : '';
            selectedItemId = item ? item.id : null;
            selectedItemType = 'text';
            if (item) lastTextStyle = { font: item.font || 'sans', align: item.align || 'center', bg: item.bg || null };
            applyTextControls(item);
            inputModal.style.display = 'flex';
            fleetInput.focus();
            drawCanvas();
        };

        const addTextBtn = document.getElementById('fleet-add-text');
        if (addTextBtn) {
            addTextBtn.onclick = () => {
                if (fleetInput) fleetInput.placeholder = 'Type text...';
                const newItem = { id: idCounter++, text: 'New text', x: null, y: null, font: lastTextStyle.font, align: lastTextStyle.align, bg: lastTextStyle.bg };
                textItems.push(newItem);
                openEditorForItem(newItem);
            };
        }

        const fileInputEl = document.getElementById('fleet-file-input');
        const addImgBtn = document.getElementById('fleet-add-image');
        if (fileInputEl && addImgBtn) {
            addImgBtn.onclick = () => fileInputEl.click();

            fileInputEl.onchange = (ev) => {
                const f = ev.target.files && ev.target.files[0];
                if (!f) return;
                const img = new Image();
                // Fix #4: Removed crossOrigin for local blob, prevents CORS taint crash on Safari
                img.onload = () => {
                    if (!canvas) return;
                    placeImageItem(img, 0.6);
                    fileInputEl.value = '';
                };
                img.src = URL.createObjectURL(f);
            };
        }

        const stickerBtn = document.getElementById('fleet-add-sticker');
        const stickerModal = document.getElementById('fleet-sticker-modal');
        const stickerGrid = document.getElementById('fleet-sticker-grid');
        const stickerClose = document.getElementById('sticker-modal-close');
        const emojiTabBtn = document.getElementById('sticker-tab-emoji');
        const gifTabBtn = document.getElementById('sticker-tab-gif');
        const amaTabBtn = document.getElementById('sticker-tab-ama');
        const emojiGrid = document.getElementById('fleet-emoji-grid');
        const amaGrid = document.getElementById('fleet-ama-grid');
        const emojiSearch = document.getElementById('emoji-search');
        const searchWrap = document.getElementById('emoji-search-wrap');
        const stickerCredits = document.getElementById('sticker-credits');
        const lebassisLogoEl = document.getElementById('lebassis-logo');

        let stickerGridBuilt = false;
        let stickerCreditsBuilt = false;
        const buildStickerCredits = () => {
            if (stickerCreditsBuilt || !lebassisLogoEl) return;
            stickerCreditsBuilt = true;
            loadLebassisLogo((img) => {
                lebassisLogoEl.src = img.src;
            });
        };
        const buildStickerGrid = () => {
            if (stickerGridBuilt || !stickerGrid) return;
            stickerGridBuilt = true;
            STICKERS.forEach((name) => {
                const btn = document.createElement('button');
                btn.className = 'fleet-sticker-btn';
                btn.dataset.name = name;
                btn.title = name;
                btn.style.cssText = 'background:#222; border:2px solid #333; border-radius:12px; width:112px; height:112px; display:flex; align-items:center; justify-content:center; padding:0; cursor:pointer; overflow:hidden;';
                btn.innerHTML = '<span style="color:#888; font-size:11px;">loading&hellip;</span>';
                stickerGrid.appendChild(btn);
                    loadSticker(name, (img) => {
                        btn.innerHTML = '';
                        const el = new Image();
                        el.src = img.src;
                        el.style.cssText = 'width:100%; height:100%; object-fit:contain; display:block;';
                        btn.appendChild(el);
                    });
            });
        };

        let amaGridBuilt = false;
        const buildAMAGrid = () => {
            if (amaGridBuilt || !amaGrid) return;
            amaGridBuilt = true;
            const setTile = (btn, label, draw) => {
                if (!btn) return;
                const holder = document.createElement('div');
                holder.style.cssText = 'flex:1; width:100%; min-height:0; display:flex; align-items:center; justify-content:center; overflow:hidden;';
                const cap = document.createElement('div');
                cap.style.cssText = 'font-size:10px; color:#aaa; text-align:center; padding:4px 2px 6px; width:100%; box-sizing:border-box;';
                cap.textContent = label;
                btn.innerHTML = '';
                btn.appendChild(holder);
                btn.appendChild(cap);
                const render = () => {
                    try {
                        const cv = document.createElement('canvas');
                        const size = 108;
                        cv.width = size; cv.height = size;
                        const g = cv.getContext('2d');
                        g.save();
                        g.translate(size / 2, size / 2);
                        draw(g, size);
                        g.restore();
                        const el = new Image();
                        el.src = cv.toDataURL();
                        el.style.cssText = 'max-width:100%; max-height:100%; display:block;';
                        holder.innerHTML = '';
                        holder.appendChild(el);
                    } catch (err) {
                        console.error('Fleet: tile preview failed for "' + label + '"', err);
                    }
                };
                render();
                return render;
            };

            // AMA interactive sticker (ama1.png)
            const amaStickerBtn = document.getElementById('ama-add-sticker');
            if (amaStickerBtn) {
                const holder = document.createElement('div');
                holder.style.cssText = 'flex:1; width:100%; min-height:0; display:flex; align-items:center; justify-content:center; overflow:hidden;';
                const cap = document.createElement('div');
                cap.style.cssText = 'font-size:10px; color:#aaa; text-align:center; padding:4px 2px 6px; width:100%; box-sizing:border-box;';
                cap.textContent = 'AMA Sticker';
                amaStickerBtn.innerHTML = '';
                amaStickerBtn.appendChild(holder);
                amaStickerBtn.appendChild(cap);
                loadInteractive('ama1.png', (img) => {
                    try {
                        const cv = document.createElement('canvas');
                        const size = 108;
                        cv.width = size; cv.height = size;
                        const g = cv.getContext('2d');
                        const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
                        g.drawImage(img, (size - img.naturalWidth * k) / 2, (size - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
                        const el = new Image();
                        el.src = cv.toDataURL();
                        el.style.cssText = 'max-width:100%; max-height:100%; display:block;';
                        holder.appendChild(el);
                    } catch (err) {
                        console.error('Fleet: AMA sticker preview failed', err);
                    }
                });
            }

            // Ask Me Anything question sticker
            setTile(document.getElementById('ama-add-question'), 'Ask Me Anything', (g, size) => {
                drawAMAStickerShape(g, size, size, 'Ask me anything');
            });

            // @ Mention / # Hashtag bubbles
            const pillTile = (g, size, text) => {
                const mctx = document.createElement('canvas').getContext('2d');
                mctx.font = 'bold 42px sans-serif';
                const pad = Math.round(42 * 0.45);
                const bw = mctx.measureText(text).width + pad * 2;
                const bh = Math.round(42 * 1.75);
                const s = Math.min(size / bw, size / bh, 1);
                g.fillStyle = 'rgba(255,255,255,0.60)';
                roundRect(g, -bw * s / 2, -bh * s / 2, bw * s, bh * s, bh * s / 2);
                g.fill();
                g.fillStyle = '#0f1419';
                g.font = 'bold ' + (42 * s) + 'px sans-serif';
                g.textAlign = 'left';
                g.textBaseline = 'alphabetic';
                g.fillText(text, -bw * s / 2 + pad * s, -bh * s / 2 + bh * s * 0.7);
            };
            setTile(document.getElementById('ama-add-mention'), '@ Mention', (g, size) => {
                pillTile(g, size, '@username');
            });
            setTile(document.getElementById('ama-add-hashtag'), '# Hashtag', (g, size) => {
                pillTile(g, size, '#hashtag');
            });

            // Embed a Tweet
            setTile(document.getElementById('ama-add-embed'), 'Embed a Tweet', (g, size) => {
                const card = drawTweetCard('Mia', '@mia', 'Watch this \u2014 new post!', 'https://x.com/mia', null);
                const k = Math.min((size - 8) / card.width, (size - 8) / card.height);
                const dw = card.width * k, dh = card.height * k;
                g.drawImage(card, -dw / 2, -dh / 2, dw, dh);
            });

            // Q&A Sticker
            setTile(document.getElementById('ama-add-qa'), 'Q&A Sticker', (g, size) => {
                const layout = qaLayout('Soooo ask me smnn\u2026.', 'Ask me anything');
                const s = size / 500;
                drawQAStickerShape(g, 500 * s, layout.totalH * s, { title: 'Soooo ask me smnn\u2026.', text: 'Ask me anything', bg: 'light' });
            });

            // straw draw
            setTile(document.getElementById('ama-add-straw'), 'straw', (g, size) => {
                g.fillStyle = '#ffffff';
                roundRect(g, -size / 2 + 4, -size / 2 + 4, size - 8, size - 8, 4);
                g.fill();
                g.strokeStyle = '#ff3b30';
                g.lineWidth = 2;
                roundRect(g, -size / 2 + 4, -size / 2 + 4, size - 8, size - 8, 4);
                g.stroke();
                g.strokeStyle = '#000000';
                g.lineWidth = 6;
                g.lineCap = 'square';
                g.beginPath();
                g.moveTo(-size / 2 + 16, size / 2 - 20);
                g.lineTo(-size / 2 + 30, -size / 2 + 22);
                g.lineTo(-size / 2 + 44, size / 2 - 28);
                g.lineTo(-size / 2 + 58, -size / 2 + 18);
                g.lineTo(-size / 2 + 72, size / 2 - 32);
                g.lineTo(-size / 2 + 84, size / 2 - 32);
                g.stroke();
            });

            // Local weather
            weatherTileRenderFn = setTile(document.getElementById('ama-add-weather'), 'Local weather', (g, size) => {
                const k = (size - 8) / 500;
                drawWeatherStickerShape(g, 500 * k, 500 * k, { tempC: 21 });
            });

            // Current location
            locationTileRenderFn = setTile(document.getElementById('ama-add-location'), 'Current location', (g, size) => {
                const k = (size - 8) / 500;
                drawLocationStickerShape(g, 500 * k, 500 * k, { name: 'Berlin, Germany' });
            });
        };

        const EMOJI_CHUNK = 250;
        let emojiFiltered = [];
        let emojiRendered = 0;
        let emojiTabBuilt = false;
        let emojiFilteredHasManifest = false;

        function showTab(which) {
            if (!stickerGrid || !emojiGrid || !amaGrid) return;
            stickerGrid.style.display = (which === 'gif') ? 'flex' : 'none';
            emojiGrid.style.display = (which === 'emoji') ? 'flex' : 'none';
            amaGrid.style.display = (which === 'ama') ? 'flex' : 'none';
            if (searchWrap) searchWrap.style.display = (which === 'emoji') ? 'block' : 'none';
            if (stickerCredits) stickerCredits.style.display = (which === 'gif') ? 'flex' : 'none';
            const setBtn = (b, on) => {
                if (b) {
                    b.style.background = on ? '#1d9bf0' : 'transparent';
                    b.style.color = on ? 'white' : '#888';
                }
            };
            setBtn(gifTabBtn, which === 'gif');
            setBtn(emojiTabBtn, which === 'emoji');
            setBtn(amaTabBtn, which === 'ama');
            if (which === 'emoji') buildEmojiTab();
            if (which === 'ama') buildAMAGrid();
        }

        function loadEmojiManifest(cb) {
            if (emojiManifest) { cb(emojiManifest); return; }
            GM_xmlhttpRequest({
                method: 'GET',
                url: EMOJI_MANIFEST_URL,
                onload: function (response) {
                    try {
                        emojiManifest = JSON.parse(response.responseText).emoji || [];
                    } catch (e) {
                        emojiManifest = [];
                    }
                    cb(emojiManifest);
                },
                onerror: function () {
                    emojiManifest = [];
                    cb(emojiManifest);
                }
            });
        }

        function renderEmojiChunk() {
            if (!emojiGrid) return;
            const next = Math.min(emojiRendered + EMOJI_CHUNK, emojiFiltered.length);
            for (let i = emojiRendered; i < next; i++) {
                const e = emojiFiltered[i];
                const btn = document.createElement('button');
                btn.className = 'fleet-emoji-btn';
                btn.dataset.file = e.f;
                btn.title = ':' + e.n + ':';
                btn.style.cssText = 'background:#1c1c1c; border:1px solid #333; border-radius:10px; width:52px; height:52px; font-size:30px; display:flex; align-items:center; justify-content:center; cursor:pointer; line-height:1;';
                btn.textContent = e.e;
                emojiGrid.appendChild(btn);
            }
            emojiRendered = next;
        }

        function applyEmojiFilter() {
            if (!emojiFilteredHasManifest) return;
            const q = emojiSearch ? emojiSearch.value.trim().toLowerCase().replace(/^:|\:$/g, '') : '';
            emojiFiltered = q
                ? emojiManifest.filter(e => e.n.includes(q) || e.e.includes(q))
                : emojiManifest.slice();
            emojiRendered = 0;
            if (emojiGrid) emojiGrid.innerHTML = '';
            renderEmojiChunk();
        }

        function buildEmojiTab() {
            if (emojiTabBuilt) { applyEmojiFilter(); return; }
            emojiTabBuilt = true;
            loadEmojiManifest(() => {
                emojiFilteredHasManifest = true;
                applyEmojiFilter();
            });
        }

        if (gifTabBtn) gifTabBtn.onclick = () => showTab('gif');
        if (emojiTabBtn) emojiTabBtn.onclick = () => showTab('emoji');

        if (stickerBtn && stickerModal) {
            stickerBtn.onclick = () => {
                buildStickerGrid();
                buildStickerCredits();
                showTab('gif');
                stickerModal.style.display = 'flex';
            };
        }
        if (stickerClose && stickerModal) {
            stickerClose.onclick = () => { stickerModal.style.display = 'none'; };
        }
        if (stickerGrid && stickerModal) {
            stickerGrid.addEventListener('click', (e) => {
                const btn = e.target.closest('.fleet-sticker-btn');
                if (!btn) return;
                const img = stickerImages[btn.dataset.name];
                if (!img || !canvas) return;
                placeImageItem(img);
                stickerModal.style.display = 'none';
            });
        }

        if (emojiSearch) {
            emojiSearch.addEventListener('input', applyEmojiFilter);
        }
        if (emojiGrid) {
            emojiGrid.addEventListener('scroll', () => {
                if (emojiGrid.scrollTop + emojiGrid.clientHeight >= emojiGrid.scrollHeight - 100) {
                    renderEmojiChunk();
                }
            });
            emojiGrid.addEventListener('click', (e) => {
                const btn = e.target.closest('.fleet-emoji-btn');
                if (!btn || !canvas) return;
                const file = btn.dataset.file;
                loadEmoji(file, (img) => {
                    placeImageItem(img);
                    stickerModal.style.display = 'none';
                });
            });
        }

        if (amaTabBtn) amaTabBtn.onclick = () => showTab('ama');

        const placeImageItem = (img, maxFactor = 0.5) => {
            if (!canvas) return null;
            const maxW = canvas.width * maxFactor, maxH = canvas.height * maxFactor;
            const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
            const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
            const newImgItem = { id: 'img' + (idCounter++), img: img, x: null, y: null, w: w, h: h };
            imageItems.push(newImgItem);
            selectedItemId = newImgItem.id; selectedItemType = 'image';
            drawCanvas();
            return newImgItem;
        };

        const placeAMASticker = (amaText) => {
            if (!canvas) return null;
            const maxW = canvas.width * 0.5, maxH = canvas.height * 0.5;
            const scale = Math.min(1, maxW / 500, maxH / 500);
            const newImgItem = { id: 'img' + (idCounter++), kind: 'ama', amaText: amaText || 'Ask me anything', x: null, y: null, w: Math.round(500 * scale), h: Math.round(500 * scale) };
            imageItems.push(newImgItem);
            selectedItemId = newImgItem.id; selectedItemType = 'image';
            setDMLink(true);
            drawCanvas();
            return newImgItem;
        };

        const placeQASticker = (title, question, bg) => {
            if (!canvas) return null;
            const maxW = canvas.width * 0.5, maxH = canvas.height * 0.5;
            const layout = qaLayout(title, question);
            const scale = Math.min(1, maxW / 500, maxH / layout.totalH);
            const newImgItem = { id: 'img' + (idCounter++), kind: 'qa', title: title, text: question, bg: bg || 'light', x: null, y: null, w: Math.round(500 * scale), h: Math.round(layout.totalH * scale) };
            imageItems.push(newImgItem);
            selectedItemId = newImgItem.id; selectedItemType = 'image';
            drawCanvas();
            return newImgItem;
        };

        const placeWeatherSticker = (data) => {
            if (!canvas) return null;
            const maxW = canvas.width * 0.5, maxH = canvas.height * 0.5;
            const scale = Math.min(1, maxW / 500, maxH / 500);
            const newImgItem = { id: 'img' + (idCounter++), kind: 'weather', tempC: (data && data.tempC !== undefined) ? data.tempC : null, loc: (data && data.loc) ? data.loc : null, x: null, y: null, w: Math.round(500 * scale), h: Math.round(500 * scale) };
            imageItems.push(newImgItem);
            selectedItemId = newImgItem.id; selectedItemType = 'image';
            drawCanvas();
            return newImgItem;
        };

        const placeLocationSticker = (name) => {
            if (!canvas) return null;
            const maxW = canvas.width * 0.5, maxH = canvas.height * 0.5;
            const scale = Math.min(1, maxW / 500, maxH / 500);
            const newImgItem = { id: 'img' + (idCounter++), kind: 'location', name: name || null, x: null, y: null, w: Math.round(500 * scale), h: Math.round(500 * scale) };
            imageItems.push(newImgItem);
            selectedItemId = newImgItem.id; selectedItemType = 'image';
            drawCanvas();
            return newImgItem;
        };

        const amaStickerBtn = document.getElementById('ama-add-sticker');
        if (amaStickerBtn) {
            amaStickerBtn.onclick = () => {
                loadInteractive('ama1.png', (img) => {
                    const it = placeImageItem(img);
                    if (it) it.ama = true;
                    setDMLink(true);
                    if (stickerModal) stickerModal.style.display = 'none';
                });
            };
        }
        const amaQuestionBtn = document.getElementById('ama-add-question');
        if (amaQuestionBtn) {
            amaQuestionBtn.onclick = () => {
                const it = placeAMASticker('Ask me anything');
                pendingQuestionImgId = it ? it.id : null;
                if (stickerModal) stickerModal.style.display = 'none';
                if (pendingQuestionImgId) {
                    if (fleetInput) { fleetInput.placeholder = 'Type your question...'; fleetInput.value = ''; }
                    openEditorForItem(null);
                }
            };
        }
        const amaMentionBtn = document.getElementById('ama-add-mention');
        if (amaMentionBtn) {
            amaMentionBtn.onclick = () => {
                const newItem = { id: idCounter++, text: '@username', type: 'mention', x: null, y: null };
                textItems.push(newItem);
                selectedItemId = newItem.id; selectedItemType = 'text';
                if (stickerModal) stickerModal.style.display = 'none';
                if (fleetInput) fleetInput.placeholder = 'Type text...';
                openEditorForItem(newItem);
                if (fleetInput) fleetInput.select();
            };
        }

        const amaHashBtn = document.getElementById('ama-add-hashtag');
        if (amaHashBtn) {
            amaHashBtn.onclick = () => {
                const newItem = { id: idCounter++, text: '#hashtag', type: 'hashtag', x: null, y: null };
                textItems.push(newItem);
                selectedItemId = newItem.id; selectedItemType = 'text';
                if (stickerModal) stickerModal.style.display = 'none';
                if (fleetInput) fleetInput.placeholder = 'Type text...';
                openEditorForItem(newItem);
                if (fleetInput) fleetInput.select();
            };
        }

        const amaEmbedBtn = document.getElementById('ama-add-embed');
        const embedModal = document.getElementById('fleet-embed-modal');
        const embedInput = document.getElementById('fleet-embed-input');
        if (amaEmbedBtn && embedModal) {
            amaEmbedBtn.onclick = () => {
                if (stickerModal) stickerModal.style.display = 'none';
                if (embedInput) {
                    embedInput.value = '';
                    if (navigator.clipboard && navigator.clipboard.readText) {
                        navigator.clipboard.readText().then((t) => {
                            if (embedInput && t && /(?:x\.com|twitter\.com)\/\w+\/status\/\d+/i.test(t.trim())) embedInput.value = t.trim();
                        }).catch(() => { });
                    }
                }
                embedModal.style.display = 'flex';
                if (embedInput) embedInput.focus();
            };
        }
        const embedCancelBtn = document.getElementById('fleet-embed-cancel');
        if (embedCancelBtn && embedModal) embedCancelBtn.onclick = () => { embedModal.style.display = 'none'; };
        const embedSaveBtn = document.getElementById('fleet-embed-save');
        if (embedSaveBtn && embedModal) {
            embedSaveBtn.onclick = () => {
                const url = embedInput ? embedInput.value.trim() : '';
                const m = url.match(/(?:x\.com|twitter\.com)\/\w+\/status\/\d+/i);
                if (!m) { alert('That does not look like a tweet link. Open a tweet\'s Share menu > "Copy link", then paste it here.'); return; }
                const tweetUrl = 'https://' + m[0];
                embedSaveBtn.disabled = true; embedSaveBtn.innerText = 'Loading...';
                embedTweet(tweetUrl, () => {
                    embedSaveBtn.disabled = false; embedSaveBtn.innerText = 'Embed';
                    embedModal.style.display = 'none';
                });
            };
        }

        const qaModal = document.getElementById('fleet-qa-modal');
        const qaTitle = document.getElementById('fleet-qa-title');
        const qaText = document.getElementById('fleet-qa-text');
        let qaBg = 'light';
        const setQaBg = (bg) => {
            qaBg = bg;
            if (qaModal) qaModal.querySelectorAll('.qa-color-btn').forEach(b => {
                b.style.borderColor = (b.dataset.bg === bg) ? '#1d9bf0' : '#888';
            });
        };
        if (qaModal) qaModal.querySelectorAll('.qa-color-btn').forEach(b => { b.onclick = () => setQaBg(b.dataset.bg); });
        const qaStickerBtn = document.getElementById('ama-add-qa');
        if (qaStickerBtn && qaModal) {
            qaStickerBtn.onclick = () => {
                if (stickerModal) stickerModal.style.display = 'none';
                if (qaTitle) qaTitle.value = '';
                if (qaText) qaText.value = '';
                setQaBg('light');
                qaModal.style.display = 'flex';
                if (qaTitle) qaTitle.focus();
            };
        }
        const qaCancelBtn = document.getElementById('fleet-qa-cancel');
        if (qaCancelBtn && qaModal) qaCancelBtn.onclick = () => { qaModal.style.display = 'none'; };
        const qaSaveBtn = document.getElementById('fleet-qa-save');
        if (qaSaveBtn && qaModal) {
            qaSaveBtn.onclick = () => {
                const title = (qaTitle && qaTitle.value.trim()) || 'Soooo ask me smnn\u2026.';
                const question = (qaText && qaText.value.trim()) || '';
                if (!question) { alert('Type a question for the sticker.'); return; }
                placeQASticker(title, question, qaBg);
                qaModal.style.display = 'none';
            };
        }

        // --- straw draw program (DrawBox-style) ---
        const strawModal = document.getElementById('fleet-straw-modal');
        const strawCanvasEl = document.getElementById('fleet-straw-canvas');
        const strawColor = document.getElementById('fleet-straw-color');
        const strawUndoBtn = document.getElementById('fleet-straw-undo');
        const strawClearBtn = document.getElementById('fleet-straw-clear');
        const strawCancelBtn = document.getElementById('fleet-straw-cancel');
        const strawDoneBtn = document.getElementById('fleet-straw-done');
        let strawCtx = null;
        let strawStrokes = [];
        let strawDrawing = false;
        let strawPen = 8;
        if (strawCanvasEl) strawCtx = strawCanvasEl.getContext('2d');

        const strawDrawAll = () => {
            if (!strawCtx) return;
            strawCtx.fillStyle = '#ffffff';
            strawCtx.fillRect(0, 0, 500, 500);
            strawCtx.lineCap = 'square';
            strawCtx.lineJoin = 'miter';
            for (const st of strawStrokes) {
                if (!st.points.length) continue;
                strawCtx.strokeStyle = st.color;
                strawCtx.fillStyle = st.color;
                strawCtx.lineWidth = st.size;
                if (st.points.length === 1) {
                    strawCtx.fillRect(st.points[0].x - st.size / 2, st.points[0].y - st.size / 2, st.size, st.size);
                    continue;
                }
                strawCtx.beginPath();
                strawCtx.moveTo(st.points[0].x, st.points[0].y);
                for (let i = 1; i < st.points.length; i++) strawCtx.lineTo(st.points[i].x, st.points[i].y);
                strawCtx.stroke();
            }
        };

        const strawPos = (e) => {
            const r = strawCanvasEl.getBoundingClientRect();
            return {
                x: (e.clientX - r.left) * (strawCanvasEl.width / r.width),
                y: (e.clientY - r.top) * (strawCanvasEl.height / r.height)
            };
        };
        const strawStart = (e) => {
            e.preventDefault();
            const p = strawPos(e.touches ? e.touches[0] : e);
            strawDrawing = true;
            strawStrokes.push({ color: strawColor ? strawColor.value : '#000000', size: strawPen, points: [p] });
            strawCtx.lineCap = 'square';
            strawCtx.lineJoin = 'miter';
            strawCtx.strokeStyle = strawStrokes[strawStrokes.length - 1].color;
            strawCtx.fillStyle = strawStrokes[strawStrokes.length - 1].color;
            strawCtx.lineWidth = strawPen;
            strawCtx.beginPath();
            strawCtx.moveTo(p.x, p.y);
            strawCtx.fillRect(p.x - strawPen / 2, p.y - strawPen / 2, strawPen, strawPen);
            strawCtx.stroke();
        };
        const strawMove = (e) => {
            if (!strawDrawing || !strawStrokes.length) return;
            e.preventDefault();
            const p = strawPos(e.touches ? e.touches[0] : e);
            const st = strawStrokes[strawStrokes.length - 1];
            st.points.push(p);
            strawCtx.lineTo(p.x, p.y);
            strawCtx.stroke();
        };
        const strawEnd = () => { strawDrawing = false; };

        if (strawCanvasEl) {
            strawCanvasEl.addEventListener('pointerdown', strawStart);
            strawCanvasEl.addEventListener('pointermove', strawMove);
            strawCanvasEl.addEventListener('pointerup', strawEnd);
            strawCanvasEl.addEventListener('pointerleave', strawEnd);
        }
        const setStrawPen = (size) => {
            strawPen = size;
            document.querySelectorAll('.straw-size-btn').forEach(b => {
                b.style.borderColor = (parseInt(b.dataset.size, 10) === size) ? '#1d9bf0' : '#333';
            });
        };
        document.querySelectorAll('.straw-size-btn').forEach(b => {
            b.onclick = () => setStrawPen(parseInt(b.dataset.size, 10));
        });
        if (strawUndoBtn) strawUndoBtn.onclick = () => { strawStrokes.pop(); strawDrawAll(); };
        if (strawClearBtn) strawClearBtn.onclick = () => { strawStrokes = []; strawDrawAll(); };
        if (strawCancelBtn && strawModal) strawCancelBtn.onclick = () => { strawModal.style.display = 'none'; };
        if (strawDoneBtn && strawModal) {
            strawDoneBtn.onclick = () => {
                if (!strawCanvasEl) { strawModal.style.display = 'none'; return; }
                const img = new Image();
                img.onload = () => {
                    placeImageItem(img);
                    if (strawModal) strawModal.style.display = 'none';
                };
                img.src = strawCanvasEl.toDataURL('image/png');
            };
        }
        const amaStrawBtn = document.getElementById('ama-add-straw');
        if (amaStrawBtn && strawModal) {
            amaStrawBtn.onclick = () => {
                if (stickerModal) stickerModal.style.display = 'none';
                strawStrokes = [];
                setStrawPen(8);
                strawDrawAll();
                strawModal.style.display = 'flex';
            };
        }

        const weatherBtn = document.getElementById('ama-add-weather');
        if (weatherBtn) {
            weatherBtn.onclick = () => {
                if (stickerModal) stickerModal.style.display = 'none';
                const prevHTML = weatherBtn.innerHTML;
                weatherBtn.disabled = true;
                weatherBtn.innerHTML = '\u2026';
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'https://wttr.in/?format=j1',
                    onload: (response) => {
                        weatherBtn.disabled = false;
                        weatherBtn.innerHTML = prevHTML;
                        let data = { tempC: null, loc: null };
                        try {
                            const d = JSON.parse(response.responseText);
                            const cur = d.current_condition && d.current_condition[0];
                            const area = d.nearest_area && d.nearest_area[0];
                            const city = area && area.areaName && area.areaName[0] ? area.areaName[0].value : null;
                            const country = area && area.country && area.country[0] ? area.country[0].value : null;
                            data = {
                                tempC: cur && cur.temp_C !== undefined ? parseFloat(cur.temp_C) : null,
                                loc: (city || country) ? [city, country].filter(Boolean).join(', ') : null
                            };
                        } catch (e) {}
                        placeWeatherSticker(data);
                    },
                    onerror: () => {
                        weatherBtn.disabled = false;
                        weatherBtn.innerHTML = prevHTML;
                        placeWeatherSticker({ tempC: null, loc: null });
                    }
                });
            };
        }

        const locationBtn = document.getElementById('ama-add-location');
        if (locationBtn) {
            locationBtn.onclick = () => {
                if (stickerModal) stickerModal.style.display = 'none';
                const prevHTML = locationBtn.innerHTML;
                locationBtn.disabled = true;
                locationBtn.innerHTML = '\u2026';
                const finish = (name) => {
                    locationBtn.disabled = false;
                    locationBtn.innerHTML = prevHTML;
                    placeLocationSticker(name);
                };
                const parseWttr = (response) => {
                    try {
                        const d = JSON.parse(response.responseText);
                        const area = d && d.nearest_area && d.nearest_area[0];
                        const city = area && area.areaName && area.areaName[0] ? area.areaName[0].value : null;
                        const country = area && area.country && area.country[0] ? area.country[0].value : null;
                        if (city || country) return [city, country].filter(Boolean).join(', ');
                    } catch (e) {}
                    return null;
                };
                const tryBigDataCloud = () => {
                    GM_xmlhttpRequest({
                        method: 'GET',
                        url: 'https://api.bigdatacloud.net/data/client-location',
                        onload: (response) => {
                            let name = null;
                            try {
                                const d = JSON.parse(response.responseText);
                                if (d) {
                                    const parts = [];
                                    if (d.city) parts.push(d.city);
                                    if (d.country) parts.push(d.country);
                                    if (parts.length) name = parts.join(', ');
                                    else if (d.localityLanguageRequested) name = d.localityLanguageRequested;
                                }
                            } catch (e) {}
                            finish(name);
                        },
                        onerror: () => finish(null)
                    });
                };
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'https://wttr.in/?format=j1',
                    onload: (response) => {
                        const name = parseWttr(response);
                        if (name) finish(name); else tryBigDataCloud();
                    },
                    onerror: tryBigDataCloud
                });
            };
        }

        if (fleetInput) {
            fleetInput.addEventListener('input', () => {
                if (selectedItemId != null && selectedItemType === 'text') {
                    const it = textItems.find(i => i.id === selectedItemId);
                    if (it) it.text = fleetInput.value;
                }
                scheduleDraw();
            });
        }

        const inputSaveBtn = document.getElementById('fleet-input-save');
        if (inputSaveBtn && fleetInput && inputModal) {
            inputSaveBtn.onclick = () => {
                const text = fleetInput.value;
                if (pendingQuestionImgId != null) {
                    const imgIt = imageItems.find(i => i.id === pendingQuestionImgId);
                    if (imgIt && text.trim()) imgIt.amaText = text.trim();
                    pendingQuestionImgId = null;
                    inputModal.style.display = 'none'; drawCanvas();
                    return;
                }
                if (selectedItemId != null && selectedItemType === 'text') {
                    const it = textItems.find(i => i.id === selectedItemId);
                    if (it) it.text = text;
                } else if (text.trim() && selectedItemType === 'text') {
                    const newItem = { id: idCounter++, text: text, x: null, y: null, font: lastTextStyle.font, align: lastTextStyle.align, bg: lastTextStyle.bg };
                    textItems.push(newItem); selectedItemId = newItem.id;
                }
                inputModal.style.display = 'none'; drawCanvas();
            };
        }

        const inputCancelBtn = document.getElementById('fleet-input-cancel');
        if (inputCancelBtn && inputModal) {
            inputCancelBtn.onclick = () => { pendingQuestionImgId = null; inputModal.style.display = 'none'; };
        }

        drawCanvas();
    }

    let drawScheduled = false;
    function scheduleDraw() {
        if (drawScheduled) return;
        drawScheduled = true;
        requestAnimationFrame(() => {
            drawScheduled = false;
            try { drawCanvas(); } catch (e) { }
        });
    }

    function drawCanvas() {
        const canvas = document.getElementById('fleet-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const img = loadedImages[currentBgIndex];
        if (img && img.complete) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        } else {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.fillStyle = (currentBgIndex === 1) ? 'black' : 'white';
        ctx.font = 'bold 82px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        for (let i = 0; i < imageItems.length; i++) {
            const it = imageItems[i];
            if (!it.img && it.kind !== 'ama' && it.kind !== 'qa' && it.kind !== 'weather' && it.kind !== 'location') continue;
            if (it.x == null) it.x = canvas.width / 2;
            if (it.y == null) it.y = (canvas.height - (it.h || (it.img && it.img.naturalHeight) || 0)) / 2;
            const w = it.w || (it.img && it.img.naturalWidth) || 0;
            const h = it.h || (it.img && it.img.naturalHeight) || 0;
            const rot = it.rot || 0;
            const cx = it.x, cy = it.y + h / 2;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            if (it.kind === 'ama') {
                drawAMAStickerShape(ctx, w, h, it.amaText);
            } else if (it.kind === 'qa') {
                drawQAStickerShape(ctx, w, h, it);
            } else if (it.kind === 'weather') {
                drawWeatherStickerShape(ctx, w, h, it, currentBgIndex === 1);
            } else if (it.kind === 'location') {
                drawLocationStickerShape(ctx, w, h, it, currentBgIndex === 1);
            } else {
                ctx.drawImage(it.img, -w / 2, -h / 2, w, h);
            }
            if (it.id === selectedItemId && selectedItemType === 'image') {
                const selColor = (currentBgIndex === 1) ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)';
                const b = imageItemBounds(ctx, it, w, h);
                const bw = b.w, bh = b.h;
                ctx.strokeStyle = selColor;
                ctx.lineWidth = 4;
                ctx.strokeRect(-bw / 2 - 6, -bh / 2 - 6, bw + 12, bh + 12);
                ctx.fillStyle = (currentBgIndex === 1) ? 'black' : 'white';
                ctx.fillRect(-bw / 2 - 6, -bh / 2 - 6, 12, 12);
                ctx.fillRect(bw / 2 - 6, -bh / 2 - 6, 12, 12);
                ctx.fillRect(bw / 2 - 6, bh / 2 - 6, 12, 12);
                ctx.fillRect(-bw / 2 - 6, bh / 2 - 6, 12, 12);
                drawRotateHandle(ctx, bh / 2);
            }
            ctx.restore();
        }

        for (let i = 0; i < textItems.length; i++) {
            const item = textItems[i];
            const isPill = isPillType(item.type);
            const m = measureTextItem(ctx, item, textWrapWidth(canvas.width));
            const size = m.size, lh = m.lh, itemLines = m.lines;
            const totalH = m.height, maxW = m.width;
            if (item.x == null) item.x = canvas.width / 2;
            if (item.y == null) item.y = (canvas.height - totalH) / 2;
            const rot = item.rot || 0;
            ctx.save();
            ctx.translate(item.x, item.y + totalH / 2);
            ctx.rotate(rot);
            if (isPill) {
                const dark = currentBgIndex === 1;
                const pillFill = dark ? 'rgba(15,20,25,0.60)' : 'rgba(255,255,255,0.60)';
                const fg = dark ? '#FFFFFF' : '#0f1419';
                const psz = mentionPillSize(ctx, item);
                const bw = psz.w, bh = psz.h;
                const bx = -bw / 2;
                const by = -bh / 2;
                const pad = Math.round(size * 0.45);
                ctx.fillStyle = pillFill;
                roundRect(ctx, bx, by, bw, bh, bh / 2);
                ctx.fill();
                if (item.id === selectedItemId && selectedItemType === 'text') {
                    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
                    ctx.lineWidth = 4;
                    roundRect(ctx, bx - 5, by - 5, bw + 10, bh + 10, bh / 2 + 5);
                    ctx.stroke();
                    ctx.fillStyle = dark ? 'black' : 'white';
                    ctx.fillRect(bx - 6, by - 6, 12, 12);
                    ctx.fillRect(bx + bw - 6, by - 6, 12, 12);
                    ctx.fillRect(bx + bw - 6, by + bh - 6, 12, 12);
                    ctx.fillRect(bx - 6, by + bh - 6, 12, 12);
                }
                ctx.fillStyle = fg;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'alphabetic';
                itemLines.forEach((line, index) => {
                    ctx.fillText(line, bx + pad, by + bh * 0.70 + index * lh);
                });
                if (item.id === selectedItemId && selectedItemType === 'text') drawRotateHandle(ctx, totalH / 2);
            } else {
                const isSelected = item.id === selectedItemId && selectedItemType === 'text';
                const hPad = Math.round(size * 0.3);
                const vPad = Math.round(size * 0.12);
                const xOff = item.align === 'left' ? hPad : 0;
                const fg = item.bg ? textColorOnBg(item.bg) : ((currentBgIndex === 1) ? 'white' : 'black');
                if (item.bg) drawTextBg(ctx, itemLines, m, item);
                if (isSelected) {
                    const selW = maxW + hPad * 2, selH = totalH + vPad * 2;
                    ctx.strokeStyle = (currentBgIndex === 1) ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)';
                    ctx.lineWidth = 4;
                    ctx.strokeRect(-selW / 2 + xOff - 10, -selH / 2 - 8, selW + 20, selH + 16);
                    ctx.fillStyle = (currentBgIndex === 1) ? 'black' : 'white';
                    ctx.fillRect(-selW / 2 + xOff - 6, -selH / 2 - 6, 12, 12);
                    ctx.fillRect(selW / 2 + xOff - 6, -selH / 2 - 6, 12, 12);
                    ctx.fillRect(selW / 2 + xOff - 6, selH / 2 - 6, 12, 12);
                    ctx.fillRect(-selW / 2 + xOff - 6, selH / 2 - 6, 12, 12);
                }
                ctx.fillStyle = fg;
                ctx.font = (item.font === 'serif' ? 'normal' : 'bold') + ' ' + size + 'px ' + textFontFamily(item.font);
                ctx.textAlign = item.align === 'left' ? 'left' : 'center';
                ctx.textBaseline = 'top';
                const textX = item.align === 'left' ? -maxW / 2 + hPad : 0;
                itemLines.forEach((line, index) => {
                    ctx.fillText(line, textX, -totalH / 2 + index * lh);
                });
                if (isSelected) drawRotateHandle(ctx, xOff, totalH / 2);
            }
            ctx.restore();
        }

        if (DM_LINK_ENABLED) {
            ctx.save();
            const wmColor = (currentBgIndex === 1) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.6)';

            ctx.strokeStyle = wmColor;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.rect(24, 24, 28, 18);
            ctx.moveTo(24, 24);
            ctx.lineTo(38, 34);
            ctx.lineTo(52, 24);
            ctx.stroke();

            ctx.fillStyle = wmColor;
            ctx.font = 'bold 20px sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText("reply by DM", 62, 23);

            ctx.restore();
        }
    }

    async function attachAndPostFleet() {
        const canvas = document.getElementById('fleet-canvas');
        const postBtn = document.getElementById('fleet-post-btn');
        if (!canvas || !postBtn) return;

        postBtn.disabled = true;
        postBtn.innerText = "Processing...";

        const prevSelected = selectedItemId;
        selectedItemId = null;
        drawCanvas();

        canvas.toBlob(async (blob) => {
            const file = new File([blob], "fleet.png", { type: "image/png" });
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            const fileInput = document.querySelector('input[data-testid="fileInput"]');

            if (!fileInput) {
                alert("Could not find X's native media uploader. Twitter might have updated.");
                postBtn.disabled = false;
                postBtn.innerText = "Post #fleet";
                return;
            }

            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "files").set;
            nativeInputValueSetter.call(fileInput, dataTransfer.files);
            fileInput.dispatchEvent(new Event('change', { bubbles: true }));

            await new Promise(r => setTimeout(r, 1500));

            const mentionTexts = textItems.filter(t => isPillType(t.type) && t.text && t.text.trim()).map(t => t.text.trim());
            let compositionText = '#fleet';
            if (DM_LINK_ENABLED) {
                const uid = getTwitterUserId();
                if (uid) {
                    compositionText += `

                    🔵 Reply by DM:
                    https://x.com/messages/compose?recipient_id=${uid}`;
                }
            }
            if (mentionTexts.length) {
                compositionText += ' ' + mentionTexts.join(' ');
            }

            const draftEditor = document.querySelector('.public-DraftEditor-content');
            if (draftEditor) {
                draftEditor.focus();
                document.execCommand('insertText', false, compositionText);
            }

            // Fix #5: Added an attempt limiter so this interval doesn't run forever
            let attempts = 0;
            const clickInterval = setInterval(() => {
                attempts++;
                const btn = document.querySelector('[data-testid="tweetButtonInline"], [data-testid="tweetButton"]');
                if (btn && btn.getAttribute('aria-disabled') !== 'true') {
                    clearInterval(clickInterval);
                    btn.click();
                    if (editorModal) editorModal.remove();
                    selectedItemId = prevSelected;
                    try { drawCanvas(); } catch (e) { }
                } else if (attempts > 30) {
                    clearInterval(clickInterval);
                    postBtn.disabled = false;
                    postBtn.innerText = "Post #fleet";
                    alert("Timed out waiting for Twitter's uploader. Please click 'Post' manually.");
                }
            }, 500);
        }, 'image/png');
    }

    function loadUnboundedFont() {
        try {
            if (!document.fonts || !document.fonts.load) return;
            if (document.fonts.check('500 40px Unbounded')) return;
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Unbounded:wght@200..900&display=swap';
            (document.head || document.documentElement).appendChild(link);
            document.fonts.load('500 40px Unbounded').then(() => {
                try { drawCanvas(); } catch (e) { }
                if (typeof weatherTileRenderFn === 'function') { try { weatherTileRenderFn(); } catch (e) { } }
                if (typeof locationTileRenderFn === 'function') { try { locationTileRenderFn(); } catch (e) { } }
            }).catch(() => { });
        } catch (e) { }
    }

    // ==========================================
    // CONTROLLER MODE: hourly "Remove Fleets"
    // button (no timer — just a time-of-hour check)
    // ==========================================
    let removeFleetShownHour = -1;

    function getTwitterHandle() {
        try {
            const acc = document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]');
            if (acc) {
                const m = (acc.innerText || '').match(/@([A-Za-z0-9_]{1,15})/);
                if (m && m[1]) return m[1];
            }
            const profile = document.querySelector('a[data-testid="AppTabBar_Profile_Link"]');
            const pm = (profile && profile.getAttribute('href') || '').match(/^\/([A-Za-z0-9_]{1,15})$/);
            if (pm && pm[1]) return pm[1];
        } catch (e) {
            console.debug('getTwitterHandle error', e);
        }
        return null;
    }

    function buildFleetTargetUrl(handle) {
        const h = handle || FLEET_DELETE_HANDLE_FALLBACK;
        return 'https://x.com/search?q=from%3A' + encodeURIComponent(h) + '%20%23fleet&f=live' + WORKER_FLAG;
    }

    function createRemoveFleetButton() {
        let btn = document.getElementById('fleet-remove-btn');
        if (btn) return btn;
        btn = document.createElement('div');
        btn.id = 'fleet-remove-btn';
        btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;' +
            'padding:10px 15px;background-color:#1d9bf0;color:#fff;border-radius:8px;' +
            'font-family:sans-serif;font-size:14px;cursor:pointer;' +
            'box-shadow:0 2px 8px rgba(0,0,0,.35);';
        btn.innerText = 'Remove Fleets (24h+)';
        btn.title = 'Open the #fleet search and delete fleets older than 24 hours';
        btn.addEventListener('click', () => {
            const url = buildFleetTargetUrl(getTwitterHandle());
            console.log('Fleet Creator: Opening #fleet worker page in this tab...');
            window.location.href = url;
        });
        (document.body || document.documentElement).appendChild(btn);
        return btn;
    }

    function checkFleetReminder() {
        if (window.location.href.includes(WORKER_FLAG)) return;
        const now = new Date();
        if (now.getMinutes() !== FLEET_REMINDER_MINUTE) return;
        const hour = now.getHours();
        if (removeFleetShownHour === hour) return;
        removeFleetShownHour = hour;
        createRemoveFleetButton();
    }

    loadUnboundedFont();
    setInterval(() => { injectFleetButton(); checkFleetReminder(); }, 2000);

    // Signal to the cached loader that the script is already installed natively,
    // so it hides its Chrome install button.
    try { window.__fleetCreatorInstalled = true; } catch (e) { }
})();