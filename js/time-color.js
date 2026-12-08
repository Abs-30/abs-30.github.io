/**
 * Proportional Scaling (Full RGB Spectrum) Time-to-Color Engine
 * Maps current local time (HH:MM:SS) to #000000 - #FFFFFF:
 *   Red   = round((Hours / 23) * 255)
 *   Green = round((Minutes / 59) * 255)
 *   Blue  = round((Seconds / 59) * 255)
 *
 * Applies the computed color intelligently per page theme:
 * - Dark 3D theme (index.html): updates --accent-cyan, --time-color, and --time-color-contrast
 * - Light theme (index_1.html, project1.html): updates --primary-color, --sidebar-hover, --time-color, and --time-color-contrast
 */
(function () {
    function toHex(value) {
        return value.toString(16).padStart(2, '0').toUpperCase();
    }

    function computeTimeColor(date = new Date()) {
        const hours = date.getHours();
        const minutes = date.getMinutes();
        const seconds = date.getSeconds();

        const r = Math.round((hours / 23) * 255);
        const g = Math.round((minutes / 59) * 255);
        const b = Math.round((seconds / 59) * 255);

        const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const contrastText = luminance > 0.55 ? '#0a0d12' : '#ffffff';

        return { r, g, b, hex, luminance, contrastText };
    }

    function applyPageTheme(color) {
        const root = document.documentElement;
        const { r, g, b, hex, contrastText } = color;

        root.style.setProperty('--time-color', hex);
        root.style.setProperty('--time-color-rgb', `${r}, ${g}, ${b}`);
        root.style.setProperty('--time-color-contrast', contrastText);

        // Detect page theme by checking which CSS variables are in use
        const computed = getComputedStyle(root);
        const isDark3DPage = computed.getPropertyValue('--bg-primary').trim() !== '';

        if (isDark3DPage) {
            // index.html (3D dark theme)
            root.style.setProperty('--accent-cyan', hex);
        } else {
            // index_1.html & project1.html (light theme)
            root.style.setProperty('--primary-color', hex);
            root.style.setProperty('--sidebar-hover', `rgba(${r}, ${g}, ${b}, 0.12)`);
        }
    }

    function update() {
        const color = computeTimeColor();
        applyPageTheme(color);
        window.TimeColor = color;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', update);
    } else {
        update();
    }

    // Update every second to stay synchronized with the full RGB spectrum
    setInterval(update, 1000);
})();
