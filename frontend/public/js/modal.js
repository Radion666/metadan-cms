// modal.js - универсальный менеджер модалок
(function() {
    let currentModal = null;
    let modalRoot = null;
    let loadedContent = new Map(); // кэш загруженного HTML

    // Создаём корневую структуру модалки один раз
    function createModalRoot() {
        if (modalRoot) return modalRoot;
        const div = document.createElement('div');
        div.className = 'modal';
        div.setAttribute('aria-hidden', 'true');
        div.innerHTML = `
            <div class="modal__overlay"></div>
            <div class="modal__wrapper"></div>
        `;
        document.body.appendChild(div);
        modalRoot = div;
        return modalRoot;
    }

    // Блокировка скролла
    function disableBodyScroll() {
        document.body.style.overflow = 'hidden';
        document.body.style.paddingRight = window.innerWidth - document.documentElement.clientWidth + 'px';
    }

    function enableBodyScroll() {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
    }

    // Загрузка контента модалки из файла /modals/[name].html
   async function loadModalContent(name) {
    if (loadedContent.has(name)) {
        return loadedContent.get(name);
    }
    try {
        const response = await fetch(`/modals/${name}.html`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        let html = await response.text();
        
        // Извлекаем скрипты и сохраняем для последующего выполнения
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        const scripts = tempDiv.querySelectorAll('script');
        scripts.forEach(script => {
            const newScript = document.createElement('script');
            if (script.src) {
                newScript.src = script.src;
            } else {
                newScript.textContent = script.textContent;
            }
            document.body.appendChild(newScript); // выполняем
            script.remove();
        });
        html = tempDiv.innerHTML; // html без скриптов
        
        loadedContent.set(name, html);
        return html;
    } catch (error) {
        console.error(`Ошибка загрузки модалки "${name}":`, error);
        return `<div class="modal__container"><div class="modal__body" style="padding:40px;text-align:center;">Ошибка загрузки содержимого</div></div>`;
    }
}

    // Открыть модалку по имени
   async function openModal(name) {
    const root = createModalRoot();
    if (currentModal === name && root.classList.contains('modal--open')) return;
    
    if (root.classList.contains('modal--open')) {
        await closeModal();
    }
    
    const wrapper = root.querySelector('.modal__wrapper');
    if (!wrapper) return;
    
    wrapper.innerHTML = `<div class="modal__container" style="justify-content:center;align-items:center;">Загрузка...</div>`;
    
    const contentHtml = await loadModalContent(name);
    wrapper.innerHTML = contentHtml;

    // Запускаем скрипты внутри загруженного контента
wrapper.querySelectorAll('script').forEach(oldScript => {
    const newScript = document.createElement('script');
    if (oldScript.src) {
        newScript.src = oldScript.src;
    } else {
        newScript.textContent = oldScript.textContent;
    }
    document.body.appendChild(newScript);
    oldScript.remove();
});
    
    // === ПРИНУДИТЕЛЬНЫЙ REFLOW ===
    // Заставляем браузер пересчитать стили перед добавлением класса
    void wrapper.offsetHeight;  // или wrapper.getBoundingClientRect()
    
    root.classList.add('modal--open');
    root.setAttribute('aria-hidden', 'false');
    disableBodyScroll();
    currentModal = name;
    
    // Повторно привязываем обработчик закрытия (на случай, если он слетел)
    const closeBtn = wrapper.querySelector('.modal__close');
    if (closeBtn) {
        closeBtn.removeEventListener('click', closeModal);
        closeBtn.addEventListener('click', closeModal);
    }
}

    // Закрыть модалку
    async function closeModal() {
        const root = createModalRoot();
        if (!root.classList.contains('modal--open')) return;
        root.classList.remove('modal--open');
        root.setAttribute('aria-hidden', 'true');
        enableBodyScroll();
        currentModal = null;
        // Очищаем содержимое wrapper, но не обязательно
    }

    // Закрытие по Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalRoot && modalRoot.classList.contains('modal--open')) {
            closeModal();
        }
    });

    // Навешиваем обработчики на все кнопки с data-modal
    function bindButtons() {
        const buttons = document.querySelectorAll('[data-modal]');
        buttons.forEach(btn => {
            const modalName = btn.getAttribute('data-modal');
            if (!modalName) return;
            // Убираем старые обработчики, чтобы не дублировать
            btn.removeEventListener('click', window._modalClickHandler);
            const handler = (e) => {
                e.preventDefault();
                e.stopPropagation();
                openModal(modalName);
            };
            btn.addEventListener('click', handler);
            btn._modalClickHandler = handler; // для возможности удаления
        });
    }

    // Инициализация при загрузке DOM и слежение за новыми кнопками
    function init() {
        createModalRoot();
        bindButtons();
        const observer = new MutationObserver(() => bindButtons());
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();