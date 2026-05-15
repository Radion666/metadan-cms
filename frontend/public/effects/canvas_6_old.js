function effect6(canvas) {
    // Проверяем, что canvas передан и Three.js доступен
    if (!canvas || !window.THREE) return;
    
    // Конфигурация волны
    const SEPARATION = 80;
    const AMOUNT_X = 60;
    const AMOUNT_Y = 40;
    const WAVE_HEIGHT = 50;
    const ANIMATION_SPEED = 0.08;
    
    // Размеры canvas
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    
    // Сцена
    const scene = new THREE.Scene();
    
    // Камера
    const camera = new THREE.PerspectiveCamera(75, width / height, 1, 10000);
    camera.position.set(0, 180, 300);
    
    // Рендерер
    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        canvas: canvas
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(width, height, false);
    
    // Создаем частицы
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = AMOUNT_X * AMOUNT_Y;
    
    const positions = new Float32Array(particlesCount * 3);
    const colors = new Float32Array(particlesCount * 3);
    const sizes = new Float32Array(particlesCount);
    
    // Цвета (синий градиент)
    const colorInner = new THREE.Color(0xffffff); // Синий
    const colorOuter = new THREE.Color(0xffffff); // Голубой
    
    let i = 0, j = 0;
    for (let ix = 0; ix < AMOUNT_X; ix++) {
        for (let iy = 0; iy < AMOUNT_Y; iy++) {
            // Позиции
            positions[i] = ix * SEPARATION - (AMOUNT_X * SEPARATION) / 2; // x
            positions[i + 1] = 0; // y (будет анимироваться)
            positions[i + 2] = iy * SEPARATION - (AMOUNT_Y * SEPARATION) / 2; // z
            
            // Цвета (градиент от центра)
            const distance = Math.sqrt(
                Math.pow(positions[i] / (AMOUNT_X * SEPARATION), 2) + 
                Math.pow(positions[i + 2] / (AMOUNT_Y * SEPARATION), 2)
            );
            const color = colorInner.clone().lerp(colorOuter, distance);
            colors[j] = color.r;
            colors[j + 1] = color.g;
            colors[j + 2] = color.b;
            
            // Размеры
            sizes[i / 3] = 2;
            
            i += 3;
            j += 3;
        }
    }
    
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particlesGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // Материал частиц
    const particlesMaterial = new THREE.PointsMaterial({
        size: 3,
        vertexColors: true,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8
    });
    
    // Система частиц
    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);
    
    // Анимация
    let count = 0;
    let animationId = null;
    
    function animate() {
         if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
        animationId = requestAnimationFrame(animate);
        
        // Обновляем позиции частиц
        const positions = particlesGeometry.attributes.position.array;
        const sizes = particlesGeometry.attributes.size.array;
        
        let i = 0;
        for (let ix = 0; ix < AMOUNT_X; ix++) {
            for (let iy = 0; iy < AMOUNT_Y; iy++) {
                // Волнообразное движение
                positions[i + 1] = Math.sin((ix + count) * 0.3) * WAVE_HEIGHT + 
                                  Math.sin((iy + count) * 0.5) * WAVE_HEIGHT;
                
                // Пульсация размера
                sizes[i / 3] = 2 + Math.sin((ix + count) * 0.2) * 1.5 + 
                               Math.sin((iy + count) * 0.3) * 1.5;
                
                i += 3;
            }
        }
        
        // Помечаем атрибуты для обновления
        particlesGeometry.attributes.position.needsUpdate = true;
        particlesGeometry.attributes.size.needsUpdate = true;
        
        // Вращение камеры (опционально)
        // camera.position.x = Math.sin(count * 0.1) * 200;
        // camera.lookAt(scene.position);
        
        renderer.render(scene, camera);
        
        count += ANIMATION_SPEED;
    }
    
    // Обработка ресайза
    function handleResize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
    }
    
    window.addEventListener('resize', handleResize);
    
    // Запускаем анимацию
    animate();
    
    // Возвращаем функцию для очистки
    return function() {
        cancelAnimationFrame(animationId);
        window.removeEventListener('resize', handleResize);
        
        // Очистка Three.js объектов
        scene.remove(particles);
        particlesGeometry.dispose();
        particlesMaterial.dispose();
        renderer.dispose();
    };
}