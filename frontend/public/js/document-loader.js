// document-loader.js

document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const docSlug = urlParams.get('doc');

    if (!docSlug) {
        showError('Не указан документ.');
        return;
    }

    // Подсветка активного документа в левой панели
    highlightActiveDoc(docSlug);

    const mdUrl = `content/documents/${docSlug}.md`;

    fetch(mdUrl)
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text();
        })
        .then(markdown => {
            // Установка заголовка страницы из первого H1
            const titleMatch = markdown.match(/^# (.+)$/m);
            if (titleMatch) {
                document.title = titleMatch[1] + ' | Metadan.ru';
            }

            // Рендерим markdown в HTML
            const html = marked.parse(markdown);
            const contentDiv = document.getElementById('document-content');
            contentDiv.innerHTML = html;

            // Добавляем id заголовкам (если их нет)
            addHeadingIds(contentDiv);

            // Генерируем оглавление в правой панели
            const tocList = document.getElementById('toc-list');
            if (tocList) {
                generateToc(contentDiv, tocList);
                setupTocScroll(tocList);
            }
        })
        .catch(error => {
            console.error('Ошибка загрузки:', error);
            showError(`Документ "${docSlug}" не найден.`);
        });
});

function showError(message) {
    const contentDiv = document.getElementById('document-content');
    if (contentDiv) {
        contentDiv.innerHTML = `
            <div style="color: red; padding: 20px; border: 1px solid red; border-radius: 8px;">
                <strong>Ошибка:</strong> ${message}
            </div>`;
    }
}

// Подсветка активного документа в левой панели
function highlightActiveDoc(docSlug) {
    const links = document.querySelectorAll('.doc-nav-link');
    links.forEach(link => {
        const linkDoc = link.getAttribute('data-doc');
        if (linkDoc === docSlug) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Добавление id заголовкам
function addHeadingIds(container) {
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headings.forEach((heading, index) => {
        if (!heading.id) {
            let text = heading.textContent.trim();
            // Генерируем id из текста: убираем спецсимволы, заменяем пробелы на дефисы
            let id = text.toLowerCase()
                .replace(/[^a-zа-яё0-9\s]/g, '')
                .replace(/\s+/g, '-');
            // Если после чистки id пустой, добавляем суффикс
            if (!id) id = `heading-${index}`;
            // Убираем повторяющиеся дефисы
            id = id.replace(/-+/g, '-');
            heading.id = id;
        }
    });
}

// Генерация оглавления
function generateToc(container, tocListElement) {
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    if (headings.length === 0) {
        tocListElement.innerHTML = '<li>Нет заголовков</li>';
        return;
    }

    tocListElement.innerHTML = '';
    headings.forEach(heading => {
        const level = parseInt(heading.tagName[1]); // 1..6
        const text = heading.textContent;
        const id = heading.id;

        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${id}`;
        a.textContent = text;
        a.classList.add('toc-link', `level-${level}`);
        a.addEventListener('click', (e) => {
            e.preventDefault();
            heading.scrollIntoView({ behavior: 'smooth' });
        });
        li.appendChild(a);
        tocListElement.appendChild(li);
    });
}

// Настройка подсветки активного заголовка при скролле
function setupTocScroll(tocListElement) {
    const tocLinks = tocListElement.querySelectorAll('.toc-link');
    const headings = Array.from(document.querySelectorAll('#document-content h1, #document-content h2, #document-content h3, #document-content h4, #document-content h5, #document-content h6'));

    if (headings.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                tocLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, { threshold: 0.5, rootMargin: '0px 0px -20% 0px' });

    headings.forEach(heading => observer.observe(heading));
}