 function effect5(canvas) {
    // Настройки
    const SPACING = 66;
    const COLOR = 220;
    const DRAG = 0.92;
    const EASE = 0.2;
    const THICKNESS = Math.pow(120, 2);
    const PARTICLE_SIZE = 2;

    // Размеры canvas
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;
    
    // Исправленный расчет количества столбцов и строк
    let COLS = Math.round(w / SPACING);
    let ROWS = Math.round(h / SPACING);
    
    // Корректировка SPACING для точного заполнения
    const ACTUAL_SPACING_X = w / COLS;
    const ACTUAL_SPACING_Y = h / ROWS;
    
    let NUM_PARTICLES = COLS * ROWS;
    let ctx = canvas.getContext('2d');
    let particles = [];
    let mouse = { x: w/2, y: h/2 };
    let running = true;

    // Создаем частицы с новым расчетом позиций
    for (let i = 0; i < NUM_PARTICLES; i++) {
        let col = i % COLS;
        let row = Math.floor(i / COLS);
        
        let x = col * ACTUAL_SPACING_X + ACTUAL_SPACING_X/2;
        let y = row * ACTUAL_SPACING_Y + ACTUAL_SPACING_Y/2;
        
        particles.push({
            x: x, y: y,
            ox: x, oy: y,
            vx: 0, vy: 0
        });
    }

    // Глобальное отслеживание мыши
    document.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    // Анимация
    function animate() {
         if (!canvas.isActive) {
        animId = requestAnimationFrame(animate);
        return;
    }
        if (!running) return;
        
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = `rgb(${COLOR}, ${COLOR}, ${COLOR})`;
        
        for (let i = 0; i < NUM_PARTICLES; i++) {
            let p = particles[i];
            
            let dx = mouse.x - p.x;
            let dy = mouse.y - p.y;
            let distSq = dx*dx + dy*dy;
            
            if (distSq < THICKNESS) {
                let force = -THICKNESS / distSq;
                p.vx += force * dx * 0.01;
                p.vy += force * dy * 0.01;
            }
            
            p.x += (p.vx *= DRAG) + (p.ox - p.x) * EASE;
            p.y += (p.vy *= DRAG) + (p.oy - p.y) * EASE;
            
            ctx.fillRect(
                Math.round(p.x) - PARTICLE_SIZE/2, 
                Math.round(p.y) - PARTICLE_SIZE/2, 
                PARTICLE_SIZE, 
                PARTICLE_SIZE
            );
        }
        
        requestAnimationFrame(animate);
    }
    animate();

    // Ресайз с новым расчетом
    function handleResize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        
        COLS = Math.round(w / SPACING);
        ROWS = Math.round(h / SPACING);
        NUM_PARTICLES = COLS * ROWS;
        
        const ACTUAL_SPACING_X = w / COLS;
        const ACTUAL_SPACING_Y = h / ROWS;
        
        particles = [];
        for (let i = 0; i < NUM_PARTICLES; i++) {
            let col = i % COLS;
            let row = Math.floor(i / COLS);
            
            let x = col * ACTUAL_SPACING_X + ACTUAL_SPACING_X/2;
            let y = row * ACTUAL_SPACING_Y + ACTUAL_SPACING_Y/2;
            
            particles.push({ 
                x, y, 
                ox: x, oy: y, 
                vx: 0, vy: 0 
            });
        }
    }
    window.addEventListener('resize', handleResize);

    return () => {
        running = false;
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('mousemove', handleMouseMove);
    };
}