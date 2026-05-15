/**
 * Менеджер активности canvas для Swiper (fade-эффект)
 * 
 * Задача: для каждого canvas-эффекта на слайдах устанавливает флаг isActive
 * и атрибут data-inactive в зависимости от того, находится ли canvas внутри активного слайда.
 * 
 * Использование:
 * 1. Подключить этот файл в index.html перед всеми canvas-эффектами.
 * 2. В каждом файле эффекта в обработчиках мыши и анимации добавить проверку:
 *    if (!canvas.isActive) return;
 * 
 * Никакой другой код эффектов не меняется.
 */

(function() {
    // Ждём полной загрузки DOM
    function init() {
        const swiperEl = document.querySelector('.swiper');
        if (!swiperEl || !swiperEl.swiper) {
            // Swiper ещё не инициализирован – пробуем снова через 100 мс
            setTimeout(init, 100);
            return;
        }

        const swiper = swiperEl.swiper;
        // Находим все canvas с классом .canvas-effect (включая мобильный)
        const canvases = Array.from(document.querySelectorAll('.canvas-effect'));

        // Функция обновления активности для всех canvas
        function updateAllCanvases() {
            const slides = Array.from(document.querySelectorAll('.swiper-slide'));
            canvases.forEach(canvas => {
                const slide = canvas.closest('.swiper-slide');
                if (!slide) return;
                const slideIndex = slides.indexOf(slide);
                const isActive = (swiper.activeIndex === slideIndex);
                // Устанавливаем свойство на DOM-элемент
                canvas.isActive = isActive;
                // Добавляем/удаляем атрибут для возможного CSS
                if (isActive) {
                    canvas.removeAttribute('data-inactive');
                } else {
                    canvas.setAttribute('data-inactive', 'true');
                }
            });
        }

        // Подписываемся на события Swiper
        swiper.on('slideChange', updateAllCanvases);
        swiper.on('init', updateAllCanvases);
        // Первичный вызов
        updateAllCanvases();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();