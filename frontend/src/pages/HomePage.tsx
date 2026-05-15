import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

declare global {
  interface Window {
    effect1: (canvas: HTMLCanvasElement) => void
    effect2: (canvas: HTMLCanvasElement) => void
    effect3: (canvas: HTMLCanvasElement) => void
    effect4: (canvas: HTMLCanvasElement) => void
    effect5: (canvas: HTMLCanvasElement) => void
    effect6: (canvas: HTMLCanvasElement) => void
    effectMobile: (canvas: HTMLCanvasElement) => void
    switchCanvasEffectByTab: (tabId: string) => void
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Swiper: any
  }
}

export default function HomePage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const swiperRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const cssFiles = [
      '/style/fonts.css',
      '/style/main.css',
      '/style/mobile.css',
      '/style/slider.css',
      '/style/modal.css',
      '/style/swiper-bundle.min.css',
    ]
    const linkElements: HTMLLinkElement[] = []
    cssFiles.forEach((href) => {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.appendChild(link)
      linkElements.push(link)
    })

    const scripts = [
      '/js/swiper-bundle.min.js',
      '/js/canvas-manager.js',
      '/effects/canvas_1.js',
      '/effects/canvas_2.js',
      '/effects/canvas_3.js',
      '/effects/canvas_4.js',
      '/effects/canvas_5.js',
      '/effects/canvas_6.js',
      '/effects/canvas_mob.js',
    ]

    let loadedCount = 0
    const scriptElements: HTMLScriptElement[] = []

    function onAllScriptsLoaded() {
      const swiperEl = containerRef.current?.querySelector('.swiper') as HTMLElement | null
      if (swiperEl && window.Swiper) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const swiper = new window.Swiper(swiperEl, {
          slidesPerView: 1,
          spaceBetween: 0,
          mousewheel: { thresholdDelta: 5 },
          speed: 800,
          effect: 'fade',
          fadeEffect: { crossFade: true },
          allowTouchMove: true,
          resistanceRatio: 0,
          followFinger: false,
          nested: true,
          on: {
            slideChange: function (this: { activeIndex: number }) {
              updateNav(this.activeIndex)
            },
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any)
        swiperRef.current = swiper

        // Canvas manager
        const canvases = Array.from(document.querySelectorAll('.canvas-effect'))
        function updateAllCanvases() {
          const slides = Array.from(document.querySelectorAll('.swiper-slide'))
          canvases.forEach((canvas) => {
            const slide = canvas.closest('.swiper-slide')
            if (!slide) return
            const slideIndex = slides.indexOf(slide)
            const isActive = swiper.activeIndex === slideIndex
            ;(canvas as HTMLCanvasElement & { isActive: boolean }).isActive = isActive
            if (isActive) {
              canvas.removeAttribute('data-inactive')
            } else {
              canvas.setAttribute('data-inactive', 'true')
            }
          })
        }
        swiper.on('slideChange', updateAllCanvases)
        updateAllCanvases()

        // Canvas effects
        const canvasElements = document.querySelectorAll('.canvas-effect:not(#mobileCanvas)')
        canvasElements.forEach((canvas, index) => {
          const effectNum = index + 1
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const effectFunc = (window as any)[`effect${effectNum}`]
          if (typeof effectFunc === 'function') {
            effectFunc(canvas as HTMLCanvasElement)
          }
        })

        const mobileCanvas = document.getElementById('mobileCanvas') as HTMLCanvasElement | null
        if (mobileCanvas && typeof window.effectMobile === 'function') {
          window.effectMobile(mobileCanvas)
        }

        // Navigation
        const navItems = document.querySelectorAll('.nav-item a')
        function updateNav(index: number) {
          navItems.forEach((item, i) => {
            const text = item.querySelector('.nav-text')
            const number = item.querySelector('.nav-number')
            text?.classList.toggle('active', i === index)
            number?.classList.toggle('active', i === index)
          })
        }
        navItems.forEach((item) => {
          item.addEventListener('click', () => {
            const index = parseInt(item.getAttribute('data-index') || '0')
            swiper.slideTo(index)
          })
        })
        updateNav(0)

        // Mobile tabbar
        const tabbarItems = document.querySelectorAll('.tabbar-item')
        tabbarItems.forEach((item) => {
          item.addEventListener('click', () => {
            const slideIndex = parseInt(item.getAttribute('data-slide') || '0')
            swiper.slideTo(slideIndex)
          })
        })

        // First slide tabs
        initFirstSlideTabs()
        initAutoRotateTabs()
      }

      initAccordion()
      initBurger()
      loadModalScript()
    }

    function loadNextScript() {
      if (loadedCount >= scripts.length) {
        onAllScriptsLoaded()
        return
      }
      const script = document.createElement('script')
      script.src = scripts[loadedCount]
      script.onload = () => {
        loadedCount++
        loadNextScript()
      }
      document.body.appendChild(script)
      scriptElements.push(script)
    }
    loadNextScript()

    function initFirstSlideTabs() {
      const firstSlide = document.querySelector('.swiper-slide')
      if (!firstSlide) return
      const tabLinks = firstSlide.querySelectorAll('.tab-link')
      const tabContents = firstSlide.querySelectorAll('.tab-content')
      if (!tabLinks.length || !tabContents.length) return

      const switchTab = (activeLink: Element) => {
        const tabId = activeLink.getAttribute('data-tab')
        tabLinks.forEach((link) => link.classList.remove('active'))
        activeLink.classList.add('active')
        tabContents.forEach((content) => {
          const contentTabId = content.getAttribute('data-tab-content')
          content.classList.toggle('active', contentTabId === tabId)
        })
        if (tabId && typeof window.switchCanvasEffectByTab === 'function') {
          window.switchCanvasEffectByTab(tabId)
        }
      }

      tabLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
          e.stopPropagation()
          switchTab(link)
        })
      })

      const defaultTab = firstSlide.querySelector('.tab-link[data-tab="analytics"]')
      if (defaultTab) switchTab(defaultTab)
    }

    function initAutoRotateTabs() {
      const tabLinks = document.querySelectorAll('.tab-link')
      if (!tabLinks.length) return
      const parentSlide = document.querySelector('.swiper-slide:first-child')
      if (!parentSlide) return

      let currentTabIndex = 0
      let autoRotateTimer: ReturnType<typeof setTimeout> | null = null
      let isSlideVisible = true

      function activateTab(index: number) {
        tabLinks.forEach((link) => link.classList.remove('active'))
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'))
        const newTab = tabLinks[index]
        if (!newTab) return
        newTab.classList.add('active')
        const tabId = newTab.getAttribute('data-tab')
        if (tabId && typeof window.switchCanvasEffectByTab === 'function') {
          window.switchCanvasEffectByTab(tabId)
        }
        const target = document.querySelector(`.tab-content[data-tab-content="${tabId}"]`)
        if (target) target.classList.add('active')
        currentTabIndex = index
        if (isSlideVisible) resetAutoRotate()
      }

      function resetAutoRotate() {
        if (autoRotateTimer) clearTimeout(autoRotateTimer)
        if (!isSlideVisible) return
        autoRotateTimer = setTimeout(() => {
          activateTab((currentTabIndex + 1) % tabLinks.length)
        }, 6000)
      }

      tabLinks.forEach((link, idx) => {
        link.addEventListener('click', (e) => {
          e.preventDefault()
          if (currentTabIndex === idx) {
            resetAutoRotate()
            link.classList.remove('active')
            setTimeout(() => link.classList.add('active'), 10)
          } else {
            activateTab(idx)
          }
        })
      })

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isSlideVisible = entry.isIntersecting
            if (isSlideVisible) resetAutoRotate()
            else if (autoRotateTimer) { clearTimeout(autoRotateTimer); autoRotateTimer = null }
          })
        },
        { threshold: 0.5 }
      )
      observer.observe(parentSlide)

      const initialActive = document.querySelector('.tab-link.active')
      currentTabIndex = initialActive ? Array.from(tabLinks).indexOf(initialActive) : 0
      if (!initialActive) activateTab(0)
      if (parentSlide.getBoundingClientRect().top < window.innerHeight && parentSlide.getBoundingClientRect().bottom > 0) {
        isSlideVisible = true
        resetAutoRotate()
      } else { isSlideVisible = false }
    }

    function initAccordion() {
      const serviceTitles = document.querySelectorAll('.service-title')
      serviceTitles.forEach((title) => {
        title.addEventListener('click', () => {
          const content = title.nextElementSibling
          const isActive = title.classList.contains('active')
          document.querySelectorAll('.service-content').forEach((el) => el.classList.remove('active'))
          document.querySelectorAll('.service-title').forEach((el) => el.classList.remove('active'))
          if (!isActive && content) { title.classList.add('active'); content.classList.add('active') }
        })
      })
      const second = document.querySelectorAll('.service-title')[1]
      const secondContent = second?.nextElementSibling
      second?.classList.add('active')
      secondContent?.classList.add('active')
    }

    function initBurger() {
      const burgerBtn = document.getElementById('burgerBtn')
      const closeBurger = document.getElementById('closeBurger')
      const burgerMenu = document.getElementById('burgerMenu')
      burgerBtn?.addEventListener('click', () => burgerMenu?.classList.add('burger-menu--open'))
      closeBurger?.addEventListener('click', () => burgerMenu?.classList.remove('burger-menu--open'))
      burgerMenu?.querySelectorAll('a[data-slide]').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault()
          const si = parseInt((link as HTMLElement).getAttribute('data-slide') || '0')
          swiperRef.current?.slideTo(si)
          burgerMenu.classList.remove('burger-menu--open')
        })
      })
    }

    function loadModalScript() {
      const s1 = document.createElement('script')
      s1.src = '/js/modal.js'
      document.body.appendChild(s1)
      scriptElements.push(s1)
      const s2 = document.createElement('script')
      s2.src = '/js/modal-chat.js'
      document.body.appendChild(s2)
      scriptElements.push(s2)
    }

    return () => {
      linkElements.forEach((el) => el.remove())
      scriptElements.forEach((el) => el.remove())
      swiperRef.current?.destroy()
      swiperRef.current = null
    }
  }, [])

  const currentYear = new Date().getFullYear()

  return (
    <div ref={containerRef} style={{ height: '100%', overflow: 'hidden' }}>
      {/* Хедер */}
      <header className="header flex items-center">
        <div className="w-1/3">
          <div className="logo">
            <img src="/svg/logo_vertical.svg" alt="METADAN" width={62} height={37} />
          </div>
        </div>
        <div className="w-1/3 text-center">
          <h6 className="header-title text-[12px]">КОНСТРУКТОРСКОЕ БЮРО</h6>
        </div>
        <div className="w-1/3 flex justify-end">
          <button className="btn btn-sys desktop-only" data-modal="contact">ОБСУДИТЬ ПРОЕКТ</button>
          <button className="burger-btn mobile-only" id="burgerBtn" aria-label="Меню">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      {/* Слайдер */}
      <div className="swiper">
        <div className="swiper-wrapper">
          <div className="swiper-slide">
            <canvas id="canvas1" className="canvas-effect"></canvas>
            <div className="slide-content">
              <div className="s-container flex items-center gap-2 mb-10 text-readable">
                <span data-tab="analytics" className="tab-link active">АНАЛИТИКА</span>
                <span className="sys-color mx-[20px] divider">|</span>
                <span data-tab="architecture" className="tab-link">АРХИТЕКТУРА</span>
                <span className="sys-color mx-[20px] divider">|</span>
                <span data-tab="admin" className="tab-link">АДМИНИСТРИРОВАНИЕ</span>
              </div>
              <div className="tab-contents">
                <div data-tab-content="analytics" className="tab-content active text-readable">
                  <h1 className="text-[70px] leading-[1.1] mb-[25px]">
                    <span className="sys-color block">РЕШАЕМ</span>
                    <span className="block">ЦИФРОВЫЕ</span>
                    <span className="block">ПРОБЛЕМЫ</span>
                  </h1>
                  <div className="btn-group">
                    <button className="btn btn-sys" data-modal="contact">Заказать аудит</button>
                  </div>
                </div>
                <div data-tab-content="architecture" className="tab-content">
                  <h1 className="text-[70px] leading-[1.1] mb-[25px]">
                    <span className="sys-color block">СРАЗУ</span>
                    <span className="block">ДЕЛАЕМ</span>
                    <span className="block">ПРАВИЛЬНО</span>
                  </h1>
                  <div className="btn-group">
                    <button className="btn btn-sys">Обсудить проект</button>
                  </div>
                </div>
                <div data-tab-content="admin" className="tab-content">
                  <h1 className="text-[70px] leading-[1.1] mb-[25px]">
                    <span className="sys-color block">ДЕРЖИМ</span>
                    <span className="block">РУКУ</span>
                    <span className="block">НА ПУЛЬСЕ</span>
                  </h1>
                  <div className="btn-group">
                    <button className="btn btn-sys">Проконсультироваться</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="swiper-slide">
            <canvas id="canvas2" className="canvas-effect"></canvas>
            <div className="slide-content">
              <h1 className="text-[70px] leading-[1.1] mb-[25px]">
                <span className="sys-color block">НАДЕЖНЫЕ СИСТЕМЫ</span>
                <span className="block">СТАБИЛЬНЫЙ БИЗНЕС</span>
              </h1>
              <h6 className="text-[16px] max-w-xl sys-color mb-4">НАША ФИЛОСОФИЯ:</h6>
              <p className="text-[16px]">Создаём практичные и удобные решения,<br />балансируя между функциональностью и простотой.</p>
              <h6 className="text-[14px] max-w-xl mb-10 mt-4">
                <span>ПОЙМЁМ</span>
                <span className="sys-color mx-[20px] divider">|</span>
                <span>СПРОЕКТИРУЕМ</span>
                <span className="sys-color mx-[20px] divider">|</span>
                <span>ЗАПУСТИМ</span>
              </h6>
            </div>
          </div>

          <div className="swiper-slide">
            <canvas id="canvas3" className="canvas-effect"></canvas>
            <div className="slide-content">
              <div className="flex">
                <div className="services-accordion max-w-3xl w-full pt-40">
                  <div className="service-item mb-8">
                    <h1 className="service-title text-[32px] cursor-pointer text-gray-400 transition-all duration-300 pb-3">1. Аналитика и аудит процессов</h1>
                    <div className="service-content pt-2 pl-2">
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Бизнес-анализ и проектирование</h5>
                          <p className="text-[16px]">Комплексный анализ бизнес-процессов и разработка оптимальных решений.</p>
                        </div>
                      </div>
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg><use href="/svg/sprite.svg#icon-2"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Технический аудит IT-инфраструктуры</h5>
                          <p className="text-[16px]">Оценка текущего состояния систем и рекомендации по оптимизации.</p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon"><use href="/svg/sprite.svg#icon-3"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Прототипирование и UX/UI анализ</h5>
                          <p className="text-[16px]">Создание интерактивных прототипов и анализ пользовательских сценариев.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="service-item mb-8">
                    <h1 className="service-title text-[32px] cursor-pointer text-white transition-all duration-300 pb-3">2. Архитектура и Разработка ПО</h1>
                    <div className="service-content active pt-2 pl-2">
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Web-приложения любой сложности</h5>
                          <p className="text-[16px]">Полный цикл разработки: от проектирования до внедрения и поддержки.</p>
                        </div>
                      </div>
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Мобильные приложения</h5>
                          <p className="text-[16px]">Кроссплатформенные решения для iOS и Android. Единая кодовая база — экономия времени и бюджета.</p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Доработка и оптимизация Legacy-кода</h5>
                          <p className="text-[16px]">Рефакторинг, улучшение производительности и поддержка старых систем.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="service-item mb-8">
                    <h1 className="service-title text-[32px] cursor-pointer text-gray-400 transition-all duration-300 pb-3">3. Администрирование и безопасность</h1>
                    <div className="service-content pt-2 pl-2">
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">DevOps и облачные решения</h5>
                          <p className="text-[16px]">Настройка CI/CD, автоматизация развертывания и мониторинга.</p>
                        </div>
                      </div>
                      <div className="flex items-start mb-6">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Защита данных и кибербезопасность</h5>
                          <p className="text-[16px]">Аудит уязвимостей, настройка систем защиты и политик безопасности.</p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                        <div>
                          <h5 className="sys-color text-[20px] mb-1">Техническая поддержка 24/7</h5>
                          <p className="text-[16px]">Круглосуточный мониторинг и оперативное решение проблем.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="swiper-slide">
            <canvas id="canvas4" className="canvas-effect"></canvas>
            <div className="slide-content">
              <div className="flex flex-col max-w-3xl w-full pt-40">
                <h1 className="service-title text-[32px] text-white transition-all duration-300 pb-6">ПОРТФОЛИО</h1>
                <div className="flex items-start mb-6">
                  <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                  <div>
                    <h5 className="sys-color text-[20px] mb-1"><a href="/portfolio/mini_app/friday.html" target="_blank" rel="noopener noreferrer">Калькулятор пятниц</a></h5>
                    <p className="text-[16px]">Простой и наглядный инструмент для расчёта дат и событий.</p>
                  </div>
                </div>
                <div className="flex items-start mb-6">
                  <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                  <div>
                    <h5 className="sys-color text-[20px] mb-1"><a href="/portfolio/mini_app/autominer.html" target="_blank" rel="noopener noreferrer">Робот-сапёр с ИИ</a></h5>
                    <p className="text-[16px]">Интерактивный проект с обучаемым ИИ для демонстрации возможностей алгоритмов.</p>
                  </div>
                </div>
                <div className="flex items-start mb-6">
                  <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                  <div>
                    <h5 className="sys-color text-[20px] mb-1"><a href="/portfolio/mini_app/calculation_weighted_average.html" target="_blank" rel="noopener noreferrer">Калькулятор средневзвешенного</a></h5>
                    <p className="text-[16px]">Удобный инструмент для анализа и расчётов с практическим применением.</p>
                  </div>
                </div>
                <div className="flex items-start mb-6">
                  <div className="service-icon mr-4 mt-1 w-6 h-6"><svg className="service-icon w-6 h-6 text-[var(--color-accent)]"><use href="/svg/sprite.svg#icon-1"></use></svg></div>
                  <div>
                    <h5 className="sys-color text-[20px] mb-1"><a href="/portfolio/mini_app/hruman.html" target="_blank" rel="noopener noreferrer">Дашборд текучки кадров</a></h5>
                    <p className="text-[16px]">Анализ текучки кадров (пример дашборда)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="swiper-slide">
            <canvas id="canvas5" className="canvas-effect"></canvas>
            <div className="slide-content">
              <h2 className="text-[40px] mb-6">Блог: Цифровая динамика | Corvin Group</h2>
              <p className="text-[14px] max-w-xl mb-6">
                Практика, кейсы и аналитика по IT, цифровой трансформации, HR, аналитике и бизнес-процессам. Инструменты, гайды и решения для компаний любого масштаба.
              </p>
              <div className="btn-group">
                <a href="https://t.me/+RWgqvTGzam0xZDgy" target="_blank" rel="noopener noreferrer" className="btn btn-sys">Читать</a>
              </div>
            </div>
          </div>

          <div className="swiper-slide">
            <canvas id="canvas6" className="canvas-effect"></canvas>
            <div className="slide-content">
              <h2 className="text-[40px] mb-6">КОНТАКТЫ</h2>
              <p className="text-[16px] max-w-xl">Свяжитесь с нами удобным для вас способом:</p>
              <ul className="contact-list text-[16px] max-w-xl mb-6">
                <li>Телефон: <a href="tel:+79953620536">+7 (995) 362-05-36</a></li>
                <li>Email: <a href="mailto:corvinuns@inbox.ru">corvinuns@inbox.ru</a></li>
                <li>Telegram: <a href="https://t.me/radion_c" target="_blank" rel="noopener noreferrer">@radion_c</a></li>
                <li>Юр. лицо: ООО "Корвин Групп", ИНН 1650415300</li>
              </ul>
              <div className="btn-group">
                <button className="btn btn-sys" data-modal="contact">Написать нам</button>
              </div>
              <div className="documents-links mt-8 pt-4">
                <h2 className="text-[20px] mb-4">Документы</h2>
                <ul className="space-y-2">
                  <li><Link to="/docs/terms" className="text-white hover:text-[var(--color-accent)] transition-colors">Пользовательское соглашение</Link></li>
                  <li><Link to="/docs/privacy" className="text-white hover:text-[var(--color-accent)] transition-colors">Политика конфиденциальности</Link></li>
                  <li><Link to="/docs/legal" className="text-white hover:text-[var(--color-accent)] transition-colors">Юридическая информация</Link></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Футер */}
      <footer className="footer flex items-center">
        <div className="w-1/2">
          <p className="text-[16px]">© {currentYear} LLC Corvin Group</p>
        </div>
        <div className="w-1/2 flex justify-end"></div>
      </footer>

      {/* Навигация desktop */}
      <nav className="fixed right-[60px] top-1/2 transform -translate-y-1/2 z-50 hidden md:block">
        <ul className="space-y-6 text-readable">
          <li className="nav-item flex items-center justify-end"><a data-index="0" className="flex items-center cursor-pointer"><span className="nav-text active">Главная </span><span className="nav-number active"> 00</span></a></li>
          <li className="nav-item flex items-center justify-end"><a data-index="1" className="flex items-center cursor-pointer"><span className="nav-text">О нас </span><span className="nav-number"> 01</span></a></li>
          <li className="nav-item flex items-center justify-end"><a data-index="2" className="flex items-center cursor-pointer"><span className="nav-text">Услуги </span><span className="nav-number"> 02</span></a></li>
          <li className="nav-item flex items-center justify-end"><a data-index="3" className="flex items-center cursor-pointer"><span className="nav-text">Портфолио </span><span className="nav-number"> 03</span></a></li>
          <li className="nav-item flex items-center justify-end"><a data-index="4" className="flex items-center cursor-pointer"><span className="nav-text">Блог </span><span className="nav-number"> 04</span></a></li>
          <li className="nav-item flex items-center justify-end"><a data-index="5" className="flex items-center cursor-pointer"><span className="nav-text">Контакты </span><span className="nav-number"> 05</span></a></li>
        </ul>
      </nav>

      {/* Мобильный таббар */}
      <div className="mobile-tabbar">
        <div className="tabbar-item" data-slide="0">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2h-5v-8H9v8H5a2 2 0 0 1-2-2z" /></svg>
          <span>Главная</span>
        </div>
        <div className="tabbar-item" data-slide="1">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M5 20v-4a7 7 0 0 1 14 0v4" /></svg>
          <span>О нас</span>
        </div>
        <div className="tabbar-item" data-slide="2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 3v4M8 3v4" /></svg>
          <span>Услуги</span>
        </div>
        <div className="tabbar-item" data-slide="5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.78.33 1.54.6 2.28a2 2 0 0 1-.45 2.11l-1.62 1.62a16 16 0 0 0 6 6l1.62-1.62a2 2 0 0 1 2.11-.45c.74.27 1.5.47 2.28.6A2 2 0 0 1 22 16.92z" /></svg>
          <span>Контакты</span>
        </div>
      </div>

      {/* Бургер-меню */}
      <div id="burgerMenu" className="burger-menu">
        <div className="burger-menu-header">
          <span>Меню</span>
          <button id="closeBurger">✕</button>
        </div>
        <ul>
          <li><a href="#" data-slide="0">Главная</a></li>
          <li><a href="#" data-slide="1">О нас</a></li>
          <li><a href="#" data-slide="2">Услуги</a></li>
          <li><a href="#" data-slide="3">Портфолио</a></li>
          <li><a href="#" data-slide="4">Блог (Telegram)</a></li>
          <li><a href="#" data-slide="5">Контакты</a></li>
          <li><hr /></li>
          <li><Link to="/docs/terms">Пользовательское соглашение</Link></li>
          <li><Link to="/docs/privacy">Политика конфиденциальности</Link></li>
          <li><a href="https://t.me/+RWgqvTGzam0xZDgy" target="_blank" rel="noopener noreferrer">Telegram-канал</a></li>
        </ul>
      </div>
    </div>
  )
}