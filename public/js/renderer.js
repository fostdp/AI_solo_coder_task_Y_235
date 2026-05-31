class KilnRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.time = 0;
        this.flameParticles = [];
        this.smokeParticles = [];
        this.emberParticles = [];
        this.firePlumeParticles = [];
        this.kilnType = 'dragon';
        
        this.initParticles();
    }

    setKilnType(type) {
        const typeMap = {
            '1': 'dragon',
            '2': 'mantou',
            '3': 'gourd'
        };
        this.kilnType = typeMap[type] || type;
    }

    initParticles() {
        for (let i = 0; i < 50; i++) {
            this.flameParticles.push(this.createFlameParticle());
        }
        for (let i = 0; i < 20; i++) {
            this.smokeParticles.push(this.createSmokeParticle());
        }
        for (let i = 0; i < 30; i++) {
            this.emberParticles.push(this.createEmberParticle());
        }
        for (let i = 0; i < 40; i++) {
            this.firePlumeParticles.push(this.createFirePlumeParticle());
        }
    }

    createFlameParticle() {
        return {
            x: 400 + Math.random() * 100 - 50,
            y: 480 + Math.random() * 20,
            vx: (Math.random() - 0.5) * 2,
            vy: -2 - Math.random() * 3,
            life: 1,
            decay: 0.01 + Math.random() * 0.02,
            size: 8 + Math.random() * 15,
            hue: 15 + Math.random() * 30
        };
    }

    createFirePlumeParticle() {
        return {
            x: 450 + Math.random() * 60 - 30,
            y: 470,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -1 - Math.random() * 2,
            life: 1,
            decay: 0.005 + Math.random() * 0.01,
            size: 15 + Math.random() * 25,
            phase: Math.random() * Math.PI * 2
        };
    }

    createSmokeParticle() {
        return {
            x: 450 + Math.random() * 40 - 20,
            y: 350,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -0.5 - Math.random() * 1,
            life: 1,
            decay: 0.003 + Math.random() * 0.005,
            size: 20 + Math.random() * 30,
            gray: 60 + Math.random() * 40
        };
    }

    createEmberParticle() {
        return {
            x: 400 + Math.random() * 100 - 50,
            y: 480,
            vx: (Math.random() - 0.5) * 3,
            vy: -1 - Math.random() * 4,
            life: 1,
            decay: 0.008 + Math.random() * 0.01,
            size: 1 + Math.random() * 3
        };
    }

    render(simulationState) {
        this.time += 0.016;
        
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        this.drawBackground();
        this.drawKilnCrossSection(simulationState);
        
        if (simulationState.fireIntensity > 5 || simulationState.kilnTemperature > 100) {
            this.updateAndDrawFirePlume(simulationState);
            this.updateAndDrawFlames(simulationState);
            this.updateAndDrawSmoke(simulationState);
            this.updateAndDrawEmbers(simulationState);
        }
        
        this.drawPorcelain(simulationState);
        this.drawFireBed(simulationState);
        this.drawKilnFrontLayer(simulationState);
        this.drawTemperatureScale(simulationState);
        this.drawInfoPanel(simulationState);
        this.drawKilnTypeLabel();
    }

    drawBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1a0f08');
        gradient.addColorStop(0.5, '#2a1810');
        gradient.addColorStop(1, '#1a0f08');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        for (let i = 0; i < 50; i++) {
            const x = (i * 73) % this.width;
            const y = (i * 47) % this.height;
            const size = 1 + (i % 3);
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawKilnCrossSection(state) {
        const tempFactor = Math.min(1, state.kilnTemperature / 1400);
        
        this.drawKilnBody(tempFactor);
        
        const glowIntensity = tempFactor * 0.8;
        if (glowIntensity > 0) {
            this.drawChamberGlow(glowIntensity);
        }
        
        this.drawKilnInternalStructure();
    }

    drawKilnBody(tempFactor) {
        if (this.kilnType === 'dragon') {
            this.drawDragonKiln(tempFactor);
        } else if (this.kilnType === 'gourd') {
            this.drawGourdKiln(tempFactor);
        } else {
            this.drawMantouKiln(tempFactor);
        }
    }

    drawDragonKiln(tempFactor) {
        const brickGradient = this.ctx.createLinearGradient(100, 150, 800, 550);
        brickGradient.addColorStop(0, '#5a4030');
        brickGradient.addColorStop(0.5, '#6b4a38');
        brickGradient.addColorStop(1, '#4a3728');
        this.ctx.fillStyle = brickGradient;
        
        this.ctx.beginPath();
        this.ctx.moveTo(150, 550);
        this.ctx.lineTo(200, 250);
        this.ctx.quadraticCurveTo(450, 180, 700, 250);
        this.ctx.lineTo(750, 550);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.strokeStyle = '#3a2a1a';
        this.ctx.lineWidth = 2;
        for (let row = 0; row < 15; row++) {
            const y = 200 + row * 25;
            const startX = 180 + (row * 10);
            const endX = 720 - (row * 10);
            if (y < 550) {
                this.ctx.beginPath();
                this.ctx.moveTo(startX, y);
                this.ctx.lineTo(endX, y);
                this.ctx.stroke();
            }
        }
    }

    drawMantouKiln(tempFactor) {
        const brickGradient = this.ctx.createLinearGradient(150, 150, 750, 550);
        brickGradient.addColorStop(0, '#5a4030');
        brickGradient.addColorStop(0.5, '#6b4a38');
        brickGradient.addColorStop(1, '#4a3728');
        this.ctx.fillStyle = brickGradient;
        
        this.ctx.beginPath();
        this.ctx.ellipse(450, 350, 300, 200, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.strokeStyle = '#3a2a1a';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI;
            this.ctx.beginPath();
            this.ctx.arc(450, 350, 200, angle, angle + 0.1);
            this.ctx.stroke();
        }
    }

    drawGourdKiln(tempFactor) {
        const brickGradient = this.ctx.createLinearGradient(150, 150, 750, 550);
        brickGradient.addColorStop(0, '#5a4030');
        brickGradient.addColorStop(0.5, '#6b4a38');
        brickGradient.addColorStop(1, '#4a3728');
        this.ctx.fillStyle = brickGradient;
        
        this.ctx.beginPath();
        this.ctx.ellipse(350, 380, 180, 160, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.ellipse(550, 340, 150, 140, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillRect(400, 340, 100, 100);
    }

    drawChamberGlow(glowIntensity) {
        this.ctx.shadowColor = `rgba(255, 150, 0, ${glowIntensity})`;
        this.ctx.shadowBlur = 50;
        
        const fireGradient = this.ctx.createRadialGradient(450, 400, 0, 450, 400, 200);
        fireGradient.addColorStop(0, `rgba(255, 220, 100, ${glowIntensity * 0.9})`);
        fireGradient.addColorStop(0.3, `rgba(255, 150, 50, ${glowIntensity * 0.6})`);
        fireGradient.addColorStop(0.6, `rgba(255, 80, 0, ${glowIntensity * 0.3})`);
        fireGradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
        
        this.ctx.fillStyle = fireGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(450, 400, 180, 120, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.shadowBlur = 0;
    }

    drawKilnInternalStructure() {
        this.ctx.fillStyle = '#2a1810';
        
        this.ctx.beginPath();
        this.ctx.moveTo(280, 450);
        this.ctx.lineTo(620, 450);
        this.ctx.lineTo(620, 500);
        this.ctx.lineTo(280, 500);
        this.ctx.closePath();
        this.ctx.fill();
        
        for (let i = 0; i < 8; i++) {
            const x = 310 + i * 50;
            this.ctx.fillStyle = '#4a3728';
            this.ctx.fillRect(x, 455, 15, 40);
        }
        
        this.ctx.fillStyle = '#3a2a1a';
        for (let i = 0; i < 5; i++) {
            this.ctx.beginPath();
            this.ctx.ellipse(320 + i * 70, 420, 25, 35, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    updateAndDrawFirePlume(state) {
        const intensity = state.fireIntensity / 100;
        const tempFactor = Math.min(1, state.kilnTemperature / 1000);
        
        this.firePlumeParticles.forEach(p => {
            if (p.life <= 0) {
                Object.assign(p, this.createFirePlumeParticle());
                p.y = 470;
                p.life = 1;
            }
            
            p.x += p.vx + Math.sin(this.time * 8 + p.phase) * 0.8;
            p.y += p.vy * intensity * tempFactor;
            p.life -= p.decay;
            p.size *= 1.01;
            
            const alpha = p.life * intensity * tempFactor;
            if (alpha <= 0) return;
            
            const gradient = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
            gradient.addColorStop(0, `rgba(255, 255, 200, ${alpha})`);
            gradient.addColorStop(0.2, `rgba(255, 200, 50, ${alpha * 0.8})`);
            gradient.addColorStop(0.5, `rgba(255, 100, 0, ${alpha * 0.5})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.ellipse(p.x, p.y, p.size * 0.7, p.size, 0, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    drawKilnFrontLayer(state) {
        this.ctx.fillStyle = 'rgba(58, 42, 26, 0.8)';
        this.ctx.fillRect(300, 480, 300, 80);
        
        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(290, 540, 320, 20);
        
        const tempFactor = Math.min(1, state.kilnTemperature / 1400);
        if (tempFactor > 0.3) {
            const fireIntensity = tempFactor * 0.5;
            
            for (let i = 0; i < 3; i++) {
                const x = 380 + i * 70;
                const flicker = Math.sin(this.time * 10 + i) * 10;
                
                const fireGradient = this.ctx.createRadialGradient(x, 540, 0, x, 540, 40 + flicker);
                fireGradient.addColorStop(0, `rgba(255, 200, 50, ${fireIntensity})`);
                fireGradient.addColorStop(0.5, `rgba(255, 100, 0, ${fireIntensity * 0.5})`);
                fireGradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
                
                this.ctx.fillStyle = fireGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(x, 540, 25, 30 + flicker, 0, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }

    drawKilnTypeLabel() {
        const typeNames = {
            'dragon': '龙窑',
            'mantou': '馒头窑',
            'gourd': '葫芦窑'
        };
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(20, 20, 100, 35);
        
        this.ctx.strokeStyle = '#d4a574';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(20, 20, 100, 35);
        
        this.ctx.fillStyle = '#d4a574';
        this.ctx.font = 'bold 14px Microsoft YaHei';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(typeNames[this.kilnType] || '龙窑', 70, 43);
    }

    drawFireBed(state) {
        const tempFactor = Math.min(1, state.kilnTemperature / 1400);
        const fireIntensity = (state.fireIntensity / 100) * tempFactor;
        
        const coalGradient = this.ctx.createLinearGradient(350, 490, 550, 520);
        coalGradient.addColorStop(0, '#2a1a0a');
        coalGradient.addColorStop(0.5, '#3a2a1a');
        coalGradient.addColorStop(1, '#1a0a00');
        this.ctx.fillStyle = coalGradient;
        
        this.ctx.beginPath();
        this.ctx.ellipse(450, 505, 100, 20, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        if (fireIntensity > 0.1) {
            for (let i = 0; i < 15; i++) {
                const x = 380 + (i * 10) + Math.sin(this.time * 3 + i) * 5;
                const y = 495 + Math.cos(this.time * 2 + i * 0.5) * 3;
                const size = 3 + Math.sin(this.time * 4 + i) * 2;
                const brightness = 150 + Math.floor(Math.sin(this.time * 5 + i) * 105);
                
                this.ctx.fillStyle = `rgb(${brightness}, ${Math.floor(brightness * 0.5)}, 0)`;
                this.ctx.shadowColor = `rgba(255, 150, 0, ${fireIntensity * 0.8})`;
                this.ctx.shadowBlur = 10;
                this.ctx.beginPath();
                this.ctx.arc(x, y, size, 0, Math.PI * 2);
                this.ctx.fill();
            }
            this.ctx.shadowBlur = 0;
        }
    }

    updateAndDrawFlames(state) {
        const intensity = state.fireIntensity / 100;
        const tempFactor = Math.min(1, state.kilnTemperature / 1000);
        
        this.flameParticles.forEach(p => {
            if (p.life <= 0) {
                Object.assign(p, this.createFlameParticle());
                p.y = 480;
                p.life = 1;
            }
            
            p.x += p.vx + Math.sin(this.time * 10 + p.hue) * 0.5;
            p.y += p.vy * intensity * tempFactor;
            p.life -= p.decay;
            p.size *= 0.995;
            
            const alpha = p.life * intensity * tempFactor;
            if (alpha <= 0) return;
            
            const hue = p.hue + (1 - tempFactor) * 20;
            const gradient = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
            gradient.addColorStop(0, `hsla(${hue + 20}, 100%, 70%, ${alpha})`);
            gradient.addColorStop(0.3, `hsla(${hue}, 100%, 50%, ${alpha * 0.8})`);
            gradient.addColorStop(0.6, `hsla(${hue - 10}, 100%, 30%, ${alpha * 0.5})`);
            gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    updateAndDrawSmoke(state) {
        const intensity = state.fireIntensity / 100;
        
        this.smokeParticles.forEach(p => {
            if (p.life <= 0) {
                Object.assign(p, this.createSmokeParticle());
                p.y = 350;
                p.life = 1;
            }
            
            p.x += p.vx + Math.sin(this.time * 2 + p.size) * 0.3;
            p.y += p.vy * intensity;
            p.life -= p.decay;
            p.size *= 1.005;
            
            const alpha = p.life * intensity * 0.4;
            if (alpha <= 0) return;
            
            const gradient = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
            gradient.addColorStop(0, `rgba(${p.gray}, ${p.gray}, ${p.gray}, ${alpha})`);
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    updateAndDrawEmbers(state) {
        const intensity = state.fireIntensity / 100;
        
        this.emberParticles.forEach(p => {
            if (p.life <= 0) {
                Object.assign(p, this.createEmberParticle());
                p.y = 480;
                p.life = 1;
            }
            
            p.x += p.vx + Math.sin(this.time * 5 + p.x) * 0.2;
            p.y += p.vy * intensity;
            p.vy += 0.02;
            p.life -= p.decay;
            
            const alpha = p.life * intensity;
            if (alpha <= 0) return;
            
            const flicker = 0.7 + Math.sin(this.time * 20 + p.x) * 0.3;
            this.ctx.fillStyle = `rgba(255, ${150 + Math.floor(flicker * 100)}, 0, ${alpha})`;
            this.ctx.shadowColor = `rgba(255, 150, 0, ${alpha * 0.5})`;
            this.ctx.shadowBlur = 5;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        });
    }

    drawPorcelain(state) {
        const cx = 450;
        const cy = 380;
        const bodyHeight = 100;
        const bodyWidth = 60;
        
        const bodyTemp = state.bodyTemperature;
        const heatGlow = Math.max(0, Math.min(1, (bodyTemp - 400) / 1000));
        
        const creep = state.creepDeformation || { x: 0, y: 0, angle: 0, scale: 1 };
        const scale = creep.scale || 1;
        const offsetY = creep.y || 0;
        const angle = creep.angle || 0;
        const creepRate = state.creepRate || 0;
        
        this.ctx.save();
        
        this.ctx.translate(cx, cy + offsetY);
        this.ctx.rotate(angle);
        this.ctx.scale(scale, scale * (1 + creepRate * 0.5));
        this.ctx.translate(-cx, -(cy + offsetY));
        
        if (heatGlow > 0.3) {
            this.ctx.shadowColor = `rgba(255, ${150 + heatGlow * 100}, 0, ${heatGlow * 0.5})`;
            this.ctx.shadowBlur = 20 * heatGlow;
        }
        
        const glazeColor = state.glazeColor;
        const bodyColor = this.getBodyColor(bodyTemp, glazeColor);
        
        const baseWidth = bodyWidth;
        const bulgeFactor = (scale - 1) * 2;
        const sagFactor = offsetY * 0.5;
        
        this.ctx.fillStyle = bodyColor;
        this.ctx.beginPath();
        this.ctx.ellipse(cx, cy + 10 + sagFactor * 0.3, (bodyWidth * 0.4) * (1 + bulgeFactor), 15, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.moveTo(cx - baseWidth * 0.3, cy + 10 + sagFactor * 0.3);
        this.ctx.quadraticCurveTo(
            cx - baseWidth * (1 + bulgeFactor), 
            cy - 20 + sagFactor * 0.2, 
            cx - baseWidth * 0.5, 
            cy - 50 - sagFactor * 0.1
        );
        this.ctx.quadraticCurveTo(
            cx - baseWidth * (0.3 + bulgeFactor * 0.5), 
            cy - 60 - sagFactor * 0.15, 
            cx - baseWidth * 0.15, 
            cy - 55 - sagFactor * 0.1
        );
        this.ctx.lineTo(cx + baseWidth * 0.15, cy - 55 - sagFactor * 0.1);
        this.ctx.quadraticCurveTo(
            cx + baseWidth * (0.3 + bulgeFactor * 0.5), 
            cy - 60 - sagFactor * 0.15, 
            cx + baseWidth * 0.5, 
            cy - 50 - sagFactor * 0.1
        );
        this.ctx.quadraticCurveTo(
            cx + baseWidth * (1 + bulgeFactor), 
            cy - 20 + sagFactor * 0.2, 
            cx + baseWidth * 0.3, 
            cy + 10 + sagFactor * 0.3
        );
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = bodyColor;
        this.ctx.beginPath();
        this.ctx.ellipse(cx, cy - 55 - sagFactor * 0.1, bodyWidth * 0.2, 8, angle * 0.3, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.strokeStyle = this.getGlazeColor(glazeColor, state.glazeMelt, heatGlow);
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.ellipse(cx, cy - 55 - sagFactor * 0.1, bodyWidth * 0.2, 8, angle * 0.3, 0, Math.PI * 2);
        this.ctx.stroke();
        
        const meltFactor = state.glazeMelt / 100;
        if (meltFactor > 0.3) {
            const glazeAlpha = meltFactor * 0.6;
            this.ctx.strokeStyle = `rgba(${glazeColor.r}, ${glazeColor.g}, ${glazeColor.b}, ${glazeAlpha})`;
            this.ctx.lineWidth = 4;
            
            const sagWave = Math.sin(this.time * 2) * sagFactor * 0.5;
            
            this.ctx.beginPath();
            this.ctx.moveTo(cx - bodyWidth * 0.45, cy - 10 + sagFactor * 0.1);
            this.ctx.quadraticCurveTo(
                cx, 
                cy + 5 + sagWave + (1 + bulgeFactor) * 3, 
                cx + bodyWidth * 0.45, 
                cy - 10 + sagFactor * 0.1
            );
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(cx - bodyWidth * 0.35, cy + 20 + sagFactor * 0.2);
            this.ctx.quadraticCurveTo(
                cx, 
                cy + 35 + sagWave * 0.8 + (1 + bulgeFactor) * 5, 
                cx + bodyWidth * 0.35, 
                cy + 20 + sagFactor * 0.2
            );
            this.ctx.stroke();
        }
        
        if (creepRate > 0.01) {
            this.ctx.strokeStyle = `rgba(255, 0, 0, ${Math.min(0.8, creepRate * 10)})`;
            this.ctx.lineWidth = 1;
            this.ctx.setLineDash([5, 5]);
            
            this.ctx.beginPath();
            this.ctx.moveTo(cx - baseWidth * 0.3, cy + 10 + sagFactor * 0.3);
            this.ctx.lineTo(cx + baseWidth * 0.3, cy + 10 + sagFactor * 0.3);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(cx, cy - 60 - sagFactor * 0.15);
            this.ctx.lineTo(cx, cy + 10 + sagFactor * 0.3);
            this.ctx.stroke();
            
            this.ctx.setLineDash([]);
        }
        
        if (heatGlow > 0.2) {
            const highlightGradient = this.ctx.createRadialGradient(
                cx - 15, cy - 20, 0,
                cx - 15, cy - 20, 40
            );
            highlightGradient.addColorStop(0, `rgba(255, 255, 255, ${heatGlow * 0.3})`);
            highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            this.ctx.fillStyle = highlightGradient;
            this.ctx.beginPath();
            this.ctx.ellipse(cx - 15, cy - 20, 25, 40, -0.3 + angle * 0.5, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        if (creepRate > 0.005 || scale > 1.05) {
            this.ctx.fillStyle = `rgba(255, ${creepRate > 0.01 ? 0 : 200}, 0, 0.9)`;
            this.ctx.font = 'bold 11px Microsoft YaHei';
            this.ctx.textAlign = 'center';
            
            const warningText = creepRate > 0.01 ? '⚠ 严重变形!' : '⚠ 蠕变中';
            this.ctx.fillText(warningText, cx, cy - 80);
            
            this.ctx.font = '10px Microsoft YaHei';
            this.ctx.fillStyle = '#ffcc00';
            this.ctx.fillText(`变形: ${((scale - 1) * 100).toFixed(1)}%`, cx, cy - 68);
        }
        
        this.ctx.shadowBlur = 0;
        this.ctx.restore();
    }

    getBodyColor(temp, glazeColor) {
        if (temp < 100) {
            return 'rgb(200, 180, 160)';
        } else if (temp < 400) {
            const t = (temp - 100) / 300;
            return `rgb(${this.lerp(200, 180, t)}, ${this.lerp(180, 100, t)}, ${this.lerp(160, 60, t)})`;
        } else if (temp < 700) {
            const t = (temp - 400) / 300;
            return `rgb(${this.lerp(180, 255, t)}, ${this.lerp(100, 100, t)}, ${this.lerp(60, 0, t)})`;
        } else if (temp < 1000) {
            const t = (temp - 700) / 300;
            return `rgb(255, ${this.lerp(100, 200, t)}, ${this.lerp(0, 50, t)})`;
        } else {
            const t = Math.min(1, (temp - 1000) / 400);
            const r = Math.min(255, 255 + t * 0);
            const g = Math.min(255, 200 + t * 55);
            const b = Math.min(255, 50 + t * 150);
            return `rgb(${r}, ${g}, ${b})`;
        }
    }

    getGlazeColor(glazeColor, melt, heatGlow) {
        const meltFactor = melt / 100;
        const r = Math.round(glazeColor.r * (0.7 + meltFactor * 0.3) + heatGlow * 50);
        const g = Math.round(glazeColor.g * (0.7 + meltFactor * 0.3) + heatGlow * 30);
        const b = Math.round(glazeColor.b * (0.7 + meltFactor * 0.3) + heatGlow * 20);
        return `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, b)})`;
    }

    lerp(a, b, t) {
        return a + (b - a) * Math.max(0, Math.min(1, t));
    }

    drawTemperatureScale(state) {
        const x = 780;
        const y = 180;
        const height = 320;
        const width = 30;
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(x - 10, y - 10, width + 20, height + 20);
        
        const gradient = this.ctx.createLinearGradient(x, y + height, x, y);
        gradient.addColorStop(0, '#000080');
        gradient.addColorStop(0.2, '#4000c0');
        gradient.addColorStop(0.4, '#800080');
        gradient.addColorStop(0.6, '#c00040');
        gradient.addColorStop(0.8, '#ff4000');
        gradient.addColorStop(1, '#ffff00');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, width, height);
        
        const tempRatio = Math.max(0, Math.min(1, (state.kilnTemperature - 25) / 1400));
        const markerY = y + height - tempRatio * height;
        
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.moveTo(x - 8, markerY);
        this.ctx.lineTo(x - 2, markerY - 8);
        this.ctx.lineTo(x - 2, markerY + 8);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = '#e8e8e8';
        this.ctx.font = '12px Microsoft YaHei';
        this.ctx.textAlign = 'left';
        
        for (let i = 0; i <= 7; i++) {
            const temp = i * 200;
            const ty = y + height - (temp / 1400) * height;
            this.ctx.fillText(`${temp}°C`, x + width + 8, ty + 4);
            this.ctx.fillStyle = '#888';
            this.ctx.fillRect(x + width, ty, 5, 1);
            this.ctx.fillStyle = '#e8e8e8';
        }
        
        this.ctx.fillStyle = '#d4a574';
        this.ctx.font = 'bold 14px Microsoft YaHei';
        this.ctx.fillText('窑温', x, y - 15);
    }

    drawInfoPanel(state) {
        const x = 20;
        const y = 180;
        const width = 110;
        const height = 320;
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(x, y, width, height);
        
        this.ctx.strokeStyle = 'rgba(212, 165, 116, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, width, height);
        
        this.ctx.fillStyle = '#d4a574';
        this.ctx.font = 'bold 12px Microsoft YaHei';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('温度曲线', x + width / 2, y + 20);
        
        const chartX = x + 10;
        const chartY = y + 35;
        const chartW = width - 20;
        const chartH = 120;
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const ly = chartY + (chartH / 4) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(chartX, ly);
            this.ctx.lineTo(chartX + chartW, ly);
            this.ctx.stroke();
        }
        
        this.ctx.strokeStyle = 'rgba(255, 200, 0, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        
        const tempHistory = state.temperatureHistory || [];
        const bodyHistory = state.bodyTempHistory || [];
        const points = Math.min(chartW, tempHistory.length);
        
        for (let i = 0; i < points; i++) {
            const historyIndex = Math.floor((i / points) * tempHistory.length);
            const temp = tempHistory[historyIndex] || 25;
            const px = chartX + i;
            const py = chartY + chartH - (temp / 1400) * chartH;
            
            if (i === 0) {
                this.ctx.moveTo(px, py);
            } else {
                this.ctx.lineTo(px, py);
            }
        }
        this.ctx.stroke();
        
        this.ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
        this.ctx.beginPath();
        for (let i = 0; i < points; i++) {
            const historyIndex = Math.floor((i / points) * bodyHistory.length);
            const temp = bodyHistory[historyIndex] || 25;
            const px = chartX + i;
            const py = chartY + chartH - (temp / 1400) * chartH;
            
            if (i === 0) {
                this.ctx.moveTo(px, py);
            } else {
                this.ctx.lineTo(px, py);
            }
        }
        this.ctx.stroke();
        
        this.ctx.font = '10px Microsoft YaHei';
        this.ctx.fillStyle = '#ffc800';
        this.ctx.textAlign = 'left';
        this.ctx.fillRect(chartX, chartY + chartH + 10, 10, 3);
        this.ctx.fillText('窑温', chartX + 15, chartY + chartH + 13);
        
        this.ctx.fillStyle = '#64c8ff';
        this.ctx.fillRect(chartX + 50, chartY + chartH + 10, 10, 3);
        this.ctx.fillText('胎温', chartX + 65, chartY + chartH + 13);
        
        const atmY = chartY + chartH + 35;
        this.ctx.fillStyle = '#d4a574';
        this.ctx.font = 'bold 12px Microsoft YaHei';
        this.ctx.fillText('气氛', x + width / 2, atmY);
        
        const atmBarY = atmY + 10;
        const atmBarH = 20;
        const atmValue = state.atmosphere;
        
        const atmGradient = this.ctx.createLinearGradient(chartX, 0, chartX + chartW, 0);
        atmGradient.addColorStop(0, '#4a90d9');
        atmGradient.addColorStop(0.5, '#8b7355');
        atmGradient.addColorStop(1, '#d94a4a');
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.fillRect(chartX, atmBarY, chartW, atmBarH);
        
        this.ctx.fillStyle = atmGradient;
        this.ctx.fillRect(chartX, atmBarY, chartW * atmValue, atmBarH);
        
        this.ctx.strokeStyle = '#888';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(chartX + chartW * atmValue, atmBarY - 3);
        this.ctx.lineTo(chartX + chartW * atmValue, atmBarY + atmBarH + 3);
        this.ctx.stroke();
        
        this.ctx.font = '10px Microsoft YaHei';
        this.ctx.fillStyle = '#888';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('还原', chartX, atmBarY + atmBarH + 15);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('中性', chartX + chartW / 2, atmBarY + atmBarH + 15);
        this.ctx.textAlign = 'right';
        this.ctx.fillText('氧化', chartX + chartW, atmBarY + atmBarH + 15);
    }
}
