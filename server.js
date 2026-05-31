const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function startServer() {
    await db.initDatabase();
    console.log('Database initialized successfully');

    app.get('/api/health', (req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    app.get('/api/kiln-parameters', (req, res) => {
        try {
            const params = db.getKilnParameters();
            res.json(params);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/kiln-parameters/:id', (req, res) => {
        try {
            const param = db.getKilnParameterById(req.params.id);
            if (!param) {
                return res.status(404).json({ error: 'Kiln parameter not found' });
            }
            res.json(param);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/api/kiln-parameters', (req, res) => {
        try {
            const { name, min_temp, max_temp, heat_transfer_coeff, description } = req.body;
            
            if (!name || min_temp === undefined || max_temp === undefined || heat_transfer_coeff === undefined) {
                return res.status(400).json({ error: 'Missing required fields' });
            }
            
            const result = db.createKilnParameter({ name, min_temp, max_temp, heat_transfer_coeff, description });
            res.status(201).json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.put('/api/kiln-parameters/:id', (req, res) => {
        try {
            const { name, min_temp, max_temp, heat_transfer_coeff, description } = req.body;
            
            if (!name || min_temp === undefined || max_temp === undefined || heat_transfer_coeff === undefined) {
                return res.status(400).json({ error: 'Missing required fields' });
            }
            
            const result = db.updateKilnParameter(req.params.id, { name, min_temp, max_temp, heat_transfer_coeff, description });
            if (!result) {
                return res.status(404).json({ error: 'Kiln parameter not found' });
            }
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.delete('/api/kiln-parameters/:id', (req, res) => {
        try {
            const result = db.deleteKilnParameter(req.params.id);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/firing-snapshots', (req, res) => {
        try {
            const snapshots = db.getFiringSnapshots();
            res.json(snapshots);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/firing-snapshots/:id', (req, res) => {
        try {
            const snapshot = db.getFiringSnapshotById(req.params.id);
            if (!snapshot) {
                return res.status(404).json({ error: 'Firing snapshot not found' });
            }
            res.json(snapshot);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/api/firing-snapshots', (req, res) => {
        try {
            const {
                kiln_param_id, temperature, atmosphere, body_temp, glaze_melt, quality,
                glaze_color_r, glaze_color_g, glaze_color_b, firing_time, snapshot_name, notes,
                iron_ratio, oxygen_pressure, creep_scale, creep_y, creep_angle,
                hsl_h, hsl_s, hsl_l, lab_l, lab_a, lab_b, lab_c, lab_h,
                xyz_x, xyz_y, xyz_z, oxygen_class, color_class, quality_grade,
                fe2_ratio, fe3_ratio, equilibrium_constant
            } = req.body;
            
            if (temperature === undefined || atmosphere === undefined || body_temp === undefined || 
                glaze_melt === undefined || quality === undefined || glaze_color_r === undefined || 
                glaze_color_g === undefined || glaze_color_b === undefined || firing_time === undefined) {
                return res.status(400).json({ error: 'Missing required fields' });
            }
            
            const result = db.createFiringSnapshot({
                kiln_param_id, temperature, atmosphere, body_temp, glaze_melt, quality,
                glaze_color_r, glaze_color_g, glaze_color_b, firing_time, snapshot_name, notes,
                iron_ratio, oxygen_pressure, creep_scale, creep_y, creep_angle,
                hsl_h, hsl_s, hsl_l, lab_l, lab_a, lab_b, lab_c, lab_h,
                xyz_x, xyz_y, xyz_z, oxygen_class, color_class, quality_grade,
                fe2_ratio, fe3_ratio, equilibrium_constant
            });
            res.status(201).json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.put('/api/firing-snapshots/:id', (req, res) => {
        try {
            const {
                kiln_param_id, temperature, atmosphere, body_temp, glaze_melt, quality,
                glaze_color_r, glaze_color_g, glaze_color_b, firing_time, snapshot_name, notes,
                iron_ratio, oxygen_pressure, creep_scale, creep_y, creep_angle,
                hsl_h, hsl_s, hsl_l, lab_l, lab_a, lab_b, lab_c, lab_h,
                xyz_x, xyz_y, xyz_z, oxygen_class, color_class, quality_grade,
                fe2_ratio, fe3_ratio, equilibrium_constant
            } = req.body;
            
            const result = db.updateFiringSnapshot(req.params.id, {
                kiln_param_id, temperature, atmosphere, body_temp, glaze_melt, quality,
                glaze_color_r, glaze_color_g, glaze_color_b, firing_time, snapshot_name, notes,
                iron_ratio, oxygen_pressure, creep_scale, creep_y, creep_angle,
                hsl_h, hsl_s, hsl_l, lab_l, lab_a, lab_b, lab_c, lab_h,
                xyz_x, xyz_y, xyz_z, oxygen_class, color_class, quality_grade,
                fe2_ratio, fe3_ratio, equilibrium_constant
            });
            if (!result) {
                return res.status(404).json({ error: 'Firing snapshot not found' });
            }
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.delete('/api/firing-snapshots/:id', (req, res) => {
        try {
            const result = db.deleteFiringSnapshot(req.params.id);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/api/calculate-glaze', (req, res) => {
        try {
            const { temperature, atmosphere, glaze_type } = req.body;
            
            const glazeFormulas = {
                celadon: { r: 100, g: 160, b: 120, tempOpt: 1250, atmOpt: 0.6 },
                underglaze_blue: { r: 30, g: 60, b: 140, tempOpt: 1300, atmOpt: 0.4 },
                copper_red: { r: 180, g: 40, b: 50, tempOpt: 1280, atmOpt: 0.3 },
                white: { r: 240, g: 240, b: 235, tempOpt: 1200, atmOpt: 0.7 },
                black: { r: 30, g: 25, b: 30, tempOpt: 1350, atmOpt: 0.5 }
            };
            
            const glaze = glazeFormulas[glaze_type] || glazeFormulas.celadon;
            const tempFactor = 1 - Math.abs(temperature - glaze.tempOpt) / 500;
            const atmFactor = 1 - Math.abs(atmosphere - glaze.atmOpt);
            
            const quality = Math.max(0, Math.min(100, (tempFactor * 0.5 + atmFactor * 0.5) * 100));
            
            const colorVariation = (1 - quality / 100) * 40;
            const r = Math.max(0, Math.min(255, Math.round(glaze.r + (Math.random() - 0.5) * colorVariation)));
            const g = Math.max(0, Math.min(255, Math.round(glaze.g + (Math.random() - 0.5) * colorVariation)));
            const b = Math.max(0, Math.min(255, Math.round(glaze.b + (Math.random() - 0.5) * colorVariation)));
            
            res.json({
                quality,
                glaze_color_r: r,
                glaze_color_g: g,
                glaze_color_b: b
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/ancient-kilns', (req, res) => {
        try {
            const kilns = db.getAncientKilns();
            res.json(kilns);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/ancient-kilns/:id', (req, res) => {
        try {
            const kiln = db.getAncientKilnById(req.params.id);
            if (!kiln) {
                return res.status(404).json({ error: 'Ancient kiln not found' });
            }
            res.json(kiln);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/glaze-formulas', (req, res) => {
        try {
            const formulas = db.getGlazeFormulas();
            res.json(formulas);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/glaze-formulas/:id', (req, res) => {
        try {
            const formula = db.getGlazeFormulaById(req.params.id);
            if (!formula) {
                return res.status(404).json({ error: 'Glaze formula not found' });
            }
            res.json(formula);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/api/firing-analysis', (req, res) => {
        try {
            const { snapshot_id } = req.body;
            
            if (!snapshot_id) {
                return res.status(400).json({ error: 'Missing snapshot_id' });
            }
            
            const snapshot = db.getFiringSnapshotById(snapshot_id);
            if (!snapshot) {
                return res.status(404).json({ error: 'Snapshot not found' });
            }
            
            const analysisData = db.analyzeFiring(snapshot);
            const result = db.createFiringAnalysis(analysisData);
            
            result.suggestions = analysisData.suggestions ? JSON.parse(analysisData.suggestions) : [];
            result.analysis_data = analysisData.analysis_data ? JSON.parse(analysisData.analysis_data) : null;
            
            res.status(201).json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/firing-analysis/snapshot/:snapshotId', (req, res) => {
        try {
            const analysis = db.getFiringAnalysisBySnapshotId(req.params.snapshotId);
            if (!analysis) {
                return res.status(404).json({ error: 'Analysis not found' });
            }
            res.json(analysis);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.get('/api/firing-analysis', (req, res) => {
        try {
            const analyses = db.getFiringAnalysisList();
            res.json(analyses);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/api/firing-analysis/auto/:snapshotId', (req, res) => {
        try {
            const snapshot = db.getFiringSnapshotById(req.params.snapshotId);
            if (!snapshot) {
                return res.status(404).json({ error: 'Snapshot not found' });
            }
            
            const analysisData = db.analyzeFiring(snapshot);
            const result = db.createFiringAnalysis(analysisData);
            
            result.suggestions = analysisData.suggestions ? JSON.parse(analysisData.suggestions) : [];
            result.analysis_data = analysisData.analysis_data ? JSON.parse(analysisData.analysis_data) : null;
            
            res.status(201).json(result);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log(`API endpoints: http://localhost:${PORT}/api/`);
    });
}

startServer().catch(error => {
    console.error('Failed to start server:', error);
    process.exit(1);
});
