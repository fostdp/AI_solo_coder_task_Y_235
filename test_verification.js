const fs = require('fs');
const path = require('path');
const http = require('http');

console.log('='.repeat(70));
console.log('古代陶瓷烧成框架 - 功能测试套件');
console.log('='.repeat(70));
console.log(`测试时间: ${new Date().toLocaleString()}`);
console.log('');

const Framework = require('./public/js/simulation.js');
const KilnSimulation = Framework.KilnSimulation;

console.log('框架模块:', Object.keys(Framework));
console.log('入口类:', KilnSimulation.name);
console.log('');

const results = {
    total: 0,
    passed: 0,
    failed: 0,
    details: []
};

function assert(condition, testName, expected, actual, description = '') {
    results.total++;
    const pass = condition === true;
    
    if (pass) {
        results.passed++;
        console.log(`✅ PASS: ${testName}`);
    } else {
        results.failed++;
        console.log(`❌ FAIL: ${testName}`);
        console.log(`   预期: ${expected}`);
        console.log(`   实际: ${actual}`);
        if (description) console.log(`   说明: ${description}`);
    }
    
    results.details.push({
        name: testName,
        passed: pass,
        expected,
        actual,
        description
    });
    
    return pass;
}

function assertGt(actual, min, testName, description = '') {
    return assert(actual > min, testName, `> ${min}`, actual, description);
}

function assertLt(actual, max, testName, description = '') {
    return assert(actual < max, testName, `< ${max}`, actual, description);
}

function assertNotEqual(actual, notExpected, testName, description = '') {
    return assert(actual !== notExpected, testName, `≠ ${notExpected}`, actual, description);
}

function assertBetween(actual, min, max, testName, description = '') {
    return assert(actual >= min && actual <= max, testName, `${min} ~ ${max}`, actual, description);
}

console.log('─'.repeat(70));
console.log('测试1: 气氛从氧化切换为还原时釉色L值变化');
console.log('─'.repeat(70));
console.log('');

const sim1 = new KilnSimulation();
sim1.setTargetTemperature(1250);
sim1.setFireIntensity(100);
sim1.setGlazeType('celadon');
sim1.setAtmosphere(0.15);
sim1.start();

for (let i = 0; i < 4000; i++) {
    sim1.step(100);
}

const lOxidation = sim1.chromaticity.L;
const bOxidation = sim1.chromaticity.b;
const ironRatioOxidation = sim1.ironRatio;
const colorOxidation = { ...sim1.glazeColor };

console.log(`氧化气氛状态: 温度=${sim1.bodyTemperature.toFixed(0)}°C, Fe²+=${(ironRatioOxidation*100).toFixed(1)}%, L*=${lOxidation.toFixed(1)}, b*=${bOxidation.toFixed(1)}`);
console.log(`釉色: R=${colorOxidation.r}, G=${colorOxidation.g}, B=${colorOxidation.b}`);
console.log('');

sim1.setAtmosphere(0.85);

for (let i = 0; i < 3000; i++) {
    sim1.step(100);
}

const lReduction = sim1.chromaticity.L;
const bReduction = sim1.chromaticity.b;
const ironRatioReduction = sim1.ironRatio;
const colorReduction = { ...sim1.glazeColor };

console.log(`还原气氛状态: 温度=${sim1.bodyTemperature.toFixed(0)}°C, Fe²+=${(ironRatioReduction*100).toFixed(1)}%, L*=${lReduction.toFixed(1)}, b*=${bReduction.toFixed(1)}`);
console.log(`釉色: R=${colorReduction.r}, G=${colorReduction.g}, B=${colorReduction.b}`);
console.log('');

console.log('断言列表:');
console.log('');

assertGt(ironRatioReduction, ironRatioOxidation, 
    '1.1 还原气氛下Fe²+比例 > 氧化气氛下Fe²+比例',
    '还原气氛应促使Fe³+转化为Fe²+');

assertNotEqual(bReduction, bOxidation,
    '1.2 还原气氛b*值 ≠ 氧化气氛b*值',
    '气氛变化应导致釉色蓝黄轴变化');

const bChange = Math.abs(bReduction - bOxidation);
assertGt(bChange, 3,
    '1.3 b*值变化量 > 3',
    `b*变化量为${bChange.toFixed(2)}，应明显反映釉色从黄到青的变化`);

