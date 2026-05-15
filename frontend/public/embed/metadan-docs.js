/**
 * Metadan Docs Embed Script
 * Подключение документов на внешних сайтах
 *
 * Использование:
 * <script src="https://metadan.ru/embed/metadan-docs.js"
 *         data-key="YOUR_API_KEY"
 *         data-doc="terms"
 *         data-target="#doc-container">
 * </script>
 */
(function () {
  var script = document.currentScript;
  if (!script) return;

  var API_BASE = script.src.replace('/embed/metadan-docs.js', '');
  var apiKey = script.getAttribute('data-key');
  var docSlug = script.getAttribute('data-doc');
  var targetSelector = script.getAttribute('data-target') || '#metadan-doc';

  if (!apiKey || !docSlug) {
    console.error('[Metadan Docs] Укажите data-key и data-doc атрибуты');
    return;
  }

  var container = document.querySelector(targetSelector);
  if (!container) {
    // Если контейнер не найден, создаём его после скрипта
    container = document.createElement('div');
    container.id = targetSelector.replace('#', '');
    script.parentNode.insertBefore(container, script.nextSibling);
  }

  // Показать загрузку
  container.innerHTML = '<div style="padding:20px;color:#888;">Загрузка документа...</div>';

  fetch(API_BASE + '/embed/' + docSlug + '?key=' + encodeURIComponent(apiKey), {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (data) {
      // Базовые стили для документа
      var styles = document.createElement('style');
      styles.textContent = [
        '.metadan-doc { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.7; }',
        '.metadan-doc h1 { font-size: 2em; margin: 0 0 0.5em; }',
        '.metadan-doc h2 { font-size: 1.5em; margin: 1.5em 0 0.5em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }',
        '.metadan-doc h3 { font-size: 1.25em; margin: 1em 0 0.5em; }',
        '.metadan-doc p { margin: 0.5em 0; }',
        '.metadan-doc ul, .metadan-doc ol { margin: 0.5em 0; padding-left: 2em; }',
        '.metadan-doc a { color: #0066cc; }',
        '.metadan-doc code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; }',
        '.metadan-doc pre { background: #f5f5f5; padding: 16px; border-radius: 6px; overflow-x: auto; }',
        '.metadan-doc blockquote { border-left: 3px solid #ddd; margin: 1em 0; padding: 0.5em 1em; color: #666; }',
        '.metadan-doc table { border-collapse: collapse; width: 100%; margin: 1em 0; }',
        '.metadan-doc th, .metadan-doc td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }',
        '.metadan-doc th { background: #f5f5f5; }',
        '.metadan-doc-footer { margin-top: 2em; padding-top: 1em; border-top: 1px solid #eee; font-size: 0.85em; color: #999; }',
      ].join('\n');
      document.head.appendChild(styles);

      container.innerHTML =
        '<div class="metadan-doc">' +
          data.html +
          '<div class="metadan-doc-footer">Предоставлено <a href="' + API_BASE + '" target="_blank">Metadan.ru</a></div>' +
        '</div>';

      document.title = data.title + ' | Metadan.ru';
    })
    .catch(function (err) {
      container.innerHTML =
        '<div style="padding:20px;color:#c00;border:1px solid #c00;border-radius:6px;">' +
          '<strong>Ошибка загрузки документа:</strong> ' + err.message +
        '</div>';
    });
})();