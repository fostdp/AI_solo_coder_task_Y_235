const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'kiln.db');

let db;

async function initDatabase() {
    const SQL = await initSqlJs();
    
    if (fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(fileBuffer);
        migrateDatabase();
        saveDatabase();
    } else {
        db = new SQL.Database();
        createTables();
        insertDefaultData();
        saveDatabase();
    }
    
    return db;
}

function createTables() {
    db.run(`
        CREATE TABLE IF NOT EXISTS kiln_parameters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            min_temp REAL NOT NULL,
            max_temp REAL NOT NULL,
            heat_transfer_coeff REAL NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    db.run(`
        CREATE TABLE IF NOT EXISTS ancient_kilns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            kiln_type TEXT NOT NULL,
            dynasty TEXT,
            origin TEXT,
            structure TEXT,
            temperature_range TEXT,
            typical_products TEXT,
            history TEXT,
            features TEXT,
            icon TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    db.run(`
        CREATE TABLE IF NOT EXISTS glaze_formulas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            glaze_type TEXT NOT NULL,
            color TEXT,
            composition TEXT,
            firing_temp_min REAL,
            firing_temp_max REAL,
            atmosphere_type TEXT,
            description TEXT,
            formula_data TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    db.run(`
        CREATE TABLE IF NOT EXISTS firing_analysis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            snapshot_id INTEGER,
            temperature_score REAL,
            atmosphere_score REAL,
            glaze_melt_score REAL,
            color_score REAL,
            creep_score REAL,
            total_score REAL,
            suggestions TEXT,
            quality_level TEXT,
            analysis_data TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (snapshot_id) REFERENCES firing_snapshots(id)
        )
    `);
    
    db.run(`
        CREATE TABLE IF NOT EXISTS firing_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kiln_param_id INTEGER,
            temperature REAL NOT NULL,
            atmosphere REAL NOT NULL,
            body_temp REAL NOT NULL,
            glaze_melt REAL NOT NULL,
            quality REAL NOT NULL,
            glaze_color_r INTEGER NOT NULL,
            glaze_color_g INTEGER NOT NULL,
            glaze_color_b INTEGER NOT NULL,
            firing_time REAL NOT NULL,
            snapshot_name TEXT,
            notes TEXT,
            iron_ratio REAL,
            oxygen_pressure REAL,
            creep_scale REAL,
            creep_y REAL,
            creep_angle REAL,
            hsl_h INTEGER,
            hsl_s INTEGER,
            hsl_l INTEGER,
            lab_l INTEGER,
            lab_a INTEGER,
            lab_b INTEGER,
            lab_c INTEGER,
            lab_h INTEGER,
            xyz_x INTEGER,
            xyz_y INTEGER,
            xyz_z INTEGER,
            oxygen_class INTEGER,
            color_class INTEGER,
            quality_grade TEXT,
            fe2_ratio REAL,
            fe3_ratio REAL,
            equilibrium_constant REAL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (kiln_param_id) REFERENCES kiln_parameters(id)
        )
    `);
}

function migrateDatabase() {
    const columnsToAdd = [
        'iron_ratio REAL',
        'oxygen_pressure REAL',
        'creep_scale REAL',
        'creep_y REAL',
        'creep_angle REAL',
        'hsl_h INTEGER',
        'hsl_s INTEGER',
        'hsl_l INTEGER',
        'lab_l INTEGER',
        'lab_a INTEGER',
        'lab_b INTEGER',
        'lab_c INTEGER',
        'lab_h INTEGER',
        'xyz_x INTEGER',
        'xyz_y INTEGER',
        'xyz_z INTEGER',
        'oxygen_class INTEGER',
        'color_class INTEGER',
        'quality_grade TEXT',
        'fe2_ratio REAL',
        'fe3_ratio REAL',
        'equilibrium_constant REAL'
    ];
    
    columnsToAdd.forEach(col => {
        const colName = col.split(' ')[0];
        try {
            db.run(`ALTER TABLE firing_snapshots ADD COLUMN ${col}`);
        } catch (e) {
        }
    });
    
    const newTables = [
        `CREATE TABLE IF NOT EXISTS ancient_kilns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            kiln_type TEXT NOT NULL,
            dynasty TEXT,
            origin TEXT,
            structure TEXT,
            temperature_range TEXT,
            typical_products TEXT,
            history TEXT,
            features TEXT,
            icon TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS glaze_formulas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            glaze_type TEXT NOT NULL,
            color TEXT,
            composition TEXT,
            firing_temp_min REAL,
            firing_temp_max REAL,
            atmosphere_type TEXT,
            description TEXT,
            formula_data TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS firing_analysis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            snapshot_id INTEGER,
            temperature_score REAL,
            atmosphere_score REAL,
            glaze_melt_score REAL,
            color_score REAL,
            creep_score REAL,
            total_score REAL,
            suggestions TEXT,
            quality_level TEXT,
            analysis_data TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (snapshot_id) REFERENCES firing_snapshots(id)
        )`
    ];
    
    newTables.forEach(sql => {
        try {
            db.run(sql);
        } catch (e) {
        }
    });
}

function insertDefaultData() {
    const defaultKilns = [
        ['龙窑', 800, 1400, 0.85, '古代传统龙窑，传热效率高'],
        ['馒头窑', 600, 1300, 0.75, '北方传统馒头窑，保温性能好'],
        ['葫芦窑', 700, 1350, 0.80, '景德镇传统葫芦窑']
    ];
    
    const stmt = db.prepare('INSERT INTO kiln_parameters (name, min_temp, max_temp, heat_transfer_coeff, description) VALUES (?, ?, ?, ?, ?)');
    
    defaultKilns.forEach(kiln => {
        stmt.run(kiln);
    });
    
    stmt.free();
    
    const ancientKilns = [
        ['龙泉龙窑', 'dragon', '南宋', '浙江龙泉', '依山而建，长条形', '1180-1280°C', '青瓷、粉青、梅子青', '宋代龙窑可达50米以上，一窑可烧数千件', '升温快，氧化还原气氛可控', '🐉'],
        ['景德镇馒头窑', 'mantou', '明代', '江西景德镇', '圆形馒头状', '1250-1350°C', '青花瓷、釉里红', '明代御窑专用，可精确控制还原气氛', '保温性好，适合高温还原焰', '🏺'],
        ['德化阶级窑', 'dragon', '清代', '福建德化', '分室龙窑', '1200-1300°C', '白瓷、象牙白', '德化白瓷闻名世界，被誉为"中国白"', '氧化焰烧成，釉面莹润', '⚪'],
        ['磁州窑馒头窑', 'mantou', '宋代', '河北磁州', '北方馒头窑', '1150-1250°C', '白地黑花、铁锈花', '宋代最大民窑体系，产量巨大', '煤烧，氧化焰为主', '🎨'],
        ['景德镇葫芦窑', 'gourd', '元代', '江西景德镇', '葫芦形结构', '1200-1320°C', '卵白釉、枢府瓷', '元代创烧，为明代官窑奠定基础', '结合龙窑和馒头窑优点', '🍶']
    ];
    
    const kilnStmt = db.prepare('INSERT INTO ancient_kilns (name, kiln_type, dynasty, origin, structure, temperature_range, typical_products, history, features, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    
    ancientKilns.forEach(kiln => {
        kilnStmt.run(kiln);
    });
    
    kilnStmt.free();
    
    const glazeFormulas = [
        ['龙泉粉青釉', 'celadon', '#7cb699', '釉灰+瓷石+紫金土', 1200, 1280, 'reduction', '南宋龙泉官窑标准釉色，温润如玉', JSON.stringify({ glazeAsh: 0.15, porcelainStone: 0.7, zijinEarth: 0.15 })],
        ['青花料釉', 'underglaze_blue', '#2d5a87', '釉灰+瓷石+钴料', 1280, 1320, 'reduction', '景德镇官窑青花釉，发色浓艳', JSON.stringify({ glazeAsh: 0.12, porcelainStone: 0.75, cobaltOre: 0.13 })],
        ['钧窑铜红釉', 'copper_red', '#a83232', '釉灰+瓷石+氧化铜', 1250, 1300, 'strong_reduction', '窑变釉，入窑一色出窑万彩', JSON.stringify({ glazeAsh: 0.18, porcelainStone: 0.7, copperOxide: 0.12 })],
        ['德化象牙白釉', 'white', '#f5f0e6', '釉灰+高岭土', 1150, 1250, 'oxidation', '德化白瓷，温润如象牙', JSON.stringify({ glazeAsh: 0.1, kaolin: 0.9 })],
        ['建窑兔毫釉', 'black', '#1a1a1a', '釉灰+瓷石+铁结晶', 1300, 1380, 'neutral', '黑釉兔毫，宋代斗茶专用', JSON.stringify({ glazeAsh: 0.15, porcelainStone: 0.65, ironOxide: 0.2 })]
    ];
    
    const glazeStmt = db.prepare('INSERT INTO glaze_formulas (name, glaze_type, color, composition, firing_temp_min, firing_temp_max, atmosphere_type, description, formula_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    
    glazeFormulas.forEach(glaze => {
        glazeStmt.run(glaze);
    });
    
    glazeStmt.free();
}

function saveDatabase() {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
}

function getKilnParameters() {
    const result = db.exec('SELECT * FROM kiln_parameters');
    return result.length > 0 ? result[0].values.map(row => ({
        id: row[0],
        name: row[1],
        min_temp: row[2],
        max_temp: row[3],
        heat_transfer_coeff: row[4],
        description: row[5],
        created_at: row[6]
    })) : [];
}

function getKilnParameterById(id) {
    const stmt = db.prepare('SELECT * FROM kiln_parameters WHERE id = ?');
    const result = stmt.get([id]);
    stmt.free();
    
    if (!result) return null;
    
    return {
        id: result[0],
        name: result[1],
        min_temp: result[2],
        max_temp: result[3],
        heat_transfer_coeff: result[4],
        description: result[5],
        created_at: result[6]
    };
}

function createKilnParameter(data) {
    const stmt = db.prepare('INSERT INTO kiln_parameters (name, min_temp, max_temp, heat_transfer_coeff, description) VALUES (?, ?, ?, ?, ?)');
    const result = stmt.run([data.name, data.min_temp, data.max_temp, data.heat_transfer_coeff, data.description || '']);
    stmt.free();
    saveDatabase();
    return { id: result.lastInsertRowid, ...data };
}

function updateKilnParameter(id, data) {
    const stmt = db.prepare('UPDATE kiln_parameters SET name = ?, min_temp = ?, max_temp = ?, heat_transfer_coeff = ?, description = ? WHERE id = ?');
    stmt.run([data.name, data.min_temp, data.max_temp, data.heat_transfer_coeff, data.description || '', id]);
    stmt.free();
    saveDatabase();
    return getKilnParameterById(id);
}

function deleteKilnParameter(id) {
    const stmt = db.prepare('DELETE FROM kiln_parameters WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    saveDatabase();
    return { success: true };
}

function getFiringSnapshots() {
    const result = db.exec('SELECT * FROM firing_snapshots ORDER BY created_at DESC');
    return result.length > 0 ? result[0].values.map(row => ({
        id: row[0],
        kiln_param_id: row[1],
        temperature: row[2],
        atmosphere: row[3],
        body_temp: row[4],
        glaze_melt: row[5],
        quality: row[6],
        glaze_color_r: row[7],
        glaze_color_g: row[8],
        glaze_color_b: row[9],
        firing_time: row[10],
        snapshot_name: row[11],
        notes: row[12],
        iron_ratio: row[13],
        oxygen_pressure: row[14],
        creep_scale: row[15],
        creep_y: row[16],
        creep_angle: row[17],
        hsl_h: row[18],
        hsl_s: row[19],
        hsl_l: row[20],
        lab_l: row[21],
        lab_a: row[22],
        lab_b: row[23],
        lab_c: row[24],
        lab_h: row[25],
        xyz_x: row[26],
        xyz_y: row[27],
        xyz_z: row[28],
        oxygen_class: row[29],
        color_class: row[30],
        quality_grade: row[31],
        fe2_ratio: row[32],
        fe3_ratio: row[33],
        equilibrium_constant: row[34],
        created_at: row[35]
    })) : [];
}

function getFiringSnapshotById(id) {
    const stmt = db.prepare('SELECT * FROM firing_snapshots WHERE id = ?');
    const result = stmt.get([id]);
    stmt.free();
    
    if (!result) return null;
    
    return {
        id: result[0],
        kiln_param_id: result[1],
        temperature: result[2],
        atmosphere: result[3],
        body_temp: result[4],
        glaze_melt: result[5],
        quality: result[6],
        glaze_color_r: result[7],
        glaze_color_g: result[8],
        glaze_color_b: result[9],
        firing_time: result[10],
        snapshot_name: result[11],
        notes: result[12],
        iron_ratio: result[13],
        oxygen_pressure: result[14],
        creep_scale: result[15],
        creep_y: result[16],
        creep_angle: result[17],
        hsl_h: result[18],
        hsl_s: result[19],
        hsl_l: result[20],
        lab_l: result[21],
        lab_a: result[22],
        lab_b: result[23],
        lab_c: result[24],
        lab_h: result[25],
        xyz_x: result[26],
        xyz_y: result[27],
        xyz_z: result[28],
        oxygen_class: result[29],
        color_class: result[30],
        quality_grade: result[31],
        fe2_ratio: result[32],
        fe3_ratio: result[33],
        equilibrium_constant: result[34],
        created_at: result[35]
    };
}

function createFiringSnapshot(data) {
    const values = [
        data.kiln_param_id !== undefined ? data.kiln_param_id : null,
        data.temperature,
        data.atmosphere,
        data.body_temp,
        data.glaze_melt,
        data.quality,
        data.glaze_color_r,
        data.glaze_color_g,
        data.glaze_color_b,
        data.firing_time,
        data.snapshot_name !== undefined ? data.snapshot_name : null,
        data.notes !== undefined ? data.notes : null,
        data.iron_ratio !== undefined ? data.iron_ratio : null,
        data.oxygen_pressure !== undefined ? data.oxygen_pressure : null,
        data.creep_scale !== undefined ? data.creep_scale : null,
        data.creep_y !== undefined ? data.creep_y : null,
        data.creep_angle !== undefined ? data.creep_angle : null,
        data.hsl_h !== undefined ? data.hsl_h : null,
        data.hsl_s !== undefined ? data.hsl_s : null,
        data.hsl_l !== undefined ? data.hsl_l : null,
        data.lab_l !== undefined ? data.lab_l : null,
        data.lab_a !== undefined ? data.lab_a : null,
        data.lab_b !== undefined ? data.lab_b : null,
        data.lab_c !== undefined ? data.lab_c : null,
        data.lab_h !== undefined ? data.lab_h : null,
        data.xyz_x !== undefined ? data.xyz_x : null,
        data.xyz_y !== undefined ? data.xyz_y : null,
        data.xyz_z !== undefined ? data.xyz_z : null,
        data.oxygen_class !== undefined ? data.oxygen_class : null,
        data.color_class !== undefined ? data.color_class : null,
        data.quality_grade !== undefined ? data.quality_grade : null,
        data.fe2_ratio !== undefined ? data.fe2_ratio : null,
        data.fe3_ratio !== undefined ? data.fe3_ratio : null,
        data.equilibrium_constant !== undefined ? data.equilibrium_constant : null
    ];
    
    const placeholders = values.map(() => '?').join(', ');
    
    const stmt = db.prepare(`INSERT INTO firing_snapshots 
        (kiln_param_id, temperature, atmosphere, body_temp, glaze_melt, quality, 
         glaze_color_r, glaze_color_g, glaze_color_b, firing_time, snapshot_name, notes,
         iron_ratio, oxygen_pressure, creep_scale, creep_y, creep_angle,
         hsl_h, hsl_s, hsl_l, lab_l, lab_a, lab_b, lab_c, lab_h,
         xyz_x, xyz_y, xyz_z, oxygen_class, color_class, quality_grade,
         fe2_ratio, fe3_ratio, equilibrium_constant) 
        VALUES (${placeholders})`);
    
    const result = stmt.run(values);
    
    stmt.free();
    saveDatabase();
    
    let newId;
    const rows = db.exec('SELECT last_insert_rowid() as id');
    if (rows && rows.length > 0 && rows[0].values && rows[0].values.length > 0) {
        newId = rows[0].values[0][0];
    }
    
    const returnObj = { ...data, id: newId };
    return returnObj;
}

function updateFiringSnapshot(id, data) {
    const values = [
        data.kiln_param_id !== undefined ? data.kiln_param_id : null,
        data.temperature,
        data.atmosphere,
        data.body_temp,
        data.glaze_melt,
        data.quality,
        data.glaze_color_r,
        data.glaze_color_g,
        data.glaze_color_b,
        data.firing_time,
        data.snapshot_name !== undefined ? data.snapshot_name : null,
        data.notes !== undefined ? data.notes : null,
        data.iron_ratio !== undefined ? data.iron_ratio : null,
        data.oxygen_pressure !== undefined ? data.oxygen_pressure : null,
        data.creep_scale !== undefined ? data.creep_scale : null,
        data.creep_y !== undefined ? data.creep_y : null,
        data.creep_angle !== undefined ? data.creep_angle : null,
        data.hsl_h !== undefined ? data.hsl_h : null,
        data.hsl_s !== undefined ? data.hsl_s : null,
        data.hsl_l !== undefined ? data.hsl_l : null,
        data.lab_l !== undefined ? data.lab_l : null,
        data.lab_a !== undefined ? data.lab_a : null,
        data.lab_b !== undefined ? data.lab_b : null,
        data.lab_c !== undefined ? data.lab_c : null,
        data.lab_h !== undefined ? data.lab_h : null,
        data.xyz_x !== undefined ? data.xyz_x : null,
        data.xyz_y !== undefined ? data.xyz_y : null,
        data.xyz_z !== undefined ? data.xyz_z : null,
        data.oxygen_class !== undefined ? data.oxygen_class : null,
        data.color_class !== undefined ? data.color_class : null,
        data.quality_grade !== undefined ? data.quality_grade : null,
        data.fe2_ratio !== undefined ? data.fe2_ratio : null,
        data.fe3_ratio !== undefined ? data.fe3_ratio : null,
        data.equilibrium_constant !== undefined ? data.equilibrium_constant : null,
        id
    ];
    
    const setClauses = [
        'kiln_param_id = ?', 'temperature = ?', 'atmosphere = ?', 'body_temp = ?',
        'glaze_melt = ?', 'quality = ?', 'glaze_color_r = ?', 'glaze_color_g = ?',
        'glaze_color_b = ?', 'firing_time = ?', 'snapshot_name = ?', 'notes = ?',
        'iron_ratio = ?', 'oxygen_pressure = ?', 'creep_scale = ?', 'creep_y = ?', 'creep_angle = ?',
        'hsl_h = ?', 'hsl_s = ?', 'hsl_l = ?', 'lab_l = ?', 'lab_a = ?', 'lab_b = ?', 'lab_c = ?', 'lab_h = ?',
        'xyz_x = ?', 'xyz_y = ?', 'xyz_z = ?', 'oxygen_class = ?', 'color_class = ?', 'quality_grade = ?',
        'fe2_ratio = ?', 'fe3_ratio = ?', 'equilibrium_constant = ?'
    ].join(', ');
    
    const stmt = db.prepare(`UPDATE firing_snapshots SET ${setClauses} WHERE id = ?`);
    
    stmt.run(values);
    
    stmt.free();
    saveDatabase();
    return getFiringSnapshotById(id);
}

function deleteFiringSnapshot(id) {
    const stmt = db.prepare('DELETE FROM firing_snapshots WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    saveDatabase();
    return { success: true };
}

function getAncientKilns() {
    const result = db.exec('SELECT * FROM ancient_kilns ORDER BY id');
    return result.length > 0 ? result[0].values.map(row => ({
        id: row[0],
        name: row[1],
        kiln_type: row[2],
        dynasty: row[3],
        origin: row[4],
        structure: row[5],
        temperature_range: row[6],
        typical_products: row[7],
        history: row[8],
        features: row[9],
        icon: row[10],
        created_at: row[11]
    })) : [];
}

function getAncientKilnById(id) {
    const stmt = db.prepare('SELECT * FROM ancient_kilns WHERE id = ?');
    const result = stmt.get([id]);
    stmt.free();
    
    if (!result) return null;
    
    return {
        id: result[0],
        name: result[1],
        kiln_type: result[2],
        dynasty: result[3],
        origin: result[4],
        structure: result[5],
        temperature_range: result[6],
        typical_products: result[7],
        history: result[8],
        features: result[9],
        icon: result[10],
        created_at: result[11]
    };
}

function getGlazeFormulas() {
    const result = db.exec('SELECT * FROM glaze_formulas ORDER BY id');
    return result.length > 0 ? result[0].values.map(row => ({
        id: row[0],
        name: row[1],
        glaze_type: row[2],
        color: row[3],
        composition: row[4],
        firing_temp_min: row[5],
        firing_temp_max: row[6],
        atmosphere_type: row[7],
        description: row[8],
        formula_data: row[9] ? JSON.parse(row[9]) : null,
        created_at: row[10]
    })) : [];
}

function getGlazeFormulaById(id) {
    const stmt = db.prepare('SELECT * FROM glaze_formulas WHERE id = ?');
    const result = stmt.get([id]);
    stmt.free();
    
    if (!result) return null;
    
    return {
        id: result[0],
        name: result[1],
        glaze_type: result[2],
        color: result[3],
        composition: result[4],
        firing_temp_min: result[5],
        firing_temp_max: result[6],
        atmosphere_type: result[7],
        description: result[8],
        formula_data: result[9] ? JSON.parse(result[9]) : null,
        created_at: result[10]
    };
}

function analyzeFiring(snapshot) {
    const glazeTypeMap = {
        'celadon': { tempMin: 1200, tempMax: 1280, atmIdeal: 0.3, meltIdeal: 85 },
        'underglaze_blue': { tempMin: 1280, tempMax: 1320, atmIdeal: 0.25, meltIdeal: 90 },
        'copper_red': { tempMin: 1250, tempMax: 1300, atmIdeal: 0.2, meltIdeal: 88 },
        'white': { tempMin: 1150, tempMax: 1250, atmIdeal: 0.7, meltIdeal: 80 },
        'black': { tempMin: 1300, tempMax: 1380, atmIdeal: 0.5, meltIdeal: 92 }
    };
    
    const ideal = glazeTypeMap['celadon'];
    
    const tempScore = Math.max(0, 100 - Math.abs(snapshot.temperature - (ideal.tempMin + ideal.tempMax) / 2) * 0.3);
    
    const atmScore = Math.max(0, 100 - Math.abs(snapshot.atmosphere - ideal.atmIdeal) * 100);
    
    const meltScore = Math.max(0, 100 - Math.abs(snapshot.glaze_melt - ideal.meltIdeal) * 0.8);
    
    const colorScore = Math.max(0, 100 - (Math.abs(snapshot.lab_l - 50) + Math.abs(snapshot.lab_a + 20) + Math.abs(snapshot.lab_b - 10)) * 0.5);
    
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
        snapshot_id: snapshot.id,
        temperature_score: Math.round(tempScore * 10) / 10,
        atmosphere_score: Math.round(atmScore * 10) / 10,
        glaze_melt_score: Math.round(meltScore * 10) / 10,
        color_score: Math.round(colorScore * 10) / 10,
        creep_score: Math.round(creepScore * 10) / 10,
        total_score: Math.round(totalScore * 10) / 10,
        suggestions: JSON.stringify(suggestions),
        quality_level: qualityLevel,
        analysis_data: JSON.stringify({ idealParams: ideal })
    };
}

function createFiringAnalysis(data) {
    const values = [
        data.snapshot_id,
        data.temperature_score,
        data.atmosphere_score,
        data.glaze_melt_score,
        data.color_score,
        data.creep_score,
        data.total_score,
        data.suggestions,
        data.quality_level,
        data.analysis_data
    ];
    
    const stmt = db.prepare(`INSERT INTO firing_analysis 
        (snapshot_id, temperature_score, atmosphere_score, glaze_melt_score, 
         color_score, creep_score, total_score, suggestions, quality_level, analysis_data) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    
    const result = stmt.run(values);
    stmt.free();
    saveDatabase();
    
    let newId;
    const rows = db.exec('SELECT last_insert_rowid() as id');
    if (rows && rows.length > 0 && rows[0].values && rows[0].values.length > 0) {
        newId = rows[0].values[0][0];
    }
    
    return { ...data, id: newId };
}