assertLt(bReduction, bOxidation,
    '1.4 还原气氛b*值 < 氧化气氛b*值',
    '青瓷在还原气氛下应更偏青（b*值降低，蓝相增加）');

const rChange = colorReduction.r - colorOxidation.r;
assertLt(rChange, -5,
    '1.5 还原气氛R通道值降低 > 5',
    `R值变化${rChange}，还原气氛Fe²+增多应使红色分量减少`);

const gChange = colorReduction.g - colorOxidation.g;
assertGt(gChange, 5,
    '1.6 还原气氛G通道值增加 > 5',
    `G值变化${gChange}，青瓷釉色应更绿`);

console.log('');

console.log('─'.repeat(70));
console.log('测试2: 温度从1200℃升至1350℃时瓷胎蠕变收缩增加');
console.log('─'.repeat(70));
console.log('');

const sim2 = new KilnSimulation();
sim2.setTargetTemperature(1200);
sim2.setAtmosphere(0.5);
sim2.setFireIntensity(100);
sim2.start();

for (let i = 0; i < 10000; i++) {
    sim2.step(100);
}

const scale1200 = sim2.creepDeformation.scale;
const y1200 = sim2.creepDeformation.y;
const creepRate1200 = sim2.creepRate;
const quality1200 = sim2.quality;

console.log(`1200°C状态: 胎温=${sim2.bodyTemperature.toFixed(0)}°C, 釉熔=${sim2.glazeMelt.toFixed(0)}%, 品质=${quality1200.toFixed(0)}%`);
console.log(`蠕变参数: scale=${scale1200.toFixed(4)}, y=${y1200.toFixed(3)}, rate=${(creepRate1200*1000).toFixed(4)}×10⁻³`);
console.log('');

sim2.setTargetTemperature(1350);

for (let i = 0; i < 8000; i++) {
    sim2.step(100);
}

const scale1300 = sim2.creepDeformation.scale;
const y1300 = sim2.creepDeformation.y;
const creepRate1300 = sim2.creepRate;
const quality1300 = sim2.quality;

console.log(`1300°C状态: 胎温=${sim2.bodyTemperature.toFixed(0)}°C, 釉熔=${sim2.glazeMelt.toFixed(0)}%, 品质=${quality1300.toFixed(0)}%`);
console.log(`蠕变参数: scale=${scale1300.toFixed(4)}, y=${y1300.toFixed(3)}, rate=${(creepRate1300*1000).toFixed(4)}×10⁻³`);
console.log('');

console.log('断言列表:');
console.log('');

assertGt(sim2.bodyTemperature, 1330,
    '2.1 胎温应达到1330°C以上',
    '目标温度1350°C，胎温应接近目标值');

assertGt(sim2.glazeMelt, 90,
    '2.2 釉熔度应达到90%以上',
    '1300°C时釉料应基本完全熔融');

assertGt(scale1300, scale1200,
    '2.3 1300°C蠕变scale > 1200°C蠕变scale',
    '温度升高，蠕变变形（腹部鼓胀）应加剧');

const scaleIncrease = scale1300 - scale1200;
assertGt(scaleIncrease, 0.005,
    '2.4 scale增加量 > 0.005',
    `scale增加${scaleIncrease.toFixed(4)}，应有明显变形`);

assertGt(y1300, y1200,
    '2.5 1300°C蠕变y偏移 > 1200°C蠕变y偏移',
    '温度升高，底部下垂量应增加');

assertGt(creepRate1300, creepRate1200,
    '2.6 1300°C蠕变速率 > 1200°C蠕变速率',
    '蠕变速率随温度呈指数增长');

assertLt(quality1300, quality1200,
    '2.7 1300°C品质 < 1200°C品质',
    '高温蠕变降低瓷器品质');

const qualityLoss = quality1200 - quality1300;
assertGt(qualityLoss, 2,
    '2.8 品质下降 > 2%',
    `品质下降${qualityLoss.toFixed(1)}%，蠕变造成品质损失`);

console.log('');

console.log('─'.repeat(70));
console.log('测试3: 后端烧成数据已增加釉色参数数值');
console.log('─'.repeat(70));
console.log('');

