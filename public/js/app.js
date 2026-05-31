const API_BASE = 'http://localhost:3002/api';

const IDEAL_GLAZE_COLORS = {
    celadon: { r: 124, g: 182, b: 153, name: '粉青釉' },
    underglaze_blue: { r: 45, g: 90, b: 135, name: '青花釉' },
    copper_red: { r: 168, g: 50, b: 50, name: '铜红釉' },
    white: { r: 245, g: 240, b: 230, name: '象牙白' },
    black: { r: 26, g: 26, b: 26, name: '乌金釉' }
};

class KilnApp {
    constructor() {
        this.simulation = new KilnSimulation();
        this.canvas = document.getElementById('kilnCanvas');
        this.renderer = new KilnRenderer(this.canvas);
        this.lastTime = 0;
        this.kilnParameters = [];
        this.selectedKilnId = 1;
        this.currentGlazeType = 'celadon';
        this.ancientKilns = [];
        this.glazeFormulas = [];
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadKilnParameters();
        this.loadAncientKilns();
        this.loadGlazeFormulas();
        this.updateControls();
        this.updateIdealGlazePreview();
        this.animate();
    }

    bindEvents() {
        document.getElementById('startBtn').addEventListener('click', () => this.startSimulation());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pauseSimulation());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetSimulation());
        
        document.getElementById('tempSlider').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('tempValue').textContent = value;
            this.simulation.setTargetTemperature(value);
        });
        
        document.getElementById('atmSlider').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.updateAtmosphereDisplay(value);
            this.simulation.setAtmosphere(value);
        });
        
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const atm = parseFloat(e.target.dataset.atm);
                document.getElementById('atmSlider').value = atm;
                this.updateAtmosphereDisplay(atm);
                this.simulation.setAtmosphere(atm);
                
                document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });
        
        document.getElementById('fireSlider').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('fireValue').textContent = value;
            this.simulation.setFireIntensity(value);
        });
        
        document.getElementById('kilnSelect').addEventListener('change', (e) => {
            this.selectedKilnId = parseInt(e.target.value);
            this.updateKilnParameter();
            this.renderer.setKilnType(e.target.value);
        });
        
        document.getElementById('glazeSelect').addEventListener('change', (e) => {
            this.currentGlazeType = e.target.value;
            this.simulation.setGlazeType(e.target.value);
            this.updateIdealGlazePreview();
        });
        
        document.getElementById('saveSnapshotBtn').addEventListener('click', () => this.saveSnapshot());
        document.getElementById('loadSnapshotsBtn').addEventListener('click', () => this.loadSnapshots());
        document.getElementById('analyzeBtn').addEventListener('click', () => this.openAnalysis());
        document.getElementById('manageKilnsBtn').addEventListener('click', () => this.openKilnModal());
        
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.add('hidden');
            });
        });
        
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        });
        
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
                e.target.classList.add('active');
                document.getElementById(tab + 'Tab').classList.remove('hidden');
            });
        });
    }

    updateAtmosphereDisplay(value) {
        document.getElementById('atmDisplayValue').textContent = value.toFixed(2);
        
        const indicator = document.getElementById('atmIndicator');
        const percent = value * 100;
        indicator.style.left = `calc(${percent}% - 10px)`;
        
        if (value < 0.2) indicator.style.background = '#4a90d9';
        else if (value < 0.4) indicator.style.background = '#6a8bb8';
        else if (value < 0.6) indicator.style.background = '#8b7355';
        else if (value < 0.8) indicator.style.background = '#c48a4a';
        else indicator.style.background = '#d94a4a';
    }

    updateIdealGlazePreview() {
        const ideal = IDEAL_GLAZE_COLORS[this.currentGlazeType] || IDEAL_GLAZE_COLORS.celadon;
        document.getElementById('idealGlazePreview').style.background = `rgb(${ideal.r}, ${ideal.g}, ${ideal.b})`;
        document.getElementById('idealGlazeInfo').innerHTML = `<span>${ideal.name}</span>`;
    }

    calculateColorSimilarity(current, ideal) {
        const dr = current.r - ideal.r;
        const dg = current.g - ideal.g;
        const db = current.b - ideal.b;
        const distance = Math.sqrt(dr * dr + dg * dg + db * db);
        const maxDistance = Math.sqrt(255 * 255 * 3);
        return Math.round((1 - distance / maxDistance) * 100);
    }

    async loadKilnParameters() {
        try {
            const response = await fetch(`${API_BASE}/kiln-parameters`);
            this.kilnParameters = await response.json();
            
            const select = document.getElementById('kilnSelect');
            select.innerHTML = '';
            this.kilnParameters.forEach(param => {
                const option = document.createElement('option');
                option.value = param.id;
                option.textContent = param.name;
                if (param.id === this.selectedKilnId) {
                    option.selected = true;
                }
                select.appendChild(option);
            });
            
            this.updateKilnParameter();
        } catch (error) {
            console.error('Failed to load kiln parameters:', error);
        }
    }

    async loadAncientKilns() {
        try {
            const response = await fetch(`${API_BASE}/ancient-kilns`);
            this.ancientKilns = await response.json();
            this.renderAncientKilnList();
        } catch (error) {
            console.error('Failed to load ancient kilns:', error);
        }
    }

    async loadGlazeFormulas() {
        try {
            const response = await fetch(`${API_BASE}/glaze-formulas`);
            this.glazeFormulas = await response.json();
            this.renderGlazeFormulaList();
        } catch (error) {
            console.error('Failed to load glaze formulas:', error);
        }
    }

    renderAncientKilnList() {
        const list = document.getElementById('kilnList');
        if (this.ancientKilns.length === 0) {
            list.innerHTML = '<p style="color: #888; text-align: center; padding: 20px;">暂无古代窑炉数据</p>';
            return;
        }
        
        list.innerHTML = this.ancientKilns.map(kiln => `
            <div class="ancient-kiln-card">
                <div class="kiln-icon">${kiln.icon || '🏺'}</div>
                <div class="kiln-details">
                    <h3>${kiln.name}</h3>
                    <div class="kiln-meta">
                        <span class="meta-tag">${kiln.dynasty || '未知朝代'}</span>
                        <span class="meta-tag">${kiln.origin || '未知产地'}</span>
                        <span class="meta-tag">${kiln.temperature_range || '温度未知'}</span>
                    </div>
                    <p class="kiln-desc">${kiln.history || kiln.features || '暂无详细描述'}</p>
                    <div class="kiln-products">
                        <strong>典型产品:</strong> ${kiln.typical_products || '各类陶瓷'}
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderGlazeFormulaList() {
        const list = document.getElementById('formulaList');
        if (this.glazeFormulas.length === 0) {
            list.innerHTML = '<p style="color: #888; text-align: center; padding: 20px;">暂无釉料配方数据</p>';
            return;
        }
        
        list.innerHTML = this.glazeFormulas.map(formula => `
            <div class="glaze-formula-card">
                <div class="glaze-color-preview" style="background: ${formula.color || '#888'}"></div>
                <div class="glaze-details">
                    <h3>${formula.name}</h3>
                    <div class="glaze-meta">
                        <span class="meta-tag">${formula.firing_temp_min || 1200}-${formula.firing_temp_max || 1300}°C</span>
                        <span class="meta-tag">${this.getAtmosphereTypeName(formula.atmosphere_type)}</span>
                    </div>
                    <p class="glaze-composition">
                        <strong>成分:</strong> ${formula.composition || '传统配方'}
                    </p>
                    <p class="glaze-desc">${formula.description || '暂无描述'}</p>
                </div>
            </div>
        `).join('');
    }

    getAtmosphereTypeName(type) {
        const names = {
            'reduction': '还原焰',
            'strong_reduction': '强还原焰',
            'oxidation': '氧化焰',
            'neutral': '中性焰'
        };
        return names[type] || '中性焰';
    }

    updateKilnParameter() {
        const param = this.kilnParameters.find(p => p.id === this.selectedKilnId);
        if (param) {
            this.simulation.setKilnParameter(param);
            
            const tempSlider = document.getElementById('tempSlider');
            tempSlider.min = param.min_temp;
            tempSlider.max = param.max_temp;
        }
    }

    startSimulation() {
        this.simulation.start();
    }

    pauseSimulation() {
        this.simulation.pause();
    }

    resetSimulation() {
        this.simulation.reset();
        this.updateControls();
    }

    async saveSnapshot() {
        const snapshotName = prompt('请输入快照名称:', `烧成记录 ${new Date().toLocaleString()}`);
        if (snapshotName === null) return;
        
        const notes = prompt('请输入备注信息(可选):', '');
        
        try {
            const data = this.simulation.getSnapshotData(this.selectedKilnId);
            data.snapshot_name = snapshotName;
            data.notes = notes || '';
            
            const response = await fetch(`${API_BASE}/firing-snapshots`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                alert('快照保存成功!');
                this.loadSnapshots();
            } else {
                alert('保存失败，请重试');
            }
        } catch (error) {
            console.error('Failed to save snapshot:', error);
            alert('保存失败，请检查网络连接');
        }
    }

    async loadSnapshots() {
        try {
            const response = await fetch(`${API_BASE}/firing-snapshots`);
            const snapshots = await response.json();
            
            const modal = document.getElementById('snapshotModal');
            const list = document.getElementById('snapshotModalList');
            
            if (snapshots.length === 0) {
                list.innerHTML = '<p style="color: #888; text-align: center; padding: 20px;">暂无快照记录</p>';
            } else {
                list.innerHTML = snapshots.map(snapshot => `
                    <div class="snapshot-modal-item" data-id="${snapshot.id}">
                        <div class="snapshot-name">
                            ${snapshot.snapshot_name || `快照 #${snapshot.id}`}
                            <span class="snapshot-glaze" style="background: rgb(${snapshot.glaze_color_r}, ${snapshot.glaze_color_g}, ${snapshot.glaze_color_b})"></span>
                        </div>
                        <div class="snapshot-stats">
                            窑温: ${snapshot.temperature}°C | 
                            胎温: ${snapshot.body_temp}°C | 
                            气氛: ${snapshot.atmosphere.toFixed(2)} | 
                            釉熔: ${snapshot.glaze_melt}% | 
                            品质: ${snapshot.quality}%
                        </div>
                        ${snapshot.iron_ratio !== undefined ? `
                        <div class="snapshot-stats" style="color: #64c8ff; margin-top: 5px;">
                            Fe²⁺: ${(snapshot.iron_ratio * 100).toFixed(1)}% | 
                            O₂: ${snapshot.oxygen_pressure ? snapshot.oxygen_pressure.toFixed(4) : 'N/A'} | 
                            变形: ${snapshot.creep_scale ? ((snapshot.creep_scale - 1) * 100).toFixed(1) : '0'}%
                        </div>
                        ` : ''}
                        ${snapshot.lab_l !== undefined ? `
                        <div class="snapshot-stats" style="color: #ffd700; margin-top: 5px;">
                            RGB(${snapshot.glaze_color_r}, ${snapshot.glaze_color_g}, ${snapshot.glaze_color_b}) | 
                            L*: ${snapshot.lab_l} | a*: ${snapshot.lab_a} | b*: ${snapshot.lab_b} | 
                            C*: ${snapshot.lab_c} | h°: ${snapshot.lab_h}
                        </div>
                        ` : ''}
                        <div class="snapshot-stats" style="color: #888; margin-top: 5px;">
                            时间: ${new Date(snapshot.created_at).toLocaleString()}
                            ${snapshot.notes ? ` | 备注: ${snapshot.notes}` : ''}
                        </div>
                        <div class="snapshot-actions" style="margin-top: 10px;">
                            <button class="btn btn-primary load-snapshot-btn" data-id="${snapshot.id}">加载</button>
                            <button class="btn btn-info analyze-snapshot-btn" data-id="${snapshot.id}">分析</button>
                        </div>
                    </div>
                `).join('');
                
                list.querySelectorAll('.load-snapshot-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const id = parseInt(e.target.dataset.id);
                        this.loadSnapshotById(id);
                    });
                });
                
                list.querySelectorAll('.analyze-snapshot-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const id = parseInt(e.target.dataset.id);
                        this.analyzeSnapshot(id);
                    });
                });
            }
            
            modal.classList.remove('hidden');
        } catch (error) {
            console.error('Failed to load snapshots:', error);
            alert('加载失败，请检查网络连接');
        }
    }

    async loadSnapshotById(id) {
        try {
            const response = await fetch(`${API_BASE}/firing-snapshots/${id}`);
            const snapshot = await response.json();
            
            this.simulation.loadSnapshot(snapshot);
            this.updateControls();
            
            document.getElementById('snapshotModal').classList.add('hidden');
            alert('快照加载成功!');
        } catch (error) {
            console.error('Failed to load snapshot:', error);
            alert('加载失败，请重试');
        }
    }

    async openAnalysis() {
        const modal = document.getElementById('analysisModal');
        modal.classList.remove('hidden');
        
        const state = this.simulation.getState();
        const tempSnapshot = {
            id: 0,
            temperature: state.kilnTemperature,
            atmosphere: state.atmosphere,
            glaze_melt: state.glazeMelt,
            lab_l: state.chromaticity.L,
            lab_a: state.chromaticity.a,
            lab_b: state.chromaticity.b,
            creep_scale: state.creepDeformation.scale,
            quality: state.quality
        };
        
        this.renderAnalysisResult(this.quickAnalyze(tempSnapshot));
    }

    async analyzeSnapshot(snapshotId) {
        document.getElementById('snapshotModal').classList.add('hidden');
        const modal = document.getElementById('analysisModal');
        modal.classList.remove('hidden');
        document.getElementById('analysisContent').innerHTML = '<div class="analysis-loading"><p>正在分析烧成数据...</p></div>';
        
        try {
            const response = await fetch(`${API_BASE}/firing-analysis/auto/${snapshotId}`, {
                method: 'POST'
            });
            
            if (response.ok) {
                const analysis = await response.json();
                this.renderAnalysisResult(analysis);
            } else {
                const snapshotResponse = await fetch(`${API_BASE}/firing-snapshots/${snapshotId}`);
                const snapshot = await snapshotResponse.json();
                this.renderAnalysisResult(this.quickAnalyze(snapshot));
            }
        } catch (error) {
            console.error('Analysis error:', error);
            const snapshotResponse = await fetch(`${API_BASE}/firing-snapshots/${snapshotId}`);
            const snapshot = await snapshotResponse.json();
            this.renderAnalysisResult(this.quickAnalyze(snapshot));
        }
    }

    quickAnalyze(snapshot) {
        const glazeTypeMap = {
            'celadon': { tempMin: 1200, tempMax: 1280, atmIdeal: 0.3, meltIdeal: 85 },
            'underglaze_blue': { tempMin: 1280, tempMax: 1320, atmIdeal: 0.25, meltIdeal: 90 },
            'copper_red': { tempMin: 1250, tempMax: 1300, atmIdeal: 0.2, meltIdeal: 88 },
            'white': { tempMin: 1150, tempMax: 1250, atmIdeal: 0.7, meltIdeal: 80 },
            'black': { tempMin: 1300, tempMax: 1380, atmIdeal: 0.5, meltIdeal: 92 }
        };
        
        const ideal = glazeTypeMap[this.currentGlazeType] || glazeTypeMap.celadon;
        
        const tempScore = Math.max(0, 100 - Math.abs(snapshot.temperature - (ideal.tempMin + ideal.tempMax) / 2) * 0.3);
        const atmScore = Math.max(0, 100 - Math.abs(snapshot.atmosphere - ideal.atmIdeal) * 100);
        const meltScore = Math.max(0, 100 - Math.abs(snapshot.glaze_melt - ideal.meltIdeal) * 0.8);
        const colorScore = snapshot.lab_l !== undefined ? 
            Math.max(0, 100 - (Math.abs(snapshot.lab_l - 50) + Math.abs(snapshot.lab_a + 20) + Math.abs(snapshot.lab_b - 10)) * 0.5) : 75;
        const creepScore = snapshot.creep_scale ? Math.max(0, 100 - (snapshot.creep_scale - 1) * 200) : 100;
        
        const totalScore = (tempScore * 0.25 + atmScore * 0.25 + meltScore * 0.25 + colorScore * 0.15 + creepScore * 0.1);
        
        const suggestions = [];
        if (snapshot.temperature < ideal.tempMin) {
            suggestions.push(`温度偏低，建议升至${ideal.tempMin}°C以上`);
        } else if (snapshot.temperature > ideal.tempMax) {
            suggestions.push(`温度偏高，建议降至${ideal.tempMax}°C以下`);
        }
        
        if (snapshot.atmosphere < ideal.atmIdeal - 0.1) {
            suggestions.push('还原气氛过强，建议适当增加氧气');
        } else if (snapshot.atmosphere > ideal.atmIdeal + 0.1) {
            suggestions.push('氧化气氛过强，建议适当减少氧气');
        }
        
        if (snapshot.glaze_melt < ideal.meltIdeal - 10) {
            suggestions.push('釉熔融度不足，建议延长保温时间');
        } else if (snapshot.glaze_melt > ideal.meltIdeal + 10) {
            suggestions.push('釉过度熔融，建议降低温度或缩短时间');
        }
        
        if (snapshot.creep_scale && snapshot.creep_scale > 1.05) {
            suggestions.push('出现蠕变变形，建议降低最高温度');
        }
        
        let qualityLevel;
        if (totalScore >= 90) qualityLevel = '珍品';
        else if (totalScore >= 80) qualityLevel = '上品';
        else if (totalScore >= 70) qualityLevel = '良品';
        else if (totalScore >= 60) qualityLevel = '合格品';
        else qualityLevel = '次品';
        
        return {
            temperature_score: Math.round(tempScore * 10) / 10,
            atmosphere_score: Math.round(atmScore * 10) / 10,
            glaze_melt_score: Math.round(meltScore * 10) / 10,
            color_score: Math.round(colorScore * 10) / 10,
            creep_score: Math.round(creepScore * 10) / 10,
            total_score: Math.round(totalScore * 10) / 10,
            suggestions: suggestions,
            quality_level: qualityLevel
        };
    }

    renderAnalysisResult(analysis) {
        const container = document.getElementById('analysisContent');
        
        const getScoreColor = (score) => {
            if (score >= 90) return '#4CAF50';
            if (score >= 75) return '#8BC34A';
            if (score >= 60) return '#FFC107';
            if (score >= 45) return '#FF9800';
            return '#F44336';
        };
        
        const getQualityEmoji = (level) => {
            const emojis = {
                '珍品': '🏆',
                '上品': '🥇',
                '良品': '🥈',
                '合格品': '🥉',
                '次品': '⚠️'
            };
            return emojis[level] || '📊';
        };
        
        container.innerHTML = `
            <div class="analysis-summary">
                <div class="quality-badge" style="color: ${getScoreColor(analysis.total_score)}">
                    ${getQualityEmoji(analysis.quality_level)} ${analysis.quality_level}
                </div>
                <div class="total-score">
                    <div class="score-circle" style="color: ${getScoreColor(analysis.total_score)}">
                        ${analysis.total_score}
                        <span class="score-label">综合评分</span>
                    </div>
                </div>
            </div>
            
            <div class="analysis-scores">
                <div class="score-item">
                    <div class="score-header">
                        <span>🌡️ 温度控制</span>
                        <span class="score-value" style="color: ${getScoreColor(analysis.temperature_score)}">${analysis.temperature_score}</span>
                    </div>
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${analysis.temperature_score}%; background: ${getScoreColor(analysis.temperature_score)}"></div>
                    </div>
                </div>
                
                <div class="score-item">
                    <div class="score-header">
                        <span>💨 气氛控制</span>
                        <span class="score-value" style="color: ${getScoreColor(analysis.atmosphere_score)}">${analysis.atmosphere_score}</span>
                    </div>
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${analysis.atmosphere_score}%; background: ${getScoreColor(analysis.atmosphere_score)}"></div>
                    </div>
                </div>
                
                <div class="score-item">
                    <div class="score-header">
                        <span>🔥 釉熔融度</span>
                        <span class="score-value" style="color: ${getScoreColor(analysis.glaze_melt_score)}">${analysis.glaze_melt_score}</span>
                    </div>
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${analysis.glaze_melt_score}%; background: ${getScoreColor(analysis.glaze_melt_score)}"></div>
                    </div>
                </div>
                
                <div class="score-item">
                    <div class="score-header">
                        <span>🎨 釉色质量</span>
                        <span class="score-value" style="color: ${getScoreColor(analysis.color_score)}">${analysis.color_score}</span>
                    </div>
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${analysis.color_score}%; background: ${getScoreColor(analysis.color_score)}"></div>
                    </div>
                </div>
                
                <div class="score-item">
                    <div class="score-header">
                        <span>📐 器型控制</span>
                        <span class="score-value" style="color: ${getScoreColor(analysis.creep_score)}">${analysis.creep_score}</span>
                    </div>
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${analysis.creep_score}%; background: ${getScoreColor(analysis.creep_score)}"></div>
                    </div>
                </div>
            </div>
            
            <div class="analysis-suggestions">
                <h3>💡 改进建议</h3>
                ${analysis.suggestions && analysis.suggestions.length > 0 ? 
                    `<ul>${analysis.suggestions.map(s => `<li>${s}</li>`).join('')}</ul>` :
                    '<p style="color: #4CAF50;">各项指标良好，继续保持当前烧成参数！</p>'
                }
            </div>
        `;
    }

    async openKilnModal() {
        const modal = document.getElementById('kilnModal');
        modal.classList.remove('hidden');
    }

    updateControls() {
        const state = this.simulation.getState();
        
        document.getElementById('displayTemp').textContent = Math.round(state.kilnTemperature);
        document.getElementById('displayBodyTemp').textContent = Math.round(state.bodyTemperature);
        document.getElementById('displayAtm').textContent = state.atmosphere.toFixed(2);
        document.getElementById('displayMelt').textContent = Math.round(state.glazeMelt);
        document.getElementById('displayIron').textContent = Math.round((state.ironRatio || 0.5) * 100);
        document.getElementById('displayO2').textContent = (state.oxygenPartialPressure || 0.21).toFixed(4);
        document.getElementById('displayTime').textContent = state.firingTime.toFixed(1);
        document.getElementById('displayQuality').textContent = Math.round(state.quality);
        
        document.getElementById('tempSlider').value = state.targetTemperature;
        document.getElementById('tempValue').textContent = state.targetTemperature;
        
        document.getElementById('atmSlider').value = state.atmosphere;
        this.updateAtmosphereDisplay(state.atmosphere);
        
        document.getElementById('fireSlider').value = state.fireIntensity;
        document.getElementById('fireValue').textContent = state.fireIntensity;
        
        const glazeColor = state.glazeColor;
        document.getElementById('currentGlazePreview').style.background = 
            `rgb(${glazeColor.r}, ${glazeColor.g}, ${glazeColor.b})`;
        document.getElementById('currentGlazeInfo').innerHTML = 
            `<span>RGB: ${glazeColor.r}, ${glazeColor.g}, ${glazeColor.b}</span>`;
        
        const ideal = IDEAL_GLAZE_COLORS[this.currentGlazeType] || IDEAL_GLAZE_COLORS.celadon;
        const similarity = this.calculateColorSimilarity(glazeColor, ideal);
        document.getElementById('similarityValue').textContent = similarity + '%';
        const similarityFill = document.getElementById('similarityFill');
        similarityFill.style.width = similarity + '%';
        similarityFill.style.background = similarity >= 80 ? '#4CAF50' : similarity >= 60 ? '#FFC107' : '#F44336';
        
        document.getElementById('labLDisplay').textContent = Math.round(state.chromaticity.L || 50);
        document.getElementById('labADisplay').textContent = Math.round(state.chromaticity.a || 0);
        document.getElementById('labBDisplay').textContent = Math.round(state.chromaticity.b || 0);
        document.getElementById('labCDisplay').textContent = Math.round(state.chromaticity.c || 0);
        document.getElementById('labHDisplay').textContent = Math.round(state.chromaticity.h_ab || 0);
        document.getElementById('fe2Display').textContent = Math.round((state.framework?.ironOxidationState?.fe2 || 0.5) * 100);
    }

    animate(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (deltaTime > 0 && deltaTime < 1000) {
            this.simulation.step(deltaTime);
            this.updateControls();
        }
        
        const renderState = {
            ...this.simulation.getState(),
            temperatureHistory: this.simulation.temperatureHistory,
            bodyTempHistory: this.simulation.bodyTempHistory
        };
        this.renderer.render(renderState);
        
        requestAnimationFrame((t) => this.animate(t));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new KilnApp();
});
