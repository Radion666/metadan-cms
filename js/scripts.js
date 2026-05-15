document.addEventListener('DOMContentLoaded', () => {
    // =======================
    // Мобильный эффект
    // =======================
    let regenerateEffect;
    const mobileCanvas = document.getElementById('mobileCanvas');
    if (mobileCanvas) {
        regenerateEffect = effectMobile(mobileCanvas);
    }

    // =======================
    // Инициализация Swiper
    // =======================
   const swiper = new Swiper('.swiper', {
        // direction: 'vertical',   // можно удалить или оставить — на fade не влияет
        slidesPerView: 1,
        spaceBetween: 0,
        mousewheel: { thresholdDelta: 5 },
        speed: 800,
        effect: 'fade',            // вместо 'slide'
        fadeEffect: {
            crossFade: true        // плавное перекрёстное затухание
        },
        allowTouchMove: true,
        resistanceRatio: 0,
        followFinger: false,
        nested: true,
        on: {
            slideChange: function() {
                updateNav(this.activeIndex);
                if (regenerateEffect && window.innerWidth <= 768) regenerateEffect();
            }
        }
    });

    // =======================
    // Навигация по точкам
    // =======================
    const navItems = document.querySelectorAll('.nav-item a');
    function updateNav(index) {
        navItems.forEach((item, i) => {
            const text = item.querySelector('.nav-text');
            const number = item.querySelector('.nav-number');
            text.classList.toggle('active', i === index);
            number.classList.toggle('active', i === index);
        });
    }
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const index = parseInt(item.getAttribute('data-index'));
            swiper.slideTo(index);
        });
    });
    updateNav(0);



    // =======================
    // Аккордеон услуг
    // =======================
    const serviceTitles = document.querySelectorAll('.service-title');
    serviceTitles.forEach(title => {
        title.addEventListener('click', () => {
            const content = title.nextElementSibling;
            const isActive = title.classList.contains('active');
            document.querySelectorAll('.service-content').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.service-title').forEach(el => el.classList.remove('active'));
            if (!isActive) { title.classList.add('active'); content.classList.add('active'); }
        });
    });
    // Открываем вторую услугу по умолчанию
    const secondService = document.querySelectorAll('.service-title')[1];
    const secondContent = secondService?.nextElementSibling;
    secondService?.classList.add('active');
    secondContent?.classList.add('active');

    // =======================
    // Canvas эффекты
    // =======================
    const canvases = document.querySelectorAll('.canvas-effect:not(#mobileCanvas)');
    canvases.forEach((canvas, index) => {
        const effectNum = index + 1;
        const effectFunc = window[`effect${effectNum}`];
        if (effectFunc) effectFunc(canvas);
    });
});
// Инициализация вкладок на первом слайде
const initFirstSlideTabs = () => {
    const firstSlide = document.querySelector('.swiper-slide');
    if (!firstSlide) return;

    const tabLinks = firstSlide.querySelectorAll('.tab-link');
    const tabContents = firstSlide.querySelectorAll('.tab-content');
    
    if (!tabLinks.length || !tabContents.length) return;

    const switchTab = (activeLink) => {
        const tabId = activeLink.getAttribute('data-tab');
        
        // Обновляем активный класс у вкладок
        tabLinks.forEach(link => link.classList.remove('active'));
        activeLink.classList.add('active');
        
        // Переключаем контент
        tabContents.forEach(content => {
            const contentTabId = content.getAttribute('data-tab-content');
            if (contentTabId === tabId) {
                content.classList.add('active');
            } else {
                content.classList.remove('active');
            }
        });
    };

    // Добавляем обработчики кликов
    tabLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.stopPropagation(); // предотвращаем случайные срабатывания Swiper
            switchTab(link);
        });
    });

    // Устанавливаем начальное состояние (аналитика активна)
    const defaultTab = firstSlide.querySelector('.tab-link[data-tab="analytics"]');
    if (defaultTab) {
        switchTab(defaultTab);
    }
};

// Запускаем инициализацию
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFirstSlideTabs);
} else {
    initFirstSlideTabs();
}

// Автоматическое переключение вкладок с учётом видимости слайда
document.addEventListener('DOMContentLoaded', function() {
    const tabLinks = document.querySelectorAll('.tab-link');
    if (!tabLinks.length) return;
    
    // Находим родительский слайд (контейнер с вкладками)
    const tabsContainer = document.querySelector('.s-container'); // или .swiper-slide:first-child .slide-content
    // Лучше: находим первый слайд, который содержит эти табы
    const parentSlide = document.querySelector('.swiper-slide:first-child');
    if (!parentSlide) return;
    
    let currentTabIndex = 0;
    let autoRotateTimer = null;
    let isSlideVisible = true; // по умолчанию считаем, что виден
    
    // Функция активации вкладки
    function activateTab(index) {
        tabLinks.forEach(link => link.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        const newActiveTab = tabLinks[index];
        if (!newActiveTab) return;
        newActiveTab.classList.add('active');
        
        const tabId = newActiveTab.getAttribute('data-tab');
        if (window.switchCanvasEffectByTab) {
    window.switchCanvasEffectByTab(tabId);
}
        const targetContent = document.querySelector(`.tab-content[data-tab-content="${tabId}"]`);
        if (targetContent) targetContent.classList.add('active');
        
        currentTabIndex = index;
        
        // Перезапускаем таймер только если слайд виден
        if (isSlideVisible) resetAutoRotate();
    }
    
    function resetAutoRotate() {
        if (autoRotateTimer) clearTimeout(autoRotateTimer);
        if (!isSlideVisible) return; // не запускаем таймер, если слайд не виден
        autoRotateTimer = setTimeout(() => {
            const nextIndex = (currentTabIndex + 1) % tabLinks.length;
            activateTab(nextIndex);
        }, 6000);
    }
    
    // Обработчики кликов на вкладках
    tabLinks.forEach((link, idx) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentTabIndex === idx) {
                // Перезапускаем анимацию линии
                resetAutoRotate();
                link.classList.remove('active');
                setTimeout(() => link.classList.add('active'), 10);
            } else {
                activateTab(idx);
            }
        });
    });
    
    // Настройка Intersection Observer для слежения за видимостью слайда
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            isSlideVisible = entry.isIntersecting;
            if (isSlideVisible) {
                // Слайд стал виден — запускаем таймер (или перезапускаем)
                resetAutoRotate();
            } else {
                // Слайд скрыт — очищаем таймер
                if (autoRotateTimer) {
                    clearTimeout(autoRotateTimer);
                    autoRotateTimer = null;
                }
            }
        });
    }, { threshold: 0.5 }); // считаем видимым, если хотя бы 50% слайда на экране
    
    observer.observe(parentSlide);
    
    // Запускаем начальное состояние
    const initialActive = document.querySelector('.tab-link.active');
    if (initialActive) {
        currentTabIndex = Array.from(tabLinks).indexOf(initialActive);
    } else {
        activateTab(0);
    }
    
    // Если слайд изначально виден, запускаем таймер
    if (parentSlide.getBoundingClientRect().top < window.innerHeight && parentSlide.getBoundingClientRect().bottom > 0) {
        isSlideVisible = true;
        resetAutoRotate();
    } else {
        isSlideVisible = false;
    }
});