function makeRequest(options, data = null) {
    return new Promise((resolve, reject) => {
        options.port = options.port || 3002;
        const req = http.request(options, (res) => {
            let responseData = '';
            res.on('data', (chunk) => responseData += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(responseData) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: responseData });
                }
            });
        });
        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}

async function runAPITests() {
    console.log('步骤1: 插入包含完整色度参数的测试快照');
    console.log('');
    
    const testData = {
        kiln_param_id: 1,
        temperature: 1250,
        atmosphere: 0.3,
        body_temp: 1200,
        glaze_melt: 85,
        quality: 92,
        glaze_color_r: 85,
        glaze_color_g: 175,
        glaze_color_b: 145,
        firing_time: 90.5,
        snapshot_name: "API测试快照_" + Date.now(),
        notes: "自动化测试用例",
        iron_ratio: 0.85,
        oxygen_pressure: 0.0015,
        creep_scale: 1.03,
        creep_y: 1.2,
        creep_angle: 0.02,
        hsl_h: 150,
        hsl_s: 45,
        hsl_l: 51,
        lab_l: 52,
        lab_a: -25,
        lab_b: 15,
        lab_c: 29,
        lab_h: 149,
        xyz_x: 35,
        xyz_y: 42,
        xyz_z: 38,
        oxygen_class: 2,
        color_class: 3,
        quality_grade: 'A级',
        fe2_ratio: 0.588,
        fe3_ratio: 0.412,
        equilibrium_constant: 1.426
    };
    
    const postOptions = {
        hostname: 'localhost',
        port: 3002,
        path: '/api/firing-snapshots',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    };
    
    let postResponse;
    let snapshotId;
    try {
        postResponse = await makeRequest(postOptions, JSON.stringify(testData));
        snapshotId = postResponse.data.id;
        console.log(`POST响应状态: ${postResponse.status}`);
        console.log(`返回快照ID: ${snapshotId || '(无)'}`);
        console.log('');
    } catch (e) {
        console.log(`POST请求失败: ${e.message}`);
        console.log('');
    }
    
    console.log('步骤2: 查询插入的快照，验证所有字段');
    console.log('');
    
    let getResponse;
    let snapshot;
    try {
        const getOptions = {
            hostname: 'localhost',
            port: 3002,
            path: `/api/firing-snapshots/${snapshotId || 1}`,
            method: 'GET'
        };
        getResponse = await makeRequest(getOptions);
        snapshot = Array.isArray(getResponse.data) ? getResponse.data[0] : getResponse.data;
        console.log(`GET响应状态: ${getResponse.status}`);
        console.log(`返回字段数: ${Object.keys(snapshot || {}).length}`);
        console.log('');
    } catch (e) {
        console.log(`GET请求失败: ${e.message}`);
        console.log('');
    }
    
    console.log('断言列表:');
    console.log('');
    
    assert(postResponse && postResponse.status === 201,
        '3.1 POST请求返回201状态码',
        '201 Created',
        postResponse ? postResponse.status : '请求失败',
        '创建快照成功应返回201');
    
    assert(snapshotId !== undefined && snapshotId !== null,
        '3.2 POST响应包含id字段',
        '存在且为数字',
        snapshotId,
        '创建后应返回新记录ID');
    
    assert(getResponse && getResponse.status === 200,
        '3.3 GET请求返回200状态码',
        '200 OK',
        getResponse ? getResponse.status : '请求失败',
        '查询快照应成功');
    
    assert(snapshot !== undefined && snapshot !== null && typeof snapshot === 'object',
        '3.4 GET返回有效的快照对象',
        '非空对象',
        snapshot ? typeof snapshot : 'null/undefined',
        '应返回完整的快照数据');
    
    if (snapshot) {
        const expectedFields = [
            { key: 'iron_ratio', type: 'number', desc: 'Fe²+比率', testValue: 0.85 },
            { key: 'oxygen_pressure', type: 'number', desc: '氧分压', testValue: 0.0015 },
            { key: 'creep_scale', type: 'number', desc: '蠕变缩放', testValue: 1.03 },
            { key: 'creep_y', type: 'number', desc: '蠕变Y偏移', testValue: 1.2 },
            { key: 'creep_angle', type: 'number', desc: '蠕变角度', testValue: 0.02 },
            { key: 'hsl_h', type: 'number', desc: 'HSL色相', testValue: 150 },
            { key: 'hsl_s', type: 'number', desc: 'HSL饱和度', testValue: 45 },
            { key: 'hsl_l', type: 'number', desc: 'HSL亮度', testValue: 51 },
            { key: 'lab_l', type: 'number', desc: 'CIELAB L*', testValue: 52 },
            { key: 'lab_a', type: 'number', desc: 'CIELAB a*', testValue: -25 },
            { key: 'lab_b', type: 'number', desc: 'CIELAB b*', testValue: 15 },
            { key: 'lab_c', type: 'number', desc: 'CIELAB C*', testValue: 29 },
            { key: 'lab_h', type: 'number', desc: 'CIELAB h°', testValue: 149 },
            { key: 'xyz_x', type: 'number', desc: 'CIEXYZ X', testValue: 35 },
            { key: 'xyz_y', type: 'number', desc: 'CIEXYZ Y', testValue: 42 },
            { key: 'xyz_z', type: 'number', desc: 'CIEXYZ Z', testValue: 38 },
            { key: 'oxygen_class', type: 'number', desc: '氧分类', testValue: 2 },
            { key: 'color_class', type: 'number', desc: '颜色分类', testValue: 3 },
            { key: 'quality_grade', type: 'string', desc: '品质等级', testValue: 'A级' },
            { key: 'fe2_ratio', type: 'number', desc: 'Fe²+比例', testValue: 0.588 },
            { key: 'fe3_ratio', type: 'number', desc: 'Fe³+比例', testValue: 0.412 },
            { key: 'equilibrium_constant', type: 'number', desc: '平衡常数', testValue: 1.426 }
        ];
        
        expectedFields.forEach((field, idx) => {
            const hasField = snapshot.hasOwnProperty(field.key);
            const value = snapshot[field.key];
            const isCorrectType = value === null || typeof value === field.type;
            const matchesInput = value === field.testValue;
            
            assert(hasField && isCorrectType && matchesInput,
                `3.${5 + idx} 字段 ${field.key} (${field.desc})`,
                `${field.type} = ${field.testValue}`,
                `${typeof value} = ${value}`,
                `数据库应正确存储${field.desc}参数`);
        });
        
        const allFields = Object.keys(snapshot);
        const chromaticityFields = allFields.filter(f => 
            f.startsWith('hsl_') || f.startsWith('lab_') || f.startsWith('iron_') || 
            f.startsWith('oxygen_') || f.startsWith('creep_') || f.startsWith('xyz_') ||
            f.startsWith('color_') || f.startsWith('quality_') || f.startsWith('fe2_') ||
            f.startsWith('fe3_') || f.startsWith('equilibrium_')
        );
        
        assert(chromaticityFields.length === 22,
            '3.27 新增色度/工艺参数字段共22个',
            '22个字段',
            `${chromaticityFields.length}个字段 (${chromaticityFields.join(', ')})`,
            '应包含所有新增的工艺分析字段');
    }
    
    console.log('');
    console.log('步骤3: 验证getSnapshotData()方法输出所有参数');
    console.log('');
    
    const sim3 = new KilnSimulation();
    sim3.setTargetTemperature(1250);
    sim3.setAtmosphere(0.3);
    sim3.setFireIntensity(100);
    sim3.start();
    for (let i = 0; i < 2000; i++) {
        sim3.step(100);
    }
    
    const snapshotData = sim3.getSnapshotData(1);
    const snapshotFields = Object.keys(snapshotData);
    
    assert(snapshotFields.includes('iron_ratio'),
        '3.28 getSnapshotData包含iron_ratio',
        '存在',
        snapshotFields.includes('iron_ratio') ? '存在' : '缺失',
        '前端快照数据应包含铁离子比率');
    
    assert(snapshotFields.includes('oxygen_pressure'),
        '3.29 getSnapshotData包含oxygen_pressure',
        '存在',
        snapshotFields.includes('oxygen_pressure') ? '存在' : '缺失',
        '前端快照数据应包含氧分压');
    
    assert(snapshotFields.includes('creep_scale'),
        '3.30 getSnapshotData包含creep_scale',
        '存在',
        snapshotFields.includes('creep_scale') ? '存在' : '缺失',
        '前端快照数据应包含蠕变参数');
    
    assert(snapshotFields.includes('lab_l') && snapshotFields.includes('lab_a') && snapshotFields.includes('lab_b'),
        '3.31 getSnapshotData包含Lab色度参数',
        'lab_l, lab_a, lab_b均存在',
        snapshotFields.filter(f => f.startsWith('lab_')).length + '个lab_字段',
        '前端快照数据应包含完整Lab色度参数');
    
    assert(snapshotFields.includes('hsl_h') && snapshotFields.includes('hsl_s') && snapshotFields.includes('hsl_l'),
        '3.32 getSnapshotData包含HSL色度参数',
        'hsl_h, hsl_s, hsl_l均存在',
        snapshotFields.filter(f => f.startsWith('hsl_')).length + '个hsl_字段',
        '前端快照数据应包含完整HSL色度参数');
    
    assert(snapshotFields.includes('xyz_x') && snapshotFields.includes('xyz_y') && snapshotFields.includes('xyz_z'),
        '3.33 getSnapshotData包含XYZ三刺激值',
        'xyz_x, xyz_y, xyz_z均存在',
        snapshotFields.filter(f => f.startsWith('xyz_')).length + '个xyz_字段',
        '前端快照数据应包含完整CIEXYZ三刺激值');
    
    assert(snapshotFields.includes('fe2_ratio') && snapshotFields.includes('fe3_ratio'),
        '3.34 getSnapshotData包含铁离子价态参数',
        'fe2_ratio, fe3_ratio均存在',
        `fe2_ratio=${snapshotData.fe2_ratio?.toFixed(3)}, fe3_ratio=${snapshotData.fe3_ratio?.toFixed(3)}`,
        '前端快照数据应包含Fe²+和Fe³+比例');
    
    assert(snapshotFields.includes('equilibrium_constant'),
        '3.35 getSnapshotData包含平衡常数',
        '存在',
        snapshotFields.includes('equilibrium_constant') ? `equilibrium_constant=${snapshotData.equilibrium_constant?.toFixed(3)}` : '缺失',
        '前端快照数据应包含热力学平衡常数');
    
    assert(snapshotFields.includes('oxygen_class') && snapshotFields.includes('color_class'),
        '3.36 getSnapshotData包含分类参数',
        'oxygen_class, color_class均存在',
        `oxygen_class=${snapshotData.oxygen_class}, color_class=${snapshotData.color_class}`,
        '前端快照数据应包含氧分类和颜色分类');
    
    assert(snapshotFields.includes('quality_grade'),
        '3.37 getSnapshotData包含品质等级',
        '存在',
        snapshotFields.includes('quality_grade') ? `quality_grade=${snapshotData.quality_grade}` : '缺失',
        '前端快照数据应包含品质等级评定');
    
    console.log('');
    console.log('getSnapshotData输出字段:');
    console.log('  ' + snapshotFields.join(', '));
    console.log('');
    
    printSummary();
}

function printSummary() {
    console.log('─'.repeat(70));
    console.log('测试总结');
    console.log('─'.repeat(70));
    console.log('');
    console.log(`总测试数: ${results.total}`);
    console.log(`✅ 通过: ${results.passed}`);
    console.log(`❌ 失败: ${results.failed}`);
    console.log(`通过率: ${results.total > 0 ? ((results.passed / results.total) * 100).toFixed(1) : 'N/A'}%`);
    console.log('');
    
    if (results.failed > 0) {
        console.log('失败用例明细:');
        console.log('');
        results.details
            .filter(d => !d.passed)
            .forEach((d, i) => {
                console.log(`${i + 1}. ${d.name}`);
                console.log(`   预期: ${d.expected}`);
                console.log(`   实际: ${d.actual}`);
                if (d.description) console.log(`   说明: ${d.description}`);
                console.log('');
            });
    } else {
        console.log('所有测试通过! ✨');
    }
    
    console.log('');
    console.log('='.repeat(70));
    
    process.exit(results.failed > 0 ? 1 : 0);
}

runAPITests().catch(e => {
    console.error('测试执行出错:', e);
    printSummary();
});
