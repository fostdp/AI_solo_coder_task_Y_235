const AncientCeramicsFramework = (() => {

    function lerp(a, b, t) {
        return a + (b - a) * Math.max(0, Math.min(1, t));
    }

    class KilnHeatTransferModule {
        constructor() {
            this.kilnTemperature = 25;
            this.bodyTemperature = 25;
            this.targetTemperature = 800;
            this.fireIntensity = 50;
            this.heatTransferCoeff = 0.8;
            this.maxKilnTemp = 1400;
            this.ambientTemp = 25;
            
            this.temperatureHistory = [];
            this.bodyTempHistory = [];
        }

        setKilnParameter(param) {
            this.heatTransferCoeff = param.heat_transfer_coeff || 0.8;
        }

        setTargetTemperature(temp) {
            this.targetTemperature = temp;
        }

        setFireIntensity(intensity) {
            this.fireIntensity = Math.max(0, Math.min(100, intensity));
        }

        update(dt) {
            this.updateKilnTemperature(dt);
            this.updateBodyTemperature(dt);
            
            this.temperatureHistory.push(this.kilnTemperature);
            this.bodyTempHistory.push(this.bodyTemperature);
            
            if (this.temperatureHistory.length > 200) {
                this.temperatureHistory.shift();
                this.bodyTempHistory.shift();
            }
        }

        updateKilnTemperature(dt) {
            const heatRate = (this.fireIntensity / 100) * 50;
            const tempDiff = this.targetTemperature - this.kilnTemperature;
            const heatGain = Math.sign(tempDiff) * Math.min(Math.abs(tempDiff), heatRate * dt);
            
            const lossRate = 0.01;
            const heatLoss = (this.kilnTemperature - this.ambientTemp) * lossRate * dt;
            
            this.kilnTemperature = Math.max(
                this.ambientTemp,
                Math.min(this.maxKilnTemp, this.kilnTemperature + heatGain - heatLoss)
            );
        }

        updateBodyTemperature(dt) {
            const tempDiff = this.kilnTemperature - this.bodyTemperature;
            const heatTransfer = tempDiff * this.heatTransferCoeff * 0.1 * dt;
            this.bodyTemperature = Math.max(this.ambientTemp, this.bodyTemperature + heatTransfer);
        }

        getState() {
            return {
                kilnTemperature: this.kilnTemperature,
                bodyTemperature: this.bodyTemperature,
                targetTemperature: this.targetTemperature,
                fireIntensity: this.fireIntensity,
                heatTransferCoeff: this.heatTransferCoeff,
                temperatureHistory: [...this.temperatureHistory],
                bodyTempHistory: [...this.bodyTempHistory]
            };
        }

        reset() {
            this.kilnTemperature = 25;
            this.bodyTemperature = 25;
            this.temperatureHistory = [];
            this.bodyTempHistory = [];
        }
    }

    class FiringAtmosphereModule {
        constructor() {
            this.atmosphere = 0.5;
            this.oxygenPartialPressure = 0.21;
            this.ironRatio = 0.5;
            
            this.ironOxidationState = {
                fe2: 0.5,
                fe3: 0.5,
                equilibriumConstant: 0,
                deltaG0: 0
            };
        }

        setAtmosphere(atm) {
            this.atmosphere = Math.max(0, Math.min(1, atm));
        }

        update(dt, bodyTemperature, glazeMelt) {
            this.updateOxygenPartialPressure(dt);
            this.updateIronOxidationState(dt, bodyTemperature, glazeMelt);
        }

        updateOxygenPartialPressure(dt) {
            const atmOxygen = 1 - this.atmosphere;
            const targetPo2 = 0.0001 + atmOxygen * 0.2099;
            const tempFactor = Math.exp(-(this._currentKilnTemp - 800) / 500);
            const rate = 0.5 * tempFactor * dt;
            
            this.oxygenPartialPressure += (targetPo2 - this.oxygenPartialPressure) * rate;
            this.oxygenPartialPressure = Math.max(0.0001, Math.min(0.21, this.oxygenPartialPressure));
        }

        updateIronOxidationState(dt, bodyTemperature, glazeMelt) {
            if (bodyTemperature < 700) return;
            
            const r = 8.314;
            const t = bodyTemperature + 273.15;
            const deltaG0 = -200000 + 120 * t;
            const equilibriumConstant = Math.exp(-deltaG0 / (r * t));
            const pO2 = this.oxygenPartialPressure;
            
            const targetFe2Ratio = 1 / (1 + equilibriumConstant * Math.sqrt(pO2));
            const tempFactor = Math.min(1, (bodyTemperature - 700) / 400);
            const rate = 0.3 * tempFactor * glazeMelt / 100 * dt;
            
            this.ironRatio += (targetFe2Ratio - this.ironRatio) * rate;
            this.ironRatio = Math.max(0, Math.min(1, this.ironRatio));
            
            this.ironOxidationState = {
                fe2: this.ironRatio,
                fe3: 1 - this.ironRatio,
                equilibriumConstant,
                deltaG0,
                targetFe2Ratio,
                temperature: t
            };
        }

        setCurrentKilnTemp(temp) {
            this._currentKilnTemp = temp;
        }

        getOxygenPressureClassification() {
            const po2 = this.oxygenPartialPressure;
            if (po2 > 0.1) return { name: '强氧化焰', level: 3 };
            if (po2 > 0.01) return { name: '氧化焰', level: 2 };
            if (po2 > 0.001) return { name: '弱还原焰', level: 1 };
            if (po2 > 0.0001) return { name: '还原焰', level: 0 };
            return { name: '强还原焰', level: -1 };
        }

        getState() {
            return {
                atmosphere: this.atmosphere,
                oxygenPartialPressure: this.oxygenPartialPressure,
                ironRatio: this.ironRatio,
                ironOxidationState: { ...this.ironOxidationState },
                oxygenClassification: this.getOxygenPressureClassification()
            };
        }

        reset() {
            this.atmosphere = 0.5;
            this.oxygenPartialPressure = 0.21;
            this.ironRatio = 0.5;
            this.ironOxidationState = { fe2: 0.5, fe3: 0.5, equilibriumConstant: 0, deltaG0: 0 };
        }
    }

    class GlazeSinteringModule {
        constructor() {
            this.glazeMelt = 0;
            this.glazeType = 'celadon';
            
            this.creepDeformation = { x: 0, y: 0, angle: 0, scale: 1 };
            this.creepRate = 0;
            this.creepHistory = [];
        }

        setGlazeType(type) {
            this.glazeType = type;
        }

        update(dt, bodyTemperature, qualityRef) {
            this.updateGlazeMelt(dt, bodyTemperature);
            this.updateCreepDeformation(dt, bodyTemperature, qualityRef);
        }

        updateGlazeMelt(dt, bodyTemperature) {
            const meltThreshold = 800;
            const maxMeltTemp = 1300;
            
            if (bodyTemperature > meltThreshold) {
                const tempFactor = Math.min(1, (bodyTemperature - meltThreshold) / (maxMeltTemp - meltThreshold));
                const meltRate = tempFactor * 5 * dt;
                this.glazeMelt = Math.min(100, this.glazeMelt + meltRate);
            } else if (bodyTemperature < 600) {
                const coolRate = 2 * dt;
                this.glazeMelt = Math.max(0, this.glazeMelt - coolRate);
            }
        }

        updateCreepDeformation(dt, bodyTemperature, qualityRef) {
            if (bodyTemperature < 1100 || this.glazeMelt < 50) {
                this.creepRate = 0;
                return;
            }
            
            const creepThreshold = 1150;
            const tempExcess = Math.max(0, bodyTemperature - creepThreshold);
            const tempFactor = Math.pow(tempExcess / 200, 3);
            const meltFactor = Math.pow(this.glazeMelt / 100, 2);
            const qualityPenalty = Math.max(0, (100 - qualityRef.quality) / 100);
            
            this.creepRate = tempFactor * meltFactor * (0.5 + qualityPenalty) * 0.02 * dt;
            
            this.creepDeformation.scale += this.creepRate * 0.01;
            this.creepDeformation.y += this.creepRate * 3;
            this.creepDeformation.angle += (Math.random() - 0.5) * this.creepRate * 0.5;
            
            const maxDeformation = 0.15;
            if (this.creepDeformation.scale > 1 + maxDeformation) {
                this.creepDeformation.scale = 1 + maxDeformation;
            }
            
            qualityRef.quality = Math.max(0, qualityRef.quality - this.creepRate * 50);
            
            this.creepHistory.push({
                time: Date.now(),
                rate: this.creepRate,
                scale: this.creepDeformation.scale,
                y: this.creepDeformation.y,
                temp: bodyTemperature
            });
            if (this.creepHistory.length > 100) this.creepHistory.shift();
        }

        getGlazeParams() {
            const glazeTypes = {
                celadon: {
                    baseColor: { r: 100, g: 160, b: 120 },
                    tempOpt: 1250,
                    atmOpt: 0.6,
                    fe2Color: { r: 80, g: 170, b: 140 },
                    fe3Color: { r: 180, g: 140, b: 60 }
                },
                underglaze_blue: {
                    baseColor: { r: 30, g: 60, b: 140 },
                    tempOpt: 1300,
                    atmOpt: 0.4,
                    fe2Color: { r: 30, g: 60, b: 140 },
                    fe3Color: { r: 30, g: 60, b: 140 }
                },
                copper_red: {
                    baseColor: { r: 180, g: 40, b: 50 },
                    tempOpt: 1280,
                    atmOpt: 0.3,
                    cu0Color: { r: 200, g: 40, b: 40 },
                    cu2Color: { r: 100, g: 120, b: 140 }
                },
                white: {
                    baseColor: { r: 240, g: 240, b: 235 },
                    tempOpt: 1200,
                    atmOpt: 0.7,
                    fe2Color: { r: 240, g: 240, b: 235 },
                    fe3Color: { r: 240, g: 240, b: 235 }
                },
                black: {
                    baseColor: { r: 30, g: 25, b: 30 },
                    tempOpt: 1350,
                    atmOpt: 0.5,
                    fe2Color: { r: 30, g: 25, b: 30 },
                    fe3Color: { r: 30, g: 25, b: 30 }
                }
            };
            
            return glazeTypes[this.glazeType] || glazeTypes.celadon;
        }

        getState() {
            return {
                glazeMelt: this.glazeMelt,
                glazeType: this.glazeType,
                creepDeformation: { ...this.creepDeformation },
                creepRate: this.creepRate,
                creepHistory: [...this.creepHistory],
                glazeParams: this.getGlazeParams()
            };
        }

        reset() {
            this.glazeMelt = 0;
            this.creepDeformation = { x: 0, y: 0, angle: 0, scale: 1 };
            this.creepRate = 0;
            this.creepHistory = [];
        }
    }

    class GlazeColorModule {
        constructor() {
            this.glazeColor = { r: 128, g: 128, b: 128 };
            this.chromaticity = {
                h: 120, s: 30, l: 50,
                L: 50, a: 0, b: 0,
                c: 0, h_ab: 0
            };
        }

        update(bodyTemperature, atmosphere, quality, glazeMelt, glazeType, ironRatio, glazeParams) {
            this.calculateGlazeColor(bodyTemperature, atmosphere, quality, glazeMelt, glazeType, ironRatio, glazeParams);
            this.calculateChromaticity();
        }

        calculateGlazeColor(bodyTemperature, atmosphere, quality, glazeMelt, glazeType, ironRatio, glazeParams) {
            const tempFactor = 1 - Math.abs(bodyTemperature - glazeParams.tempOpt) / 500;
            const atmFactor = 1 - Math.abs(atmosphere - glazeParams.atmOpt);
            
            const qualityFactor = Math.max(0, Math.min(1, quality / 100));
            const meltFactor = Math.max(0, Math.min(1, glazeMelt / 100));
            
            const overallFactor = (tempFactor * 0.3 + atmFactor * 0.3 + qualityFactor * 0.2 + meltFactor * 0.2);
            
            let baseColor = { ...glazeParams.baseColor };
            
            if (glazeType === 'celadon' && bodyTemperature >= 900) {
                const fe2Color = glazeParams.fe2Color || { r: 80, g: 170, b: 140 };
                const fe3Color = glazeParams.fe3Color || { r: 180, g: 140, b: 60 };
                
                baseColor = {
                    r: Math.round(lerp(fe3Color.r, fe2Color.r, ironRatio)),
                    g: Math.round(lerp(fe3Color.g, fe2Color.g, ironRatio)),
                    b: Math.round(lerp(fe3Color.b, fe2Color.b, ironRatio))
                };
            } else if (glazeType === 'copper_red' && bodyTemperature >= 900) {
                const cu0Color = glazeParams.cu0Color || { r: 200, g: 40, b: 40 };
                const cu2Color = glazeParams.cu2Color || { r: 100, g: 120, b: 140 };
                const cuRatio = Math.max(0, Math.min(1, 1 - atmosphere * 1.5));
                
                baseColor = {
                    r: Math.round(lerp(cu2Color.r, cu0Color.r, cuRatio)),
                    g: Math.round(lerp(cu2Color.g, cu0Color.g, cuRatio)),
                    b: Math.round(lerp(cu2Color.b, cu0Color.b, cuRatio))
                };
            }
            
            if (bodyTemperature < 300) {
                this.glazeColor = { r: 180, g: 160, b: 140 };
            } else if (bodyTemperature < 600) {
                const t = (bodyTemperature - 300) / 300;
                this.glazeColor = {
                    r: Math.round(lerp(180, 200, t)),
                    g: Math.round(lerp(160, 90, t)),
                    b: Math.round(lerp(140, 60, t))
                };
            } else if (bodyTemperature < 900) {
                const t = (bodyTemperature - 600) / 300;
                this.glazeColor = {
                    r: Math.round(lerp(200, baseColor.r, t)),
                    g: Math.round(lerp(90, baseColor.g, t)),
                    b: Math.round(lerp(60, baseColor.b, t))
                };
            } else {
                const variation = (1 - overallFactor) * 60;
                this.glazeColor = {
                    r: Math.max(0, Math.min(255, Math.round(baseColor.r + (Math.sin(Date.now() / 1000) * 5 - variation / 2)))),
                    g: Math.max(0, Math.min(255, Math.round(baseColor.g + (Math.cos(Date.now() / 1200) * 5 - variation / 2)))),
                    b: Math.max(0, Math.min(255, Math.round(baseColor.b + (Math.sin(Date.now() / 1500 + 1) * 5 - variation / 2))))
                };
            }
        }

        calculateChromaticity() {
            const r = this.glazeColor.r / 255;
            const g = this.glazeColor.g / 255;
            const b = this.glazeColor.b / 255;
            
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            let h = 0, s = 0;
            const l = (max + min) / 2;
            
            if (max !== min) {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                switch (max) {
                    case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                    case g: h = ((b - r) / d + 2) / 6; break;
                    case b: h = ((r - g) / d + 4) / 6; break;
                }
            }
            
            this.chromaticity.h = Math.round(h * 360);
            this.chromaticity.s = Math.round(s * 100);
            this.chromaticity.l = Math.round(l * 100);
            
            const x = r * 0.4124 + g * 0.3576 + b * 0.1805;
            const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
            const z = r * 0.0193 + g * 0.1192 + b * 0.9505;
            
            const xn = 0.95047, yn = 1.00000, zn = 1.08883;
            const fx = x / xn > 0.008856 ? Math.pow(x / xn, 1/3) : 7.787 * (x / xn) + 16/116;
            const fy = y / yn > 0.008856 ? Math.pow(y / yn, 1/3) : 7.787 * (y / yn) + 16/116;
            const fz = z / zn > 0.008856 ? Math.pow(z / zn, 1/3) : 7.787 * (z / zn) + 16/116;
            
            this.chromaticity.L = Math.round((116 * fy) - 16);
            this.chromaticity.a = Math.round(500 * (fx - fy));
            this.chromaticity.b = Math.round(200 * (fy - fz));
            this.chromaticity.c = Math.round(Math.sqrt(this.chromaticity.a * this.chromaticity.a + this.chromaticity.b * this.chromaticity.b));
            this.chromaticity.h_ab = Math.round(Math.atan2(this.chromaticity.b, this.chromaticity.a) * 180 / Math.PI);
            if (this.chromaticity.h_ab < 0) this.chromaticity.h_ab += 360;
            
            this.chromaticity.y = Math.round(y * 100);
            this.chromaticity.x = Math.round(x * 100);
            this.chromaticity.z = Math.round(z * 100);
        }

        getColorClassification() {
            const h = this.chromaticity.h;
            const c = this.chromaticity.c;
            const L = this.chromaticity.L;
            
            if (L < 20) return { name: '深黑釉', level: 0 };
            if (L > 85) return { name: '白釉', level: 1 };
            if (c < 10) return { name: '灰釉', level: 2 };
            
            if (h >= 80 && h < 160) {
                if (c < 25) return { name: '粉青', level: 3 };
                if (c < 40) return { name: '梅子青', level: 4 };
                return { name: '翠绿', level: 5 };
            }
            if (h >= 30 && h < 80) return { name: '酱黄釉', level: 6 };
            if (h >= 340 || h < 30) return { name: '红釉', level: 7 };
            if (h >= 200 && h < 280) return { name: '蓝釉', level: 8 };
            
            return { name: '杂色釉', level: 9 };
        }

        getState() {
            return {
                glazeColor: { ...this.glazeColor },
                chromaticity: { ...this.chromaticity },
                colorClassification: this.getColorClassification()
            };
        }

        reset() {
            this.glazeColor = { r: 128, g: 128, b: 128 };
            this.chromaticity = { h: 120, s: 30, l: 50, L: 50, a: 0, b: 0, c: 0, h_ab: 0, x: 0, y: 0, z: 0 };
        }
    }

    class QualityAssessmentModule {
        constructor() {
            this.quality = 0;
            this.firingTime = 0;
            this.qualityHistory = [];
        }

        update(dt, bodyTemperature, atmosphere, glazeMelt, glazeParams, firingTime) {
            this.firingTime = firingTime;
            this.calculateQuality(dt, bodyTemperature, atmosphere, glazeMelt, glazeParams);
            
            this.qualityHistory.push({
                time: this.firingTime,
                quality: this.quality,
                temp: bodyTemperature
            });
            if (this.qualityHistory.length > 100) this.qualityHistory.shift();
        }

        calculateQuality(dt, bodyTemperature, atmosphere, glazeMelt, glazeParams) {
            const tempOptimal = glazeParams.tempOpt;
            const tempTolerance = 100;
            const tempDiff = Math.abs(bodyTemperature - tempOptimal);
            const tempScore = Math.max(0, 1 - tempDiff / tempTolerance);
            
            const atmOptimal = glazeParams.atmOpt;
            const atmDiff = Math.abs(atmosphere - atmOptimal);
            const atmScore = Math.max(0, 1 - atmDiff / 0.5);
            
            const meltScore = glazeMelt >= 30 ? Math.min(1, glazeMelt / 80) : 0;
            
            const idealFiringTime = 120;
            const timeScore = Math.min(1, this.firingTime / idealFiringTime);
            
            const baseQuality = (tempScore * 0.35 + atmScore * 0.25 + meltScore * 0.3 + timeScore * 0.1) * 100;
            
            if (baseQuality > this.quality) {
                const qualityRate = 2 * dt;
                this.quality = Math.min(100, this.quality + (baseQuality - this.quality) * qualityRate);
            }
            
            if (bodyTemperature > 1400 || (bodyTemperature < 200 && this.firingTime > 10)) {
                this.quality = Math.max(0, this.quality - 10 * dt);
            }
        }

        getQualityGrade() {
            if (this.quality >= 95) return { grade: '特等', stars: 5, color: '#ffd700' };
            if (this.quality >= 85) return { grade: '一等', stars: 4, color: '#c0c0c0' };
            if (this.quality >= 70) return { grade: '二等', stars: 3, color: '#cd7f32' };
            if (this.quality >= 50) return { grade: '三等', stars: 2, color: '#8b4513' };
            return { grade: '次品', stars: 1, color: '#666666' };
        }

        getState() {
            return {
                quality: this.quality,
                firingTime: this.firingTime,
                qualityGrade: this.getQualityGrade(),
                qualityHistory: [...this.qualityHistory]
            };
        }

        reset() {
            this.quality = 0;
            this.firingTime = 0;
            this.qualityHistory = [];
        }
    }

    class AncientCeramicsFiringFramework {
        constructor() {
            this._heatTransfer = new KilnHeatTransferModule();
            this._atmosphere = new FiringAtmosphereModule();
            this._glazeSintering = new GlazeSinteringModule();
            this._glazeColor = new GlazeColorModule();
            this._quality = new QualityAssessmentModule();
            
            this.isRunning = false;
            this._qualityRef = { quality: 0 };
        }

        setKilnParameter(param) {
            this._heatTransfer.setKilnParameter(param);
        }

        setTargetTemperature(temp) {
            this._heatTransfer.setTargetTemperature(temp);
        }

        setAtmosphere(atm) {
            this._atmosphere.setAtmosphere(atm);
        }

        setFireIntensity(intensity) {
            this._heatTransfer.setFireIntensity(intensity);
        }

        setGlazeType(type) {
            this._glazeSintering.setGlazeType(type);
        }

        start() {
            this.isRunning = true;
        }

        pause() {
            this.isRunning = false;
        }

        step(deltaTime) {
            if (!this.isRunning) return;

            const dt = deltaTime / 1000;

            this._heatTransfer.update(dt);
            
            this._atmosphere.setCurrentKilnTemp(this._heatTransfer.kilnTemperature);
            this._atmosphere.update(dt, this._heatTransfer.bodyTemperature, this._glazeSintering.glazeMelt);
            
            this._qualityRef.quality = this._quality.quality;
            this._glazeSintering.update(dt, this._heatTransfer.bodyTemperature, this._qualityRef);
            this._quality.quality = this._qualityRef.quality;
            
            const glazeParams = this._glazeSintering.getGlazeParams();
            this._glazeColor.update(
                this._heatTransfer.bodyTemperature,
                this._atmosphere.atmosphere,
                this._quality.quality,
                this._glazeSintering.glazeMelt,
                this._glazeSintering.glazeType,
                this._atmosphere.ironRatio,
                glazeParams
            );
            
            this._quality.update(
                dt,
                this._heatTransfer.bodyTemperature,
                this._atmosphere.atmosphere,
                this._glazeSintering.glazeMelt,
                glazeParams,
                this._quality.firingTime + dt / 60
            );
            
            this._quality.firingTime += dt / 60;
        }

        getState() {
            const heatState = this._heatTransfer.getState();
            const atmState = this._atmosphere.getState();
            const glazeState = this._glazeSintering.getState();
            const colorState = this._glazeColor.getState();
            const qualityState = this._quality.getState();
            
            return {
                kilnTemperature: heatState.kilnTemperature,
                bodyTemperature: heatState.bodyTemperature,
                atmosphere: atmState.atmosphere,
                glazeMelt: glazeState.glazeMelt,
                quality: qualityState.quality,
                firingTime: qualityState.firingTime,
                glazeColor: colorState.glazeColor,
                isRunning: this.isRunning,
                fireIntensity: heatState.fireIntensity,
                targetTemperature: heatState.targetTemperature,
                glazeType: glazeState.glazeType,
                ironRatio: atmState.ironRatio,
                oxygenPartialPressure: atmState.oxygenPartialPressure,
                creepDeformation: glazeState.creepDeformation,
                creepRate: glazeState.creepRate,
                chromaticity: colorState.chromaticity,
                temperatureHistory: heatState.temperatureHistory,
                bodyTempHistory: heatState.bodyTempHistory,
                
                framework: {
                    oxygenClassification: atmState.oxygenClassification,
                    ironOxidationState: atmState.ironOxidationState,
                    colorClassification: colorState.colorClassification,
                    qualityGrade: qualityState.qualityGrade,
                    creepHistory: glazeState.creepHistory,
                    qualityHistory: qualityState.qualityHistory
                }
            };
        }

        getSnapshotData(kilnParamId) {
            const state = this.getState();
            return {
                kiln_param_id: kilnParamId,
                temperature: Math.round(state.kilnTemperature),
                atmosphere: state.atmosphere,
                body_temp: Math.round(state.bodyTemperature),
                glaze_melt: Math.round(state.glazeMelt),
                quality: Math.round(state.quality),
                glaze_color_r: state.glazeColor.r,
                glaze_color_g: state.glazeColor.g,
                glaze_color_b: state.glazeColor.b,
                firing_time: Math.round(state.firingTime * 10) / 10,
                iron_ratio: Math.round(state.ironRatio * 100) / 100,
                oxygen_pressure: Math.round(state.oxygenPartialPressure * 10000) / 10000,
                creep_scale: Math.round(state.creepDeformation.scale * 1000) / 1000,
                creep_y: Math.round(state.creepDeformation.y * 10) / 10,
                creep_angle: Math.round(state.creepDeformation.angle * 100) / 100,
                hsl_h: state.chromaticity.h,
                hsl_s: state.chromaticity.s,
                hsl_l: state.chromaticity.l,
                lab_l: state.chromaticity.L,
                lab_a: state.chromaticity.a,
                lab_b: state.chromaticity.b,
                lab_c: state.chromaticity.c,
                lab_h: state.chromaticity.h_ab,
                xyz_x: state.chromaticity.x,
                xyz_y: state.chromaticity.y,
                xyz_z: state.chromaticity.z,
                oxygen_class: state.framework.oxygenClassification.level,
                color_class: state.framework.colorClassification.level,
                quality_grade: state.framework.qualityGrade.grade,
                fe2_ratio: Math.round(state.framework.ironOxidationState.fe2 * 100) / 100,
                fe3_ratio: Math.round(state.framework.ironOxidationState.fe3 * 100) / 100,
                equilibrium_constant: state.framework.ironOxidationState.equilibriumConstant !== undefined 
                    ? Math.round(state.framework.ironOxidationState.equilibriumConstant * 10000) / 10000 
                    : null
            };
        }

        loadSnapshot(snapshot) {
            this._heatTransfer.kilnTemperature = snapshot.temperature;
            this._heatTransfer.bodyTemperature = snapshot.body_temp;
            this._atmosphere.atmosphere = snapshot.atmosphere;
            this._glazeSintering.glazeMelt = snapshot.glaze_melt;
            this._quality.quality = snapshot.quality;
            this._quality.firingTime = snapshot.firing_time;
            this._glazeColor.glazeColor = {
                r: snapshot.glaze_color_r,
                g: snapshot.glaze_color_g,
                b: snapshot.glaze_color_b
            };
            this._atmosphere.ironRatio = snapshot.iron_ratio || 0.5;
            this._atmosphere.oxygenPartialPressure = snapshot.oxygen_pressure || 0.21;
            this._glazeSintering.creepDeformation = {
                x: 0,
                y: snapshot.creep_y || 0,
                angle: snapshot.creep_angle || 0,
                scale: snapshot.creep_scale || 1
            };
            this._glazeColor.chromaticity = {
                h: snapshot.hsl_h || 120,
                s: snapshot.hsl_s || 30,
                l: snapshot.hsl_l || 50,
                L: snapshot.lab_l || 50,
                a: snapshot.lab_a || 0,
                b: snapshot.lab_b || 0,
                c: snapshot.lab_c || 0,
                h_ab: snapshot.lab_h || 0,
                x: snapshot.xyz_x || 0,
                y: snapshot.xyz_y || 0,
                z: snapshot.xyz_z || 0
            };
            this.isRunning = false;
        }

        reset() {
            this._heatTransfer.reset();
            this._atmosphere.reset();
            this._glazeSintering.reset();
            this._glazeColor.reset();
            this._quality.reset();
            this.isRunning = false;
        }

        get kilnTemperature() { return this._heatTransfer.kilnTemperature; }
        get bodyTemperature() { return this._heatTransfer.bodyTemperature; }
        get atmosphere() { return this._atmosphere.atmosphere; }
        get glazeMelt() { return this._glazeSintering.glazeMelt; }
        get quality() { return this._quality.quality; }
        get firingTime() { return this._quality.firingTime; }
        get glazeColor() { return this._glazeColor.glazeColor; }
        get chromaticity() { return this._glazeColor.chromaticity; }
        get ironRatio() { return this._atmosphere.ironRatio; }
        get oxygenPartialPressure() { return this._atmosphere.oxygenPartialPressure; }
        get creepDeformation() { return this._glazeSintering.creepDeformation; }
        get creepRate() { return this._glazeSintering.creepRate; }
        get targetTemperature() { return this._heatTransfer.targetTemperature; }
        get fireIntensity() { return this._heatTransfer.fireIntensity; }
        get glazeType() { return this._glazeSintering.glazeType; }
    }

    return {
        KilnHeatTransferModule,
        FiringAtmosphereModule,
        GlazeSinteringModule,
        GlazeColorModule,
        QualityAssessmentModule,
        AncientCeramicsFiringFramework,
        KilnSimulation: AncientCeramicsFiringFramework
    };

})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AncientCeramicsFramework;
}
if (typeof window !== 'undefined') {
    window.AncientCeramicsFramework = AncientCeramicsFramework;
    window.KilnSimulation = AncientCeramicsFramework.AncientCeramicsFiringFramework;
}
