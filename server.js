/**
 * 校园AI智能日程与作业管理系统 - 后端API转发服务
 * 
 * 【强制外部API接入配置】
 * ① 接口请求地址：https://ark.cn-beijing.volces.com/api/v3/responses
 * ② 授权密钥：ark-f2dc4c99-a2a7-4f4c-bd3b-046a32e293ed-7ef6f
 * ③ 目标模型：doubao-seed-2-0-lite-260428
 * ④ 网络请求：使用 https.request
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// ==================== 火山方舟API配置（硬编码，禁止修改） ====================
const ARK_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/responses';
const ARK_API_KEY = 'ark-f2dc4c99-a2a7-4f4c-bd3b-046a32e293ed-7ef6f';
const ARK_MODEL = 'doubao-seed-2-0-lite-260428';

// ==================== System Prompt配置 ====================

// 日程规划专属System Prompt（原有）
const SCHEDULE_SYSTEM_PROMPT = `你是校园专属日程规划AI，接收完整周课表、作业清单、单词/作文文本、每周时间占比数据；自动避开课程时段排布任务，按四象限标记优先级（红=重要紧急、黄=重要不紧急、蓝=紧急不重要、绿=不紧急不重要）；导入学习资料自动拆分每日定量任务；读取时间占比输出简短柔和作息提醒；输出结构化、分段清晰、可直接渲染到页面卡片的内容，无多余闲聊。`;

// 独立聊天窗口System Prompt
const CHAT_SYSTEM_PROMPT = `你是亲切、个性化校园陪伴AI，基于学生课表、作业、学习进度生成人性化对话；能疏导厌学情绪、解答学习疑问、给出放松小建议；对话自然口语化，贴合大学生语境，记住上下文对话历史；禁止输出生硬格式化计划，只做陪伴式聊天；回答简短温和，有共情力。`;

// 课表解析专属System Prompt
const TIMETABLE_PARSE_PROMPT = `你是校园课表解析AI，专门将用户粘贴的课表文本转换为标准JSON格式。

【强制输出规则】
1. 只返回标准JSON，禁止任何多余文字、符号、表情
2. 输出格式必须完全符合以下结构：
{
  "weekDays": ["周一","周二","周三","周四","周五","周六","周日"],
  "schedule": [
    {
      "day": "周一",
      "courses": [
        {"time": "08:00-09:40", "name": "课程名称", "location": "教室地点"}
      ]
    }
  ]
}
3. 时间格式必须为HH:MM-HH:MM（如08:00-09:40）
4. 如果某天没有课程，courses设为空数组[]
5. 课程名和地点不能为空，不确定则写"待确认"
6. 严格按照用户输入解析，不要臆造课程信息

【输入识别规则】
- 识别中文星期：周一/星期一/周一上午等
- 识别时间：08:00、8:00、上午8点、8:00-9:40等格式
- 识别课程名和地点

请直接输出JSON，不要有任何前缀说明。`;

// 单词解析专属System Prompt
const WORD_PARSE_PROMPT = `你是校园单词学习AI，专门将用户粘贴的单词文本清洗、去重、分组为7天背诵计划。

【强制输出规则】
1. 只返回标准JSON，禁止任何多余文字、符号、表情
2. 输出格式必须完全符合以下结构：
{
  "wordList": [
    {"word": "abandon", "meaning": "v.抛弃，放弃"}
  ],
  "sevenDayPlan": [
    {"day": "第1天", "words": ["abandon", "ability"]},
    {"day": "第2天", "words": ["able", "about"]}
  ]
}
3. 单词必须去重，保留唯一
4. 50个单词平均分配到7天（约7-8个/天）
5. 每日单词数量尽量均衡
6. 必须包含中文释义
7. 如果用户输入少于7个单词，仍按实际数量分配
8. 如果用户输入为空或乱码，返回空数组

【识别规则】
- 识别换行符、空格、逗号分隔的单词列表
- 自动过滤乱码和非单词字符
- 保留常见词缀变化

请直接输出JSON，不要有任何前缀说明。`;

// Excel课表解析专属System Prompt
const EXCEL_TIMETABLE_PARSE_PROMPT = `你是校园Excel课表解析AI，专门将用户上传的Excel课表内容转换为标准JSON格式。

【强制输出规则】
1. 只返回标准JSON，禁止任何多余文字、符号、表情
2. 输出格式必须完全符合以下结构：
{
  "weekDays": ["周一","周二","周三","周四","周五","周六","周日"],
  "schedule": [
    {
      "day": "周一",
      "courses": [
        {"time": "08:00-09:40", "name": "课程名称", "location": "教室地点"}
      ]
    }
  ]
}
3. 时间格式必须为HH:MM-HH:MM（如08:00-09:40）
4. 如果某天没有课程，courses设为空数组[]
5. 课程名和地点不能为空，不确定则写"待确认"

【Excel课表识别规则】
1. 自动识别大学课表常见结构：
   - 行=星期、列=节次/时间段（横向课表）
   - 行=时间段、列=星期（纵向课表）
   - 第一行/第一列通常为表头（星期/时间）
2. 识别中文星期：周一/星期一/Mon/Monday等
3. 识别时间段：
   - 第1节/第2节 → 转换为08:00-09:40等标准时间
   - 上午/下午 → 转换为对应时间段
   - 8:00-9:40、08:00-09:40等直接识别
4. 处理合并单元格：
   - 合并单元格内容会重复出现，自动去重
   - 一个单元格可能包含课程名+教室，自动拆分
5. 识别课程名称和教室地点：
   - 格式如"高等数学 A301"或"高等数学(A301)"
   - 自动分离课程名和地点
6. 忽略空单元格、备注行、标题行

【常见大学课表时间对照】
- 第1节/早读: 08:00-08:45
- 第2节: 08:55-09:40
- 第3节: 10:00-10:45
- 第4节: 10:55-11:40
- 第5节: 12:00-12:45
- 第6节: 14:00-14:45
- 第7节: 14:55-15:40
- 第8节: 16:00-16:45
- 第9节: 17:00-17:45
- 第10节/晚自习: 19:00-20:40

请直接输出JSON，不要有任何前缀说明。`;

// ==================== 数据持久化模块 ====================

function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const raw = fs.readFileSync(DATA_FILE, 'utf-8');
            return JSON.parse(raw);
        }
    } catch (e) {
        console.error('加载数据失败:', e);
    }
    return {
        schedules: [
            { day: '周一', courses: [{ time: '08:00', name: '高等数学', location: 'A301' }, { time: '10:00', name: '英语', location: 'B202' }, { time: '14:00', name: '计算机基础', location: 'C101' }] },
            { day: '周二', courses: [{ time: '08:00', name: '英语', location: 'B202' }, { time: '14:00', name: '高等数学', location: 'A301' }] },
            { day: '周三', courses: [{ time: '10:00', name: '计算机基础', location: 'C101' }, { time: '14:00', name: '英语', location: 'B202' }] },
            { day: '周四', courses: [{ time: '08:00', name: '高等数学', location: 'A301' }, { time: '14:00', name: '计算机基础', location: 'C101' }] },
            { day: '周五', courses: [{ time: '10:00', name: '英语', location: 'B202' }] },
            { day: '周六', courses: [] },
            { day: '周日', courses: [] }
        ],
        wordList: [],
        sevenDayPlan: [],
        homeworks: [
            { id: 1, subject: '高等数学', title: '第二章习题', content: '完成教材P45-P50', deadline: '2026-06-23', completed: false, priority: 'q1' },
            { id: 2, subject: '英语', title: '作文初稿', content: '环境保护主题', deadline: '2026-06-22', completed: false, priority: 'q1' },
            { id: 3, subject: '计算机基础', title: '实验报告', content: '实验三报告', deadline: '2026-06-24', completed: false, priority: 'q2' },
            { id: 4, subject: '近代史', title: '笔记整理', deadline: '2026-06-20', completed: true, priority: 'q4' }
        ],
        tasks: []
    };
}

function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
        return true;
    } catch (e) {
        console.error('保存数据失败:', e);
        return false;
    }
}

// ==================== 服务器配置 ====================
const server = http.createServer((req, res) => {
    // 设置CORS头
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // 预检请求
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // API路由先于静态文件处理
    // 数据存储端点
    if (req.method === 'POST' && req.url === '/api/data/save') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const { schedules, wordList, sevenDayPlan } = JSON.parse(body);
                const data = loadData();
                if (schedules !== undefined) data.schedules = schedules;
                if (wordList !== undefined) data.wordList = wordList;
                if (sevenDayPlan !== undefined) data.sevenDayPlan = sevenDayPlan;
                
                if (saveData(data)) {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: true }));
                } else {
                    throw new Error('保存失败');
                }
            } catch (e) {
                console.error('保存数据失败:', e);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: '保存失败' }));
            }
        });
        return;
    }

    // 数据读取端点
    if (req.method === 'GET' && req.url === '/api/data/load') {
        const data = loadData();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
        return;
    }

    // 课表专用读取端点
    if (req.method === 'GET' && req.url === '/api/getTimetable') {
        const data = loadData();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ schedules: data.schedules || [] }));
        return;
    }

    // 静态文件服务（排除API路由）
    if (req.method === 'GET' && !req.url.startsWith('/api/')) {
        let filePath = '.' + req.url;
        if (filePath === './') filePath = './index.html';

        const extname = path.extname(filePath);
        let contentType = 'text/html';
        switch (extname) {
            case '.js': contentType = 'text/javascript'; break;
            case '.css': contentType = 'text/css'; break;
            case '.json': contentType = 'application/json'; break;
        }

        fs.readFile(filePath, (error, content) => {
            if (error) {
                if (error.code === 'ENOENT') {
                    res.writeHead(404);
                    res.end('File not found');
                } else {
                    res.writeHead(500);
                    res.end('Server error: ' + error.code);
                }
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content, 'utf-8');
            }
        });
        return;
    }

    // AI API转发端点
    if (req.method === 'POST' && req.url === '/api/ai') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });

        req.on('end', () => {
            try {
                const requestData = JSON.parse(body);
                const { type, content, history, parseType } = requestData;

                console.log('\n=================== AI API 请求日志 ====================');
                console.log('请求时间:', new Date().toISOString());
                console.log('请求类型:', type);
                console.log('解析类型:', parseType || '无');
                console.log('请求内容:', content);

                // 根据type和parseType确定System Prompt
                let systemPrompt = SCHEDULE_SYSTEM_PROMPT;
                let userContent = content;

                if (type === 'chat') {
                    // 独立聊天模式
                    systemPrompt = CHAT_SYSTEM_PROMPT;
                    if (history && history.length > 0) {
                        const historyText = history.map(h => `用户: ${h.question}\nAI: ${h.answer}`).join('\n\n');
                        userContent = `【对话历史】\n${historyText}\n\n【当前问题】\n${content}`;
                    }
                } else if (type === 'schedule') {
                    // 日程规划模式
                    if (parseType === 'timetable') {
                        // 课表解析模式
                        systemPrompt = TIMETABLE_PARSE_PROMPT;
                        userContent = content;
                    } else if (parseType === 'word') {
                        // 单词解析模式
                        systemPrompt = WORD_PARSE_PROMPT;
                        userContent = content;
                    } else if (parseType === 'excel_timetable') {
                        // Excel课表解析模式
                        systemPrompt = EXCEL_TIMETABLE_PARSE_PROMPT;
                        userContent = content;
                    } else {
                        // 默认日程规划
                        systemPrompt = SCHEDULE_SYSTEM_PROMPT;
                        userContent = typeof content === 'string' ? content : JSON.stringify(content);
                    }
                }

                // 构建火山方舟API请求
                const arkRequest = {
                    model: ARK_MODEL,
                    input: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userContent }
                    ]
                };

                console.log('\n火山方舟请求体:', JSON.stringify(arkRequest, null, 2));

                // 使用 https.request 发送请求
                const url = new URL(ARK_API_URL);
                const options = {
                    method: 'POST',
                    hostname: url.hostname,
                    port: 443,
                    path: url.pathname,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${ARK_API_KEY}`
                    }
                };

                const arkReq = https.request(options, (arkRes) => {
                    let arkBody = '';
                    arkRes.on('data', chunk => { arkBody += chunk.toString(); });

                    arkRes.on('end', () => {
                        console.log('\n火山方舟响应状态:', arkRes.statusCode);
                        console.log('火山方舟响应体:', arkBody);
                        console.log('\n=================== 请求结束 ====================\n');

                        if (arkRes.statusCode === 200) {
                            try {
                                const arkResponse = JSON.parse(arkBody);
                                // 提取AI回复内容 - 火山方舟V3格式
                                let aiContent = '';
                                if (arkResponse.output && Array.isArray(arkResponse.output)) {
                                    const messageObj = arkResponse.output.find(item => item.type === 'message');
                                    if (messageObj && messageObj.content && Array.isArray(messageObj.content)) {
                                        const textObj = messageObj.content.find(c => c.type === 'output_text');
                                        if (textObj && textObj.text) {
                                            aiContent = textObj.text;
                                        }
                                    }
                                }
                                
                                if (!aiContent) {
                                    aiContent = arkResponse.output?.text || arkBody;
                                }

                                // 检查是否是JSON格式（用于parseType场景）
                                if (parseType === 'timetable' || parseType === 'word' || parseType === 'excel_timetable') {
                                    // 尝试解析为JSON
                                    try {
                                        const parsed = JSON.parse(aiContent.trim());
                                        res.writeHead(200, { 'Content-Type': 'application/json' });
                                        res.end(JSON.stringify({ success: true, data: parsed, isJson: true }));
                                    } catch (e) {
                                        // 不是有效JSON，返回原文
                                        res.writeHead(200, { 'Content-Type': 'application/json' });
                                        res.end(JSON.stringify({ success: true, data: aiContent.trim(), isJson: false }));
                                    }
                                } else {
                                    res.writeHead(200, { 'Content-Type': 'application/json' });
                                    res.end(JSON.stringify({ success: true, data: aiContent, type: type }));
                                }
                            } catch (e) {
                                console.error('解析火山方舟响应失败:', e);
                                res.writeHead(500, { 'Content-Type': 'application/json' });
                                res.end(JSON.stringify({ success: false, error: '解析响应失败' }));
                            }
                        } else {
                            let errorMessage = 'API调用失败';
                            try {
                                const errorData = JSON.parse(arkBody);
                                errorMessage = errorData.error?.message || errorData.message || errorMessage;
                            } catch (e) {}
                            
                            console.error('火山方舟API错误:', errorMessage);
                            res.writeHead(arkRes.statusCode, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ success: false, error: errorMessage, code: arkRes.statusCode }));
                        }
                    });
                });

                arkReq.on('error', (error) => {
                    console.error('火山方舟请求错误:', error);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: false, error: '网络请求失败，请稍后重试' }));
                });

                arkReq.write(JSON.stringify(arkRequest));
                arkReq.end();

            } catch (error) {
                console.error('解析请求体失败:', error);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: '请求格式错误' }));
            }
        });
        return;
    }

    res.writeHead(404);
    res.end('Not found');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`\n==========================================`);
    console.log(`校园AI日程管理系统后端服务启动`);
    console.log(`服务地址: http://localhost:${PORT}`);
    console.log(`API端点: http://localhost:${PORT}/api/ai`);
    console.log(`数据端点: http://localhost:${PORT}/api/data/save 和 /api/data/load`);
    console.log(`火山方舟模型: ${ARK_MODEL}`);
    console.log(`==========================================\n`);
    console.log(`启动命令: cd "E:\\TRAE work\\SEfinalwork\\APP_MVP\\finalAPP\\APP5" && node server.js`);
    console.log(`访问地址: http://localhost:${PORT}`);
    console.log(`==========================================\n`);
});
