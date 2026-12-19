// ==UserScript==
// @name         Hydro UI Beautifier
// @namespace    https://zsoj.gbfish.cn/
// @version      1.15.20
// @description  Hydro 全站美化
// @author       lrbkdgw
// @match        https://zsoj.gbfish.cn/*
// @match        http://zsoj.gbfish.cn/*
// @match        http://zsoj-minxi.cc.cd/*
// @match        http://10.3.44.224/*
// @match        https://10.3.44.224/*
// @match        http://10.3.44.224:*
// @match        https://10.3.44.224:*
// @match        https://hydro.ac/*
// @match        https://oier.group/*
// @updateURL    https://raw.githubusercontent.com/lscminxi/hydro-better/main/Hydro-UI-Beautifier.user.js
// @downloadURL  https://raw.githubusercontent.com/lscminxi/hydro-better/main/Hydro-UI-Beautifier.user.js
// @supportURL   https://github.com/lscminxi/hydro-better
// @grant        GM_info
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      raw.githubusercontent.com
// @connect      api.github.com
// @connect      github.com
// @connect      codeload.github.com
// @connect      objects.githubusercontent.com
// @run-at       document-start
// ==/UserScript==

(() => {
    'use strict';
    // 沿用 v1.7 的保护标记、存储键，保留现有配置和自定义方案。
    if (window.__HYDRO_BEAUTIFIER_V170__) return;
    window.__HYDRO_BEAUTIFIER_V170__ = true;

    // v1.11.0：移除「打开 10.3.44.224 自动打开云原神、打开云原神自动跳回内网」的联动逻辑。
    // 现在脚本只负责美化，不会自动打开任何标签页。
    const VERSION = '1.15.20';
    // 自动更新：源仓库固定指向本脚本的 GitHub 仓库，raw 地址即 @downloadURL。
    const UPDATE = {
        repo: 'lscminxi/hydro-better',
        branch: 'main',
        file: 'Hydro-UI-Beautifier.user.js',
        raw: 'https://raw.githubusercontent.com/lscminxi/hydro-better/main/Hydro-UI-Beautifier.user.js',
        // GitHub API 在国内网络下通常比 raw.githubusercontent.com 好访问，这里作为备用更新源。
        commits: 'https://api.github.com/repos/lscminxi/hydro-better/commits?path=Hydro-UI-Beautifier.user.js&per_page=1',
        patch: 'https://github.com/lscminxi/hydro-better/commit/', // + sha + '.patch'
        codeload: 'https://codeload.github.com/lscminxi/hydro-better/tar.gz/refs/heads/main',
        page: 'https://github.com/lscminxi/hydro-better',
        interval: 30 * 60 * 1000,
        retryInterval: 10 * 60 * 1000,
        timeout: 6000
    };
    const KEY = 'hydro_beautifier_v170';
    const OLD_KEYS = ['hydro_beautifier_v160', 'hydro_beautifier_v150', 'hydro_beautifier_v141', 'hydro_beautifier_v14', 'hydro_beautifier_v13', 'hydro_beautifier_v12', 'hydro_beautifier_v11'];
    const PRESET_KEY = KEY + '_presets';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const clone = x => JSON.parse(JSON.stringify(x));
    const GROUPS = ['native', 'table', 'side', 'academic'];
    const MIN_CARD_OPACITY = 20;
    const DEFAULTS = {
        enabled: true, image: '', background: '#171923', backgroundMode: 'image',
        gradientA: '#202b48', gradientB: '#11131e', gradientAngle: 135,
        opacity: 100, bgBlur: 0, overlay: 18, overlayColor: '#000000',
        bgPosition: 'center', bgSize: 'cover', saturation: 100, brightness: 100, contrast: 100, noise: false,
        dark: true, accent: '#7186f5', transparent: true, border: true, borderOpacity: 12, borderWidth: 1,
        shadow: true, shadowStrength: 28,
        radius: 16, cardOpacity: 86, blur: 12, cardPadding: 16, mediaFrames: true, mediaFramePadding: 5,
        nativeFollowGlobal: true, nativeOpacity: 86, nativeBlur: 12, nativeRadius: 16,
        tableFollowGlobal: true, tableOpacity: 86, tableBlur: 12, tableRadius: 16,
        sideFollowGlobal: true, sideOpacity: 86, sideBlur: 12, sideRadius: 16,
        academicFollowGlobal: true, academicOpacity: 86, academicBlur: 12, academicRadius: 16,
        layoutEnabled: true, width: 1440, gap: 18, sideWidth: 27, layoutMode: 'auto', compact: false,
        striped: true, fontScale: 100, preset: 'midnight',
        codeStyle: true, codePadding: 14, codeBorder: true, codeWrap: false, codeFontScale: 100
    };
    const THEMES = {
        midnight: { accent: '#7186f5', background: '#171923', dark: true, cardOpacity: 86, blur: 12, overlay: 18 },
        oled: { accent: '#a78bfa', background: '#050505', dark: true, cardOpacity: 94, blur: 8, overlay: 5 },
        forest: { accent: '#55aa85', background: '#182c29', dark: true, cardOpacity: 86, blur: 16, overlay: 20 },
        ocean: { accent: '#45a9dc', background: '#102332', dark: true, cardOpacity: 82, blur: 16, overlay: 20 },
        light: { accent: '#4778d5', background: '#e9edf5', dark: false, cardOpacity: 90, blur: 12, overlay: 0 }
    };

    function mergedSettings(src) {
        const s = { ...DEFAULTS };
        for (const [key, fallback] of Object.entries(DEFAULTS)) {
            if (!Object.prototype.hasOwnProperty.call(src, key)) continue;
            const value = src[key];
            if (typeof fallback === 'number') {
                if (value !== '' && (typeof value === 'number' || typeof value === 'string') && Number.isFinite(Number(value))) s[key] = Number(value);
            } else if (typeof value === typeof fallback) s[key] = value;
        }
        for (const key of ['cardOpacity', ...GROUPS.map(g => g + 'Opacity')]) s[key] = Math.min(100, Math.max(MIN_CARD_OPACITY, s[key]));
        s.cardPadding = Math.min(36, Math.max(0, s.cardPadding));
        for (const key of ['accent', 'background', 'gradientA', 'gradientB', 'overlayColor']) {
            if (!/^#[\da-f]{6}$/i.test(s[key])) s[key] = DEFAULTS[key];
        }
        s.codePadding = Math.min(40, Math.max(0, s.codePadding));
        s.codeFontScale = Math.min(160, Math.max(70, s.codeFontScale));
        return s;
    }
    function loadSettings() {
        for (const k of [KEY, ...OLD_KEYS]) {
            try {
                const raw = localStorage.getItem(k);
                if (!raw) continue;
                const obj = JSON.parse(raw);
                const src = obj?.settings && typeof obj.settings === 'object' ? obj.settings : obj;
                if (!src || typeof src !== 'object' || Array.isArray(src)) continue;
                const s = mergedSettings(src);
                if (k !== KEY) {
                    const legacy = { native: [86,12,14], table: [82,10,14], side: [82,12,14], academic: [86,12,14] };
                    for (const [g, values] of Object.entries(legacy)) {
                        if (['Opacity','Blur','Radius'].every((p, i) => Number(s[g+p]) === values[i])) s[g+'FollowGlobal'] = true;
                    }
                }
                return s;
            } catch (e) { console.warn('[HB] 配置读取失败：', k, e); }
        }
        return clone(DEFAULTS);
    }
    let settings = loadSettings();
    let customPresets = {};
    try {
        const x = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
        if (x && typeof x === 'object' && !Array.isArray(x)) customPresets = x;
    } catch (e) { console.warn('[HB] 方案读取失败', e); }
    function save() {
        try {
            const next = JSON.stringify(settings);
            if (localStorage.getItem(KEY) !== next) localStorage.setItem(KEY, next);
        }
        catch (e) { console.warn('[HB] 保存失败', e); toast('保存失败：浏览器存储空间可能不足'); }
    }
    function savePresets() {
        try { localStorage.setItem(PRESET_KEY, JSON.stringify(customPresets)); }
        catch (e) { console.warn('[HB] 方案保存失败', e); toast('方案保存失败'); }
    }
    function rgba(hex, alpha) {
        let h = String(hex || '#000000').replace('#', '');
        if (h.length === 3) h = h.split('').map(x => x + x).join('');
        const n = parseInt(h, 16);
        return Number.isFinite(n) ? `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${alpha})` : `rgba(0,0,0,${alpha})`;
    }
    function accentInk(hex, alpha = 1) {
        const n = parseInt(hex.slice(1), 16), base = settings.dark ? [29,32,45] : [250,251,255];
        const luma = [16,8,0].reduce((sum, shift, i) => {
            const c = ((n >> shift & 255) * alpha + base[i] * (1 - alpha)) / 255;
            return sum + [0.2126,0.7152,0.0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
        }, 0);
        return luma > .179 ? '#13151d' : '#fff';
    }
    function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

    const bg = document.createElement('div');
    bg.id = 'hb170-background';
    bg.innerHTML = '<div class="hb170-bg-image"></div><div class="hb170-bg-noise"></div><div class="hb170-bg-overlay"></div>';
    const bgImage = $('.hb170-bg-image', bg), bgOverlay = $('.hb170-bg-overlay', bg), bgNoise = $('.hb170-bg-noise', bg);
    // document-start 注入：先写好关键变量，避免首屏先渲染原生半透明布局再被改写（工单 #5 闪屏）。
    try {
        const bootStyle = document.createElement('style');
        bootStyle.id = 'hb170-boot-style';
        bootStyle.textContent = ':root{color-scheme:dark light}html.hb170-bg-active,html.hb170-bg-active body{background-color:#171923!important}';
        (document.head || document.documentElement).appendChild(bootStyle);
        // 在解析 HTML 前就挂上背景标记，浏览器不会先把原生白/灰底画出来再翻成毛玻璃。
        if (window.__HB_BOOT_BG__ !== false) {
            try {
                const raw = localStorage.getItem('hydro_beautifier_v170');
                const cfg = raw ? JSON.parse(raw) : null;
                const bgOn = cfg ? (cfg.enabled ?? true) && (cfg.transparent ?? true) : true;
                if (bgOn) document.documentElement.classList.add('hb170-bg-active');
            } catch (e) { document.documentElement.classList.add('hb170-bg-active'); }
        }
    } catch (e) { /* 忽略 */ }
    const style = document.createElement('style');
    style.id = 'hb170-style';
    style.textContent = `
:root{--hb-accent:#7186f5;--hb-global-bg:rgba(29,32,45,.86);--hb-global-blur:12px;--hb-global-radius:16px;--hb-global-border:rgba(255,255,255,.12);--hb-global-shadow:0 8px 28px rgba(0,0,0,.28);--hb-global-padding:16px;--hb-page-width:1440px;--hb-layout-gap:18px}
#hb170-background{position:fixed!important;inset:0!important;z-index:-1!important;pointer-events:none!important;overflow:hidden!important;background:#171923}
#hb170-background .hb170-bg-image{position:absolute;inset:-2%;background-position:center;background-size:cover;background-repeat:no-repeat;}
#hb170-background .hb170-bg-overlay{position:absolute;inset:0}
#hb170-background .hb170-bg-noise{position:absolute;inset:0;opacity:.055;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E")}
::selection{background:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important}
html.hb170-bg-active{min-height:100%;background:transparent!important}
body.hb170-bg-active{min-height:100vh;min-height:100dvh;background:transparent!important;isolation:isolate}
/* Hydro 退出 IDE 后写入 body.style.overflow='scroll'，无溢出也强制占用底部横向滚动条。
   只覆盖此明确的退出状态，不碰 IDE/弹窗的 overflow:hidden，也不隐藏真实横向溢出。 */
html.page--problem_detail body:not(.mode--scratchpad):not(.hb170-scratchpad-active):is([style*="overflow: scroll"],[style*="overflow:scroll"]){
  overflow:auto!important
}
/* 吸底使用实际共同父容器（Hydro 通常是 #panel），不是强制 body。 */
.hb170-sticky-shell{display:flex!important;flex-direction:column!important;box-sizing:border-box!important;min-height:calc(100vh - var(--hb-shell-offset,0px))!important;min-height:calc(100dvh - var(--hb-shell-offset,0px))!important}
.hb170-sticky-shell>.hb170-sticky-main{flex:1 0 auto!important;min-height:0}
.hb170-sticky-shell>.hb170-sticky-footer{margin-top:auto!important;flex-shrink:0!important;width:100%}
body.hb170-transparent .main,body.hb170-transparent #panel,body.hb170-transparent .slideout-panel{background:transparent!important}
body.hb170-layout:not(.hb170-scratchpad-active) .main{max-width:var(--hb-page-width)!important;width:calc(100% - 32px)!important;margin-inline:auto!important}
/* Hydro 使用浮动栅格，column-gap 对 float 不生效。以半栏距作为每列的左右内边距。 */
body.hb170-layout:not(.hb170-scratchpad-active) .main .row:not(.collapse)>:is(.column,.columns){padding-inline:calc(var(--hb-layout-gap) / 2)!important;box-sizing:border-box!important}
body.hb170-layout.hb170-compact:not(.hb170-scratchpad-active) .main .row{row-gap:8px}
body.hb170-compact:not(.hb170-scratchpad-active) .main .section.hb170-card{margin-bottom:10px!important}
body.hb170-layout:not(.hb170-scratchpad-active) .hb170-layout-single>.hb170-layout-main,body.hb170-layout:not(.hb170-scratchpad-active) .hb170-layout-single>.hb170-layout-side{width:100%!important;max-width:100%!important;float:none!important}
@media(min-width:900px){
  body.hb170-layout:not(.hb170-scratchpad-active) .hb170-layout-wide>.hb170-layout-main{width:calc(100% - var(--hb-side-width,27%))!important;max-width:none!important}
  body.hb170-layout:not(.hb170-scratchpad-active) .hb170-layout-wide>.hb170-layout-side{width:var(--hb-side-width,27%)!important;max-width:none!important}
}
@media(max-width:600px){
  body.hb170-layout:not(.hb170-scratchpad-active) .main{width:calc(100% - 16px)!important}
  body.hb170-layout:not(.hb170-scratchpad-active) .main .row>.columns>.section.hb170-card{margin-inline:0!important}
}
/* Leave transform, opacity and transition to Hydro's original section reveal. */
.hb170-card{box-sizing:border-box!important;border-radius:var(--hb170-radius,var(--hb-global-radius))!important;background:var(--hb170-bg,var(--hb-global-bg))!important;border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;backdrop-filter:blur(var(--hb170-blur,var(--hb-global-blur)))!important;-webkit-backdrop-filter:blur(var(--hb170-blur,var(--hb-global-blur)))!important;box-shadow:var(--hb-global-shadow)!important;background-clip:padding-box!important}
.hb170-media-frame{display:inline-block!important;max-width:100%!important;box-sizing:border-box!important;padding:var(--hb-media-frame-padding,5px)!important;margin:.35em .2em!important;vertical-align:middle!important;line-height:0!important;border-radius:var(--hb-global-radius)!important;background:var(--hb-global-bg)!important;border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;backdrop-filter:blur(var(--hb-global-blur))!important;-webkit-backdrop-filter:blur(var(--hb-global-blur))!important;box-shadow:var(--hb-global-shadow)!important;overflow:hidden!important}
.hb170-media-frame>img,.hb170-media-frame>picture,.hb170-media-frame>video,.hb170-media-frame>iframe,.hb170-media-frame>object,.hb170-media-frame>embed{display:block!important;max-width:100%!important;border:0!important;border-radius:max(0px,calc(var(--hb-global-radius) - var(--hb-media-frame-padding,5px)))!important}
.hb170-media-frame>picture>img{display:block!important;max-width:100%!important;height:auto!important;border-radius:inherit!important}
.hb170-media-surface{border-radius:inherit!important;overflow:hidden!important;background-clip:padding-box!important}
.hb170-card>.contest-sidebar__bg{display:block;border-radius:inherit!important;overflow:hidden!important}
body:not(.hb170-media-frames) .hb170-media-frame{padding:0!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important}
body:not(.hb170-media-frames) .hb170-media-frame>img,body:not(.hb170-media-frames) .hb170-media-frame>picture,body:not(.hb170-media-frames) .hb170-media-frame>video,body:not(.hb170-media-frames) .hb170-media-frame>iframe{border-radius:var(--hb-global-radius)!important}
.hb170-card.hb170-no-border{border-color:transparent!important}
/* 浅色适配：比赛横幅的标题、信息和参加状态采用灰色；保留深色状态徽章、黄色按钮和图标的原配色。 */
:is(html.theme--light body,body.hb170-light) .main .section--contest .media__body .section__body>h1,
:is(html.theme--light body,body.hb170-light) .main .section--contest .info,
:is(html.theme--light body,body.hb170-light) .main .section--contest .info li,
:is(html.theme--light body,body.hb170-light) .main .section--contest .media__right .typo,
:is(html.theme--light body,body.hb170-light) .main .section--contest .media__right .typo p,
:is(html.theme--light body,body.hb170-light) .main .section--contest .media__right .typo .icon{color:#6b7280!important;text-shadow:none!important}
/* Inset the menu as a whole; the persistent programming link and hover share the same corners. */
.main .hb170-card>.menu,.main .hb170-card>.section__body.no-padding:has(>.menu){padding:var(--hb-global-padding)!important}
.main .hb170-card :is(.menu__link,.messagepad__list-item){border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - var(--hb-global-padding) / 2),12px)!important;background-clip:padding-box!important}
.main .hb170-card :is(a,button).menu__link{border-inline-start:0!important;overflow-wrap:anywhere}
.main .hb170-card :is(.menu__link,.messagepad__list-item):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:-2px!important}
.main .section.side.section--problem-sidebar.hb170-card{--hb-problem-menu-inset:clamp(6px,var(--hb-global-padding),16px)}
.main .section.side.section--problem-sidebar.hb170-card>ol.menu{box-sizing:border-box;width:auto!important;margin:0!important;padding:var(--hb-problem-menu-inset)!important}
.main .section.side.section--problem-sidebar.hb170-card>ol.menu>.menu__item>.menu__link{box-sizing:border-box;max-width:100%;padding:.6rem .7rem!important;line-height:1.35;border-inline-start:0!important;border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - var(--hb-problem-menu-inset) / 2),12px)!important}
.main .section.side.section--problem-sidebar.hb170-card>ol.menu>.menu__item>.menu__link:is([name="problem-sidebar__open-scratchpad"],[name="problem-sidebar__close-scratchpad"],[data-global-hotkey="alt+q" i]){margin-block:.15rem;background:color-mix(in srgb,var(--hb-accent) 16%,transparent)!important;color:var(--hb-text,#f0f0f5)!important}
.main .section.side.section--problem-sidebar.hb170-card>ol.menu>.menu__item>.menu__link:is([name="problem-sidebar__open-scratchpad"],[name="problem-sidebar__close-scratchpad"],[data-global-hotkey="alt+q" i]):is(:hover,:focus-visible){background:color-mix(in srgb,var(--hb-accent) 26%,transparent)!important}
.page--problem_detail body:not(.hb170-scratchpad-active) .main .hb170-card ul.problem__tags{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .45rem;padding-inline-start:0;list-style:none}
.page--problem_detail body:not(.hb170-scratchpad-active) .main .hb170-card ul.problem__tags>.problem__tag-item{margin:0!important;max-width:100%;border-radius:999px!important;line-height:1.4;overflow-wrap:anywhere}
.page--problem_detail body:not(.hb170-scratchpad-active) .main .hb170-card ul.problem__tags>.problem__tag-item:not(.icon:empty){padding:.2rem .5rem!important;background-color:var(--hb-panel-fill,#ffffff12)}
.page--problem_detail body:not(.hb170-scratchpad-active) .main .hb170-card .typo pre:not(:where(.monaco-editor *,.cm-editor *)){max-width:100%;overflow-x:auto;border-radius:clamp(0px,var(--hb170-radius,var(--hb-global-radius)),12px)!important}
/* ---------------- v1.11.0：补齐工单 #6~#10 的圆角与透明度适配 ---------------- */
/* 1) 所有区块统一圆角：/home/settings/* 、/domain/* 、/home/security 等页面里的 .section 没有内层 section__body 圆角来源。 */
body:not(.hb170-scratchpad-active) .main .section,
body:not(.hb170-scratchpad-active) .main .section__header,
body:not(.hb170-scratchpad-active) .main .section__body,
body:not(.hb170-scratchpad-active) .main .section__footer,
body:not(.hb170-scratchpad-active) .main .section__table-container,
body:not(.hb170-scratchpad-active) .main .data-table,
body:not(.hb170-scratchpad-active) .main .record-scroll{
  border-radius:var(--hb170-radius,var(--hb-global-radius))!important;background-clip:padding-box!important
}
body:not(.hb170-scratchpad-active) .main .section>.section__header:first-child,
body:not(.hb170-scratchpad-active) .main .section__body:first-child,
body:not(.hb170-scratchpad-active) .main .section__table-container:first-child{border-start-start-radius:inherit!important;border-start-end-radius:inherit!important}
body:not(.hb170-scratchpad-active) .main .section__body:last-child,
body:not(.hb170-scratchpad-active) .main .section__footer:last-child,
body:not(.hb170-scratchpad-active) .main .section__table-container:last-child{border-end-start-radius:inherit!important;border-end-end-radius:inherit!important}
/* 2) 设置 / 安全 / 域名页面的分区标题（id=password、id=avatar…）与说明块圆角。 */
body:not(.hb170-scratchpad-active) .main :is(.section__header,.section__body,.typo blockquote,.platform-list__item,.sessionlist__item,.autherlist__item,.form__item,.help-text){
  overflow-wrap:anywhere
}
body:not(.hb170-scratchpad-active) .main :is(.platform-list,.sessionlist,.autherlist){display:grid;gap:.5rem;padding:0;margin:0;list-style:none}
body:not(.hb170-scratchpad-active) .main :is(.platform-list__item,.sessionlist__item,.autherlist__item){
  padding:.6rem .75rem;border:1px solid var(--hb-panel-line,#ffffff24)!important;border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 6px),14px)!important;
  background:var(--hb-panel-fill,#ffffff12)!important
}
body:not(.hb170-scratchpad-active) .main :is(.platform-list__item,.sessionlist__item,.autherlist__item)>*{min-width:0}
/* 3) 表单控件统一圆角，覆盖 home_settings / home_security / domain_* 里的原生 textbox。 */
body:not(.hb170-scratchpad-active) .main :is(input.textbox,textarea.textbox,select.textbox,.textbox-container>*,.form__item input,.form__item select,.form__item textarea){
  box-sizing:border-box;max-width:100%;border:1px solid var(--hb-panel-line,#ffffff24)!important;
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 8px),10px)!important;
  background:var(--hb-panel-fill,#ffffff12)!important;color:var(--hb-text,#f0f0f5)!important;
  background-clip:padding-box!important
}
body:not(.hb170-scratchpad-active) .main :is(input.textbox,textarea.textbox,select.textbox):focus{outline:2px solid var(--hb-accent)!important;outline-offset:1px!important}
body:not(.hb170-scratchpad-active) .main .textbox-container{border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 8px),10px)!important}
/* 4) 按钮统一圆角（原生 .button.rounded 只有 2px，观感不统一）。 */
body:not(.hb170-scratchpad-active) .main :is(button.button,.button,input[type=submit],input[type=button],a.button){
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 6px),12px)!important;
  max-width:100%;white-space:normal;overflow-wrap:anywhere
}
body.hb170-light:not(.hb170-scratchpad-active) .main :is(input.textbox,textarea.textbox,select.textbox){color:var(--hb-text,#303444)!important}
/* 5) 顶部搜索 / 筛选栏（评测记录、作业、比赛、讨论列表）统一成和题库一致的圆角容器。 */
/* Hydro 的工具栏改为静态 flex 排列，统一控件高度与间距，避免与标题重叠。 */
body:not(.hb170-scratchpad-active) .main .section__header:has(>.section__tools){
  display:flex!important;flex-wrap:wrap;align-items:flex-start;gap:.4rem .8rem;padding-block-end:.6rem
}
body:not(.hb170-scratchpad-active) .main .section__header:has(>.section__tools)>.section__title{flex:1 1 14rem;min-width:0;overflow-wrap:anywhere}
body:not(.hb170-scratchpad-active) .main .section__tools{
  position:static!important;inset:auto!important;margin-inline-start:auto!important;
  display:flex!important;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:.4rem;
  max-width:100%;min-width:0;padding:0!important;background:transparent!important;border:0!important;
  border-radius:0!important;box-shadow:none!important;font-size:inherit!important
}
body:not(.hb170-scratchpad-active) .main .section__tools>*{margin:0!important;min-width:0;flex:0 1 auto}
body:not(.hb170-scratchpad-active) .main .section__tools>form,
body:not(.hb170-scratchpad-active) .main .section__tools :is(.filter-form,form.filter-form){
  display:flex!important;flex-wrap:wrap;align-items:center;gap:.4rem;min-width:0;margin:0!important
}
body:not(.hb170-scratchpad-active) .main .section__tools :is(input,select,button,.button,label){
  box-sizing:border-box;margin:0!important;vertical-align:middle
}
body:not(.hb170-scratchpad-active) .main .section__tools :is(input.textbox,select,.select,input[type=text],input[type=search]){
  flex:0 1 11rem;min-width:8rem;max-width:100%;height:2.15rem!important;min-height:2.15rem;
  padding:0 .6rem!important;line-height:2.1!important;
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 10px),9px)!important;
  border:1px solid var(--hb-panel-line,#ffffff24)!important;background:var(--hb-panel-bg,#1e2130)!important;
  color:var(--hb-text,#f0f0f5)!important
}
body:not(.hb170-scratchpad-active) .main .section__tools :is(button,.button,input[type=submit]){
  flex:0 0 auto;height:2.15rem!important;min-height:2.15rem;display:inline-flex;align-items:center;justify-content:center;gap:.3rem;
  padding:0 .8rem!important;line-height:1.2!important;border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 10px),9px)!important;
  border:1px solid var(--hb-panel-line,#ffffff24)!important;background:var(--hb-panel-bg,#1e2130)!important;color:var(--hb-text,#f0f0f5)!important;cursor:pointer
}
body:not(.hb170-scratchpad-active) .main .section__tools :is(button,.button):is(.primary,[type=submit]){background:var(--hb-accent)!important;border-color:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important}
body:not(.hb170-scratchpad-active) .main .section__tools :is(select) option{background:var(--hb-panel-bg,#252938);color:var(--hb-text,#f0f0f5)}
body:not(.hb170-scratchpad-active) .main .section__tools :is(input,select,button,.button):is(:hover){border-color:var(--hb-accent)!important}
body:not(.hb170-scratchpad-active) .main .section__tools :is(input,select,button):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:1px!important}
body:not(.hb170-scratchpad-active) .main .section__tools .icon{font-size:1em;margin-inline-end:.25rem}
/* 作业列表里的「查看：<select>」这类内联选择器，和筛选条保持同一行高与圆角。 */
body:not(.hb170-scratchpad-active) .main .section__tools>span:has(>select),
body:not(.hb170-scratchpad-active) .main .section__tools>label:has(>select){display:inline-flex;align-items:center;gap:.35rem;color:var(--hb-panel-muted,#b5bacb)}
body:not(.hb170-scratchpad-active) .main .section__tools>span>select,
body:not(.hb170-scratchpad-active) .main .section__tools>label>select{flex:0 0 auto}
@media(max-width:900px){
  body:not(.hb170-scratchpad-active) .main .section__header:has(>.section__tools){gap:.5rem}
  body:not(.hb170-scratchpad-active) .main .section__tools{justify-content:flex-start;margin-inline-start:0!important;width:100%}
  body:not(.hb170-scratchpad-active) .main .section__tools :is(input.textbox,select,.select){flex:1 1 8rem}
}
/* 6) 编辑器（文章编辑 / 讨论编辑 / 问题编辑）：md-editor 的编辑区、分屏区、预览区统一圆角 + 半透明 + 毛玻璃。 */
body:not(.hb170-scratchpad-active) .main :is(.md-editor,.md-editor-wrapper,.md-editor-content,.md-editor-inner,.md-editor-preview-wrapper){
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 4px),14px)!important;
  background:var(--hb-panel-fill,#ffffff12)!important;background-clip:padding-box!important;overflow:hidden;min-width:0
}
body:not(.hb170-scratchpad-active) .main .md-editor{
  border:1px solid var(--hb-panel-line,#ffffff24)!important;
  backdrop-filter:blur(calc(var(--hb-global-blur) * .5));-webkit-backdrop-filter:blur(calc(var(--hb-global-blur) * .5))
}
body:not(.hb170-scratchpad-active) .main .md-editor :is(.md-editor-toolbar-wrapper,.md-editor-toolbar){
  border:0!important;border-block-end:1px solid var(--hb-panel-line,#ffffff24)!important;
  background:transparent!important;border-radius:0!important
}
body:not(.hb170-scratchpad-active) .main .md-editor :is(.md-editor-input-wrapper,.cm-editor,.cm-scroller,.cm-gutters){
  background:transparent!important
}
body:not(.hb170-scratchpad-active) .main .md-editor :is(.cm-editor,.md-editor-input-wrapper){
  border-radius:0 0 clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 6px),12px) clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 6px),12px)!important;
  min-width:0
}
body:not(.hb170-scratchpad-active) .main :is(.md-editor-preview,.md-editor-preview-wrapper,.md-editor-resize-operate){
  border-radius:0!important
}
body:not(.hb170-scratchpad-active) .main .md-editor-preview{
  padding:var(--hb-global-padding)!important;background:var(--hb-panel-fill,#ffffff12)!important;
  color:var(--hb-text,#f0f0f5)!important;overflow:auto
}
body:not(.hb170-scratchpad-active) .main .md-editor-preview-wrapper{
  border-inline-start:1px solid var(--hb-panel-line,#ffffff24)!important
}
body:not(.hb170-scratchpad-active) .main .md-editor :is(.md-editor-footer,.md-editor-footer-navigation){
  border:0!important;border-block-start:1px solid var(--hb-panel-line,#ffffff24)!important;background:transparent!important
}
body:not(.hb170-scratchpad-active) .main .md-editor :is(.md-editor-toolbar-item,.md-editor-footer-item){border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 12px),8px)!important}
/* 兼容讨论/设置页的原生 textarea（markdown:true 会渲染成 md-editor，其余仍是 textarea）。 */
body:not(.hb170-scratchpad-active) .main :is(.textarea-container,.textbox-container):has(>textarea[data-markdown]),
body:not(.hb170-scratchpad-active) .main textarea[data-markdown]{
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 4px),14px)!important;
  background:var(--hb-panel-fill,#ffffff12)!important;border:1px solid var(--hb-panel-line,#ffffff24)!important;
  backdrop-filter:blur(calc(var(--hb-global-blur) * .5));-webkit-backdrop-filter:blur(calc(var(--hb-global-blur) * .5));
  background-clip:padding-box!important
}
body:not(.hb170-scratchpad-active) .main textarea[data-markdown]{
  min-height:16rem;padding:.85rem!important;border:0!important;background:transparent!important;
  color:var(--hb-text,#f0f0f5)!important;line-height:1.65;resize:vertical
}
body:not(.hb170-scratchpad-active) .main :is(.textarea-container,.textbox-container):has(>textarea[data-markdown]):focus-within{outline:2px solid var(--hb-accent)!important;outline-offset:1px!important}
/* CodeMirror / Monaco 外壳跟随卡片圆角与背景。 */
body:not(.hb170-scratchpad-active) .main :is(.CodeMirror,.CodeMirror-wrap,.cm-editor,.monaco-editor){
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 4px),14px)!important;
  background:var(--hb-panel-fill,#ffffff12)!important;background-clip:padding-box!important;overflow:hidden
}
body:not(.hb170-scratchpad-active) .main :is(.CodeMirror,.cm-editor){border:1px solid var(--hb-panel-line,#ffffff24)!important}
body:not(.hb170-scratchpad-active) .main :is(.editor-toolbar){
  border:0!important;border-block-end:1px solid var(--hb-panel-line,#ffffff24)!important;
  border-start-start-radius:inherit!important;border-start-end-radius:inherit!important;background:transparent!important
}
/* 文章编写页的三段（meta / 编辑器 / 右侧发布设置）在窄屏也不互相挤压。 */
body:not(.hb170-scratchpad-active) .main :is(.article-editor,.blog-editor,.md-editor-wrapper){min-width:0;max-width:100%}
/* 6b) 在线 IDE（Hydro scratchpad / 程序坞）：跟随主题的玻璃样式，不再是一片原生白底。 */
body.hb170-scratchpad-active{
  --hb170-sp-bg:var(--hb-global-bg);--hb170-sp-panel:var(--hb-global-bg);--hb170-sp-line:rgba(255,255,255,.14);
  --hb170-sp-ink:#eef1f8;--hb170-sp-muted:#b3bacb;--hb170-sp-title:rgba(113,134,245,.92)
}
body.hb170-scratchpad-active.hb170-light{
  --hb170-sp-bg:var(--hb-global-bg);--hb170-sp-panel:var(--hb-global-bg);--hb170-sp-line:rgba(41,53,79,.16);
  --hb170-sp-ink:#242a3a;--hb170-sp-muted:#5b6376;--hb170-sp-title:rgba(71,120,213,.95)
}
body.hb170-scratchpad-active :is(.scratchpad-container,#scratchpad){
  background:var(--hb170-sp-bg)!important;color:var(--hb170-sp-ink)!important;
  -webkit-backdrop-filter:blur(var(--hb-global-blur));backdrop-filter:blur(var(--hb-global-blur))
}
body.hb170-scratchpad-active :is(.scratchpad__panel-title){
  background:var(--hb170-sp-title)!important;color:#fff!important;
  font-weight:600;letter-spacing:.02em;border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 12px),6px)!important
}
body.hb170-scratchpad-active :is(.splitpane-fill,.flex-col,.flex-fill){background:transparent!important}
body.hb170-scratchpad-active :is(.scratchpad__toolbar,.scratchpad__tablist){
  background:var(--hb170-sp-panel)!important;border:0!important;border-block-end:1px solid var(--hb170-sp-line)!important;
  color:var(--hb170-sp-ink)!important;border-radius:0!important
}
body.hb170-scratchpad-active .scratchpad__toolbar{border-block-end:1px solid var(--hb170-sp-line)!important;padding:.45rem .5rem!important;gap:.25rem}
body.hb170-scratchpad-active :is(.scratchpad__toolbar__button,.scratchpad__panel-button){
  border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 12px),6px)!important;
  color:var(--hb170-sp-ink)!important;border:1px solid transparent!important;padding:.25rem .45rem!important
}
body.hb170-scratchpad-active :is(.scratchpad__toolbar__button,.scratchpad__panel-button):is(.enabled:hover,.activated){
  background:color-mix(in srgb,var(--hb-accent) 24%,transparent)!important;color:var(--hb-sp-ink,#fff)!important;
  border-color:color-mix(in srgb,var(--hb-accent) 45%,transparent)!important
}
body.hb170-scratchpad-active :is(.scratchpad__toolbar__button,.scratchpad__panel-button).disabled{opacity:.4!important}
body.hb170-scratchpad-active :is(.scratchpad__toolbar .select,.scratchpad__toolbar select){
  height:1.9rem!important;padding:0 .4rem!important;border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 12px),6px)!important;
  background:var(--hb170-sp-bg)!important;color:var(--hb170-sp-ink)!important;border:1px solid var(--hb170-sp-line)!important
}
body.hb170-scratchpad-active .scratchpad__tablist>div{color:var(--hb170-sp-muted)!important;fill:var(--hb170-sp-muted)!important}
body.hb170-scratchpad-active .scratchpad__tablist>div:is(:hover,.scratchpad__tab-active){
  color:var(--hb170-sp-ink)!important;fill:var(--hb170-sp-ink)!important;border-inline-start-color:var(--hb-accent)!important
}
body.hb170-scratchpad-active .scratchpad__data-input{
  background:var(--hb170-sp-bg)!important;color:var(--hb170-sp-ink)!important;border-inline-start-color:var(--hb170-sp-line)!important
}
/* Monaco / CodeMirror 编辑器本体：贴一层主题色，避免原生纯白刺眼；语法配色仍由编辑器主题决定。 */
body.hb170-scratchpad-active :is(.ScratchpadMonacoEditor,.monaco-editor,.cm-s-vjcm,.CodeMirror){
  border-radius:0!important
}
body.hb170-scratchpad-active :is(.monaco-editor,.cm-s-vjcm,.CodeMirror) :is(.monaco-editor-background,.margin,.monaco-scrollable-element,.cm-gutters,.CodeMirror-gutters){
  background-color:var(--hb170-sp-bg)!important
}
body.hb170-scratchpad-active .cm-s-vjcm{color:var(--hb170-sp-ink)!important;background:var(--hb170-sp-bg)!important}
/* 评测记录 / 预测试面板里的表格也统一配色。 */
body.hb170-scratchpad-active .scratchpad-container :is(.section,.data-table,.section__table-container,.scratchpad__records__table){
  background:var(--hb170-sp-panel)!important;color:var(--hb170-sp-ink)!important;border-color:var(--hb170-sp-line)!important
}
body.hb170-scratchpad-active :is(.section__header,.section__body,.data-table th,.data-table td){
  background-color:transparent!important;color:inherit!important;border-color:var(--hb170-sp-line)!important
}
body.hb170-scratchpad-active :is(.section__title,h1,h2,h3,label){color:var(--hb170-sp-ink)!important}
body.hb170-scratchpad-active :is(.section,.data-table,.splitpane-fill)>*{border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) - 8px),10px)}
/* 7) 学术页：卡片圆角与不透明底在首帧就生效，避免"等脚本扫描时才变圆角"的观感（工单 #6）。 */
:is(#academic-root,.academic-root):not(:where(.hb170-ac,.hb170-academic)) .ac-card{
  border-radius:var(--hb-global-radius)!important;background-clip:padding-box!important
}
#academic-root .ac-list-layout>*,.academic-root .ac-list-layout>*{min-width:0}
/* ---------------- 代码块：与卡片同源的玻璃样式（跟随卡片不透明度/毛玻璃，保留语法高亮） ---------------- */
body:not(.hb170-scratchpad-active){
  --hb170-code-bg:var(--hb-global-bg);--hb170-code-line:var(--hb-global-border);--hb170-code-ink:#e7ebf5;
  --hb170-code-muted:#a7b0c6;--hb170-code-padding:14px;--hb170-code-radius:calc(var(--hb170-radius,var(--hb-global-radius)) - 6px);
  --hb170-code-blur:var(--hb170-code-blur-extra,0px);--hb170-code-shadow:none
}
body:not(.hb170-scratchpad-active).hb170-light{--hb170-code-ink:#252b3a;--hb170-code-muted:#5b6376}
/* 与 .hb170-card 完全同源：半透明底 + 背景图透视 + 毛玻璃 + 主题边框。 */
body.hb170-code-style .hb170-code{
  box-sizing:border-box!important;max-width:100%!important;overflow:auto!important;
  background-color:var(--hb170-code-bg)!important;background-image:none!important;
  border:var(--hb170-border-width,1px) solid var(--hb170-code-line)!important;
  border-radius:clamp(0px,var(--hb170-code-radius),24px)!important;
  color:var(--hb170-code-ink)!important;
  padding:var(--hb170-code-padding)!important;
  box-shadow:var(--hb170-code-shadow)!important;
  background-clip:padding-box!important;
  -webkit-backdrop-filter:blur(var(--hb-global-blur))!important;backdrop-filter:blur(var(--hb-global-blur))!important
}
body.hb170-code-style .hb170-code:focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:2px!important}
body.hb170-code-style .hb170-code>code{
  display:block;padding:0!important;margin:0!important;background:transparent!important;background-image:none!important;
  border:0!important;color:inherit!important;font:inherit;line-height:inherit;white-space:pre;overflow-wrap:normal
}
/* 行内代码：与代码块同一套配色，浅底上不会出现深色药丸。 */
body.hb170-code-style:not(.hb170-scratchpad-active) .typo :is(p,li,td,blockquote) code:not(:where(pre code)){
  padding:.1em .35em;border-radius:clamp(0px,calc(var(--hb170-code-radius) * .45),8px);
  background-color:color-mix(in srgb,var(--hb170-code-bg) 72%,transparent);color:var(--hb170-code-ink)
}

.hb170-card>:is(.section__header,.section__body){background:transparent!important;border-radius:inherit}
/* Keep native labels readable when the site's theme and the script's card theme differ. */
html:is(.theme--dark,:not(.theme--light)[data-mantine-color-scheme="dark"]) body.hb170-light{--hb-card-foreground:#303444;--hb-card-link:#284b8d}
html:is(.theme--light,:not(.theme--dark)[data-mantine-color-scheme="light"]) body:not(.hb170-light){--hb-card-foreground:#f0f0f5;--hb-card-link:#b4c7ff}
:is(html:is(.theme--dark,:not(.theme--light)[data-mantine-color-scheme="dark"]) body.hb170-light,html:is(.theme--light,:not(.theme--dark)[data-mantine-color-scheme="light"]) body:not(.hb170-light)){
  & .hb170-card:not(.section--contest),
  & .hb170-card:not(.section--contest)>:is(.section__header,.section__body),
  & .hb170-card:not(.section--contest) :is(h1,h2,h3,h4,legend,label):not(:where(.monaco-editor *,.cm-editor *)){color:var(--hb-card-foreground)}
  & .hb170-card .menu__link:not(:is(.active,.selected,.disabled,[aria-current])){color:var(--hb-card-link)!important}
  & .hb170-card .menu__link:not(:is(.active,.selected,.disabled,[aria-current])):is(.highlight,:hover){background:color-mix(in srgb,var(--hb-card-link) 12%,transparent)!important}
}
body:not(.hb170-scratchpad-active) :is(.main,#academic-root,.academic-root) .hb170-card>.section__header,
body:not(.hb170-scratchpad-active) :is(.main,#academic-root,.academic-root) .hb170-card>.section__body:not(.no-padding),
body:not(.hb170-scratchpad-active) :is(.main,#academic-root,.academic-root) .hb170-card.hb170-table>.section__body,
body:not(.hb170-scratchpad-active) :is(.main,#academic-root,.academic-root) .hb170-card:is(.ac-card,.card,.ui.segment,.panel):not(:has(>:is(.section__header,.section__body,.menu))),
body:not(.hb170-scratchpad-active) .main .hb170-card.hb170-table:not(.section){padding:var(--hb-global-padding)!important}
body:not(.hb170-scratchpad-active) :is(.main,#academic-root,.academic-root) .hb170-card>.section__header:has(+.section__body:not(.no-padding)){padding-block-end:0!important}
/* Keep the problem count and sort in normal flow so they never cover typed text. */
.main .hb170-card>.section__body.no-padding:has(>#searchForm>.search){padding:var(--hb-global-padding)!important}
.main #searchForm{container-type:inline-size}
.main #searchForm>.search{display:grid!important;grid-template-columns:minmax(0,1fr) auto minmax(0,8rem) 2.75rem;align-items:stretch;box-sizing:border-box;min-width:0;padding:0!important;margin:0!important;border:1px solid var(--hb-panel-line,#ffffff24);border-radius:clamp(0px,var(--hb170-radius,var(--hb-global-radius)),16px)!important;background:var(--hb-panel-fill,#ffffff12)!important;color:var(--hb-text,#f0f0f5);overflow:hidden;color-scheme:dark}
body.hb170-light .main #searchForm>.search{color-scheme:light}
.main #searchForm>.search:focus-within{border-color:var(--hb-accent)}
.main #searchForm>.search>:is(input[name=q],.search-sort,button[type=submit],[data-fragment-id=problem_stat]),.main #searchForm>.search>[data-fragment-id=problem_stat]>p{position:static!important;inset:auto!important;transform:none!important;margin:0!important;min-width:0;box-sizing:border-box}
.main #searchForm>.search>:is(input[name=q],.search-sort,button[type=submit]){width:100%!important;min-height:2.5rem;height:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;line-height:normal}
.main #searchForm>.search>input[name=q]{padding:.5rem .75rem!important;background:transparent!important;color:inherit!important}
.main #searchForm>.search>input[name=q]::placeholder{color:var(--hb-panel-muted,#9ba1b3);opacity:1}
.main #searchForm>.search>[data-fragment-id=problem_stat]{display:flex;align-items:center;min-width:0;padding:.375rem .65rem;color:var(--hb-panel-muted,#9ba1b3);font-size:.85em;overflow-wrap:anywhere}
.main #searchForm>.search>[data-fragment-id=problem_stat]>p{width:auto!important;color:inherit;line-height:1.35;text-align:start}
.main #searchForm>.search>.search-sort{appearance:auto;padding:.375rem .4rem!important;border-inline-start:1px solid var(--hb-panel-line,#ffffff24)!important;background:transparent!important;color:inherit!important;font-size:.875em}
.main #searchForm>.search>.search-sort option{background:var(--hb-panel-bg,#252938);color:var(--hb-text,#f0f0f5)}
.main #searchForm>.search>button[type=submit]{display:grid;place-items:center;padding:0!important;background:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important}
.main #searchForm>.search>:is(input,select,button):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:-2px!important}
.main #searchForm>.search>button[type=submit]:focus-visible{outline-color:currentColor!important}
@container (max-width:420px){
  .main #searchForm>.search{grid-template-columns:minmax(0,1fr) minmax(0,min(32%,8rem)) 2.75rem}
  .main #searchForm>.search>[data-fragment-id=problem_stat]{grid-row:2;grid-column:1/-1;border-block-start:1px solid var(--hb-panel-line,#ffffff24)}
}
.hb170-table-wrap{max-width:100%;overflow-x:auto!important;overscroll-behavior-inline:contain}
.hb170-table-wrap table{border-collapse:separate!important;border-spacing:0!important;background:transparent!important;border-radius:inherit!important}
.hb170-table-wrap th,.hb170-table-wrap td{background:transparent!important;border-color:var(--hb-global-border)!important}
body.hb170-striped .hb170-table-wrap tbody tr:nth-child(odd){background:rgba(255,255,255,.035)!important}
body.hb170-striped .hb170-table-wrap tbody tr:nth-child(even){background:rgba(0,0,0,.10)!important}
/* The problem bank keeps filters, results and pagination on one surface. */
html[data-page="problem_main"] .main{
  --hb-bank-surface:color-mix(in srgb,var(--hb-text) 6%,transparent);
  --hb-bank-stripe:color-mix(in srgb,var(--hb-text) 2.5%,transparent);
  --hb-bank-rule:color-mix(in srgb,var(--hb-text) 13%,transparent);
  --hb-bank-link:color-mix(in srgb,var(--hb-accent) 55%,var(--hb-text));
}
html[data-page="problem_main"] .main .hb170-card{
  --hb-bank-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) * .6),9px);
  & :is(.problem__tag-link,.widget--category-filter__tag,:is(.pagination,.pager) a[href],.pager [aria-current="page"],.pager .pager__item--current){border:1px solid var(--hb-bank-rule)!important;border-radius:var(--hb-bank-radius)!important;background:var(--hb-bank-surface)!important;color:var(--hb-bank-link)!important;text-decoration:none!important}
  & :is(.problem__tag-link,.widget--category-filter__tag){padding:.15em .5em!important;line-height:1.35;white-space:normal;overflow-wrap:anywhere;box-decoration-break:clone}
  & :is(.problem__tag-link,.widget--category-filter__tag,:is(.pagination,.pager) a[href],[name=enter-edit-mode],[name=leave-edit-mode]):is(:hover,:focus-visible){border-color:var(--hb-accent)!important;background:color-mix(in srgb,var(--hb-accent) 15%,transparent)!important;color:var(--hb-text)!important}
  & :is(.problem__tag-link,.widget--category-filter__tag,:is(.pagination,.pager) a[href],.toggle-tag,a.button[href="/problem/random"]):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:1px}
  & :is(.widget--category-filter__tag,.pagination a,.pager a):is(.active,.selected,.current,[aria-current="page"],[aria-pressed="true"]),
  & .pagination :is(.current,.active,.selected)>a,
  & .pager :is([aria-current="page"],.pager__item--current){border-color:var(--hb-accent)!important;background:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important}
  & a.button[href="/problem/random"]{box-sizing:border-box;max-width:100%;min-height:2.5rem;margin:0!important;padding:.55rem .75rem!important;border:1px solid var(--hb-bank-rule)!important;border-radius:var(--hb-bank-radius)!important;background:var(--hb-bank-surface)!important;color:var(--hb-text)!important;white-space:normal;overflow-wrap:anywhere}
  & a.button[href="/problem/random"]:is(:hover,:focus-visible){border-color:var(--hb-accent)!important;background:color-mix(in srgb,var(--hb-accent) 15%,transparent)!important}
}
html[data-page="problem_main"] .main .section.hb170-table:has(>.section__body>#searchForm){
  min-width:0;
  &>.section__body:has(>#searchForm){padding-block-end:0!important}
  &>.section__body:has(.hb170-table-wrap){min-width:0}
  & .hb170-table-wrap{border:0!important;box-shadow:none!important;background:transparent!important;scrollbar-color:var(--hb-bank-rule) transparent}
  & .hb170-table-wrap>.section__table{margin:0!important}
  & .hb170-table-wrap table{width:100%;margin:0!important}
  & .hb170-table-wrap table>thead>tr>th{background:var(--hb-panel-bg)!important;color:var(--hb-text)!important;border-block-end:1px solid var(--hb-bank-rule)!important}
  & .hb170-table-wrap :is(th,td){padding-block:.45rem!important;border-color:var(--hb-bank-rule)!important}
  & .hb170-table-wrap :is(.col--name,.col--name>a){white-space:normal!important;overflow-wrap:anywhere}
  & .hb170-table-wrap :is(.col--status,.col--ac-tried,.col--difficulty,.col--pid){white-space:nowrap}
  & .hb170-table-wrap .col--name>a:not(.problem__tag-link){color:var(--hb-bank-link)}
  & .hb170-table-wrap .col--name .toggle-tag{color:var(--hb-bank-link)!important}
  & .hb170-table-wrap tbody tr{background:transparent!important}
  body.hb170-striped & .hb170-table-wrap tbody tr:nth-child(even){background:var(--hb-bank-stripe)!important}
  & .hb170-table-wrap tbody tr:hover,
  body.hb170-striped & .hb170-table-wrap tbody tr:nth-child(even):hover{background:var(--hb-bank-surface)!important}
  & .pager{max-width:100%;margin-block:.35rem!important}
  & :is(ul,ol).pagination{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem;margin:.45rem 0!important}
  & :is(ul,ol).pagination>li{float:none!important;margin:0!important}
  & :is(.pagination,.pager) :is(a[href],[aria-current="page"],.pager__item--current){min-height:1.8rem;padding:.25rem .55rem!important;line-height:1.3}
  & .pager :is(a[href],[aria-current="page"],.pager__item--current){margin-block:.12rem}
}
@media(max-width:700px){
  html[data-page="problem_main"] .main .section.hb170-table:has(>.section__body>#searchForm) .hb170-table-wrap table{min-width:34rem}
}
.hb170-card.hb170-side{--hb170-bg:var(--hb-side-bg);--hb170-blur:var(--hb-side-blur);--hb170-radius:var(--hb-side-radius)}
.hb170-card.hb170-native{--hb170-bg:var(--hb-native-bg);--hb170-blur:var(--hb-native-blur);--hb170-radius:var(--hb-native-radius)}
.hb170-card.hb170-table{--hb170-bg:var(--hb-table-bg);--hb170-blur:var(--hb-table-blur);--hb170-radius:var(--hb-table-radius)}
.hb170-card.hb170-academic{--hb170-bg:var(--hb-academic-bg);--hb170-blur:var(--hb-academic-blur);--hb170-radius:var(--hb-academic-radius)}
.hb170-card.hb170-side.hb170-follow,.hb170-card.hb170-native.hb170-follow,.hb170-card.hb170-table.hb170-follow,.hb170-card.hb170-academic.hb170-follow{--hb170-bg:var(--hb-global-bg);--hb170-blur:var(--hb-global-blur);--hb170-radius:var(--hb-global-radius)}
/* The academic add-on uses its own palette, including for search and category controls. */
#academic-root.academic,
body:has(#academic-root.academic) :is(dialog#ac-search,dialog#ac-side-drawer,dialog#ac-notice-dialog){
  --paper:var(--hb-panel-bg);--ink:var(--hb-text);--secondary:var(--hb-panel-muted);--muted:var(--hb-panel-muted);
  --line:var(--hb-panel-line);--wash:var(--hb-panel-fill);--accent:var(--hb-accent);
  --hb-ac-link:color-mix(in srgb,var(--hb-accent) 45%,var(--hb-text));
  --selected:color-mix(in srgb,var(--hb-accent) 17%,transparent);--nav-selected:var(--selected);
  --nav-selected-icon:var(--hb-ac-link);--nav-icon:var(--secondary);--card-pid:var(--secondary);
  --card-title-hover:var(--hb-ac-link);--card-date:var(--secondary);--subtle-line:var(--line);--notice-line:var(--line);
  color:var(--ink);color-scheme:var(--hb-ac-scheme,dark)
}
body.hb170-light{--hb-ac-scheme:light}
#academic-root :is(.ac-main,.ac-side,.ac-side-slot,.ac-mast,.ac-main-title,.ac-actions,.ac-entry){min-width:0}
#academic-root .hb170-academic :is(h1,h2,h3){color:var(--ink);overflow-wrap:anywhere}
#academic-root .ac-mast{flex-wrap:wrap;column-gap:.75rem;row-gap:.5rem}
#academic-root .ac-actions{display:flex;flex-wrap:wrap;gap:.4rem}
#academic-root :is(.ac-btn,.ac-drawer-trigger,.ac-board-link,#ac-search input){
  border-radius:clamp(0px,var(--hb-academic-radius),12px)
}
#academic-root .ac-primary{color:var(--hb-panel-control-text)!important;background:var(--hb-accent)!important}
body:has(#academic-root.academic) .nav__item[aria-current="page"][href="/academic"],
body:has(#academic-root.academic) .nav__item[aria-current="location"][href="/academic"]{box-shadow:inset 0 -2px var(--hb-accent)}
:is(#academic-root,#ac-side-drawer) .ac-board-link[aria-current="page"]{
  background:var(--nav-selected)!important;color:var(--ink)!important;font-weight:650
}
:is(#academic-root,#ac-search,#ac-side-drawer,#ac-notice-dialog)
  :is(a,button,input,textarea,select):focus-visible{outline:2px solid var(--hb-accent);outline-offset:2px}
body:has(#academic-root.academic) :is(dialog#ac-search,dialog#ac-side-drawer,dialog#ac-notice-dialog){
  box-sizing:border-box;max-inline-size:calc(100vw - 1rem);max-block-size:calc(100dvh - 1rem);
  border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-radius:var(--hb-academic-radius)!important;background:var(--paper)!important;color:var(--ink)!important;
  box-shadow:var(--hb-global-shadow)!important;backdrop-filter:blur(var(--hb-academic-blur));
  -webkit-backdrop-filter:blur(var(--hb-academic-blur));overscroll-behavior:contain
}
/* 学术插件的原生文章编辑器不是 md-editor；仅容器着色，分屏两栏共用一层底。 */
#academic-root.academic .ac-composer{
  --hb-ac-edit-radius:clamp(0px,calc(var(--hb-academic-radius,var(--hb-global-radius)) - 6px),14px)
}
#academic-root.academic .ac-composer :is(.ac-select,.ac-edit-title,.ac-panes){
  box-sizing:border-box;min-width:0;max-width:100%;
  border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-radius:var(--hb-ac-edit-radius)!important;background:var(--hb-academic-bg,var(--hb-global-bg))!important;
  color:var(--hb-text)!important;background-clip:padding-box!important;box-shadow:none!important
}
#academic-root.academic .ac-composer .ac-panes{overflow:hidden}
#academic-root.academic .ac-composer .ac-panes>:is(.ac-edit-body,.ac-preview){
  box-sizing:border-box;min-width:0;max-width:100%;background:transparent!important;
  color:var(--hb-text)!important;border:0!important;border-radius:0!important;box-shadow:none!important;
  backdrop-filter:none!important;-webkit-backdrop-filter:none!important
}
/* 不重设 display/grid/尺寸或 hidden，保留插件的编辑、分屏和预览切换。 */
#academic-root.academic .ac-composer .ac-panes>.ac-preview:not([hidden]){border-inline-start:1px solid var(--hb-global-border)!important}
#academic-root.academic .ac-composer :is(.ac-edit-title,.ac-edit-body)::placeholder{color:var(--hb-panel-muted)!important;opacity:1}
#academic-root.academic .ac-composer .ac-edit-body{caret-color:var(--hb-text)!important;resize:vertical}
#academic-root.academic .ac-composer .ac-select{color-scheme:dark}
body.hb170-light #academic-root.academic .ac-composer .ac-select{color-scheme:light}
#academic-root.academic .ac-composer .ac-select option{background:var(--hb-panel-bg);color:var(--hb-text)}
#academic-root.academic .ac-composer :is(.ac-select,.ac-edit-title):focus-visible,
#academic-root.academic .ac-composer .ac-panes:focus-within{outline:2px solid var(--hb-accent)!important;outline-offset:2px}
#academic-root.academic .ac-composer :is(.ac-edit-bar,.ac-edit-foot){background:transparent!important;color:var(--hb-panel-muted)}
#academic-root.academic .ac-composer :is(.ac-format,.ac-segments) button{border-radius:clamp(0px,var(--hb-ac-edit-radius),8px)!important}
@media(max-width:760px){
  #academic-root .ac-list-layout{grid-template-columns:minmax(0,1fr)}
  #academic-root .ac-main-title{flex-basis:100%}
  #academic-root .ac-drawer-trigger{min-block-size:2.25rem}
}
body.hb170-shadow .hb170-card{box-shadow:var(--hb-global-shadow)!important}
body:not(.hb170-shadow) .hb170-card{box-shadow:none!important}
body.hb170-border-off .hb170-card{border-color:transparent!important}
/* Hydro 的大量字号使用 rem，仅修改 body 无法影响这些元素。以原有根字号为基准缩放。 */
html.hb170-font-scale{font-size:calc(var(--hb-base-font-size,13px) * var(--hb-font-scale,1))!important}
.main .section__table-container.hb170-card table{margin:0!important}
#hb170-trigger,#hb170-panel{--hb-edge:20px;--hb-edge-right:max(var(--hb-edge),env(safe-area-inset-right,0px));--hb-edge-bottom:max(var(--hb-edge),env(safe-area-inset-bottom,0px));--hb-trigger-size:48px;position:fixed!important;right:var(--hb-edge-right)!important;box-sizing:border-box}
#hb170-trigger{position:fixed!important;bottom:var(--hb-edge-bottom)!important;z-index:2147483000!important;display:grid;place-items:center;width:var(--hb-trigger-size);height:var(--hb-trigger-size);min-width:0;padding:0!important;border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;border-radius:50%!important;background:var(--hb-trigger-bg,var(--hb-global-bg))!important;background-clip:padding-box!important;color:var(--hb-trigger-ink,var(--hb-text,#f0f0f5))!important;font:22px/1 system-ui,sans-serif;cursor:pointer;box-shadow:var(--hb-global-shadow)!important;backdrop-filter:blur(var(--hb-global-blur));-webkit-backdrop-filter:blur(var(--hb-global-blur));touch-action:manipulation}
body button.omnibar-toggle[data-global-hotkey="ctrl+k:click"]{box-sizing:border-box;width:48px!important;height:48px!important;min-width:0;padding:0!important;border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;border-radius:50%!important;background:var(--hb-trigger-bg,var(--hb-global-bg))!important;background-clip:padding-box!important;color:var(--hb-trigger-ink,var(--hb-text,#f0f0f5))!important;box-shadow:var(--hb-global-shadow)!important;backdrop-filter:blur(var(--hb-global-blur));-webkit-backdrop-filter:blur(var(--hb-global-blur));touch-action:manipulation}
body button.omnibar-toggle[data-global-hotkey="ctrl+k:click"]:focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:2px!important}
#hb170-trigger.hb170-update-available::after{content:""!important;position:absolute!important;top:3px!important;right:3px!important;width:11px!important;height:11px!important;border-radius:50%!important;background:#ff5252!important;box-shadow:0 0 0 2px #fff3!important;animation:hb170-pulse 1.8s ease-in-out infinite!important}
@keyframes hb170-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.18);opacity:.78}}
#hb170-trigger:focus-visible,#hb170-panel :is(button,input,select,textarea):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:2px!important}
#hb170-panel{--hb-panel-bottom:calc(var(--hb-edge-bottom) + var(--hb-trigger-size) + 12px);bottom:var(--hb-panel-bottom)!important;z-index:2147483001!important;width:min(440px,calc(100vw - var(--hb-edge-right) - max(var(--hb-edge),env(safe-area-inset-left,0px))));max-height:min(86vh,calc(100vh - var(--hb-panel-bottom) - 12px));max-height:min(86dvh,calc(100dvh - var(--hb-panel-bottom) - max(12px,env(safe-area-inset-top,0px))));display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--hb-panel-line,#ffffff24);border-radius:20px!important;background:var(--hb-panel-bg,#1e2130f7)!important;color:var(--hb-text,#f0f0f5)!important;box-shadow:0 18px 60px #0008;backdrop-filter:blur(28px);-webkit-backdrop-filter:blur(28px);font:13px/1.45 system-ui,sans-serif}
#hb170-panel[hidden]{display:none!important}#hb170-panel *{box-sizing:border-box}
#hb170-head{padding:16px 18px 12px;border-bottom:1px solid var(--hb-panel-line,#ffffff24)}#hb170-head strong{font-size:18px}#hb170-head small{display:block;color:var(--hb-panel-muted,#9ba1b3);margin-top:3px}
#hb170-tabs{display:flex;flex-wrap:wrap;gap:5px;padding:10px 12px;flex-shrink:0}#hb170-tabs button{white-space:nowrap;border:0;border-radius:9px!important;padding:8px 11px;background:var(--hb-panel-fill,#ffffff12);color:inherit;cursor:pointer}#hb170-tabs button.active{background:var(--hb-accent);color:var(--hb-panel-control-text,#fff)}
#hb170-content{padding:0 17px 18px;overflow:auto;min-height:0;flex:1}#hb170-content [data-page][hidden]{display:none!important}#hb170-content h3{font-size:13px;margin:17px 0 10px;padding-bottom:8px;border-bottom:1px solid #ffffff20}#hb170-content .item{margin:12px 0}#hb170-content .label{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;font-weight:650}
#hb170-content input[type=range]{width:100%;accent-color:var(--hb-accent)}#hb170-content input[type=color]{width:44px;height:30px;border:0;background:transparent}#hb170-content input[type=text],#hb170-content input[type=number],#hb170-content select,#hb170-content textarea{width:100%;padding:9px;border:1px solid var(--hb-panel-line,#ffffff24);border-radius:8px!important;background:var(--hb-panel-fill,#ffffff12);color:inherit}#hb170-content select option{background:var(--hb-panel-bg,#252938);color:var(--hb-text,#f0f0f5)}#hb170-content input[type=checkbox]{accent-color:var(--hb-accent)}#hb170-content .check{display:flex;align-items:center;gap:8px;margin:9px 0;cursor:pointer}#hb170-content .hint{font-size:11px;color:var(--hb-panel-muted,#9ba1b3);line-height:1.55;margin-top:5px}#hb170-content .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#hb170-content button.action{width:100%;padding:10px;border:0;border-radius:9px!important;background:var(--hb-accent);color:var(--hb-panel-control-text,#fff);font-weight:700;cursor:pointer}#hb170-content button.secondary{background:var(--hb-panel-fill,#ffffff18);color:inherit}#hb170-content button:disabled,#hb170-content input:disabled{opacity:.42;cursor:not-allowed}#hb170-content .preset{padding:11px;border:1px solid var(--hb-panel-line,#ffffff24);border-radius:10px!important;background:var(--hb-panel-fill,#ffffff12);color:inherit;text-align:left;cursor:pointer;overflow-wrap:anywhere}#hb170-content .preset.active{border-color:var(--hb-accent);box-shadow:inset 0 0 0 1px var(--hb-accent)}#hb170-content .status{padding:9px;border-radius:8px;background:var(--hb-panel-fill,#ffffff12);font-size:11px;overflow-wrap:anywhere;white-space:pre-wrap}
#hb170-foot{padding:10px 16px;border-top:1px solid var(--hb-panel-line,#ffffff24);display:flex;flex-shrink:0;gap:8px;justify-content:space-between;align-items:center}#hb170-foot button{border:0;border-radius:8px!important;padding:8px 14px;background:var(--hb-accent);color:var(--hb-panel-control-text,#fff);cursor:pointer}
#hb170-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;padding:10px 16px;border-radius:10px;background:#202536;color:#fff;box-shadow:0 6px 24px #0006;font:13px system-ui;opacity:0;pointer-events:none;transition:opacity .2s}#hb170-toast.show{opacity:1}
.main .hb170-card>.section__header:has(>.contest-problems){display:flex!important;align-items:flex-start;flex-wrap:wrap;gap:.5rem .85rem}
.main .hb170-card>.section__header:has(>.contest-problems)>.section__title{flex:1 1 15rem;min-width:0;overflow-wrap:anywhere}
.main .hb170-card>.section__header>.contest-problems{position:static!important;display:flex!important;flex-wrap:wrap;gap:.35rem;width:max-content!important;max-width:min(100%,19rem);padding:0!important;--hb-problem-pass:#79dfa2;--hb-problem-fail:#ff9f9f;--hb-problem-pending:#90d9f1}
body.hb170-light .main .hb170-card>.section__header>.contest-problems{--hb-problem-pass:#076c3f;--hb-problem-fail:#9e293b;--hb-problem-pending:#125979}
.main .hb170-card .contest-problems>a[href]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;position:relative;isolation:isolate;width:auto;min-width:2rem;height:2rem;padding:0 .38rem;text-decoration:none!important;font-weight:650;line-height:1;border:1px solid var(--hb-panel-line);border-radius:clamp(0px,calc(var(--hb170-radius,var(--hb-global-radius)) * .6),11px)!important;background:var(--hb-panel-fill);color:var(--hb-text)}
.main .hb170-card .contest-problems>a[href]:is(:hover,:focus-visible){border-color:var(--hb-accent);background:color-mix(in srgb,var(--hb-accent) 18%,transparent)}
.main .hb170-card .contest-problems>a[href]:is(.active,[aria-current="page"]){background:var(--hb-accent);border-color:var(--hb-accent);color:var(--hb-panel-control-text,#fff)}
.main .hb170-card .contest-problems>a[href]:focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:2px}
.main .hb170-card .contest-problems>a[href]::after{content:none}
.main .hb170-card .contest-problems>a[href].pass{--hb-problem-status:var(--hb-problem-pass)}
.main .hb170-card .contest-problems>a[href].fail{--hb-problem-status:var(--hb-problem-fail)}
.main .hb170-card .contest-problems>a[href].pending{--hb-problem-status:var(--hb-problem-pending)}
.main .hb170-card .contest-problems>a[href]:is(.pass,.fail,.pending):not(.active){color:var(--hb-problem-status);border-color:color-mix(in srgb,var(--hb-problem-status) 48%,transparent)}
.main .hb170-card .contest-problems>a[href]:is(.pass,.fail,.pending)::before{content:"";position:absolute;inset:auto .12rem .12rem auto;width:.3rem;height:.3rem;border:0;border-radius:50%;background:var(--hb-problem-status);opacity:1}
.main .hb170-card .contest-problems>a[href]>.id{display:inline!important}
.main .hb170-card .contest-problems>a[href]:has(>.id)>.icon{display:none!important}
@media(max-width:600px){.main .hb170-card>.section__header>.contest-problems{width:100%!important;max-width:100%}.main .hb170-card .contest-problems>a[href]{min-width:2.25rem;height:2.25rem}}
.hb170-inspector-highlight{outline:3px solid #ffca58!important;outline-offset:2px!important}
/* 私信由站点独立渲染；复用它的颜色变量，保留联系人与会话的原生布局。 */
html[data-page="home_messages_final"] :is(.mf-page,.mf-dialog){
  --mf-paper:var(--hb-panel-bg);--mf-left:var(--hb-panel-fill);--mf-ink:var(--hb-text);--mf-muted:var(--hb-panel-muted);
  --mf-line:var(--hb-panel-line);--mf-border:var(--hb-panel-line);--mf-peer:color-mix(in srgb,var(--hb-text) 8%,transparent);
  --mf-self:color-mix(in srgb,var(--hb-accent) 22%,transparent);--mf-selected:color-mix(in srgb,var(--hb-accent) 24%,transparent);
  --mf-mark:var(--hb-accent);--mf-code:var(--hb-panel-fill);--mf-link:color-mix(in srgb,var(--hb-accent) 44%,var(--hb-text));
  --mf-gutter:clamp(10px,var(--hb-global-padding),28px);--hb-mf-control-radius:clamp(0px,var(--hb-global-radius),10px);
  color-scheme:dark;
}
html[data-page="home_messages_final"] body.hb170-light :is(.mf-page,.mf-dialog){color-scheme:light}
html[data-page="home_messages_final"] .mf-workspace{border:var(--hb170-border-width) solid var(--hb-global-border)!important;border-radius:var(--hb-global-radius)!important;background:var(--hb-global-bg)!important;box-shadow:var(--hb-global-shadow)!important;backdrop-filter:blur(var(--hb-global-blur));color:var(--mf-ink)}
html[data-page="home_messages_final"] .mf-workspace .mf-search input,html[data-page="home_messages_final"] .mf-dialog input{border-radius:var(--hb-mf-control-radius)!important;background:var(--hb-panel-fill)!important}
html[data-page="home_messages_final"] .mf-workspace .mf-contact{box-sizing:border-box;width:calc(100% - 12px);margin:3px 6px;padding-inline:clamp(10px,var(--hb-global-padding),18px);border:1px solid transparent;border-radius:var(--hb-mf-control-radius)}
html[data-page="home_messages_final"] .mf-workspace .mf-contact[aria-current="true"]{border-color:color-mix(in srgb,var(--hb-accent) 48%,transparent);background:var(--mf-selected)}
html[data-page="home_messages_final"] .mf-workspace .mf-contact:hover:not([aria-current="true"]){background:var(--mf-peer)}
html[data-page="home_messages_final"] .mf-workspace :is(.mf-icon,.mf-tools button,.mf-latest,.mf-notification-menu),html[data-page="home_messages_final"] .mf-dialog{border-radius:var(--hb-mf-control-radius)!important}
html[data-page="home_messages_final"] .mf-workspace :is(button,a,input):focus-visible,html[data-page="home_messages_final"] .mf-dialog :is(button,input):focus-visible{outline-color:var(--hb-accent)}
html[data-page="home_messages_final"] .mf-bubble{border-radius:clamp(0px,var(--hb-global-radius),14px);border-color:var(--mf-line)}
html[data-page="home_messages_final"] .mf-bubble pre,html[data-page="home_messages_final"] .mf-preview pre{border-radius:var(--hb-mf-control-radius);max-inline-size:100%;background-color:var(--hb170-code-bg)!important;color:var(--hb170-code-ink)!important}
html[data-page="home_messages_final"] .mf-composer{min-width:0;background:var(--hb-panel-fill);padding-inline:var(--mf-gutter)}
html[data-page="home_messages_final"] .mf-composer:focus-within{box-shadow:inset 0 2px 0 color-mix(in srgb,var(--hb-accent) 45%,transparent)}
html[data-page="home_messages_final"] .mf-workspace .mf-send{border-radius:var(--hb-mf-control-radius);border-color:var(--mf-line)}
html[data-page="home_messages_final"] .mf-workspace .mf-send:not(:disabled){background:var(--hb-accent);color:var(--hb-panel-control-text);border-color:var(--hb-accent)}
html[data-page="home_messages_final"] .mf-workspace .mf-send:hover:not(:disabled){filter:brightness(1.09);background:var(--hb-accent);border-color:var(--hb-accent)}
html[data-page="home_messages_final"] .mf-dialog{box-shadow:var(--hb-global-shadow)!important}
@media(max-width:760px){html[data-page="home_messages_final"] .mf-workspace .mf-contact{min-width:0}html[data-page="home_messages_final"] .mf-composer .mf-tools{height:auto;min-height:28px;flex-wrap:wrap;gap:2px 8px}}
@media(max-width:520px){#hb170-panel,#hb170-trigger{--hb-edge:12px;--hb-trigger-size:44px}}
@media(max-height:420px){#hb170-head{padding:10px 14px 6px}#hb170-head small{display:none}#hb170-tabs{padding-block:5px}#hb170-tabs button{padding:5px 8px}#hb170-foot{padding:5px 12px}}
/* v1.7.8: 标题和标签在左侧，题号在独立的右侧区域。 */
body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags){
  position:relative!important;
  min-height:calc(var(--hb-problem-nav-height,0px) + 2 * var(--hb-global-padding))!important;
}
body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags)>.section__header,
body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags)>.section__body:has(>.problem__tags){
  box-sizing:border-box!important;
  width:calc(100% - min(19rem,45%) - .85rem)!important;
  max-width:100%!important;
  min-width:0!important;
}
body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags)>.section__header{position:static!important;display:block!important}
body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__body>.problem__tags)>.section__header>.contest-problems{
  position:absolute!important;inset:var(--hb-global-padding) var(--hb-global-padding) auto auto!important;
  width:min(19rem,45%)!important;max-width:45%!important;justify-content:flex-end;
}
@media(max-width:600px){
  body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags){min-height:0!important;padding-bottom:calc(var(--hb-problem-nav-height,0px) + var(--hb-global-padding))!important}
  body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags)>.section__header,
  body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__header>.contest-problems):has(>.section__body>.problem__tags)>.section__body:has(>.problem__tags){width:100%!important}
  body:not(.hb170-scratchpad-active) .main .section.hb170-card:has(>.section__body>.problem__tags)>.section__header>.contest-problems{position:absolute!important;inset:auto var(--hb-global-padding) var(--hb-global-padding) var(--hb-global-padding)!important;width:auto!important;max-width:none!important;justify-content:flex-start;margin:0!important}
}
/* 题号不允许 flex-shrink 挤成细线；覆盖 Hydro 固定高度/溢出隐藏，超量自然换行。 */
.main .hb170-card>.section__header>.contest-problems{
  display:flex!important;flex-wrap:wrap!important;height:auto!important;max-height:none!important;min-height:2rem;
  overflow:visible!important;white-space:normal!important;align-content:flex-start;row-gap:.35rem!important
}
.main .hb170-card .contest-problems>a[href]{
  flex:0 0 auto!important;float:none!important;width:auto!important;min-width:2rem!important;
  max-width:none!important;margin:0!important;white-space:nowrap!important
}
/* v1.14：下拉菜单须抬高整个玻璃卡片的 stacking context，而不仅是列表自身。 */
.main .section:has(.autocomplete-list):focus-within{position:relative;z-index:30!important;overflow:visible!important}
.main .section:has(.autocomplete-list) :is(.section__body,.row,.columns){overflow:visible!important}
.autocomplete-list{z-index:1000!important;background:var(--hb-panel-bg)!important;color:var(--hb-text)!important;border:1px solid var(--hb-panel-line);border-radius:10px!important}
.autocomplete-list li:is([aria-selected=true],[data-focus=true]){background:color-mix(in srgb,var(--hb-accent) 24%,var(--hb-panel-bg))!important}
/* 评测筛选：autocomplete-wrapper 内的真实 input 没有 textbox class。 */
body:not(.hb170-scratchpad-active) .main #record-filter-form :is(.autocomplete-container,.autocomplete-wrapper){
  background:transparent!important;border:0!important;box-shadow:none!important;border-radius:var(--hb-global-radius)!important;
  /* 输入框高度变化不应让包装层生成滚动条；候选列表仍使用自己的滚动容器。 */
  overflow:visible!important;max-height:none!important
}
body:not(.hb170-scratchpad-active) .main #record-filter-form :is(.autocomplete-wrapper>input,input.textbox,select){
  box-sizing:border-box;max-width:100%;min-width:0;min-height:2.25rem;
  border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-radius:clamp(0px,calc(var(--hb-global-radius) - 6px),12px)!important;
  background:var(--hb-global-bg)!important;color:var(--hb-text)!important;
  box-shadow:none!important;padding:.4rem .65rem!important;color-scheme:dark
}
body.hb170-light:not(.hb170-scratchpad-active) .main #record-filter-form :is(.autocomplete-wrapper>input,input.textbox,select){color-scheme:light}
body .main #record-filter-form select option{background:var(--hb-panel-bg);color:var(--hb-text)}
body .main #record-filter-form input::placeholder{color:var(--hb-panel-muted);opacity:1}
body .main #record-filter-form :is(input,select):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:1px!important}
body .main #record-filter-form .record-filter-actions :is(button,a){white-space:nowrap!important;overflow-wrap:normal!important}
/* Tether portal：只给 drop-content 一层玻璃，不更改外层定位/transform/z-index。 */
body .drop.nav__dropdown:has(#menu-nav-user){background:transparent!important;border:0!important;box-shadow:none!important}
body .drop.nav__dropdown>.drop-content:has(>#menu-nav-user){
  background:var(--hb-global-bg)!important;color:var(--hb-text)!important;
  border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-radius:var(--hb-global-radius)!important;box-shadow:var(--hb-global-shadow)!important;
  /* 个人菜单固定 2pt（约 2.67 CSS px），不跟随全局模糊。 */
  backdrop-filter:blur(2pt)!important;-webkit-backdrop-filter:blur(2pt)!important;
  overflow:hidden
}
body .drop.nav__dropdown>.drop-content:has(>#menu-nav-user)::before,
body .drop.nav__dropdown>.drop-content:has(>#menu-nav-user)::after{content:none!important}
body .drop.nav__dropdown .drop-content>#menu-nav-user{
  box-sizing:border-box;background:transparent!important;border:0!important;box-shadow:none!important;
  border-radius:inherit!important;padding:.4rem!important;margin:0!important;
  max-height:calc(100dvh - 5rem);overflow-y:auto
}
body .drop.nav__dropdown #menu-nav-user>.menu__item{background:transparent!important}
body .drop.nav__dropdown #menu-nav-user .menu__link{
  background:transparent!important;color:var(--hb-text)!important;border:0!important;box-shadow:none!important;
  border-radius:clamp(0px,calc(var(--hb-global-radius) - 6px),12px)!important
}
body .drop.nav__dropdown #menu-nav-user .menu__link:is(:hover,:focus-visible){background:var(--hb-panel-fill)!important}
body .drop.nav__dropdown #menu-nav-user .menu__link:focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:-2px!important}
body .drop.nav__dropdown #menu-nav-user .menu__seperator{background:transparent!important;border-color:var(--hb-global-border)!important}
/* 引用块不是 pre：单独处理，不改 KaTeX 或关键字的内部颜色。 */
.main .typo blockquote{
  background:var(--hb170-bg,var(--hb-global-bg))!important;color:inherit!important;
  border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-inline-start:3px solid var(--hb-accent)!important;border-radius:var(--hb170-radius,var(--hb-global-radius))!important;
  backdrop-filter:blur(var(--hb-global-blur));-webkit-backdrop-filter:blur(var(--hb-global-blur))
}
/* 工具栏保持一行；空间不足时横向滚动，而不是压缩按钮或竖排文字。 */
body:not(.hb170-scratchpad-active) .main .section__tools{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start}
body:not(.hb170-scratchpad-active) .main .section__tools>form,
body:not(.hb170-scratchpad-active) .main .section__tools .filter-form{flex-wrap:nowrap!important;flex:0 0 auto}
body:not(.hb170-scratchpad-active) .main .section__tools>span:has(>select){flex:0 0 auto;white-space:nowrap}
body:not(.hb170-scratchpad-active) .main .section__tools :is(input.textbox,select,.select){flex:0 0 auto!important;width:auto;min-width:5rem}
body:not(.hb170-scratchpad-active) .main .section__tools input[name=q]{width:11rem}
body:not(.hb170-scratchpad-active) .main :is(.section__tools button,form[name="filter-form"] button){white-space:nowrap!important;overflow-wrap:normal!important;word-break:keep-all}
/* Monaco 的根节点、minimap 与输入控件也必须着色，不能只涂 margin。 */
body.hb170-scratchpad-active :is(.ScratchpadMonacoEditor,.monaco-editor,.monaco-editor .overflow-guard,.monaco-editor .minimap,.monaco-editor .minimap-decorations-layer,.CodeMirror-scroll){background-color:var(--hb170-sp-bg)!important;color:var(--hb170-sp-ink)!important}
body.hb170-scratchpad-active :is(input,textarea,.inputarea){background-color:var(--hb170-sp-bg)!important;color:var(--hb170-sp-ink)!important;caret-color:var(--hb170-sp-ink)!important;border-color:var(--hb170-sp-line)!important;color-scheme:dark}
body.hb170-scratchpad-active.hb170-light :is(input,textarea){color-scheme:light}
body.hb170-scratchpad-active:not(.hb170-light) .monaco-editor .mtk1{color:var(--hb170-sp-ink)!important}
body.hb170-scratchpad-active .monaco-editor .cursor{color:var(--hb170-sp-ink)!important;border-color:var(--hb170-sp-ink)!important}
/* IDE 只在最外层叠一层卡片底色；编辑器内部透明，避免多层底色累加遮住壁纸。 */
body.hb170-scratchpad-active .scratchpad-container{
  background:var(--hb-global-bg)!important;
  backdrop-filter:blur(var(--hb-global-blur))!important;-webkit-backdrop-filter:blur(var(--hb-global-blur))!important
}
body.hb170-scratchpad-active #scratchpad{
  background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important
}
body.hb170-scratchpad-active .scratchpad-container :is(.ScratchpadMonacoEditor,.monaco-editor,.overflow-guard,.monaco-editor-background,.margin,.monaco-scrollable-element,.minimap,.minimap-decorations-layer,.CodeMirror,.CodeMirror-scroll,.CodeMirror-gutters,.cm-editor,.cm-scroller,.cm-gutters,.cm-s-vjcm,.scratchpad__data-input,.section,.section__table-container,.data-table,.scratchpad__records__table){
  background:transparent!important
}
/* Monaco 的隐藏输入层不能盖住渲染出的代码；自测输入也直接透出外层玻璃。 */
body.hb170-scratchpad-active .scratchpad-container :is(input,textarea,.inputarea){background:transparent!important}
/* Monaco Quick Input（主题选择/命令面板）可能挂在 body 的独立节点上。
   使用近乎不透明的面板底色保证可读性，不继承代码区的透明背景或主题白底。 */
body.hb170-scratchpad-active .quick-input-widget{
  background:var(--hb-panel-bg)!important;color:var(--hb-text)!important;
  border:1px solid var(--hb-panel-line)!important;border-radius:10px!important;
  box-shadow:0 12px 36px #0006!important;color-scheme:dark
}
body.hb170-scratchpad-active.hb170-light .quick-input-widget{color-scheme:light}
body.hb170-scratchpad-active .quick-input-widget :is(.quick-input-title,.quick-input-header,.quick-input-list,.monaco-list,.monaco-list-rows,.monaco-scrollable-element,.quick-input-message){
  background:transparent!important;color:var(--hb-text)!important
}
body.hb170-scratchpad-active .quick-input-widget .monaco-inputbox{
  background:var(--hb-panel-fill)!important;color:var(--hb-text)!important;border:1px solid var(--hb-panel-line)!important
}
body.hb170-scratchpad-active .quick-input-widget .monaco-inputbox input{
  background:transparent!important;color:var(--hb-text)!important;caret-color:var(--hb-text)!important
}
body.hb170-scratchpad-active .quick-input-widget .monaco-inputbox input::placeholder{color:var(--hb-panel-muted)!important;opacity:1}
body.hb170-scratchpad-active .quick-input-widget .monaco-inputbox:focus-within{outline:1px solid var(--hb-accent)!important}
body.hb170-scratchpad-active .quick-input-widget .monaco-list-row{
  background:transparent!important;color:var(--hb-text)!important
}
body.hb170-scratchpad-active .quick-input-widget .monaco-list-row:is(:hover,.focused,.selected,[aria-selected=true]){
  background:color-mix(in srgb,var(--hb-accent) 24%,var(--hb-panel-bg))!important;color:var(--hb-text)!important
}
body.hb170-scratchpad-active .quick-input-widget :is(.monaco-icon-label,.monaco-highlighted-label,.label-name,.quick-input-titlebar){color:inherit!important}
body.hb170-scratchpad-active .quick-input-widget :is(.label-description,.quick-input-description,.quick-input-list-separator){color:var(--hb-panel-muted)!important}
body.hb170-scratchpad-active .quick-input-widget .monaco-highlighted-label .highlight{color:var(--hb-accent)!important}
/* 透明编辑器会透出遗留的 loader。只在同一个 Monaco 已出现输入节点或已绘制行后隐藏其占位层；保留真正初始化中的提示。 */
body.hb170-scratchpad-active .ScratchpadMonacoEditor:has(>.monaco-editor .view-lines):has(>.monaco-editor :is(.inputarea,.native-edit-context))>.loader-container,
body.hb170-scratchpad-active .ScratchpadMonacoEditor:has(>.monaco-editor .view-lines>.view-line)>.loader-container{display:none!important}
/* 自测输出是 contenteditable pre，不是 textarea，也不是题面代码块。 */
body.hb170-scratchpad-active .scratchpad-container .scratchpad__data-input{
  box-sizing:border-box!important;min-height:0;min-width:0;color:var(--hb170-sp-ink)!important
}
body.hb170-scratchpad-active .scratchpad-container .scratchpad__data-input>pre[contenteditable]{
  box-sizing:border-box!important;display:block!important;margin:0!important;padding:.5rem!important;
  width:100%!important;min-height:100%;max-width:100%;height:auto!important;
  background:transparent!important;color:var(--hb170-sp-ink)!important;caret-color:var(--hb170-sp-ink)!important;
  border:0!important;box-shadow:none!important;border-radius:0!important;
  white-space:pre-wrap!important;overflow-wrap:anywhere;line-height:1.5
}
/* 不再用 data-URL SVG 滤镜：部分 Chromium 无法解析外部滤镜引用。 */
body.hb170-scratchpad-active .monaco-editor .minimap>canvas{mix-blend-mode:normal!important;filter:none!important}
body.hb170-scratchpad-active .monaco-editor .minimap>canvas.hb170-minimap-source{opacity:0!important}
body.hb170-scratchpad-active .monaco-editor .minimap>canvas.hb170-minimap-clear{pointer-events:none!important;background:transparent!important;z-index:0}
body.hb170-scratchpad-active .monaco-editor .minimap :is(.minimap-shadow-visible,.minimap-shadow-hidden){box-shadow:none!important;background:transparent!important}
/* 只裁切滚动层的顶部，不动滚动偏移、行高、模型或输入层。固定行仍透出壁纸。 */
body.hb170-scratchpad-active .monaco-editor .overflow-guard>.margin,
body.hb170-scratchpad-active .monaco-editor .overflow-guard>.editor-scrollable{
  clip-path:inset(var(--hb170-sticky-cut,0px) var(--hb170-minimap-cut,0px) 0 0)
}
body.hb170-scratchpad-active .monaco-editor .overflow-guard>.margin{
  clip-path:inset(calc(var(--hb170-sticky-cut,0px) - var(--hb170-margin-top,0px)) 0 0 0)
}
body.hb170-scratchpad-active .monaco-editor .sticky-widget{
  --vscode-editorStickyScroll-background:transparent;
  --vscode-editorStickyScrollHover-background:var(--hb-panel-fill);
  background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
  left:0!important;right:auto!important;margin-left:0!important;transform:none!important;
  z-index:20!important;isolation:isolate;overflow:hidden;
  border-bottom:1px solid var(--hb-panel-line)!important
}
body.hb170-scratchpad-active .monaco-editor .sticky-widget :is(.sticky-widget-line-numbers,.sticky-widget-lines-scrollable,.sticky-widget-lines,.sticky-line-content,.sticky-line-number){background:transparent!important}
/* 题解/讨论 Markdown 编辑器仅外壳绘制一层玻璃，左右两栏及预览不重复着色。 */
body:not(.hb170-scratchpad-active) .main :is(.md-editor,.markdown-editor){background:var(--hb-global-bg)!important}
body:not(.hb170-scratchpad-active) .main :is(.md-editor,.markdown-editor) :is(.md-editor-wrapper,.md-editor-content,.md-editor-inner,.md-editor-input-wrapper,.md-editor-preview-wrapper,.md-editor-preview,.cm-editor,.cm-scroller,.cm-gutters,.CodeMirror,.CodeMirror-scroll,.CodeMirror-gutters,.monaco-editor,.monaco-editor-background,.margin,.overflow-guard,.editor-scrollable){
  background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important
}
body:not(.hb170-scratchpad-active) .main :is(.md-editor,.markdown-editor) :is(.cm-editor,.CodeMirror,.monaco-editor,.md-editor-preview-wrapper){border:0!important;border-radius:0!important}
/* 去掉工具条两层外壳的黑底/边框；只由真正可点击的按钮绘制一层外观。 */
body .main .code-toolbar>.toolbar,
body .main .code-toolbar>.toolbar>.toolbar-item{
  background:transparent!important;border:0!important;box-shadow:none!important;
  padding:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important
}
body .main .code-toolbar>.toolbar::before,body .main .code-toolbar>.toolbar::after,
body .main .code-toolbar>.toolbar>.toolbar-item::before,body .main .code-toolbar>.toolbar>.toolbar-item::after{content:none!important}
/* Prism 的 Copy/填充按钮并不是 .button；不替换节点，保留原复制事件。 */
.main .code-toolbar>.toolbar>.toolbar-item>:is(a,button,span){
  display:inline-block;box-sizing:border-box;padding:.2rem .55rem!important;
  border-radius:clamp(0px,calc(var(--hb-global-radius) * .5),10px)!important;
  background:var(--hb-panel-bg)!important;color:var(--hb-text)!important;
  border:1px solid var(--hb-panel-line)!important;box-shadow:none!important;line-height:1.35
}
.main .code-toolbar>.toolbar>.toolbar-item>:is(a,button):focus-visible{outline:2px solid var(--hb-accent);outline-offset:2px}
/* 站点原生学术折叠框：只调整外观，保留原生 details 行为。 */
.typo details.ac-fold{border-radius:var(--hb-global-radius,16px)!important;background:var(--hb-global-bg,rgba(29,32,45,.2))!important;overflow:hidden!important;border:1px solid var(--hb-global-border,rgba(255,255,255,.12))!important}
.typo details.ac-fold>summary{background:transparent!important;border-radius:inherit}
.typo details.ac-fold>.ac-fold-body{background:transparent!important}
/* 共享练习与生成器采用同一套玻璃外观；只影响脚本新增的控件。 */
#hb170-homework-controls,#hb170-bank-draft{display:flex;align-items:center;gap:.65rem;flex-wrap:wrap;padding:.85rem 1rem}
#hb170-homework-controls small{flex-basis:100%;color:var(--hb-panel-muted);line-height:1.5}
#hb170-homework-controls label{display:flex;align-items:center;gap:.5rem}
#hb170-homework-controls :is(button,select),#hb170-homework-draft :is(input,textarea,button),#hb170-homework-controls a.button,#hb170-bank-draft a.button,.hb170-add-problem,#hb170-homework-custom button{
  box-sizing:border-box;max-width:100%;border:1px solid var(--hb-global-border)!important;border-radius:clamp(4px,var(--hb-global-radius,16px),12px)!important;background:var(--hb-global-bg,rgba(29,32,45,.2))!important;color:var(--hb-text,#f0f0f5)!important;box-shadow:none!important
}
#hb170-homework-draft :is(input,textarea){width:100%;padding:.65rem .8rem;line-height:1.5}
/* Hydro 按钮可能带固定行高或高度；仅在脚本新增的按钮上统一双轴居中。 */
#hb170-homework-draft button,#hb170-homework-controls a.button,#hb170-bank-draft a.button,.hb170-add-problem,#hb170-homework-custom button,#hb170-release-notes button{
  display:inline-flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
  box-sizing:border-box;height:auto!important;min-height:2.75rem;line-height:1.4!important;vertical-align:middle;
  padding:.5rem .85rem;cursor:pointer
}
#hb170-homework-draft :is(button,input,textarea):focus-visible,#hb170-homework-controls :is(a,select):focus-visible,.hb170-add-problem:focus-visible{outline:2px solid var(--hb-accent);outline-offset:2px}
#hb170-homework-draft{box-sizing:border-box;margin:.25rem 1rem 1rem;padding:1rem;border:1px solid var(--hb-global-border);border-radius:var(--hb-global-radius,16px);background:var(--hb-global-bg,rgba(29,32,45,.2));-webkit-backdrop-filter:blur(var(--hb-global-blur,0px));backdrop-filter:blur(var(--hb-global-blur,0px));color:var(--hb-text);overflow-wrap:anywhere}
/* 生成器在原作业卡片内部：继承外层毛玻璃，避免同一区域重复模糊和动画壁纸多次合成。 */
body .main .hb170-card #hb170-homework-draft{-webkit-backdrop-filter:none;backdrop-filter:none}
#hb170-homework-draft .hb170-homework-guide{margin:.75rem 0;padding:.75rem;border:1px solid var(--hb-global-border);border-radius:var(--hb-global-radius,16px);background:var(--hb-panel-fill,rgba(255,255,255,.06))}
#hb170-homework-draft .hb170-homework-guide summary{cursor:pointer;font-weight:650}
#hb170-homework-draft .hb170-homework-guide p{margin:.55rem 0;line-height:1.6}
#hb170-homework-draft>summary{cursor:pointer;font-weight:700;font-size:1.05em;line-height:1.5}
#hb170-homework-draft>p{color:var(--hb-panel-muted);line-height:1.6;margin:.75rem 0}
#hb170-homework-draft label{display:block;margin:.8rem 0;color:var(--hb-text);font-weight:600}
#hb170-homework-draft label :is(input,textarea){display:block;margin-top:.35rem;font-weight:400}
#hb170-homework-draft textarea{min-height:5em;resize:vertical}
#hb170-homework-draft .hb170-manual-add{display:flex;align-items:end;gap:.6rem;flex-wrap:wrap}
#hb170-homework-draft .hb170-manual-add label{flex:1 1 12rem;margin:.2rem 0}
#hb170-homework-draft .hb170-manual-add button{min-height:2.75rem}
#hb170-homework-draft ol{display:grid;gap:.5rem;padding:0;list-style:none;counter-reset:hb-draft}
#hb170-homework-draft ol li{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.55rem .7rem;border:1px solid var(--hb-global-border);border-radius:clamp(4px,var(--hb-global-radius,16px),12px);background:var(--hb-panel-fill,rgba(255,255,255,.06));counter-increment:hb-draft}
#hb170-homework-draft ol li::before{content:counter(hb-draft) ".";color:var(--hb-panel-muted)}
#hb170-homework-draft ol li button{margin-inline-start:auto}
#hb170-homework-draft>.hb170-draft-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:.8rem 0}
#hb170-homework-draft>.hb170-draft-actions .hb170-generate{background:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important;border-color:transparent!important}
#hb170-homework-draft textarea[hidden],#hb170-homework-draft button[hidden],#hb170-homework-custom[hidden],.hb170-homework-hidden{display:none!important}
.hb170-add-problem{margin-inline-start:.5em;white-space:nowrap}
html[data-page="problem_main"] body:not(.edit-mode) .hb170-add-problem{display:none!important}
.hb170-add-problem[aria-pressed="true"]{border-color:var(--hb-accent)!important}
#hb170-homework-custom{padding:0}
#hb170-homework-custom .homework__item{list-style:none}
#hb170-homework-custom .homework__title button{display:inline!important;min-height:0!important;height:auto!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:inherit!important;font:inherit;text-align:start!important;cursor:pointer}
#hb170-homework-custom .homework__title button:hover{text-decoration:underline}
#hb170-homework-custom .homework__title button:focus-visible{outline:2px solid var(--hb-accent);outline-offset:3px}
#hb170-homework-custom .hb170-shared-meta{color:var(--hb-panel-muted)}
#hb170-homework-detail .hb170-shared-homework-detail{display:grid;grid-template-columns:minmax(0,3fr) minmax(200px,1fr);gap:var(--hb-layout-gap,18px);margin:0!important}
#hb170-homework-detail .hb170-shared-homework-detail>.columns{float:none!important;width:auto!important;max-width:none!important;min-width:0;padding:0!important}
#hb170-homework-detail .section{margin-bottom:var(--hb-layout-gap,18px)}
#hb170-homework-detail .hb170-table-wrap{overflow-x:auto}
#hb170-homework-detail table{width:100%;min-width:440px}
#hb170-homework-detail .hb170-shared-empty{padding:1rem}
#hb170-homework-detail .hb170-shared-note,#hb170-homework-detail .hb170-unavailable{color:var(--hb-panel-muted);font-size:.9em;line-height:1.6}
#hb170-homework-detail .hb170-description{white-space:pre-wrap;overflow-wrap:anywhere}
#hb170-homework-detail .menu__link{cursor:pointer}
@media(max-width:700px){#hb170-homework-detail .hb170-shared-homework-detail{grid-template-columns:minmax(0,1fr)}}

/* 小队卡片嵌在原生 section 中：继承卡片参数，不叠加第二层模糊。 */
html[data-page="contest_team"] .main .team-card{
  box-sizing:border-box!important;border:var(--hb170-border-width,1px) solid var(--hb-global-border)!important;
  border-radius:var(--hb170-radius,var(--hb-global-radius,16px))!important;
  background:var(--hb170-bg,var(--hb-global-bg,rgba(29,32,45,.2)))!important;
  color:var(--hb-text,#f0f0f5)!important;box-shadow:none!important;background-clip:padding-box!important
}
html[data-page="contest_team"] .main .team-card :is(.team-card__header,.team-card__title,.team-card__meta,.team-card__section,.team-card__row,.team-card__actions,.team-card__rename){background:transparent!important;border-color:var(--hb-global-border)!important;color:inherit}
html[data-page="contest_team"] .main .team-card :is(h3,.team-card__count,.team-card__label){color:var(--hb-text,#f0f0f5)!important}
html[data-page="contest_team"] .main .team-card .supplementary{color:var(--hb-panel-muted,#b5bacb)!important}
html[data-page="contest_team"] .main .team-card input.textbox{box-sizing:border-box;max-width:100%;background:var(--hb-panel-fill,#ffffff12)!important;color:var(--hb-text,#f0f0f5)!important;border:1px solid var(--hb-global-border)!important;border-radius:clamp(0px,var(--hb170-radius,var(--hb-global-radius,16px)),10px)!important}
html[data-page="contest_team"] .main .team-card button.button:not(.primary){background:var(--hb-panel-fill,#ffffff12)!important;color:var(--hb-text,#f0f0f5)!important;border:1px solid var(--hb-global-border)!important;border-radius:clamp(0px,var(--hb170-radius,var(--hb-global-radius,16px)),10px)!important}
html[data-page="contest_team"] .main .team-card button.button.primary{background:var(--hb-accent)!important;color:var(--hb-panel-control-text,#fff)!important;border-radius:clamp(0px,var(--hb170-radius,var(--hb-global-radius,16px)),10px)!important}
html[data-page="contest_team"] .main .team-card :is(button,input):focus-visible{outline:2px solid var(--hb-accent)!important;outline-offset:2px}
/* 浏览器原生 details/summary：键盘可操作，折叠状态不受重扫影响。 */
.hb170-fold{--hb-fold-accent:#69b7ff;margin:1rem 0;border:1px solid var(--hb-panel-line);border-inline-start:3px solid var(--hb-fold-accent);border-radius:var(--hb-global-radius);background:var(--hb-global-bg);color:var(--hb-text);overflow:hidden}
.hb170-fold[data-kind=success]{--hb-fold-accent:#51c98d}
.hb170-fold[data-kind=warning]{--hb-fold-accent:#e6af40}
.hb170-fold[data-kind=error]{--hb-fold-accent:#f17d86}
.hb170-fold>summary{cursor:pointer;padding:.65rem .9rem;font-weight:650;background:color-mix(in srgb,var(--hb-fold-accent) 12%,transparent)}
.hb170-fold>summary:focus-visible{outline:2px solid var(--hb-fold-accent);outline-offset:-3px}
.hb170-fold>.hb170-fold-body{padding:.75rem 1rem;min-width:0}
.hb170-fold>.hb170-fold-body>:first-child{margin-top:0}
.hb170-fold>.hb170-fold-body>:last-child{margin-bottom:0}
#hb170-release-notes{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:80vh;overflow:auto;padding:24px;border:1px solid var(--hb-panel-line);border-radius:var(--hb-global-radius,16px);background:var(--hb-global-bg,rgba(29,32,45,.8));-webkit-backdrop-filter:blur(var(--hb-global-blur,0px));backdrop-filter:blur(var(--hb-global-blur,0px));color:var(--hb-text,#f0f0f5);box-shadow:0 18px 60px #0008;font:14px/1.7 system-ui,sans-serif}
#hb170-release-notes::backdrop{background:#0007}
#hb170-release-notes h2{font-size:20px;color:inherit;margin:0 0 12px}
#hb170-release-notes li{margin:.5em 0;overflow-wrap:anywhere}
#hb170-release-notes button{border:0;border-radius:8px;background:var(--hb-accent);color:var(--hb-panel-control-text);cursor:pointer}
/* 将 Hydro 原有选中线和学术页面选中线统一成强调色。 */
#menu.nav{--hn-active:var(--hb-accent)!important}
#menu.nav .nav__item.nav--active{border-color:var(--hb-accent)!important}
@media(min-width:601px){
  body:has(#academic-root.academic) #menu.nav .nav__item[aria-current][href="/academic"]{box-shadow:none!important}
  #menu.nav .nav__item:is(.nav--active,[aria-current="page"],[aria-current="location"])::before{
    content:""!important;position:absolute!important;top:auto!important;bottom:0!important;left:17px!important;right:17px!important;width:auto!important;height:2px!important;
    background:var(--hb-accent)!important;box-shadow:none!important;border-radius:1px!important;
  }
}
@media(max-width:600px){#menu.nav .nav__item.nav--active{box-shadow:inset 2px 0 var(--hb-accent)!important}}

`;
    document.head.appendChild(style);
    function toast(message) {
        let el = $('#hb170-toast');
        if (!el) { el = document.createElement('div'); el.id = 'hb170-toast'; document.body.append(el); }
        el.textContent = message; el.classList.add('show');
        clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    const trigger = document.createElement('button');
    trigger.id = 'hb170-trigger'; trigger.type = 'button'; trigger.textContent = '⚙'; trigger.title = 'Hydro 美化设置';
    trigger.setAttribute('aria-label', trigger.title);
    trigger.setAttribute('aria-controls', 'hb170-panel');
    trigger.setAttribute('aria-expanded', 'false');
    const panel = document.createElement('section');
    panel.id = 'hb170-panel'; panel.hidden = true;
    panel.setAttribute('aria-label', 'Hydro 美化设置');
    const range = (key, label, min, max, step = 1) => `<div class="item"><div class="label"><label for="hb-range-${key}">${label}</label><b id="v-${key}" aria-hidden="true"></b></div><input id="hb-range-${key}" data-range="${key}" type="range" min="${min}" max="${max}" step="${step}"></div>`;
    const check = (key, label) => `<label class="check"><input data-check="${key}" type="checkbox">${label}</label>`;
    const color = (key, label) => `<div class="item"><div class="label">${label}</div><input data-color="${key}" type="color"></div>`;
    panel.innerHTML = `
<header id="hb170-head"><strong>Hydro UI Beautifier</strong><small id="hb170-head-meta">v${VERSION} · Glass Design System</small></header>
<nav id="hb170-tabs"><button class="active" data-tab="global">全局</button><button data-tab="cards">卡片</button><button data-tab="layout">布局</button><button data-tab="background">背景</button><button data-tab="themes">主题</button><button data-tab="tools">诊断/配置</button></nav>
<main id="hb170-content">
<section data-page="global"><h3>全局卡片样式</h3>
${range('cardOpacity','全局不透明度',MIN_CARD_OPACITY,100)}${range('blur','全局毛玻璃',0,30)}${range('radius','全局圆角',0,32)}${range('cardPadding','卡片内部间距',0,36)}
${check('dark','深色卡片')}${check('transparent','页面背景透明化')}<h3>边框与阴影</h3>
${check('border','显示卡片边框')}${range('borderOpacity','边框不透明度',0,50)}${range('borderWidth','边框宽度',0,3,.5)}${check('shadow','卡片阴影')}${range('shadowStrength','阴影强度',0,60)}</section>
<section data-page="cards" hidden><h3>代码块</h3><p class="hint">代码块和卡片使用同一套玻璃外观：底色取自卡片底色与不透明度，因此背景图片会透过代码块显示；语法高亮配色保持不变。</p>${check('codeStyle','代码块跟随卡片（半透明 + 毛玻璃）')}${range('codePadding','代码块内边距',0,40)}${range('codeFontScale','代码块字号',70,160)}${check('codeBorder','代码块边框')}${check('codeWrap','代码块自动换行')}<div class="grid" style="margin-top:8px"><button class="action secondary" id="hb-code-theme-soft">跟随强调色</button><button class="action secondary" id="hb-code-reset">代码块恢复默认</button></div><h3>板块继承关系</h3><p class="hint">默认所有板块继承全局设置。关闭某个板块的跟随开关后，才启用该板块的独立参数。</p><h3>图片与嵌入内容</h3>${check('mediaFrames','为正文图片、贴图和嵌入内容添加圆角外框')}${range('mediaFramePadding','媒体外框内边距',0,16)}<p class="hint">自动排除导航 Logo、头像和图标；带背景图的作业/比赛侧栏封面也会裁切到卡片圆角内。</p>
${['native:普通卡片','table:题目表格','side:右侧栏','academic:学术板块'].map(x => { const [g,label] = x.split(':'); return `<h3>${label}</h3>${check(g+'FollowGlobal','跟随全局卡片设置')}${range(g+'Opacity','不透明度',MIN_CARD_OPACITY,100)}${range(g+'Blur','毛玻璃',0,30)}${range(g+'Radius','圆角',0,32)}`; }).join('')}
<div class="grid"><button class="action secondary" id="hb-follow-all">全部跟随全局</button><button class="action secondary" id="hb-reset-groups">重置独立参数</button></div></section>
<section data-page="layout" hidden><h3>页面布局</h3>${check('layoutEnabled','启用布局控制')}${range('width','内容最大宽度',900,2200,20)}${range('gap','栏间距',0,48)}${range('sideWidth','侧栏宽度比例',15,45)}<div class="item"><div class="label">布局模式</div><select data-select="layoutMode"><option value="auto">自动（保持 Hydro 原布局）</option><option value="wide">宽屏双栏</option><option value="single">单栏</option></select></div>${check('compact','紧凑模式')}<div class="hint">栏间距作用于 Hydro 的标准列布局；宽屏双栏和单栏只对检测到的主内容布局容器生效。</div><h3>字体</h3>${range('fontScale','全局字号比例',85,115)}<div class="hint">缩放以 rem 和继承字号为主；网页中固定像素字号或编辑器字号可能不受影响。</div></section>
<section data-page="background" hidden><h3>背景模式</h3><div class="item"><select data-select="backgroundMode"><option value="image">图片/纯色</option><option value="gradient">渐变</option></select></div><div class="item"><label class="label">图片 URL</label><input id="hb-image-url" type="text" placeholder="https://..."></div><div class="grid"><button class="action" id="hb-image-apply">应用图片</button><button class="action secondary" id="hb-image-clear">清除图片</button></div><div class="item"><label class="label" for="hb-wallpaper-file">本地壁纸（支持 GIF / 动画 WebP / APNG，最大 100 MiB / 1600 万像素）</label><input id="hb-wallpaper-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"><p class="hint">文件以 Blob 保存在本浏览器 IndexedDB，不上传服务器；仅保留最近上传的一张。本地壁纸不包含在配置导出中，跨浏览器需重新上传。大动图仍可能增加解码开销。</p></div><div class="status" id="hb-image-status">背景尚未加载</div>
${color('background','纯色背景')}${color('gradientA','渐变颜色 A')}${color('gradientB','渐变颜色 B')}${range('gradientAngle','渐变角度',0,360)}<h3>背景效果</h3>${range('opacity','图片透明度',0,100)}${range('bgBlur','背景模糊',0,20)}${range('overlay','遮罩强度',0,90)}${color('overlayColor','遮罩颜色')}${range('saturation','饱和度',0,200)}${range('brightness','亮度',20,180)}${range('contrast','对比度',20,180)}${check('noise','细微噪点纹理')}${check('enabled','启用背景层')}<div class="item"><div class="label">背景尺寸</div><select data-select="bgSize"><option>cover</option><option>contain</option><option>100% 100%</option></select></div><div class="item"><div class="label">背景位置</div><select data-select="bgPosition"><option>center</option><option>top</option><option>bottom</option><option>left</option><option>right</option></select></div></section>
<section data-page="themes" hidden><h3>内置主题</h3><div class="grid">${Object.keys(THEMES).map(k => `<button class="preset" data-theme="${k}">${k.toUpperCase()}</button>`).join('')}</div><h3>自定义主题</h3><div class="item"><input id="hb-preset-name" type="text" placeholder="方案名称"></div><div class="grid"><button class="action" id="hb-preset-save">保存当前方案</button><button class="action secondary" id="hb-preset-delete">删除选中方案</button></div><div id="hb-custom-presets"></div>${color('accent','强调色')}<div class="hint">主题切换不会覆盖背景图片 URL 和独立板块参数。</div></section>
<section data-page="tools" hidden><h3>页面诊断</h3><div class="grid"><button class="action" id="hb-scan">重新扫描卡片</button><button class="action secondary" id="hb-highlight">高亮识别结果</button></div><div class="status" id="hb-diagnostics">等待扫描</div><h3>配置管理</h3><div class="grid"><button class="action" id="hb-export">导出 JSON</button><button class="action secondary" id="hb-import">导入 JSON</button></div><input id="hb-file" type="file" accept=".json,application/json" hidden><div class="grid" style="margin-top:8px"><button class="action secondary" id="hb-copy">复制配置</button><button class="action secondary" id="hb-reset">恢复默认</button></div><h3>撤销/重做</h3><div class="grid"><button class="action secondary" id="hb-undo">撤销</button><button class="action secondary" id="hb-redo">重做</button></div><h3>自动更新</h3><div class="status" id="hb-update-status">尚未检查更新</div>
<div class="grid" style="margin-top:8px"><button class="action" id="hb-update-check">立即检查更新</button><button class="action secondary" id="hb-update-install" hidden>安装新版本</button></div>
<div class="grid" style="margin-top:8px"><button class="action secondary" id="hb-update-page">打开 GitHub 仓库</button><button class="action secondary" id="hb-update-copy">复制脚本地址</button></div>
<p class="hint">脚本会读取 GitHub 上的最新版本号（每 30 分钟最多自动检查一次，失败 10 分钟后重试）；依次尝试 raw.githubusercontent.com → GitHub API + commit patch → codeload 源码包，某个源被墙也能查到。发现新版本时右下角按钮与标题会提示。点击“安装新版本”会打开脚本地址，由篡改猴 / Violentmonkey 接管安装；把脚本地址填进管理器的“从 URL 安装”即可获得管理器自带的自动更新。</p><p class="hint">配置只保存在当前站点浏览器本地，不会修改 Hydro 服务端数据。</p></section>
</main><footer id="hb170-foot"><span style="font-size:11px;opacity:.65">更改自动保存</span><button id="hb-close">完成</button></footer>`;

    const history = [clone(settings)];
    let historyIndex = 0;
    function recordHistory() {
        if (JSON.stringify(history[historyIndex]) === JSON.stringify(settings)) return;
        history.splice(historyIndex + 1); history.push(clone(settings));
        if (history.length > 20) history.shift();
        historyIndex = history.length - 1;
    }
    function restoreHistory(i) {
        if (i < 0 || i >= history.length) return;
        historyIndex = i; imageToken++; settings = clone(history[i]); syncUI(); applyAll();
    }
    function groupValues(g) {
        const f = settings[g+'FollowGlobal'];
        return { opacity: f ? settings.cardOpacity : settings[g+'Opacity'], blur: f ? settings.blur : settings[g+'Blur'], radius: f ? settings.radius : settings[g+'Radius'] };
    }
    const CARD_SELECTORS = {
        academic: '#academic-root .ac-card,.academic-root .ac-card',
        table: '.main :is(table.data-table,table.section__table,.section__table-container table)',
        native: '.main :is(.section,.card,.ui.segment,.panel)'
    };
    const recognized = new Map();
    const tableScrolls = new Set();
    const counts = {academic:0,table:0,side:0,native:0};
    const EXCLUDED_SURFACE = '#hb170-panel,.scratchpad-container,.monaco-editor,.CodeMirror,.cm-editor,[contenteditable="true"]';
    function setCardStyle(el, group) {
        const setClass=(name,wanted)=>{if(el.classList.contains(name)!==wanted)el.classList.toggle(name,wanted);};
        for (const g of GROUPS) setClass('hb170-'+g, g === group);
        setClass('hb170-card',true);
        setClass('hb170-follow',!!settings[group+'FollowGlobal']);
        setClass('hb170-no-border',!settings.border);
    }
    function tableParts(table) {
        const section = table.closest('.section');
        let scroll = table.closest('.record-scroll');
        if (!scroll) {
            for (let p = table.parentElement; p && p !== section && !p.matches('.main'); p = p.parentElement) {
                if (p.matches('.section__table-container,.section__table')) scroll = p;
            }
        }
        if (!scroll && table.parentElement?.matches('.section__body')) scroll = table.parentElement;
        if (!scroll) return null;
        const body = scroll.closest('.section__body');
        const isTableContent = el => el === scroll || el.matches('.section__table-container,.section__table,table.data-table,.pagination');
        const plainBody = body?.parentElement === section && [...body.children].every(isTableContent);
        const problemBank = section?.matches('html[data-page="problem_main"] .main .section:has(>.section__body>#searchForm)') && body?.parentElement === section;
        const plainSection = section && (problemBank || [...section.children].every(el => isTableContent(el) || el.matches('.section__header,.section__footer') || (plainBody && el === body)));
        return { scroll, card: plainSection ? section : scroll.matches('.section__body') ? null : scroll };
    }
    function markAcademicNavigation() {
        if (!$('#academic-root.academic')) return;
        const page = location.pathname.replace(/\/$/,'');
        for (const link of $$('.nav__item[href="/academic"]')) {
            const current = page === '/academic' ? 'page' : 'location';
            if (link.getAttribute('aria-current') !== current) link.setAttribute('aria-current', current);
        }
        for (const link of $$('#academic-root .ac-board-nav .ac-board-link[href],#ac-side-drawer .ac-board-nav .ac-board-link[href]')) {
            if (link.pathname.replace(/\/$/,'') === page && link.getAttribute('aria-current') !== 'page') {
                link.setAttribute('aria-current','page');
            }
        }
        const drawer = $('#ac-side-drawer');
        if (drawer) for (const trigger of $$('#academic-root .ac-drawer-trigger')) {
            if (!trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls',drawer.id);
            if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup','dialog');
            if (!trigger.textContent.trim() && !trigger.getAttribute('aria-label')) trigger.setAttribute('aria-label','学术分类');
        }
    }
    function scanCards() {
        Object.keys(counts).forEach(k => counts[k] = 0);
        const next = new Map(), nextScrolls = new Set();
        for (const el of $$(CARD_SELECTORS.academic)) if (!el.closest(EXCLUDED_SURFACE)) next.set(el,'academic');
        for (const table of $$(CARD_SELECTORS.table)) {
            if (table.closest(EXCLUDED_SURFACE)) continue;
            const parts = tableParts(table);
            if (!parts) continue;
            nextScrolls.add(parts.scroll);
            if (parts.card && !next.has(parts.card)) next.set(parts.card,'table');
        }
        for (const el of $$(CARD_SELECTORS.native)) {
            if (el.closest(EXCLUDED_SURFACE) || next.has(el)) continue;
            next.set(el,el.closest('.section.side,aside,.column--sidebar,.columns.medium-3') ? 'side' : 'native');
        }
        for (const el of tableScrolls) if (!nextScrolls.has(el)) el.classList.remove('hb170-table-wrap');
        tableScrolls.clear();
        for (const el of nextScrolls) { if(!el.classList.contains('hb170-table-wrap'))el.classList.add('hb170-table-wrap'); tableScrolls.add(el); }
        for (const el of recognized.keys()) if (!next.has(el)) el.classList.remove('hb170-card','hb170-follow','hb170-no-border',...GROUPS.map(g=>'hb170-'+g));
        recognized.clear();
        for (const [el,g] of next) { setCardStyle(el,g); recognized.set(el,g); counts[g]++; }
        markAcademicNavigation();
        refreshProblemNavigation();
        for (const link of $$('.main .hb170-card .contest-problems>a[href]')) {
            const id = $(':scope > .id',link)?.textContent.trim();
            if (!id) continue;
            const status = [['pass','已通过'],['fail','未通过'],['pending','评测中']].find(([state])=>link.classList.contains(state));
            link.setAttribute('aria-label', status ? `题目 ${id}，${status[1]}` : `题目 ${id}`);
            if (link.classList.contains('active')) link.setAttribute('aria-current','page');
            else link.removeAttribute('aria-current');
        }
        const diag = $('#hb-diagnostics', panel);
        if (diag) diag.textContent = `扫描完成：${new Date().toLocaleTimeString()}\n普通卡片：${counts.native}\n题目表格：${counts.table}\n右侧栏：${counts.side}\n学术卡片：${counts.academic}\n总计：${Object.values(counts).reduce((a,b)=>a+b,0)}\n\n提示：若某个区域没有被识别，请展开该区域并重新扫描；也可提供该元素的 HTML class 以便增加适配规则。`;
        return { ...counts };
    }
    function scanMediaFrames() {
        if (!settings.mediaFrames) return;
        const region = ':is(.main .typo,.main .section__body,#academic-root .typo,.main .problem-content,.main .content)';
        for (const media of $$(region + ' :is(img,video,iframe,object,embed)')) {
            if (media.closest(EXCLUDED_SURFACE + ',.hb170-media-frame,nav,.nav,.header--mobile,.avatar,.user-avatar,.user__avatar,.problem__avatar,.icon,.menu__link,button')) continue;
            if (media.matches('[class*="avatar"],[class*="logo"],[class*="icon"]')) continue;
            const target = media.tagName === 'IMG' && media.parentElement?.tagName === 'PICTURE' ? media.parentElement : media;
            if (!target.parentNode) continue;
            const frame = document.createElement('span'); frame.className = 'hb170-media-frame'; frame.dataset.hbMediaFrame = '1';
            target.parentNode.insertBefore(frame, target); frame.appendChild(target);
        }
        $$('.contest-sidebar__bg').forEach(el => el.classList.add('hb170-media-surface'));
    }
    // 在站点已渲染/净化的正文 DOM 上折叠，不执行原始 HTML，不重渲染整篇 Markdown。
    function renderFolds() {
        const excluded = 'pre,code,.monaco-editor,.cm-editor,.CodeMirror,[contenteditable],#hb170-panel';
        const openRE = /^\s*(:{3,})(info|success|warning|error)(?:\[([\s\S]*)\])?\s*(\{open\})?\s*$/;
        const closeRE = /^\s*(:{3,})\s*$/;
        // 用文本偏移创建 Range，保留标题内已渲染的公式/强调，不用 innerHTML 拼接。
        function textRange(el, start, end) {
            const range = document.createRange(), walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            let offset = 0, node, begun = false;
            while ((node = walker.nextNode())) {
                const next = offset + node.length;
                if (!begun && start <= next) { range.setStart(node, Math.max(0, start-offset)); begun = true; }
                if (begun && end <= next) { range.setEnd(node, Math.max(0, end-offset)); return range; }
                offset = next;
            }
            range.selectNodeContents(el); return range;
        }
        for (const region of $$('.main .typo,.main .md-editor-preview,#academic-root .typo')) {
            if (region.closest(excluded)) continue;
            // Hydro 可能把开头、正文和结束标记渲染在同一个 p 中。
            for (const p of $$('p', region)) {
                if (p.closest(excluded) || !/(?:^|\n)\s*:{3,}(?:info|success|warning|error|\s*$)/m.test(p.textContent)) continue;
                // br 变成文本换行，仅影响包含折叠语法的段落。
                for (const br of $$('br',p)) br.replaceWith(document.createTextNode('\n'));
                const text = p.textContent;
                if (!text.includes('\n')) continue;
                const fragment = document.createDocumentFragment(); let offset = 0;
                for (const line of text.split('\n')) {
                    const part = p.cloneNode(false);
                    part.removeAttribute('id');
                    part.append(textRange(p, offset, offset+line.length).cloneContents());
                    if (line.trim()) fragment.append(part);
                    offset += line.length+1;
                }
                p.replaceWith(fragment);
            }
            const parents = new Set($$('p',region).filter(p=>!p.closest(excluded)).map(p=>p.parentElement));
            for (const parent of parents) {
                const stack = [], pairs = [];
                for (const el of [...parent.children]) {
                    if (el.tagName !== 'P' || el.closest(excluded) ||
                        (el.firstElementChild?.tagName === 'CODE' && el.textContent === el.firstElementChild.textContent)) continue;
                    const text = el.textContent, opening = text.match(openRE), closing = text.match(closeRE);
                    if (opening) stack.push({el, opening});
                    else if (closing && stack.length && stack[stack.length-1].opening[1].length === closing[1].length) {
                        pairs.push({...stack.pop(), end:el});
                    }
                }
                // 配对按内层到外层完成；缺少结束标记的文本保留原样。
                for (const {el,opening,end} of pairs) {
                    const details = document.createElement('details'), summary = document.createElement('summary');
                    details.className = 'hb170-fold'; details.dataset.kind = opening[2]; details.open = !!opening[4];
                    const title = opening[3];
                    if (title) {
                        const start = el.textContent.indexOf('[')+1;
                        summary.append(textRange(el,start,start+title.length).cloneContents());
                    } else summary.textContent = {info:'提示',success:'成功',warning:'警告',error:'错误'}[opening[2]];
                    const content = document.createElement('div'); content.className = 'hb170-fold-body';
                    while (el.nextSibling && el.nextSibling !== end) content.append(el.nextSibling);
                    details.append(summary,content); el.replaceWith(details); end.remove();
                }
            }
        }
    }
    // 给正文代码块打标记；只加 class，不碰内部 span，因此站点自带的语法高亮会完整保留。
    const CODE_EXCLUDED = '.monaco-editor,.cm-editor,.CodeMirror,.scratchpad-container,#hb170-panel,[contenteditable="true"]';
    function markCodeBlocks() {
        for (const pre of $$('pre')) {
            if (pre.classList.contains('hb170-code')) continue;
            if (pre.closest(CODE_EXCLUDED)) continue;
            if (!pre.querySelector('code') && !pre.textContent.trim()) continue;
            pre.classList.add('hb170-code');
        }
        const codeScale=String(settings.codeFontScale/100);
        if(document.documentElement.style.getPropertyValue('--hb170-code-font-scale').trim()!==codeScale)document.documentElement.style.setProperty('--hb170-code-font-scale',codeScale);
    }
    function unmarkCodeBlocks() {
        for (const pre of $$('pre.hb170-code')) pre.classList.remove('hb170-code');
    }
    function highlightCards() {
        const els = [...recognized.keys()]; els.forEach(el => el.classList.add('hb170-inspector-highlight'));
        setTimeout(() => els.forEach(el => el.classList.remove('hb170-inspector-highlight')), 1800);
        toast(`已高亮 ${els.length} 个识别到的卡片`);
    }
    function applyBackground() {
        bg.style.display = settings.enabled ? 'block' : 'none';
        bg.style.background = settings.backgroundMode === 'gradient' ? `linear-gradient(${settings.gradientAngle}deg,${settings.gradientA},${settings.gradientB})` : settings.background;
        renderWallpaper(settings.image);
        bgImage.style.backgroundPosition = settings.bgPosition; bgImage.style.backgroundSize = settings.bgSize;
        bgImage.style.opacity = settings.opacity / 100;
        bgImage.style.filter = `blur(${settings.bgBlur}px) saturate(${settings.saturation}%) brightness(${settings.brightness}%) contrast(${settings.contrast}%)`;
        bgImage.style.display = settings.backgroundMode === 'gradient' ? 'none' : 'block';
        bgOverlay.style.background = rgba(settings.overlayColor, settings.overlay / 100);
        bgNoise.style.display = settings.noise ? 'block' : 'none';
    }
    let activeLayout = null;
    function applyLayoutMode() {
        const mode = settings.layoutMode;
        let next = null;
        if (settings.layoutEnabled && mode !== 'auto' && !document.body.classList.contains('hb170-scratchpad-active')) {
            for (const row of $$('.main .row')) {
                if (row.closest('.section,.scratchpad-container')) continue;
                const columns = [...row.children].filter(el=>el.matches('.column,.columns,aside'));
                if (columns.length !== 2) continue;
                const sides = columns.filter(el=>el.matches('aside,.column--sidebar') || el.querySelector('.section.side') || (el.matches('.medium-3,.large-3') && columns.some(x=>x.matches('.medium-9,.large-9'))));
                if (sides.length !== 1) continue;
                const side = sides[0], main = columns.find(el=>el!==side);
                next = {row,main,side,mode}; break;
            }
        }
        if (activeLayout && (!next || activeLayout.row !== next.row || activeLayout.main !== next.main || activeLayout.side !== next.side || activeLayout.mode !== mode)) {
            const {row,main,side,mode:previous} = activeLayout;
            row.classList.remove('hb170-layout-columns','hb170-layout-'+previous);
            row.style.removeProperty('--hb-side-width');
            main.classList.remove('hb170-layout-main'); side.classList.remove('hb170-layout-side');
            activeLayout = null;
        }
        if (!next) return;
        const {row,main,side} = next;
        row.style.setProperty('--hb-side-width',settings.sideWidth+'%');
        row.classList.add('hb170-layout-columns','hb170-layout-'+mode);
        main.classList.add('hb170-layout-main'); side.classList.add('hb170-layout-side');
        activeLayout = next;
    }
    // 仅维护美化脚本自己的状态；绝不改 Hydro 的 mode--scratchpad，避免打断异步进入/退出。
    // 普通题面预建隐藏程序坞，存在不代表启用。
    function syncScratchpadMode() {
        const body = document.body;
        if (!body) return;
        const container = document.querySelector('.scratchpad-container') || document.querySelector('#scratchpad');
        let active = !!container;
        for (let el = container; el && el !== body; el = el.parentElement) {
            const css = getComputedStyle(el);
            if (el.hidden || css.display === 'none' || css.visibility === 'hidden') { active = false; break; }
        }
        if (body.classList.contains('hb170-scratchpad-active') !== active) body.classList.toggle('hb170-scratchpad-active', active);
    }
    // 透明 minimap 副本：不改 Monaco 的 context，不重绘或清空源 canvas。
    // 将与实际主题底色混合的像素反解为 RGBA，保留彩色代码；装饰层/滑块仍由 Monaco 管理。
    const minimapCopies = new Map();
    function clearMinimapPixel(data, offset, background) {
        const a = data[offset+3] / 255;
        if (!a) return;
        let coverage = 0;
        for (let c=0;c<3;c++) {
            const delta = data[offset+c] - background[c];
            coverage = Math.max(coverage, delta < 0 ? -delta/Math.max(1,background[c]) : delta/Math.max(1,255-background[c]));
        }
        if (coverage < .025) { data[offset+3]=0; return; }
        for (let c=0;c<3;c++) data[offset+c]=Math.max(0,Math.min(255,background[c]+(data[offset+c]-background[c])/coverage));
        data[offset+3]=Math.round(a*coverage*255);
    }
    let minimapDirty = true, minimapIdle = 0;
    function syncEditorLayers(paint = false) {
        const active = document.body?.classList.contains('hb170-scratchpad-active');
        for (const [source,copy] of minimapCopies) if (!active || !source.isConnected) {
            source.classList.remove('hb170-minimap-source');copy.remove();minimapCopies.delete(source);
        }
        if (!active || document.hidden) return;
        for (const editor of $$('.scratchpad-container .monaco-editor')) {
            const sticky = $('.sticky-widget',editor), margin = $('.overflow-guard>.margin',editor);
            const height = sticky && getComputedStyle(sticky).display !== 'none' ? Math.max(0,parseFloat(sticky.style.height)||sticky.offsetHeight||0) : 0;
            for (const [key,value] of Object.entries({'--hb170-sticky-cut':height+'px','--hb170-margin-top':(parseFloat(margin?.style.top)||0)+'px'})) {
                if (editor.style.getPropertyValue(key)!==value) editor.style.setProperty(key,value);
            }
            const map = $('.minimap',editor);
            const mapCut = map && getComputedStyle(map).display !== 'none' ? Math.max(0,(parseFloat(editor.style.width)||editor.clientWidth)-(parseFloat(map.style.left)||0)) : 0;
            if(editor.style.getPropertyValue('--hb170-minimap-cut')!==mapCut+'px') editor.style.setProperty('--hb170-minimap-cut',mapCut+'px');
            const source = map && [...map.children].find(el=>el.tagName==='CANVAS' && !el.classList.contains('minimap-decorations-layer') && !el.classList.contains('hb170-minimap-clear'));
            if (!paint) continue;
            if (!source || !source.width || !source.height || source.width*source.height>2000000) continue;
            let copy = minimapCopies.get(source);
            try {
                if (!copy) { copy=document.createElement('canvas');copy.className='hb170-minimap-clear';copy.setAttribute('aria-hidden','true'); }
                if (copy.width!==source.width) copy.width=source.width;
                if (copy.height!==source.height) copy.height=source.height;
                // 源仅读取，不调用 getContext，避免改变 Monaco 的上下文选项。
                const ctx = copy.getContext('2d',{willReadFrequently:true});
                if (!ctx) continue;
                ctx.clearRect(0,0,copy.width,copy.height);ctx.drawImage(source,0,0);
                const pixels=ctx.getImageData(0,0,copy.width,copy.height);
                const color=getComputedStyle(editor).getPropertyValue('--vscode-editor-background').trim();
                let bg;
                if (/^#[0-9a-f]{6}$/i.test(color)) bg=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
                else if (/^rgb\(/.test(color)) bg=color.match(/[\d.]+/g).slice(0,3).map(Number);
                else bg=editor.matches('.vs,.hc-light')?[255,255,254]:[30,30,30];
                for(let i=0;i<pixels.data.length;i+=4) clearMinimapPixel(pixels.data,i,bg);
                ctx.putImageData(pixels,0,0);
                if (copy.style.cssText!==source.style.cssText) copy.style.cssText=source.style.cssText;
                if (!copy.isConnected) { source.after(copy);minimapCopies.set(source,copy); }
                source.classList.add('hb170-minimap-source');
            } catch(error) {
                // 不支持读取或 canvas 被污染时保留原生缩略图，绝不留下空白导航。
                source.classList.remove('hb170-minimap-source');copy?.remove();minimapCopies.delete(source);
            }
        }
    }
    // 裁切与像素处理彻底分离：滚动帧只更新 CSS，不读取 GPU canvas。
    let layerFrame = 0, minimapTimer = 0;
    function scheduleEditorLayers() {
        if (layerFrame) return;
        layerFrame=requestAnimationFrame(()=>{layerFrame=0;syncEditorLayers(false);});
    }
    function queueMinimapPaint() {
        minimapDirty = true;
        clearTimeout(minimapTimer);
        if (minimapIdle) {
            if (typeof cancelIdleCallback === 'function') cancelIdleCallback(minimapIdle);
            else clearTimeout(minimapIdle);
            minimapIdle = 0;
        }
        // 连续输入/滚动期间只保留最后一次更新；停止操作 600ms 后才请求空闲任务。
        minimapTimer=setTimeout(()=>{
            minimapTimer=0;
            if (!minimapDirty || document.hidden || !document.body?.classList.contains('hb170-scratchpad-active')) return;
            const paint=()=>{minimapIdle=0;minimapDirty=false;syncEditorLayers(true);};
            minimapIdle=typeof requestIdleCallback==='function' ? requestIdleCallback(paint,{timeout:2000}) : setTimeout(paint,50);
        },600);
    }
    new MutationObserver(records=>{
        let clip=false, paint=false;
        for (const r of records) {
            if (r.target.matches?.('.sticky-widget,.overflow-guard>.margin')) clip=true;
            if (r.type==='attributes') {
                // 主题/布局变化需要刷新缩略图；忽略脚本自己的裁切变量变化。
                if (r.target.matches?.('.monaco-editor')) {
                    if (r.attributeName==='class') paint=true;
                    else if (r.oldValue?.replace(/--hb170-[^;]+;?/g,'') !== r.target.getAttribute('style')?.replace(/--hb170-[^;]+;?/g,'')) paint=true;
                }
                if (r.target.matches?.('.minimap') || (r.target.tagName==='CANVAS' && !r.target.classList.contains('hb170-minimap-clear') && ['width','height'].includes(r.attributeName))) paint=true;
                continue;
            }
            // 不在 Monaco 高频变更的代码行上递归 querySelector。
            if (r.target.closest?.('.monaco-editor')) continue;
            if ([...r.addedNodes].some(n=>n.nodeType===1 && (n.matches('.monaco-editor,.scratchpad-container') || n.querySelector('.monaco-editor')))) {clip=true;paint=true;}
        }
        if(clip) scheduleEditorLayers();
        if(paint) queueMinimapPaint();
    }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['style','class','width','height']});
    for (const event of ['input','scroll','pointerup','keyup']) document.addEventListener(event,e=>{
        if(e.target.closest?.('.scratchpad-container')) queueMinimapPaint();
    },{capture:true,passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueMinimapPaint();});
    window.addEventListener('resize',()=>{scheduleEditorLayers();queueMinimapPaint();},{passive:true});
    // 仅做低频清理和几何同步；闲置时不再反复 getImageData / putImageData。
    setInterval(()=>syncEditorLayers(false),1500);
    queueMinimapPaint();
    let expectedRootVars = {}, expectedBodyClasses = {};
    function applyAll(rescan = true, persist = true) {
        const root = document.documentElement, body = document.body, darkRGB = settings.dark ? '29,32,45' : '255,255,255';
        if (!body) return;
        syncScratchpadMode();
        const vars = {
            '--hb-accent':settings.accent, '--hb-global-bg':`rgba(${darkRGB},${settings.cardOpacity/100})`, '--hb-global-blur':settings.blur+'px', '--hb-global-radius':settings.radius+'px',
            '--hb-global-border':settings.border ? rgba(settings.dark?'#ffffff':'#465069',settings.borderOpacity/100) : 'transparent',
            '--hb170-border-width':(settings.border ? settings.borderWidth : 0)+'px',
            '--hb-global-shadow':settings.shadow ? `0 8px 28px rgba(0,0,0,${settings.shadowStrength/100})` : 'none',
            '--hb-global-padding':settings.cardPadding+'px', '--hb-media-frame-padding':settings.mediaFramePadding+'px', '--hb-page-width':settings.width+'px', '--hb-layout-gap':settings.gap+'px',
            '--hb-panel-bg':settings.dark?'rgba(30,33,46,.97)':'rgba(250,251,255,.97)', '--hb-text':settings.dark?'#f0f0f5':'#303444',
            '--hb-panel-muted':settings.dark?'#b5bacb':'#595f6e', '--hb-panel-line':settings.dark?'#ffffff2b':'#29354f33',
            '--hb-panel-fill':settings.dark?'#ffffff12':'#29354f0d', '--hb-panel-control-text':accentInk(settings.accent),
            '--hb-trigger-bg':rgba(settings.accent,settings.cardOpacity/100), '--hb-trigger-ink':accentInk(settings.accent,settings.cardOpacity/100),
            '--hb-font-scale':settings.fontScale/100,
            // 代码块与卡片同源：底色/边框/毛玻璃全部复用卡片变量，背景图可透视。
            '--hb170-code-bg':`rgba(${darkRGB},${settings.cardOpacity/100})`,
            '--hb170-code-line':settings.border && settings.codeBorder ? rgba(settings.dark?'#ffffff':'#465069', settings.borderOpacity/100) : 'transparent',
            '--hb170-code-radius':`clamp(0px,calc(var(--hb-global-radius) - 6px),24px)`,
            '--hb170-code-padding':settings.codePadding+'px',
            '--hb170-code-shadow':settings.shadow ? `0 8px 28px rgba(0,0,0,${settings.shadowStrength/100})` : 'none',
            '--hb170-code-ink':settings.dark?'#e7ebf5':'#252b3a',
            '--hb170-code-muted':settings.dark?'#a7b0c6':'#5b6376',
            '--hb170-code-font-scale':settings.codeFontScale/100
        };
        for (const g of GROUPS) { const v = groupValues(g); vars[`--hb-${g}-bg`] = `rgba(${darkRGB},${v.opacity/100})`; vars[`--hb-${g}-blur`] = v.blur+'px'; vars[`--hb-${g}-radius`] = v.radius+'px'; }
        expectedRootVars = vars;
        Object.entries(vars).forEach(([k,v]) => {if(root.style.getPropertyValue(k).trim()!==String(v))root.style.setProperty(k,v);});
        root.classList.toggle('hb170-bg-active', settings.enabled && settings.transparent);
        expectedBodyClasses = {'bg-active':settings.enabled && settings.transparent,'transparent':settings.enabled && settings.transparent,'layout':settings.layoutEnabled,'compact':settings.compact,'striped':settings.striped,'shadow':settings.shadow,'border-off':!settings.border,'media-frames':settings.mediaFrames,'light':!settings.dark,'code-style':settings.codeStyle,'code-wrap':settings.codeStyle && settings.codeWrap};
        for (const [cls,val] of Object.entries(expectedBodyClasses)) body.classList.toggle('hb170-'+cls,!!val);
        root.classList.toggle('hb170-font-scale', Number(settings.fontScale)!==100);
        applyBackground();
        renderFolds();
        // 更新跟随状态，不必每次滑动都重新搜索 DOM。
        if (rescan) scanCards(); else for (const [el,g] of recognized) if (el.isConnected) setCardStyle(el,g);
        if (rescan && settings.mediaFrames) scanMediaFrames();
        if (settings.codeStyle) markCodeBlocks(); else unmarkCodeBlocks();
        applyLayoutMode(); if (persist) save();
    }
    const units = {cardOpacity:'%',blur:'px',radius:'px',cardPadding:'px',borderOpacity:'%',borderWidth:'px',shadowStrength:'%',width:'px',gap:'px',sideWidth:'%',fontScale:'%',opacity:'%',bgBlur:'px',overlay:'%',saturation:'%',brightness:'%',contrast:'%',gradientAngle:'°',mediaFramePadding:'px',codePadding:'px',codeFontScale:'%'};
    function updateLabels() {
        for (const input of $$('[data-range]', panel)) {
            const k = input.dataset.range, label = settings[k]+(units[k] || (k.endsWith('Opacity') ? '%' : 'px'));
            $('#v-'+k,panel).textContent = label; input.setAttribute('aria-valuetext', label);
        }
    }
    function updateGroupInputs() { for (const g of GROUPS) for (const p of ['Opacity','Blur','Radius']) { const el = $(`[data-range="${g+p}"]`,panel); if (el) el.disabled = !!settings[g+'FollowGlobal']; } }
    function updatePresetButtons() { $$('[data-theme]',panel).forEach(el => el.classList.toggle('active',el.dataset.theme===settings.preset)); }
    function renderCustomPresets() {
        const box = $('#hb-custom-presets',panel);
        box.innerHTML = Object.keys(customPresets).length ? Object.keys(customPresets).map(name => `<div class="item grid"><button class="preset" data-custom-load="${escapeHTML(name)}">${escapeHTML(name)}</button><button class="action secondary" data-custom-delete="${escapeHTML(name)}">删除</button></div>`).join('') : '<p class="hint">暂无自定义方案</p>';
        $$('[data-custom-load]',box).forEach(b => b.addEventListener('click', () => { imageToken++; settings = mergedSettings({...settings,...customPresets[b.dataset.customLoad],preset:'custom'}); syncUI(); changed(); toast('已加载方案：'+b.dataset.customLoad); }));
        $$('[data-custom-delete]',box).forEach(b => b.addEventListener('click', () => { delete customPresets[b.dataset.customDelete]; savePresets(); renderCustomPresets(); }));
    }
    function syncUI() {
        $$('[data-range]',panel).forEach(el => el.value = settings[el.dataset.range]);
        $$('[data-check]',panel).forEach(el => el.checked = !!settings[el.dataset.check]);
        $$('[data-color]',panel).forEach(el => el.value = settings[el.dataset.color]);
        $$('[data-select]',panel).forEach(el => el.value = settings[el.dataset.select]);
        $('#hb-image-url',panel).value = (/^(data:|hb-local:)/.test(settings.image || '')) ? '' : (settings.image || '');
        updateLabels(); updatePresetButtons(); updateGroupInputs(); renderCustomPresets();
    }
    function changed() { updateLabels(); updateGroupInputs(); applyAll(); recordHistory(); }
    panel.addEventListener('input', e => {
        const el = e.target;
        if (el.matches('[data-range]')) { settings[el.dataset.range] = Number(el.value); updateLabels(); applyAll(false, false); }
        else if (el.matches('[data-check]')) { settings[el.dataset.check] = el.checked; updateGroupInputs(); applyAll(false, false); if (el.dataset.check==='mediaFrames') scanMediaFrames(); }
        else if (el.matches('[data-color]')) { settings[el.dataset.color] = el.value; settings.preset = 'custom'; applyAll(false, false); updatePresetButtons(); }
    });
    panel.addEventListener('change', e => {
        const el = e.target;
        if (el.matches('[data-select]')) { settings[el.dataset.select] = el.value; applyAll(false, false); }
        if (el.matches('[data-range],[data-check],[data-color],[data-select]')) { save(); recordHistory(); }
    });
    const tabButtons = $$('[data-tab]', panel);
    tabButtons.forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
        btn.addEventListener('click', () => {
            tabButtons.forEach(x => { x.classList.toggle('active',x===btn); x.setAttribute('aria-pressed',String(x===btn)); });
            $$('[data-page]',panel).forEach(x => x.hidden = x.dataset.page!==btn.dataset.tab);
        });
    });
    $('#hb-follow-all',panel).addEventListener('click', () => { GROUPS.forEach(g => settings[g+'FollowGlobal']=true); syncUI(); changed(); toast('所有板块已改为跟随全局'); });
    $('#hb-reset-groups',panel).addEventListener('click', () => { GROUPS.forEach(g => {settings[g+'Opacity']=settings.cardOpacity;settings[g+'Blur']=settings.blur;settings[g+'Radius']=settings.radius;}); syncUI(); changed(); toast('独立参数已重置为当前全局值'); });
    // Blob 不进入配置、撤销历史或主题副本；仅保存最近一张本地壁纸。
    let wallpaperDB, wallpaperURL='', wallpaperRef='', wallpaperPending='';
    function openWallpaperDB() {
        if(!wallpaperDB) wallpaperDB=new Promise((resolve,reject)=>{
            if(!window.indexedDB)return reject(new Error('浏览器不支持 IndexedDB'));
            const req=indexedDB.open('hydro-beautifier-wallpaper',1);
            req.onupgradeneeded=()=>req.result.createObjectStore('images');
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('壁纸数据库被其他页面占用'));
        }).catch(e=>{wallpaperDB=null;throw e;});
        return wallpaperDB;
    }
    async function wallpaperStore(mode,callback) {
        const db=await openWallpaperDB();
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('images',mode), req=callback(tx.objectStore('images'));
            tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('存储已取消'));
        });
    }
    function renderWallpaper(ref) {
        if(!ref?.startsWith('hb-local:')) {
            wallpaperPending='';wallpaperRef='';
            if(wallpaperURL){URL.revokeObjectURL(wallpaperURL);wallpaperURL='';}
            const value=ref ? `url("${String(ref).replace(/["\\]/g,'\\$&')}")` : 'none';
            if(bgImage.style.backgroundImage!==value)bgImage.style.backgroundImage=value;
            return;
        }
        if(wallpaperRef===ref || wallpaperPending===ref)return;
        wallpaperPending=ref;
        wallpaperStore('readonly',store=>store.get('current')).then(record=>{
            if(settings.image!==ref || wallpaperPending!==ref)return;
            if(!record || record.ref!==ref)throw new Error('本地壁纸已被替换或不在此浏览器中，请重新上传');
            const url=URL.createObjectURL(record.blob), old=wallpaperURL;
            bgImage.style.backgroundImage=`url("${url}")`;wallpaperURL=url;wallpaperRef=ref;
            if(old)URL.revokeObjectURL(old);
        }).catch(e=>{if(settings.image===ref)$('#hb-image-status',panel).textContent=e.message;})
        .finally(()=>{if(wallpaperPending===ref)wallpaperPending='';});
    }
    let imageToken = 0;
    function applyImage(url) {
        const status = $('#hb-image-status',panel), token = ++imageToken, value = String(url||'').trim();
        if (!value) { settings.image=''; $('#hb-image-url',panel).value=''; applyAll(false); recordHistory(); status.textContent='已清除背景图片'; return; }
        let parsed;
        try { parsed = new URL(value,location.href); } catch { status.textContent='URL 格式不正确'; return; }
        if (!['http:','https:'].includes(parsed.protocol) && !/^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(value)) { status.textContent='仅支持 HTTP/HTTPS 图片或本地上传的图片'; return; }
        status.textContent='正在检查图片...'; const img = new Image();
        img.onload = () => { if (token!==imageToken) return; try { localStorage.setItem(KEY,JSON.stringify({...settings,image:parsed.href,backgroundMode:'image'})); } catch { status.textContent='存储空间不足，原背景保持不变'; return; } settings.image=parsed.href; settings.backgroundMode='image'; syncUI(); applyAll(); recordHistory(); status.textContent=`加载成功：${img.naturalWidth} × ${img.naturalHeight}`; toast('背景图片已应用'); };
        img.onerror = () => { if (token===imageToken) status.textContent='图片加载失败，原背景保持不变'; }; img.src=parsed.href;
    }
    $('#hb-wallpaper-file',panel).addEventListener('change',async e=>{
        const input=e.target, file=input.files?.[0];input.value='';if(!file)return;
        const status=$('#hb-image-status',panel), token=++imageToken;
        if(!/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type)){status.textContent='请选择 PNG/JPEG/GIF/WebP/AVIF 图片';return;}
        if(file.size>100*1024*1024){status.textContent='图片超过 100 MiB 性能保护上限';return;}
        let url='';
        try {
            status.textContent='正在检查本地壁纸…';
            const estimate=await navigator.storage?.estimate?.();
            if(estimate?.quota && estimate.quota-(estimate.usage||0)<file.size*1.2)throw new Error('可用存储空间不足，原背景保持不变');
            if(token!==imageToken)return;
            url=URL.createObjectURL(file);
            const img=new Image();
            await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('无法解码此图片'));img.src=url;});
            if(token!==imageToken)return;
            if(!img.naturalWidth || !img.naturalHeight || img.naturalWidth*img.naturalHeight>16000000)throw new Error('图片超过 1600 万像素性能保护上限');
            const ref='hb-local:'+Date.now()+'-'+Math.random().toString(36).slice(2);
            // 请求在同一事务中排队；旧请求即使较晚结束也不能覆盖新上传。
            const db=await openWallpaperDB();if(token!==imageToken)return;
            await new Promise((resolve,reject)=>{
                const tx=db.transaction('images','readwrite');tx.objectStore('images').put({ref,blob:file},'current');
                tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('保存已取消'));
            });
            if(token!==imageToken)return;
            settings.image=ref;settings.backgroundMode='image';syncUI();applyAll();recordHistory();
            status.textContent=`已保存本地壁纸：${img.naturalWidth} × ${img.naturalHeight}，${(file.size/1048576).toFixed(1)} MiB`;
        }catch(err){if(token===imageToken)status.textContent='上传失败：'+err.message;}
        finally{if(url)URL.revokeObjectURL(url);}
    });
    $('#hb-image-apply',panel).addEventListener('click', () => applyImage($('#hb-image-url',panel).value));
    $('#hb-image-clear',panel).addEventListener('click', () => { applyImage(''); $('#hb-image-url',panel).value=''; });
    $$('[data-theme]',panel).forEach(btn => btn.addEventListener('click', () => { const name=btn.dataset.theme; if (!THEMES[name]) return; imageToken++; Object.assign(settings,THEMES[name],{preset:name}); syncUI(); changed(); toast('已切换主题：'+name); }));
    $('#hb-preset-save',panel).addEventListener('click', () => { const name=$('#hb-preset-name',panel).value.trim(); if (!name) return toast('请先输入方案名称'); Object.defineProperty(customPresets,name,{value:clone(settings),writable:true,enumerable:true,configurable:true}); savePresets(); renderCustomPresets(); toast('方案已保存'); });
    $('#hb-preset-delete',panel).addEventListener('click', () => { const name=$('#hb-preset-name',panel).value.trim(); if (!name || !Object.prototype.hasOwnProperty.call(customPresets,name)) return toast('请输入已存在的方案名称'); delete customPresets[name]; savePresets(); renderCustomPresets(); toast('方案已删除'); });
    function downloadJSON(filename,data) { const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1200); }
    $('#hb-export',panel).addEventListener('click', () => { downloadJSON(`hydro-ui-beautifier-v${VERSION}-config.json`,{app:'Hydro UI Beautifier',version:VERSION,exportedAt:new Date().toISOString(),settings,customPresets}); toast('配置已导出'); });
    const file=$('#hb-file',panel);
    $('#hb-import',panel).addEventListener('click',()=>file.click());
    file.addEventListener('change',async()=>{
        const f=file.files?.[0]; if(!f)return;
        try { const data=JSON.parse(await f.text()); const src=data?.settings ?? data; if(!src||typeof src!=='object'||Array.isArray(src)) throw new Error('配置结构无效'); imageToken++; settings=mergedSettings(src); if(data.customPresets && typeof data.customPresets==='object' && !Array.isArray(data.customPresets)){customPresets=data.customPresets;savePresets();} syncUI();applyAll();recordHistory();toast('配置导入成功'); }
        catch(e){toast('导入失败：'+e.message);} file.value='';
    });
    $('#hb-copy',panel).addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify({settings,customPresets},null,2));toast('配置已复制');}catch{toast('复制失败，请使用导出 JSON');}});
    $('#hb-reset',panel).addEventListener('click',()=>{if(!confirm('确定恢复全部默认设置？背景图片和自定义方案也会清空。'))return;settings=clone(DEFAULTS);customPresets={};savePresets();imageToken++;syncUI();applyAll();recordHistory();toast('已恢复默认设置');});
    $('#hb-undo',panel).addEventListener('click',()=>restoreHistory(historyIndex-1));
    /* ---------------- 自动更新检测 ---------------- */
    const UPDATE_KEY = 'hydro_beautifier_update';
    const versionParts = v => String(v || '0').split(/[.\-+]/).map(x => parseInt(x, 10)).filter(n => Number.isFinite(n));
    function compareVersion(a, b) {
        const x = versionParts(a), y = versionParts(b);
        for (let i = 0; i < Math.max(x.length, y.length); i++) {
            const d = (x[i] || 0) - (y[i] || 0);
            if (d) return d > 0 ? 1 : -1;
        }
        return 0;
    }
    // 更新说明由仓库维护，精确匹配已安装版本，避免把尚未安装版本当作本次更新。
    const NOTES_KEY = KEY + '_notes_seen';
    async function showReleaseNotes() {
        try {
            const seen = typeof GM_getValue === 'function' ? GM_getValue(NOTES_KEY, '') : localStorage.getItem(NOTES_KEY);
            if (seen && compareVersion(seen, VERSION) >= 0) return;
            const path = 'release-notes.json';
            let notes;
            for (const url of [
                `https://raw.githubusercontent.com/${UPDATE.repo}/${UPDATE.branch}/${path}`,
                `https://api.github.com/repos/${UPDATE.repo}/contents/${path}?ref=${UPDATE.branch}`
            ]) {
                try {
                    const response = JSON.parse(await remoteText(url));
                    const data = response.content ? JSON.parse(decodeURIComponent(escape(atob(response.content.replace(/\s/g,''))))) : response;
                    const entry = data.releases?.[VERSION];
                    if (!entry || typeof entry.title !== 'string' || !Array.isArray(entry.items) || !entry.items.length || !entry.items.every(x=>typeof x==='string')) throw new Error('没有当前版本说明');
                    notes = entry; break;
                } catch (error) { console.debug('[HB] 更新简介读取失败', error); }
            }
            if (!notes || document.getElementById('hb170-release-notes')) return;
            const dialog = document.createElement('dialog'); dialog.id = 'hb170-release-notes';
            dialog.setAttribute('aria-labelledby','hb170-notes-title');
            const heading = document.createElement('h2'); heading.id = 'hb170-notes-title'; heading.textContent = `更新至 v${VERSION}`;
            const title = document.createElement('p'); title.textContent = notes.title;
            const list = document.createElement('ul');
            for (const text of notes.items.slice(0,30)) { const li = document.createElement('li'); li.textContent = text; list.append(li); }
            const button = document.createElement('button'); button.type = 'button'; button.textContent = '知道了';
            let acknowledged = false;
            const acknowledge = () => {
                if (acknowledged) return;
                acknowledged = true;
                try {
                    if (typeof GM_setValue === 'function') GM_setValue(NOTES_KEY, VERSION);
                    else localStorage.setItem(NOTES_KEY, VERSION);
                } catch (error) { console.warn('[HB] 无法保存简介已读状态',error); }
                dialog.remove();
            };
            button.addEventListener('click',acknowledge);
            dialog.addEventListener('cancel',e=>{e.preventDefault();acknowledge();});
            dialog.addEventListener('close',acknowledge);
            dialog.append(heading,title,list,button); document.body.append(dialog);
            if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open','');
            button.focus();
        } catch (error) { console.debug('[HB] 更新简介暂不可用',error); }
    }
    function readUpdateCache() {
        try { const raw = JSON.parse(localStorage.getItem(UPDATE_KEY) || 'null'); return raw && typeof raw === 'object' ? raw : null; }
        catch { return null; }
    }
    function writeUpdateCache(patch) {
        try { localStorage.setItem(UPDATE_KEY, JSON.stringify({ ...(readUpdateCache() || {}), ...patch })); } catch {}
    }
    // 统一请求入口：GM_xmlhttpRequest（绕过 CORS）/ 旧版 GM_xmlHttpRequest / fetch。
    function gmRequest(url, { timeout = UPDATE.timeout, binary = false } = {}) {
        const gm = typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest
            : typeof GM_xmlHttpRequest === 'function' ? GM_xmlHttpRequest
            : (typeof window !== 'undefined' && (window.GM_xmlhttpRequest || window.GM_xmlHttpRequest)) || null;
        if (typeof gm !== 'function') return null;
        return new Promise((resolve, reject) => {
            try {
                gm({
                    method: 'GET', url, timeout, responseType: binary ? 'arraybuffer' : 'text',
                    headers: { 'Cache-Control': 'no-cache', Accept: binary ? '*/*' : 'text/plain,*/*' },
                    onload: r => {
                        if (r.status < 200 || r.status >= 300) return reject(new Error('HTTP ' + r.status));
                        resolve(binary ? r.response : r.responseText);
                    },
                    onerror: () => reject(new Error('网络错误')),
                    ontimeout: () => reject(new Error('请求超时')),
                    onabort: () => reject(new Error('请求被中断'))
                });
            } catch (e) { reject(e); }
        });
    }
    function remoteText(url, timeout = UPDATE.timeout) {
        const viaGm = gmRequest(url, { timeout });
        if (viaGm) return viaGm;
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = setTimeout(() => ctrl?.abort(), timeout);
        return fetch(url, { cache: 'no-store', signal: ctrl?.signal })
            .then(r => r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))
            .then(t => { clearTimeout(timer); return t; })
            .catch(e => { clearTimeout(timer); throw new Error(e?.name === 'AbortError' ? '请求超时' : (e?.message || String(e))); });
    }
    function remoteBuffer(url, timeout = 15000) {
        const viaGm = gmRequest(url, { timeout, binary: true });
        if (viaGm) return viaGm;
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = setTimeout(() => ctrl?.abort(), timeout);
        return fetch(url, { cache: 'no-store', signal: ctrl?.signal })
            .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status)))
            .then(b => { clearTimeout(timer); return b; })
            .catch(e => { clearTimeout(timer); throw e; });
    }
    function parseScriptMeta(text) {
        const head = String(text || '').split('// ==/UserScript==')[0];
        const pick = key => (head.match(new RegExp('^\\s*//\\s*@' + key + '\\s+(.+)$', 'm')) || [])[1]?.trim() || '';
        return { version: pick('version'), download: pick('downloadURL') || pick('updateURL'), name: pick('name') };
    }
    // 校验远端脚本确实是本脚本，避免把错误页面当成新版本。
    function looksLikeScript(text) { return /==UserScript==/.test(text) && /@name\s+Hydro UI Beautifier/.test(text); }
    // 极简 tar.gz 读取：codeload 下载的源码包只有几百 KB，够用来取出脚本里的 @version。
    function gunzip(bytes) {
        if (typeof DecompressionStream !== 'function' || typeof Response !== 'function') return Promise.reject(new Error('浏览器不支持解压'));
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).arrayBuffer().then(b => new Uint8Array(b));
    }
    function untar(bytes, wanted) {
        const decoder = new TextDecoder();
        let offset = 0;
        while (offset + 512 <= bytes.length) {
            const header = bytes.subarray(offset, offset + 512);
            if (header.every(b => b === 0)) break;
            const name = decoder.decode(header.subarray(0, 100)).replace(/\0.*$/, '');
            const sizeField = decoder.decode(header.subarray(124, 136)).replace(/\0.*$/, '').trim();
            const size = parseInt(sizeField, 8) || 0;
            const body = bytes.subarray(offset + 512, offset + 512 + size);
            if (name === wanted || name.endsWith('/' + wanted)) return decoder.decode(body);
            offset += 512 + Math.ceil(size / 512) * 512;
        }
        return '';
    }
    // 源 1：raw.githubusercontent.com 上的脚本（首选，能拿到完整的 @downloadURL）。
    function probeRaw() {
        return remoteText(UPDATE.raw).then(text => {
            if (!looksLikeScript(text)) throw new Error('远端文件不是脚本');
            const meta = parseScriptMeta(text);
            if (!meta.version) throw new Error('无法读取远端版本号');
            return { version: meta.version, download: meta.download || UPDATE.raw, source: 'raw' };
        });
    }
    // 源 2：GitHub API 提交列表 + 该提交的 .patch（部分网络访问不了 raw.githubusercontent.com 时使用）。
    function probeCommit() {
        return remoteText(UPDATE.commits).then(txt => {
            const data = JSON.parse(txt);
            const commit = Array.isArray(data) ? data[0] : null;
            if (!commit?.sha) throw new Error('提交列表为空');
            const date = commit.commit?.committer?.date || '';
            return remoteText(UPDATE.patch + commit.sha + '.patch', 12000).then(patch => {
                const version = (patch.match(/^\+\/\/\s*@version\s+(\S+)/m) || [])[1] || '';
                if (!version) throw new Error('patch 中没有版本号');
                return { version, download: UPDATE.raw, source: 'patch', commitDate: date, sha: String(commit.sha).slice(0, 7) };
            });
        });
    }
    // 源 3：codeload 源码包（前两个都失败时的兜底）。
    function probeCodeload() {
        return remoteBuffer(UPDATE.codeload, 20000)
            .then(bytes => gunzip(bytes))
            .then(bytes => untar(bytes, UPDATE.file))
            .then(text => {
                if (!looksLikeScript(text)) throw new Error('源码包里没有脚本');
                const meta = parseScriptMeta(text);
                if (!meta.version) throw new Error('无法读取版本号');
                return { version: meta.version, download: UPDATE.raw, source: 'codeload' };
            });
    }
    const PROBES = [['raw', probeRaw], ['patch', probeCommit], ['codeload', probeCodeload]];
    function probeRemote() {
        const errors = [];
        let chain = Promise.reject(new Error('no probe'));
        for (const [name, probe] of PROBES) {
            chain = chain.catch(() => probe().catch(err => {
                errors.push(`${name}: ${err?.message || err}`);
                throw err;
            }));
        }
        return chain.catch(() => { throw new Error(errors.join('；') || '全部更新源均不可用'); });
    }
    const updateState = { checked: 0, remote: '', download: UPDATE.raw, url: '', error: '', source: '', detail: '' };
    function paintUpdateStatus(extra) {
        const box = $('#hb-update-status', panel), btn = $('#hb-update-install', panel), meta = $('#hb170-head-meta');
        const newer = !!updateState.remote && compareVersion(updateState.remote, VERSION) > 0;
        if (box) {
            const lines = [`当前版本：v${VERSION}`];
            if (updateState.error) lines.push(`检查失败：${updateState.error}`);
            else if (updateState.remote) lines.push(newer ? `发现新版本：v${updateState.remote}` : `已是最新版本（远端 v${updateState.remote}）`);
            else lines.push('尚未检查更新');
            if (updateState.source) lines.push(`更新源：${updateState.source}`);
            if (updateState.detail) lines.push(updateState.detail);
            if (updateState.checked) {
                let time = '未知';
                try { time = new Date(updateState.checked).toLocaleString(); } catch {}
                lines.push(`上次检查：${time}`);
            }
            if (extra) lines.push(extra);
            box.textContent = lines.join('\n');
        }
        if (btn) btn.hidden = !newer;
        trigger.classList.toggle('hb170-update-available', newer);
        trigger.title = newer ? `Hydro 美化设置 · 发现新版本 v${updateState.remote}` : 'Hydro 美化设置';
        if (meta) meta.textContent = newer ? `v${VERSION} · 有新版本 v${updateState.remote} · Glass Design System` : `v${VERSION} · Glass Design System`;
        return newer;
    }
    let updateChecking = null;
    function checkUpdate(force = false, silent = true) {
        const cache = readUpdateCache();
        if (!force && cache) {
            // 先显示上次的结果，界面不会一直停在「尚未检查更新」。
            if (cache.remote) { updateState.remote = cache.remote; updateState.download = cache.download || UPDATE.raw; updateState.url = cache.url || ''; updateState.source = cache.source || ''; updateState.detail = cache.detail || ''; }
            updateState.checked = cache.checked || 0;
            updateState.error = cache.error || '';
            const fresh = cache.checked && Date.now() - Number(cache.checked) < (cache.error ? UPDATE.retryInterval : UPDATE.interval);
            if (fresh) { paintUpdateStatus(); return Promise.resolve(!!updateState.remote && compareVersion(updateState.remote, VERSION) > 0); }
            paintUpdateStatus();
        }
        if (updateChecking) return updateChecking;
        updateState.error = '';
        const box = $('#hb-update-status', panel);
        if (box && force) box.textContent = '正在检查更新…';
        updateChecking = probeRemote()
            .then(res => {
                updateState.remote = res.version;
                updateState.download = res.download || UPDATE.raw;
                updateState.url = updateState.download + '?v=' + encodeURIComponent(res.version);
                updateState.source = res.source;
                updateState.detail = res.commitDate ? `最新提交：${res.sha ? res.sha + ' · ' : ''}${res.commitDate}` : '';
                updateState.checked = Date.now();
                writeUpdateCache({ remote: res.version, download: updateState.download, url: updateState.url, source: res.source, detail: updateState.detail, commitDate: res.commitDate || '', checked: updateState.checked, error: '' });
                const newer = compareVersion(res.version, VERSION) > 0;
                paintUpdateStatus();
                if (newer) {
                    // 同一个新版本只提示一次，避免每次刷新都弹提醒。
                    const notified = String(readUpdateCache()?.notifiedFor || '').split(',').filter(Boolean);
                    if (!notified.includes(res.version)) {
                        writeUpdateCache({ notifiedFor: [...notified, res.version].slice(-5).join(',') });
                        toast(`Hydro UI Beautifier 有新版本 v${res.version}`);
                    }
                } else if (!silent) {
                    toast('已是最新版本 v' + VERSION);
                }
                return newer;
            })
            .catch(err => {
                updateState.error = err?.message || '未知错误';
                updateState.checked = Date.now();
                writeUpdateCache({ checked: updateState.checked, error: updateState.error });
                paintUpdateStatus();
                if (!silent) toast('检查更新失败：' + updateState.error);
                return false;
            })
            .finally(() => { updateChecking = null; });
        return updateChecking;
    }
    /* 共享练习清单仅从固定的 GitHub 仓库读取数据；绝不执行仓库内容。 */
    const HOMEWORK_REPO = 'lscminxi/hydro-better';
    const HOMEWORK_API = 'https://api.github.com/repos/' + HOMEWORK_REPO;
    const HOMEWORK_EDIT = 'https://github.com/' + HOMEWORK_REPO + '/edit/main/homework/assignments.json';
    // 草稿只存当前站点，既不使用 GitHub 凭据，也不自动修改远端文件。
    const DRAFT_KEY = 'hydro_beautifier_homework_draft_v1';
    const validProblemId = id => typeof id === 'string' && /^[A-Za-z0-9_.-]{1,80}$/.test(id) && id!=='.' && id!=='..';
    function readHomeworkDraft() {
        try {
            const data=JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}');
            const seen=new Set();
            const problems=(Array.isArray(data.problems)?data.problems:[]).filter(p=>{
                if(!p || !validProblemId(p.id) || typeof p.title!=='string' || p.title.length>120 || seen.has(p.id))return false;
                seen.add(p.id);return true;
            }).slice(0,100).map(p=>({id:p.id,title:p.title}));
            return {title:typeof data.title==='string'?data.title.slice(0,120):'', description:typeof data.description==='string'?data.description.slice(0,5000):'', problems};
        }catch{return {title:'',description:'',problems:[]};}
    }
    function writeHomeworkDraft(draft) {
        try { localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));return true; }
        catch { toast('保存失败，请检查浏览器存储空间或权限');return false; }
    }
    function mountProblemDraft() {
        if(document.documentElement.getAttribute('data-page')!=='problem_main')return;
        const fragment=document.querySelector('[data-fragment-id="problem_list"]');
        if(!fragment)return;
        let bar=document.getElementById('hb170-bank-draft');
        if(!bar || !bar.isConnected){
            bar=document.createElement('div');bar.id='hb170-bank-draft';
            const count=document.createElement('span');count.className='hb170-draft-count';
            const link=document.createElement('a');link.href='/homework';link.className='button compact';link.textContent='前往作业页生成源码';
            bar.append(count,link);fragment.before(bar);
        }
        const refresh=()=>{
            const ids=new Set(readHomeworkDraft().problems.map(p=>p.id));
            const counter=bar.querySelector('.hb170-draft-count'), countText=`练习草稿已选 ${ids.size}/100 题`;
            if(counter.textContent!==countText)counter.textContent=countText;
            for(const b of fragment.querySelectorAll('.hb170-add-problem')){
                const selected=ids.has(b.dataset.id), text=selected?'移出草稿':'加入草稿', pressed=String(selected);
                if(b.textContent!==text)b.textContent=text;
                if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
            }
        };
        for(const row of fragment.querySelectorAll('tbody tr[data-pid]')){
            const cell=row.querySelector('.col--name');if(!cell || cell.querySelector('.hb170-add-problem'))continue;
            const link=cell.querySelector('a[href]');
            let id=row.getAttribute('data-pid')||'';
            try { const u=new URL(link?.href||'',location.href); const m=u.origin===location.origin && u.pathname.match(/\/p\/([^/]+)\/?$/); if(m)id=decodeURIComponent(m[1]); }catch{}
            if(!validProblemId(id))continue;
            const title=(link?.textContent||id).trim().slice(0,120)||id;
            const button=document.createElement('button');button.type='button';button.className='button compact hb170-add-problem';button.dataset.id=id;button.setAttribute('aria-label',`将 ${title} 加入或移出练习草稿`);
            button.addEventListener('click',()=>{
                const draft=readHomeworkDraft(),index=draft.problems.findIndex(p=>p.id===id);
                if(index>=0)draft.problems.splice(index,1);else if(draft.problems.length>=100){toast('草稿最多 100 道题');return;}else draft.problems.push({id,title});
                if(writeHomeworkDraft(draft))refresh();
            });cell.append(button);
        }
        refresh();
    }
    function makeHomeworkGenerator() {
        const details=document.createElement('details');details.id='hb170-homework-draft';
        const summary=document.createElement('summary');summary.textContent='生成共享练习源码';details.append(summary);
        const hint=document.createElement('p');hint.textContent='输入题号添加，也可以在题库编辑模式点击“加入草稿”。生成的是单个 JSON 作业对象，请复制并粘贴到 GitHub 的 assignments 数组中；提交并合并后才会公开显示。';details.append(hint);
        const guideBox=document.createElement('details');guideBox.className='hb170-homework-guide';
        const guideTitle=document.createElement('summary');guideTitle.textContent='作业生成与 GitHub 提交步骤';guideBox.append(guideTitle);
        for(const step of [
            '1. 填写作业名称和说明，输入题号并点击“添加题目”（也可以在题库进入编辑模式加入草稿）。',
            '2. 填写名称并添加题目后，当前源码会自动显示，可一键复制；生成的是一个作业对象，不是整个文件。',
            '3. 登录 GitHub，点击页面上的“新建共享练习（GitHub）”，在 assignments 数组中粘贴对象；保留已有内容，多个对象之间用英文逗号分隔，最后一个后面不要加逗号。',
            '4. 点击 Commit changes… 提交。有仓库写权限可直接提交 main 或合并 PR；无写权限需按提示 fork 并创建 PR，等待维护者合并到 main。',
            '5. 合并后刷新作业页，在“所有”或“我创建（共享）”查看。清单公开，不是原生作业；请勿提交私人信息。'
        ]){const p=document.createElement('p');p.textContent=step;guideBox.append(p);}
        const exampleLabel=document.createElement('p');exampleLabel.textContent='可复制的作业对象示例（替换为自己的内容）：';guideBox.append(exampleLabel);
        const example=document.createElement('textarea');example.readOnly=true;example.setAttribute('aria-label','作业对象示例源码');example.value=JSON.stringify({title:'示例作业',description:'完成以下题目',problems:[{id:'P1000',title:''}]},null,2);guideBox.append(example);
        const copyExample=document.createElement('button');copyExample.type='button';copyExample.className='button compact';copyExample.textContent='复制示例源码';guideBox.append(copyExample);
        const exampleStatus=document.createElement('p');exampleStatus.setAttribute('aria-live','polite');guideBox.append(exampleStatus);
        copyExample.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(example.value);exampleStatus.textContent='示例已复制，请替换为自己的作业内容。';}catch{example.focus();example.select();exampleStatus.textContent='自动复制不可用，请手动复制选中的示例。';}});
        const fullGuide=document.createElement('a');fullGuide.href='https://github.com/'+HOMEWORK_REPO+'/blob/main/homework/README.md';fullGuide.target='_blank';fullGuide.rel='noopener noreferrer';fullGuide.textContent='查看详细教程和 JSON 示例';guideBox.append(fullGuide);details.append(guideBox);
        const draft=readHomeworkDraft();
        function field(labelText,tag,value,max){const label=document.createElement('label');label.textContent=labelText;const input=document.createElement(tag);input.value=value;input.maxLength=max;label.append(input);details.append(label);return input;}
        const title=field('作业名称','input',draft.title,120),description=field('说明','textarea',draft.description,5000);
        const manual=document.createElement('div');manual.className='hb170-manual-add';
        const idLabel=document.createElement('label');idLabel.textContent='添加题目（输入题号）';
        const idInput=document.createElement('input');idInput.type='text';idInput.placeholder='例如 P1000';idInput.maxLength=80;idInput.autocomplete='off';idInput.setAttribute('aria-label','题目题号');idLabel.append(idInput);
        const add=document.createElement('button');add.type='button';add.className='button compact';add.textContent='添加题目';manual.append(idLabel,add);details.append(manual);
        const count=document.createElement('p');details.append(count);
        const list=document.createElement('ol');details.append(list);
        const output=document.createElement('textarea');output.readOnly=true;output.setAttribute('aria-label','生成的作业 JSON 源码');output.hidden=true;
        const generate=document.createElement('button');generate.type='button';generate.className='button compact hb170-generate';generate.textContent='生成源码';
        const copy=document.createElement('button');copy.type='button';copy.className='button compact';copy.textContent='复制源码';copy.hidden=true;
        const clear=document.createElement('button');clear.type='button';clear.className='button compact';clear.textContent='清空已选题目';
        const status=document.createElement('p');status.setAttribute('aria-live','polite');
        const actions=document.createElement('div');actions.className='hb170-draft-actions';actions.append(generate,copy,clear);details.append(actions,output,status);
        function saveFields(){const data=readHomeworkDraft();data.title=title.value;data.description=description.value;return writeHomeworkDraft(data);}
        function invalidate(){
            const d=readHomeworkDraft(),ready=!!d.title.trim() && d.problems.length>0;
            output.value=ready?JSON.stringify(d,null,2):'';output.hidden=!ready;copy.hidden=!ready;status.textContent='';
        }
        title.addEventListener('input',()=>{saveFields();invalidate();});description.addEventListener('input',()=>{saveFields();invalidate();});
        function render(){
            const data=readHomeworkDraft();count.textContent=`已选 ${data.problems.length}/100 题`;list.replaceChildren();
            for(const p of data.problems){const li=document.createElement('li');li.append(document.createTextNode(`${p.id}${p.title ? ' · ' + p.title : ''} `));const del=document.createElement('button');del.type='button';del.className='button compact';del.textContent='移除';del.setAttribute('aria-label',`移除 ${p.id}`);del.addEventListener('click',()=>{const d=readHomeworkDraft();d.problems=d.problems.filter(x=>x.id!==p.id);if(writeHomeworkDraft(d)){invalidate();render();}});li.append(del);list.append(li);}
        }
        function addManual(){
            const id=idInput.value.trim();
            if(!validProblemId(id)){status.textContent='请输入有效题号：仅支持字母、数字、下划线、点和连字符。';idInput.focus();return;}
            const data=readHomeworkDraft();
            if(data.problems.some(p=>p.id===id)){status.textContent='该题已在草稿中。';idInput.focus();return;}
            if(data.problems.length>=100){status.textContent='草稿最多 100 道题。';return;}
            data.problems.push({id,title:''});
            if(writeHomeworkDraft(data)){idInput.value='';invalidate();render();status.textContent=`已添加 ${id}。`;idInput.focus();}
        }
        add.addEventListener('click',addManual);
        idInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addManual();}});
        details.addEventListener('toggle',e=>{if(e.target===details && details.open){invalidate();render();}});
        clear.addEventListener('click',()=>{if(!confirm('确定清空草稿中的所有题目？'))return;const d=readHomeworkDraft();d.problems=[];if(writeHomeworkDraft(d)){invalidate();render();}});
        generate.addEventListener('click',()=>{if(!saveFields())return;const d=readHomeworkDraft();if(!d.title.trim()){status.textContent='请填写作业名称。';return;}if(!d.problems.length){status.textContent='请先输入题号添加题目，或在题库编辑模式添加。';return;}output.value=JSON.stringify(d,null,2);output.hidden=false;copy.hidden=false;status.textContent='已生成单个作业对象；请复制后粘贴到 assignments 数组中。';});
        copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);status.textContent='已复制，请粘贴到 GitHub。';}catch{output.focus();output.select();status.textContent='自动复制不可用，请手动复制选中的源码。';}});
        render();invalidate();return details;
    }
    let homeworkSection = null, homeworkDetailState = null;
    // 站点或 PJAX 删除详情容器时，不能让原列表继续处于隐藏状态。
    function recoverHomeworkDetail() {
        const state=homeworkDetailState;
        if(!state || (state.section.isConnected && state.host.isConnected))return;
        homeworkDetailState=null;
        if(state.section.isConnected)state.section.classList.remove('hb170-homework-hidden');
        if(state.host.isConnected)state.host.remove();
    }
    function mountHomework() {
        if (!document.documentElement.classList.contains('page--homework_main')) return;
        const form = document.querySelector('form[name="filter-form"]');
        const section = form?.closest('.section');
        const body = section?.querySelector('.section__body');
        if (!section || !body || section === homeworkSection && section.querySelector('#hb170-homework-controls')) return;
        recoverHomeworkDetail();
        if(homeworkDetailState && homeworkDetailState.section!==section){
            const previous=homeworkDetailState;homeworkDetailState=null;
            previous.section.classList.remove('hb170-homework-hidden');previous.host.remove();
        }
        homeworkSection = section;
        const controls = document.createElement('div'); controls.id = 'hb170-homework-controls';
        const label = document.createElement('label'); label.textContent = '分类：';
        const select = document.createElement('select'); select.className = 'inline compact select'; select.setAttribute('aria-label','作业分类');
        for (const [value,text] of [['all','所有'],['mine','我创建（共享）'],['admin','管理员创建']]) {
            const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option);
        }
        label.append(select);
        const create = document.createElement('a'); create.className = 'button compact'; create.href = HOMEWORK_EDIT; create.target = '_blank'; create.rel = 'noopener noreferrer'; create.textContent = '新建共享练习（GitHub）';
        const info = document.createElement('small'); info.textContent = '共享公开清单，非账号私有；通过 GitHub 编辑并提交，合并后显示。';
        const guide = document.createElement('a'); guide.href = 'https://github.com/' + HOMEWORK_REPO + '/blob/main/homework/README.md'; guide.target = '_blank'; guide.rel = 'noopener noreferrer'; guide.textContent = '创建及 GitHub 提交教程';
        controls.append(label,create,guide,info); section.insertBefore(controls,body);
        controls.after(makeHomeworkGenerator());
        const custom = document.createElement('div'); custom.id = 'hb170-homework-custom'; body.after(custom);
        let loaded = false, pending = false;
        const message = text => { custom.replaceChildren(); const p=document.createElement('p');p.textContent=text;custom.append(p); };
        const openItem = (item) => {
            if(document.getElementById('hb170-homework-detail'))return;
            // 构造、插入成功后才隐藏列表，任何异常都保留可用的原列表。
            let host;
            try {
            const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
            host=el('div','');host.id='hb170-homework-detail';
            // 不使用 Hydro 的 .row：其 clearfix 伪元素会占据 CSS Grid 的单元格。
            const row=el('div','hb170-shared-homework-detail'),main=el('div','medium-9 columns');
            const intro=el('div','section visible'),introHead=el('div','section__header');introHead.append(el('h1','section__title',item.title));
            const introBody=el('div','section__body typo richmedia');introBody.append(el('p','hb170-description',item.description || '暂无作业说明。'));intro.append(introHead,introBody);
            const problems=el('div','section visible'),problemHead=el('div','section__header');problemHead.append(el('h1','section__title','题目'));
            const problemBody=el('div','section__body no-padding hb170-table-wrap');
            const table=el('table','data-table'),thead=el('thead'),headRow=el('tr');
            headRow.append(el('th','col--status record-status--border','状态'),el('th','col--problem','题目'),el('th','col--submit-at','最后递交于'));thead.append(headRow);table.append(thead);
            const tbody=el('tbody');
            for(const problem of item.problems){
                const tr=el('tr'),status=el('td','col--status record-status--border hb170-unavailable','不可用'),td=el('td','col--problem col--problem-name'),a=el('a','');a.href='/p/'+encodeURIComponent(problem.id);
                const id=el('b','',problem.id);a.append(id);if(problem.title && problem.title!==problem.id)a.append(document.createTextNode('  '+problem.title));
                td.append(a);tr.append(status,td,el('td','col--submit-at hb170-unavailable','—'));tbody.append(tr);
            }
            table.append(tbody);problemBody.append(table);if(!item.problems.length)problemBody.append(el('p','hb170-shared-empty','暂无题目。'));
            problems.append(problemHead,problemBody);main.append(intro,problems);
            const sideColumn=el('div','medium-3 columns'),side=el('div','section side visible'),menu=el('ol','menu'),menuItem=el('li','menu__item'),back=el('button','menu__link','返回作业列表');back.type='button';
            back.addEventListener('click',()=>{homeworkDetailState=null;host.remove();section.classList.remove('hb170-homework-hidden');custom.querySelector('button')?.focus();});
            menuItem.append(back);menu.append(menuItem);
            const info=el('div','section__body typo'),dl=el('dl','large horizontal');dl.append(el('dt','','类型'),el('dd','','共享练习'),el('dt','','题目'),el('dd','',String(item.problems.length)),el('dt','','开始时间'),el('dd','','未设置'),el('dt','','截止时间'),el('dd','','未设置'));
            info.append(dl,el('p','hb170-shared-note','共享练习不是 Hydro 原生作业，不提供领取、提交状态或成绩统计。'));
            side.append(menu,info);sideColumn.append(side);row.append(main,sideColumn);host.append(row);
            setCardStyle(intro,'native');setCardStyle(problems,'table');setCardStyle(side,'side');
            if(!section.isConnected)throw new Error('作业列表已被页面替换');
            section.after(host);
            if(!host.isConnected)throw new Error('作业详情未能挂载');
            homeworkDetailState={section,host};section.classList.add('hb170-homework-hidden');
            host.scrollIntoView?.({block:'start'});back.focus({preventScroll:true});
            } catch(error) {
                homeworkDetailState=null;host?.remove();section.classList.remove('hb170-homework-hidden');
                console.warn('[HB] 共享作业详情打开失败',error);toast('作业详情打开失败，已恢复列表；请刷新后重试');
            }
        };
        let items=[];
        const render = () => {
            custom.replaceChildren(); const list=document.createElement('ol');list.className='section__list homework__list';
            if(!items.length){message('暂无共享练习。');return;}
            for(const item of items){
                const li=document.createElement('li');li.className='section__list__item homework__item';
                const media=document.createElement('div');media.className='media';const left=document.createElement('div');left.className='media__left medium';
                const date=document.createElement('div');date.className='homework__date numbox';const mark=document.createElement('div');mark.className='numbox__num large';mark.textContent='共享';const sub=document.createElement('div');sub.className='numbox__text';sub.textContent='练习';date.append(mark,sub);left.append(date);
                const content=document.createElement('div');content.className='media__body medium';const title=document.createElement('h1');title.className='homework__title';
                const button=document.createElement('button');button.type='button';button.textContent=item.title;button.addEventListener('click',()=>openItem(item));title.append(button);
                const meta=document.createElement('ul');meta.className='supplementary list hb170-shared-meta';const n=document.createElement('li');n.textContent=`题目：${item.problems.length}`;const kind=document.createElement('li');kind.textContent='共享练习';meta.append(kind,n);content.append(title,meta);media.append(left,content);li.append(media);list.append(li);
            }custom.append(list);
        };
        async function load(){
            if(loaded || pending)return; pending=true;message('正在读取共享练习…');
            try{
                const repo=JSON.parse(await remoteText(HOMEWORK_API));
                if(repo.full_name?.toLowerCase()!==HOMEWORK_REPO || repo.owner?.login?.toLowerCase()!=='lscminxi')throw new Error('仓库所有者验证失败');
                const result=JSON.parse(await remoteText(HOMEWORK_API+'/contents/homework/assignments.json?ref=main'));
                if(result.path!=='homework/assignments.json' || result.encoding!=='base64' || typeof result.content!=='string')throw new Error('文件格式错误');
                const encoded=result.content.replace(/\s/g,'');
                if(encoded.length>4*Math.ceil(500000/3))throw new Error('文件过大');
                const raw=atob(encoded);if(raw.length>500000)throw new Error('文件过大');
                const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
                const data=JSON.parse(new TextDecoder().decode(bytes));
                if(!Array.isArray(data.assignments) || data.assignments.length>100)throw new Error('清单格式错误');
                items=data.assignments.map(item=>{
                    if(!item || typeof item.title!=='string' || !item.title.trim() || item.title.length>120 || typeof item.description!=='string' || item.description.length>5000 || !Array.isArray(item.problems) || item.problems.length>100)throw new Error('作业格式错误');
                    return {title:item.title,description:item.description,problems:item.problems.map(p=>{
                        if(!p || typeof p.id!=='string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(p.id) || p.id==='.' || p.id==='..' || (p.title!==undefined && (typeof p.title!=='string' || p.title.length>120)))throw new Error('题目格式错误');
                        return {id:p.id,title:p.title || ''};
                    })};
                });
                loaded=true;render();
            }catch(e){message('读取共享练习失败：'+(e?.message||'未知错误')+'。切换分类可重试。');}finally{pending=false;}
        }
        select.addEventListener('change',()=>{body.classList.toggle('hb170-homework-hidden',select.value==='mine');custom.hidden=select.value==='admin';if(!custom.hidden)load();});
        select.dispatchEvent(new Event('change'));
    }
    $('#hb-update-check',panel).addEventListener('click', async () => { const btn = $('#hb-update-check',panel); btn.disabled = true; await checkUpdate(true, false); btn.disabled = false; });
    $('#hb-update-install',panel).addEventListener('click', () => {
        const url = updateState.url || updateState.download || UPDATE.raw;
        try { window.open(url, '_blank', 'noopener'); } catch { location.href = url; }
        toast(`正在打开 v${updateState.remote} 的脚本地址，请在脚本管理器中确认安装`);
    });
    $('#hb-update-page',panel).addEventListener('click', () => { try { window.open(UPDATE.page, '_blank', 'noopener'); } catch { location.href = UPDATE.page; } });
    $('#hb-update-copy',panel).addEventListener('click', async () => {
        const text = UPDATE.raw;
        try { await navigator.clipboard.writeText(text); toast('脚本地址已复制，可粘贴到脚本管理器的“从 URL 安装”'); }
        catch { toast('复制失败：' + text); }
    });
    $('#hb-redo',panel).addEventListener('click',()=>restoreHistory(historyIndex+1));
    $('#hb-scan',panel).addEventListener('click',()=>{scanCards();if(settings.mediaFrames)scanMediaFrames();toast('页面卡片扫描完成');});
    // 代码块快捷配色
    $('#hb-code-theme-soft',panel).addEventListener('click',()=>{settings.accent=DEFAULTS.accent;syncUI();changed();toast('代码块：已跟随强调色');});
    $('#hb-code-reset',panel).addEventListener('click',()=>{
        for (const k of ['codeStyle','codePadding','codeBorder','codeWrap','codeFontScale']) settings[k]=DEFAULTS[k];
        syncUI(); changed(); toast('代码块设置已恢复默认（跟随卡片）');
    });
    $('#hb-highlight',panel).addEventListener('click',highlightCards);
    function setPanelOpen(open) {
        panel.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
        if (open) { scanCards(); paintUpdateStatus(); checkUpdate(false, true); $('.active[data-tab]',panel)?.focus({preventScroll:true}); }
        else if (panel.contains(document.activeElement) || document.activeElement === document.body) trigger.focus({preventScroll:true});
    }
    trigger.addEventListener('click',()=>setPanelOpen(panel.hidden));
    $('#hb-close',panel).addEventListener('click',()=>setPanelOpen(false));
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && !panel.hidden && (panel.contains(e.target) || e.target===trigger)){e.preventDefault();setPanelOpen(false);}});

    // 修复吸底：查找 main 和页脚的共同父容器，然后在这个容器内布局。
    function applyStickyFooter() {
        const body=document.body; if(!body)return;
        const mainEl=$('#panel .main')||$('.main')||$('#main');
        const candidates=$$('#panel .footer,#panel footer,.footer,#footer,.page-footer,.footer-container').filter(el=>!el.closest('#hb170-panel'));
        const footerEl=candidates.find(el=>/Powered by Hydro|Worker|Language/i.test(el.textContent||''))||candidates[0];
        let shell=mainEl?.parentElement || null;
        while(shell && footerEl && !shell.contains(footerEl)) shell=shell.parentElement;
        const directChild=el=>{let n=el;while(n && n.parentElement!==shell)n=n.parentElement;return n;};
        let mainItem=null,footerItem=null;
        if(shell && shell!==document.documentElement && mainEl && footerEl){mainItem=directChild(mainEl);footerItem=directChild(footerEl);}
        if(!mainItem||!footerItem||mainItem===footerItem){shell=null;mainItem=null;footerItem=null;}
        $$('.hb170-sticky-shell').forEach(el=>{if(el!==shell){el.classList.remove('hb170-sticky-shell');el.style.removeProperty('--hb-shell-offset');}});
        $$('.hb170-sticky-main').forEach(el=>{if(el!==mainItem)el.classList.remove('hb170-sticky-main');});
        $$('.hb170-sticky-footer').forEach(el=>{if(el!==footerItem)el.classList.remove('hb170-sticky-footer');});
        if(!shell)return;
        // offsetTop 使用文档布局坐标，避免 IDE 的 fixed/transform 与残留滚动量污染吸底高度。
        let offset=0;
        if(shell!==body)for(let el=shell;el && el!==body;el=el.offsetParent)offset+=el.offsetTop||0;
        shell.style.setProperty('--hb-shell-offset',`${offset}px`);
        shell.classList.add('hb170-sticky-shell');mainItem.classList.add('hb170-sticky-main');footerItem.classList.add('hb170-sticky-footer');
    }
    function mount() {
        if(!document.body)return;
        if (!style.isConnected) (document.head || document.documentElement).append(style);
        if(bg.parentNode!==document.body)document.body.prepend(bg);
        if(trigger.parentNode!==document.body)document.body.append(trigger);
        if(panel.parentNode!==document.body)document.body.append(panel);
    }
    // 获取 Hydro 当前响应式根字号（不把之前的缩放再计入基准）。
    function refreshBaseFontSize() {
        const root = document.documentElement;
        const scaled = root.classList.contains('hb170-font-scale');
        if (scaled) root.classList.remove('hb170-font-scale');
        const size = parseFloat(getComputedStyle(root).fontSize);
        if (scaled) root.classList.add('hb170-font-scale');
        if (Number.isFinite(size) && size > 0) root.style.setProperty('--hb-base-font-size', size + 'px');
    }
    // 单个 ResizeObserver 管理所有题号区域；移除旧节点时解除观察。
    const problemNavs = new Map();
    function sizeProblemNav(nav) {
        const card = problemNavs.get(nav);
        if (!card || !nav.isConnected || !card.isConnected) return;
        const value = Math.ceil(nav.getBoundingClientRect().height) + 'px';
        if (card.style.getPropertyValue('--hb-problem-nav-height') !== value)
            card.style.setProperty('--hb-problem-nav-height', value);
    }
    const problemNavObserver = typeof ResizeObserver === 'function'
        ? new ResizeObserver(entries => { for (const entry of entries) sizeProblemNav(entry.target); })
        : null;
    function refreshProblemNavigation() {
        const next = new Map();
        for (const nav of $$('.main .section.hb170-card:has(>.section__body>.problem__tags)>.section__header>.contest-problems')) {
            const card = nav.parentElement?.parentElement;
            if (card) next.set(nav, card);
        }
        for (const [nav, card] of problemNavs) if (next.get(nav) !== card) {
            problemNavObserver?.unobserve(nav);
            card.style.removeProperty('--hb-problem-nav-height');
            problemNavs.delete(nav);
        }
        for (const [nav, card] of next) {
            if (!problemNavs.has(nav)) { problemNavs.set(nav, card); problemNavObserver?.observe(nav); }
            sizeProblemNav(nav);
        }
    }

    // document-start 阶段 body 可能还没解析出来：先注入样式，等 body 就绪再做 DOM 相关初始化。
    function startWhenBodyReady(run) {
        let started = false, boundBody = null;
        const launch = () => {
            if (!document.body) return;
            if (started && boundBody === document.body) return;
            started = true;
            // 站点框架重建 body 时（Hydro 的 slideout 会替换节点）需要重新挂载并重扫。
            if (boundBody && boundBody !== document.body) {
                mount(); applyStickyFooter(); applyAll();
                boundBody = document.body;
                return;
            }
            boundBody = document.body;
            if (boundBody.dataset.hbBooted === '1') return;
            boundBody.dataset.hbBooted = '1';
            run();
        };
        new MutationObserver(launch).observe(document.documentElement, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', launch, { once: true });
        setTimeout(launch, 3000);
        launch();
    }
    startWhenBodyReady(() => {
    mount(); applyStickyFooter(); mountHomework(); mountProblemDraft(); syncUI(); refreshBaseFontSize(); applyAll();
    // 自动更新：启动后先渲染页面，再检查（不阻塞首屏）。
    paintUpdateStatus();
    setTimeout(showReleaseNotes, 600);
    setTimeout(() => { checkUpdate(false, true); }, 1200);
    if (document.readyState !== 'complete') window.addEventListener('load', () => setTimeout(() => { checkUpdate(false, true); }, 800), { once: true });
    window.addEventListener('resize',()=>{refreshBaseFontSize();applyStickyFooter();refreshProblemNavigation();});
    // 合并相关变动，避免每次文本、编辑器或消息更新都触发全页扫描。
    const ownUI = '#hb170-panel,#hb170-trigger,#hb170-background,#hb170-toast,.hb170-media-frame,#hb170-homework-controls,#hb170-homework-custom,#hb170-homework-detail,#hb170-homework-draft,#hb170-bank-draft,.hb170-add-problem';
    const scanSelector = '.main,#panel,.section,.card,.ui.segment,.panel,.ac-card,#academic-root,.academic-root,.section__table-container,.section__table,table.data-table,.record-scroll,.row,.footer,footer,#footer,.page-footer,.footer-container,.nav__item,.ac-board-link,.contest-problems,pre,img,picture,video,iframe,object,embed,.md-editor,.md-editor-preview,.typo,p';
    let queuedScan = 0;
    function relevantNode(node) {
        if (node.nodeType !== 1 || node.matches(ownUI) || node.closest(ownUI)) return false;
        return node.matches(scanSelector) || !!node.querySelector(scanSelector);
    }
    const observer = new MutationObserver(records => {
        recoverHomeworkDetail();
        if (queuedScan) return;
        const needed = records.some(r => {
            if (r.target.closest?.(ownUI + ',' + EXCLUDED_SURFACE)) return false;
            // 只响应站点对题目行的结构更新，不把自己添加/更新按钮当成新列表，避免自激重扫。
            if (r.target.closest?.('[data-fragment-id=problem_list]')) {
                const nodes=[...r.addedNodes,...r.removedNodes].filter(node=>node.nodeType===1 && !node.matches(ownUI) && !node.closest(ownUI));
                if (nodes.some(node=>node.matches('tr[data-pid],tbody,table,.col--name') || node.querySelector('tr[data-pid],tbody,table,.col--name')) || (r.target.closest?.('tr[data-pid] .col--name') && nodes.length)) return true;
            }
            for (const node of r.addedNodes) if (relevantNode(node)) return true;
            for (const node of r.removedNodes) if (relevantNode(node)) return true;
            return false;
        });
        if (!needed) return;
        queuedScan = setTimeout(() => {
            queuedScan = 0;
            mount(); applyAll(true, false); mountHomework(); mountProblemDraft();
            if (settings.mediaFrames) scanMediaFrames();
            if (settings.codeStyle) markCodeBlocks();
            applyLayoutMode(); applyStickyFooter();
        }, 350);
    });
    observer.observe(document.documentElement,{childList:true,subtree:true});
    syncScratchpadMode();
    let inScratchpad = document.body.classList.contains('hb170-scratchpad-active');
    // PJAX 可保留 body，却替换 html 的 style/class 或原卡片的 class。
    // 比较脚本拥有的状态，不比较站点自己的属性；自身写入不会再次触发修复。
    let queuedRestore = 0;
    function needsThemeRestore() {
        const root = document.documentElement, body = document.body;
        if (!body || !style.isConnected) return true;
        if (Object.entries(expectedRootVars).some(([key,value]) => root.style.getPropertyValue(key).trim() !== String(value))) return true;
        if (Object.entries(expectedBodyClasses).some(([key,value]) => body.classList.contains('hb170-'+key) !== !!value)) return true;
        if (root.classList.contains('hb170-bg-active') !== !!(settings.enabled && settings.transparent)) return true;
        for (const [el,group] of recognized) if (el.isConnected &&
            (!el.classList.contains('hb170-card') || !el.classList.contains('hb170-'+group) ||
             el.classList.contains('hb170-follow') !== !!settings[group+'FollowGlobal'])) return true;
        return false;
    }
    function restoreAfterNavigation() {
        if (queuedRestore) return;
        queuedRestore = setTimeout(() => {
            queuedRestore = 0;
            mount(); applyAll(true, false); applyStickyFooter(); mountHomework(); mountProblemDraft();
        }, 0);
    }
    new MutationObserver(records=>{
        const container = document.querySelector('.scratchpad-container') || document.querySelector('#scratchpad');
        if (records.some(r => r.target === document.body || r.target === container ||
            (container && r.target.contains?.(container)))) {
            syncScratchpadMode();
            const next = document.body.classList.contains('hb170-scratchpad-active');
            if (next !== inScratchpad) { inScratchpad = next; applyLayoutMode(); requestAnimationFrame(applyStickyFooter); }
        }
        const relevant = !style.isConnected || records.some(r =>
            r.type === 'attributes' && (r.target === document.documentElement ||
                r.target === document.body || recognized.has(r.target)));
        if (relevant && needsThemeRestore()) restoreAfterNavigation();
    }).observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['class','style'],childList:true});
    // 事件作为补充；属性恢复不依赖站点是否使用原生事件或 jQuery PJAX。
    document.addEventListener('pjax:complete', restoreAfterNavigation);
    document.addEventListener('pjax:end', restoreAfterNavigation);
    window.addEventListener('pageshow', restoreAfterNavigation);
    console.info(`[Hydro UI Beautifier] v${VERSION} loaded`);
    });
})();