function getFiringAnalysisBySnapshotId(snapshotId) {
    const stmt = db.prepare('SELECT * FROM firing_analysis WHERE snapshot_id = ? ORDER BY created_at DESC LIMIT 1');
    const result = stmt.get([snapshotId]);
    stmt.free();
    
    if (!result) return null;
    
    return {
        id: result[0],
        snapshot_id: result[1],
        temperature_score: result[2],
        atmosphere_score: result[3],
        glaze_melt_score: result[4],
        color_score: result[5],
        creep_score: result[6],
        total_score: result[7],
        suggestions: result[8] ? JSON.parse(result[8]) : [],
        quality_level: result[9],
        analysis_data: result[10] ? JSON.parse(result[10]) : null,
        created_at: result[11]
    };
}

function getFiringAnalysisList() {
    const result = db.exec(`
        SELECT a.*, s.snapshot_name, s.temperature, s.quality 
        FROM firing_analysis a 
        LEFT JOIN firing_snapshots s ON a.snapshot_id = s.id 
        ORDER BY a.created_at DESC 
        LIMIT 50
    `);
    
    return result.length > 0 ? result[0].values.map(row => ({
        id: row[0],
        snapshot_id: row[1],
        temperature_score: row[2],
        atmosphere_score: row[3],
        glaze_melt_score: row[4],
        color_score: row[5],
        creep_score: row[6],
        total_score: row[7],
        suggestions: row[8] ? JSON.parse(row[8]) : [],
        quality_level: row[9],
        analysis_data: row[10] ? JSON.parse(row[10]) : null,
        created_at: row[11],
        snapshot_name: row[12],
        snapshot_temperature: row[13],
        snapshot_quality: row[14]
    })) : [];
}

module.exports = {
    initDatabase,
    getKilnParameters,
    getKilnParameterById,
    createKilnParameter,
    updateKilnParameter,
    deleteKilnParameter,
    getFiringSnapshots,
    getFiringSnapshotById,
    createFiringSnapshot,
    updateFiringSnapshot,
    deleteFiringSnapshot,
    getAncientKilns,
    getAncientKilnById,
    getGlazeFormulas,
    getGlazeFormulaById,
    analyzeFiring,
    createFiringAnalysis,
    getFiringAnalysisBySnapshotId,
    getFiringAnalysisList
};
