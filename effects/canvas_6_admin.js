function effect6(canvas) {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ---------- ПАРАМЕТРЫ ПО УМОЛЧАНИЮ (обновлены) ----------
    const params = {
        // Геометрия сетки
        spacingX: 81,
        spacingZ: 33,
        gridWidth: 50,
        gridDepth: 24,
        
        // Позиционирование и перспектива
        horizonY: 0.59,
        scaleNear: 2.0,
        scaleFar: 0.3,
        offsetX: 0,
        offsetY: 0,
        gridOffsetX: 0,
        gridOffsetZ: -6,
        rotationYawDeg: 0,
        tiltXDeg: 0,
        tiltZDeg: -12,
        
        // Волны (основные)
        waveAmp: 55,
        waveFreqX: 0.24,
        waveFreqZ: 0.59,
        waveSpeed: 0.041,
        waveTimeScale: 0.8,
        
        // Вторая гармоника
        waveSecondaryAmp: 1.4,
        waveSecondaryFreq: 1.75,
        
        // Типы волн (0=sin, 1=cos, 2=треугольная, 3=пилообразная)
        waveTypePrimary: 0,
        waveTypeSecondary: 0,
        
        // Радиальная волна
        waveRadialAmp: 0,
        waveRadialFreq: 0.1,
        
        // Шумовая компонента
        waveNoiseAmp: 0,
        
        // Частицы
        baseSize: 3,
        opacity: 0.74,
        
        // Цвета (все белые)
        colorNearR: 255,
        colorNearG: 255,
        colorNearB: 255,
        colorFarR: 255,
        colorFarG: 255,
        colorFarB: 255,
        
        showPanel: true,
    };

    // ---------- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ДЛЯ ВОЛН ----------
    function getWaveValue(phase, type) {
        const twoPi = Math.PI * 2;
        let t = phase % twoPi;
        if (t < 0) t += twoPi;
        
        switch(type) {
            case 0: return Math.sin(phase);
            case 1: return Math.cos(phase);
            case 2: {
                const norm = t / twoPi;
                return 4 * Math.abs(norm - 0.5) - 1;
            }
            case 3: {
                const norm = t / twoPi;
                return 2 * norm - 1;
            }
            default: return Math.sin(phase);
        }
    }
    
    // ---------- ПЕРЕМЕННЫЕ ----------
    let width, height;
    let animationId = null;
    let points = [];
    let time = 0;
    let needsRebuild = true;
    let panelDiv = null;
    let panelCollapsed = false;

    // ---------- ПОСТРОЕНИЕ СЕТКИ ----------
    function rebuildGrid() {
        const startX = - (params.gridWidth * params.spacingX) / 2;
        const startZ = 0;
        const newPoints = [];
        for (let i = 0; i < params.gridWidth; i++) {
            for (let j = 0; j < params.gridDepth; j++) {
                const x = startX + i * params.spacingX;
                const z = startZ + j * params.spacingZ;
                newPoints.push({ x, z, i, j });
            }
        }
        points = newPoints;
        needsRebuild = false;
    }

    // ---------- ПЕРСПЕКТИВНАЯ ПРОЕКЦИЯ ----------
    function project(x, z) {
        const maxDepth = params.gridDepth * params.spacingZ;
        const horizonY = height * params.horizonY;
        const t = Math.min(1, z / maxDepth);
        const scale = params.scaleNear * (1 - t) + params.scaleFar * t;
        const screenX = width / 2 + x * scale + params.offsetX;
        const screenY = horizonY + (height - horizonY) * (1 - t) + params.offsetY;
        return { x: screenX, y: screenY, scale };
    }

    // ---------- ВЫЧИСЛЕНИЕ ВОЛНОВОГО СМЕЩЕНИЯ ----------
    function computeWaveOffset(p, timeScaled, xRot, zRot) {
        // Основная волна (по индексам сетки)
        const phase1 = p.i * params.waveFreqX + timeScaled;
        const wave1 = getWaveValue(phase1, params.waveTypePrimary) * params.waveAmp;
        
        // Вторая гармоника
        const phase2 = p.j * params.waveFreqZ + timeScaled * params.waveSecondaryFreq;
        const wave2 = getWaveValue(phase2, params.waveTypeSecondary) * (params.waveAmp * params.waveSecondaryAmp);
        
        let offset = (wave1 + wave2) * (1 - p.j / params.gridDepth * 0.5);
        
        // Радиальная волна
        if (params.waveRadialAmp !== 0) {
            const centerX = 0;
            const centerZ = (params.gridDepth * params.spacingZ) / 2;
            const dx = xRot - centerX;
            const dz = zRot - centerZ;
            const dist = Math.hypot(dx, dz);
            const radialPhase = dist * params.waveRadialFreq - timeScaled;
            const radialWave = Math.sin(radialPhase) * params.waveRadialAmp;
            offset += radialWave;
        }
        
        // Шумовая компонента
        if (params.waveNoiseAmp !== 0) {
            const noise = Math.sin(p.i * 0.8 + timeScaled * 1.5) *
                          Math.cos(p.j * 0.6 + timeScaled * 1.2) *
                          params.waveNoiseAmp;
            offset += noise;
        }
        
        return offset;
    }

    // ---------- АНИМАЦИЯ ----------
    function animate() {
        if (!canvas.isActive) {
            animationId = requestAnimationFrame(animate);
            return;
        }
        
        if (needsRebuild) rebuildGrid();
        
        const timeScaled = time;
        time += params.waveSpeed * params.waveTimeScale;
        
        ctx.clearRect(0, 0, width, height);
        
        const yawRad = params.rotationYawDeg * Math.PI / 180;
        const cosYaw = Math.cos(yawRad);
        const sinYaw = Math.sin(yawRad);
        const tiltXRad = params.tiltXDeg * Math.PI / 180;
        const tiltZRad = params.tiltZDeg * Math.PI / 180;
        const tanTiltX = Math.tan(tiltXRad);
        const tanTiltZ = Math.tan(tiltZRad);
        
        for (const p of points) {
            let x = p.x + params.gridOffsetX;
            let z = p.z + params.gridOffsetZ;
            
            const xRot = x * cosYaw - z * sinYaw;
            const zRot = x * sinYaw + z * cosYaw;
            
            const { x: screenX, y: screenY, scale } = project(xRot, zRot);
            
            const tiltOffsetY = (xRot * tanTiltX + zRot * tanTiltZ) * scale;
            const waveOffset = computeWaveOffset(p, timeScaled, xRot, zRot) * scale;
            
            const finalX = screenX;
            const finalY = screenY + tiltOffsetY + waveOffset;
            
            const size = params.baseSize * scale;
            const half = size / 2;
            
            const t = p.j / params.gridDepth;
            const r = Math.floor(params.colorNearR * (1 - t) + params.colorFarR * t);
            const g = Math.floor(params.colorNearG * (1 - t) + params.colorFarG * t);
            const b = Math.floor(params.colorNearB * (1 - t) + params.colorFarB * t);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${params.opacity})`;
            
            ctx.fillRect(finalX - half, finalY - half, size, size);
        }
        
        animationId = requestAnimationFrame(animate);
    }

    // ---------- ЭКСПОРТ НАСТРОЕК ----------
    function exportSettings() {
        const settings = { ...params };
        delete settings.showPanel;
        const dataStr = JSON.stringify(settings, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'effect6_settings.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ---------- ПАНЕЛЬ УПРАВЛЕНИЯ ----------
    function createControlPanel() {
        if (panelDiv) return;
        
        panelDiv = document.createElement('div');
        panelDiv.id = 'effect6-panel';
        panelDiv.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(0,0,0,0.8);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            padding: 12px;
            color: #fff;
            font-family: monospace;
            font-size: 12px;
            z-index: 10000;
            width: 300px;
            max-height: 80vh;
            overflow-y: auto;
            border: 1px solid rgba(255,255,255,0.25);
            transition: all 0.2s ease;
            pointer-events: auto;
        `;
        
        const header = document.createElement('div');
        header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; cursor: move;';
        header.innerHTML = '<strong>⚙️ Волны 3D • расширенные настройки</strong> <span id="panel-toggle" style="cursor:pointer;">[−]</span>';
        panelDiv.appendChild(header);
        
        const content = document.createElement('div');
        content.id = 'panel-content';
        panelDiv.appendChild(content);
        
        function addSlider(label, param, min, max, step, isInt = false, callback = null) {
            const div = document.createElement('div');
            div.style.marginBottom = '10px';
            const labelSpan = document.createElement('span');
            labelSpan.innerText = label + ': ';
            labelSpan.style.display = 'inline-block';
            labelSpan.style.width = '150px';
            const valueSpan = document.createElement('span');
            valueSpan.style.float = 'right';
            const input = document.createElement('input');
            input.type = 'range';
            input.min = min;
            input.max = max;
            input.step = step;
            input.value = params[param];
            input.style.width = '100%';
            
            const update = () => {
                let val = parseFloat(input.value);
                if (isInt) val = Math.round(val);
                params[param] = val;
                valueSpan.innerText = isInt ? Math.round(val) : val.toFixed(2);
                if (param === 'spacingX' || param === 'spacingZ' || param === 'gridWidth' || param === 'gridDepth') {
                    needsRebuild = true;
                }
                if (callback) callback(val);
            };
            input.addEventListener('input', update);
            update();
            
            div.appendChild(labelSpan);
            div.appendChild(valueSpan);
            div.appendChild(input);
            content.appendChild(div);
        }
        
        function addSelect(label, param, options) {
            const div = document.createElement('div');
            div.style.marginBottom = '10px';
            const labelSpan = document.createElement('span');
            labelSpan.innerText = label + ': ';
            labelSpan.style.display = 'inline-block';
            labelSpan.style.width = '150px';
            const select = document.createElement('select');
            select.style.width = 'calc(100% - 160px)';
            select.style.float = 'right';
            for (let [val, text] of Object.entries(options)) {
                const opt = document.createElement('option');
                opt.value = val;
                opt.innerText = text;
                if (params[param] == val) opt.selected = true;
                select.appendChild(opt);
            }
            select.addEventListener('change', () => {
                params[param] = parseInt(select.value);
            });
            div.appendChild(labelSpan);
            div.appendChild(select);
            content.appendChild(div);
        }
        
        function addColor(label, paramR, paramG, paramB) {
            const div = document.createElement('div');
            div.style.marginBottom = '12px';
            div.innerHTML = `<span style="display:inline-block; width:150px;">${label}:</span>`;
            const colorPreview = document.createElement('div');
            colorPreview.style.cssText = 'display:inline-block; width:20px; height:20px; border:1px solid #fff; margin-left:8px; vertical-align:middle;';
            const updateColor = () => {
                colorPreview.style.backgroundColor = `rgb(${params[paramR]}, ${params[paramG]}, ${params[paramB]})`;
            };
            function addChannel(channelName, param, min, max) {
                const row = document.createElement('div');
                row.style.marginTop = '4px';
                row.innerHTML = `<span style="display:inline-block; width:40px;">${channelName}:</span>`;
                const input = document.createElement('input');
                input.type = 'range';
                input.min = min;
                input.max = max;
                input.step = 1;
                input.value = params[param];
                input.style.width = 'calc(100% - 50px)';
                input.addEventListener('input', () => {
                    params[param] = parseInt(input.value);
                    updateColor();
                });
                row.appendChild(input);
                div.appendChild(row);
            }
            addChannel('R', paramR, 0, 255);
            addChannel('G', paramG, 0, 255);
            addChannel('B', paramB, 0, 255);
            updateColor();
            content.appendChild(div);
        }
        
        // Группы настроек
        addSlider('Расст. X (spacingX)', 'spacingX', 10, 120, 1, true);
        addSlider('Расст. Z (spacingZ)', 'spacingZ', 8, 100, 1, true);
        addSlider('Кол-во по X', 'gridWidth', 10, 80, 1, true);
        addSlider('Кол-во по Z', 'gridDepth', 5, 50, 1, true);
        addSlider('Горизонт', 'horizonY', 0.3, 0.9, 0.01);
        addSlider('Масштаб ближних', 'scaleNear', 0.5, 3.0, 0.01);
        addSlider('Масштаб дальних', 'scaleFar', 0.1, 1.5, 0.01);
        addSlider('Сдвиг экрана X', 'offsetX', -400, 400, 1, true);
        addSlider('Сдвиг экрана Y', 'offsetY', -200, 200, 1, true);
        addSlider('Сдвиг сетки X', 'gridOffsetX', -500, 500, 1, true);
        addSlider('Сдвиг сетки Z', 'gridOffsetZ', -400, 400, 1, true);
        addSlider('Поворот Yaw (град)', 'rotationYawDeg', -180, 180, 1, true);
        addSlider('Наклон X (град)', 'tiltXDeg', -60, 60, 1, true);
        addSlider('Наклон Z (град)', 'tiltZDeg', -60, 60, 1, true);
        addSlider('Амплитуда волн', 'waveAmp', 0, 120, 1);
        addSlider('Частота X', 'waveFreqX', 0.05, 1.2, 0.01);
        addSlider('Частота Z', 'waveFreqZ', 0.1, 1.5, 0.01);
        addSlider('Скорость волн', 'waveSpeed', 0.005, 0.3, 0.002);
        addSlider('Множитель времени', 'waveTimeScale', 0.2, 3.0, 0.05);
        addSelect('Тип основной волны', 'waveTypePrimary', {0:'Синус', 1:'Косинус', 2:'Треугольная', 3:'Пила'});
        addSlider('Ампл. 2-й гарм.', 'waveSecondaryAmp', 0, 2.5, 0.01);
        addSlider('Частота 2-й гарм.', 'waveSecondaryFreq', 0.5, 4.0, 0.05);
        addSelect('Тип 2-й гармоники', 'waveTypeSecondary', {0:'Синус', 1:'Косинус', 2:'Треугольная', 3:'Пила'});
        addSlider('Рад. волна (ампл.)', 'waveRadialAmp', 0, 80, 1);
        addSlider('Рад. волна (частота)', 'waveRadialFreq', 0.1, 2.5, 0.02);
        addSlider('Шум (амплитуда)', 'waveNoiseAmp', 0, 60, 1);
        addSlider('Размер частиц', 'baseSize', 1, 12, 0.5);
        addSlider('Непрозрачность', 'opacity', 0.3, 1.0, 0.01);
        addColor('Цвет ближних', 'colorNearR', 'colorNearG', 'colorNearB');
        addColor('Цвет дальних', 'colorFarR', 'colorFarG', 'colorFarB');
        
        const btnGroup = document.createElement('div');
        btnGroup.style.display = 'flex';
        btnGroup.style.gap = '8px';
        btnGroup.style.marginTop = '12px';
        
        const resetBtn = document.createElement('button');
        resetBtn.innerText = 'Сбросить всё';
        resetBtn.style.cssText = 'flex:1; background:#ffd500; border:none; padding:6px; border-radius:6px; cursor:pointer; font-weight:bold;';
        resetBtn.onclick = () => {
            const defaultParams = {
                spacingX: 81, spacingZ: 33, gridWidth: 50, gridDepth: 24,
                horizonY: 0.59, scaleNear: 2.0, scaleFar: 0.3, offsetX: 0, offsetY: 0,
                gridOffsetX: 0, gridOffsetZ: -6, rotationYawDeg: 0, tiltXDeg: 0, tiltZDeg: -12,
                waveAmp: 55, waveFreqX: 0.24, waveFreqZ: 0.59, waveSpeed: 0.041, waveTimeScale: 0.8,
                waveSecondaryAmp: 1.4, waveSecondaryFreq: 1.75,
                waveTypePrimary: 0, waveTypeSecondary: 0,
                waveRadialAmp: 0, waveRadialFreq: 0.1, waveNoiseAmp: 0,
                baseSize: 3, opacity: 0.74,
                colorNearR: 255, colorNearG: 255, colorNearB: 255,
                colorFarR: 255, colorFarG: 255, colorFarB: 255,
            };
            Object.assign(params, defaultParams);
            needsRebuild = true;
            panelDiv.remove();
            createControlPanel();
        };
        
        const exportBtn = document.createElement('button');
        exportBtn.innerText = '📁 Выгрузить настройки';
        exportBtn.style.cssText = 'flex:1; background:#2c7da0; border:none; padding:6px; border-radius:6px; cursor:pointer; font-weight:bold; color:white;';
        exportBtn.onclick = exportSettings;
        
        btnGroup.appendChild(resetBtn);
        btnGroup.appendChild(exportBtn);
        content.appendChild(btnGroup);
        
        const toggleSpan = document.getElementById('panel-toggle');
        if (toggleSpan) {
            toggleSpan.onclick = () => {
                panelCollapsed = !panelCollapsed;
                content.style.display = panelCollapsed ? 'none' : 'block';
                toggleSpan.innerText = panelCollapsed ? '[+]' : '[−]';
            };
        }
        
        document.body.appendChild(panelDiv);
        
        let isDragging = false, dragOffsetX, dragOffsetY;
        header.addEventListener('mousedown', (e) => {
            if (e.target === toggleSpan) return;
            isDragging = true;
            dragOffsetX = e.clientX - panelDiv.offsetLeft;
            dragOffsetY = e.clientY - panelDiv.offsetTop;
            panelDiv.style.position = 'fixed';
            panelDiv.style.bottom = 'auto';
            panelDiv.style.right = 'auto';
            panelDiv.style.top = panelDiv.offsetTop + 'px';
            panelDiv.style.left = panelDiv.offsetLeft + 'px';
            e.preventDefault();
        });
        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            panelDiv.style.left = (e.clientX - dragOffsetX) + 'px';
            panelDiv.style.top = (e.clientY - dragOffsetY) + 'px';
        });
        window.addEventListener('mouseup', () => { isDragging = false; });
    }
    
    // ---------- ИНИЦИАЛИЗАЦИЯ ----------
    function init() {
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        canvas.style.pointerEvents = 'none';
        
        function resizeCanvas() {
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = width;
            canvas.height = height;
            needsRebuild = true;
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        if (params.showPanel) {
            createControlPanel();
        }
        
        animate();
    }
    
    init();
    
    return function cleanup() {
        cancelAnimationFrame(animationId);
        window.removeEventListener('resize', resizeCanvas);
        if (panelDiv && panelDiv.parentNode) panelDiv.parentNode.removeChild(panelDiv);
    };
}