// Keeps every copyright year current: fills each <span data-year> with this year.
// The HTML holds a fallback year for visitors without JavaScript.
document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
