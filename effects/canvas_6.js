function effect6(canvas) {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ---------- ФИКСИРОВАННЫЕ ПАРАМЕТРЫ (последние настройки) ----------
    const params = {
        spacingX: 81,
        spacingZ: 33,
        gridWidth: 50,
        gridDepth: 24,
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
        waveAmp: 55,
        waveFreqX: 0.24,
        waveFreqZ: 0.59,
        waveSpeed: 0.041,
        waveTimeScale: 0.8,
        waveSecondaryAmp: 1.4,
        waveSecondaryFreq: 1.75,
        waveTypePrimary: 0,
        waveTypeSecondary: 0,
        waveRadialAmp: 0,
        waveRadialFreq: 0.1,
        waveNoiseAmp: 0,
        baseSize: 3,
        opacity: 0.74,
        colorNearR: 255,
        colorNearG: 255,
        colorNearB: 255,
        colorFarR: 255,
        colorFarG: 255,
        colorFarB: 255,
    };

    // ---------- ФУНКЦИИ ВОЛН ----------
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

    let width, height;
    let animationId = null;
    let points = [];
    let time = 0;
    let needsRebuild = true;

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
        const phase1 = p.i * params.waveFreqX + timeScaled;
        const wave1 = getWaveValue(phase1, params.waveTypePrimary) * params.waveAmp;
        const phase2 = p.j * params.waveFreqZ + timeScaled * params.waveSecondaryFreq;
        const wave2 = getWaveValue(phase2, params.waveTypeSecondary) * (params.waveAmp * params.waveSecondaryAmp);
        let offset = (wave1 + wave2) * (1 - p.j / params.gridDepth * 0.5);
        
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
        
        if (params.waveNoiseAmp !== 0) {
            const noise = Math.sin(p.i * 0.8 + timeScaled * 1.5) *
                          Math.cos(p.j * 0.6 + timeScaled * 1.2) *
                          params.waveNoiseAmp;
            offset += noise;
        }
        return offset;
    }

    // ---------- АНИМАЦИОННЫЙ ЦИКЛ ----------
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
        
        animate();
    }
    
    init();
    
    return function cleanup() {
        cancelAnimationFrame(animationId);
        window.removeEventListener('resize', resizeCanvas);
    };
}