/**
 * Proportional Scaling (Full RGB Spectrum) Time-to-Color Engine
 * Maps current local time (HH:MM:SS) to #000000 - #FFFFFF:
 *   Red   = round((Hours / 23) * 255)
 *   Green = round((Minutes / 59) * 255)
 *   Blue  = round((Seconds / 59) * 255)
 *
 * Keeps the exact proportional RGB color for display & identity, while
 * deriving WCAG-readable perceptual accent tokens (preserving the exact hue)
 * so text, icons, borders, and 3D canvas elements stay crisp at all hours
 * (including midnight #000000 and 23:59:59 #FFFFFF).
 */
(function () {
    function toHex(value) {
        return Math.max(0, Math.min(255, Math.round(value)))
            .toString(16)
            .padStart(2, '0')
            .toUpperCase();
    }

    function rgbToHex(r, g, b) {
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    function rgbToHsl(r, g, b) {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = 0;
        let s = 0;
        const l = (max + min) / 2;

        if (d !== 0) {
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
                case gn: h = ((bn - rn) / d + 2) / 6; break;
                case bn: h = ((rn - gn) / d + 4) / 6; break;
            }
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    }

    function hslToRgb(h, s, l) {
        const hn = (((h % 360) + 360) % 360) / 360;
        const sn = Math.max(0, Math.min(100, s)) / 100;
        const ln = Math.max(0, Math.min(100, l)) / 100;

        if (sn === 0) {
            const v = Math.round(ln * 255);
            return { r: v, g: v, b: v };
        }

        const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
        const p = 2 * ln - q;
        const hue2rgb = (t) => {
            let tt = t;
            if (tt < 0) tt += 1;
            if (tt > 1) tt -= 1;
            if (tt < 1 / 6) return p + (q - p) * 6 * tt;
            if (tt < 1 / 2) return q;
            if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
            return p;
        };

        return {
            r: Math.round(hue2rgb(hn + 1 / 3) * 255),
            g: Math.round(hue2rgb(hn) * 255),
            b: Math.round(hue2rgb(hn - 1 / 3) * 255)
        };
    }

    function relativeLuminance(r, g, b) {
        const toLinear = (c) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    }

    function computeTimeColor(date = new Date()) {
        const hours = date.getHours();
        const minutes = date.getMinutes();
        const seconds = date.getSeconds();

        // Exact Proportional Scaling (Full RGB Spectrum)
        const r = Math.round((hours / 23) * 255);
        const g = Math.round((minutes / 59) * 255);
        const b = Math.round((seconds / 59) * 255);
        const hex = rgbToHex(r, g, b);

        // Extract perceptual hue & chroma from the exact RGB color
        const hsl = rgbToHsl(r, g, b);
        const secondsOfDay = hours * 3600 + minutes * 60 + seconds;
        // If near-grayscale (e.g. 00:00:00 or 23:59:59), keep a smooth time-based hue for UI legibility
        const effectiveHue = hsl.s < 8 ? (secondsOfDay / 86400) * 360 : hsl.h;
        const effectiveSat = Math.max(66, Math.min(92, hsl.s < 12 ? 72 : hsl.s));

        // Dark-theme readable accent (high contrast on #0a0d12 / #121721, WCAG AA+)
        const darkAccent = hslToRgb(effectiveHue, effectiveSat, 66);
        const darkAccentHex = rgbToHex(darkAccent.r, darkAccent.g, darkAccent.b);
        const darkAccentLum = relativeLuminance(darkAccent.r, darkAccent.g, darkAccent.b);
        const darkContrastText = darkAccentLum > 0.32 ? '#080b10' : '#f8fafc';

        // Subtle atmospheric background tint (preserves mood without hurting readability)
        const darkBgTint = hslToRgb(effectiveHue, Math.min(48, effectiveSat), 11);
        const darkBgTintHex = rgbToHex(darkBgTint.r, darkBgTint.g, darkBgTint.b);

        // Light-theme readable accent (high contrast on #ffffff / #f4f7fa)
        const lightAccent = hslToRgb(effectiveHue, Math.max(60, Math.min(85, effectiveSat)), 34);
        const lightAccentHex = rgbToHex(lightAccent.r, lightAccent.g, lightAccent.b);
        const lightContrastText = '#ffffff';

        return {
            // Exact proportional RGB values
            r, g, b, hex,
            // Readable dark-theme accent derived from the exact time hue
            accentR: darkAccent.r,
            accentG: darkAccent.g,
            accentB: darkAccent.b,
            accentHex: darkAccentHex,
            accentRgb: `${darkAccent.r}, ${darkAccent.g}, ${darkAccent.b}`,
            darkBgTintHex,
            darkContrastText,
            // Readable light-theme accent
            lightAccent,
            lightAccentHex,
            lightContrastText,
            hue: effectiveHue
        };
    }

    function applyPageTheme(color) {
        const root = document.documentElement;

        // Always expose exact raw proportional RGB color
        root.style.setProperty('--time-raw-color', color.hex);
        root.style.setProperty('--time-raw-rgb', `${color.r}, ${color.g}, ${color.b}`);

        const computed = getComputedStyle(root);
        const isDark3DPage = computed.getPropertyValue('--bg-primary').trim() !== '';

        if (isDark3DPage) {
            // index.html (3D dark theme) — readable luminous accent preserving exact time hue
            root.style.setProperty('--time-color', color.accentHex);
            root.style.setProperty('--time-color-rgb', color.accentRgb);
            root.style.setProperty('--time-color-contrast', color.darkContrastText);
            root.style.setProperty('--accent-cyan', color.accentHex);
            root.style.setProperty('--bg-ambient-tint', color.darkBgTintHex);
        } else {
            // index_1.html & project1.html (light theme) — readable deep accent preserving exact time hue
            root.style.setProperty('--time-color', color.lightAccentHex);
            root.style.setProperty('--time-color-rgb', `${color.lightAccent.r}, ${color.lightAccent.g}, ${color.lightAccent.b}`);
            root.style.setProperty('--time-color-contrast', color.lightContrastText);
            root.style.setProperty('--primary-color', color.lightAccentHex);
            root.style.setProperty(
                '--sidebar-hover',
                `rgba(${color.lightAccent.r}, ${color.lightAccent.g}, ${color.lightAccent.b}, 0.12)`
            );
        }
    }

    let timeOverride = null; // { h, m, s } when user scrubs in RGB Time Studio

    function syncStudioUI(h, m, s, color) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const ss = String(s).padStart(2, '0');

        const hexEl = document.getElementById('hud-color-hex');
        const timeEl = document.getElementById('hud-color-time');
        const dotEl = document.getElementById('hud-color-dot');
        if (hexEl) hexEl.textContent = color.hex;
        if (timeEl) timeEl.textContent = `${hh}:${mm}:${ss}`;
        if (dotEl) {
            dotEl.style.background = color.hex;
            dotEl.style.boxShadow = `0 0 0 1.5px ${color.accentHex}, 0 0 10px ${color.accentHex}`;
        }

        const swatchEl = document.getElementById('spectrum-swatch');
        const hexCodeEl = document.getElementById('spectrum-hex-code');
        const modeBadge = document.getElementById('spectrum-mode-badge');
        const valR = document.getElementById('val-r');
        const valG = document.getElementById('val-g');
        const valB = document.getElementById('val-b');
        const sliderH = document.getElementById('slider-h');
        const sliderM = document.getElementById('slider-m');
        const sliderS = document.getElementById('slider-s');

        if (swatchEl) swatchEl.style.background = color.hex;
        if (hexCodeEl) hexCodeEl.textContent = color.hex;
        if (modeBadge) {
            modeBadge.textContent = timeOverride ? 'PREVIEW' : 'LIVE';
            modeBadge.classList.toggle('is-preview', Boolean(timeOverride));
        }
        if (valR) valR.textContent = `${hh}h → ${color.r}`;
        if (valG) valG.textContent = `${mm}m → ${color.g}`;
        if (valB) valB.textContent = `${ss}s → ${color.b}`;
        if (sliderH && document.activeElement !== sliderH) sliderH.value = String(h);
        if (sliderM && document.activeElement !== sliderM) sliderM.value = String(m);
        if (sliderS && document.activeElement !== sliderS) sliderS.value = String(s);
    }

    function update() {
        const now = new Date();
        const targetDate = timeOverride
            ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), timeOverride.h, timeOverride.m, timeOverride.s)
            : now;

        const color = computeTimeColor(targetDate);
        applyPageTheme(color);
        window.TimeColor = color;
        syncStudioUI(targetDate.getHours(), targetDate.getMinutes(), targetDate.getSeconds(), color);
    }

    window.setTimeColorOverride = function (h, m, s) {
        timeOverride = {
            h: Math.max(0, Math.min(23, Number(h) || 0)),
            m: Math.max(0, Math.min(59, Number(m) || 0)),
            s: Math.max(0, Math.min(59, Number(s) || 0))
        };
        update();
    };

    window.clearTimeColorOverride = function () {
        timeOverride = null;
        update();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', update);
    } else {
        update();
    }

    setInterval(update, 1000);
})();
