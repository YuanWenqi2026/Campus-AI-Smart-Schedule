/**
 * 校园AI智能日程与作业管理系统 - 前端逻辑
 * 双AI模块：日程规划（schedule）+ 独立聊天（chat）
 * 所有AI功能100%通过后端调用火山方舟API
 */

const STORAGE_KEY = 'campus_ai_app5_data';
const API_ENDPOINT = 'http://localhost:3000/api/ai';
const DATA_SAVE_ENDPOINT = 'http://localhost:3000/api/data/save';
const DATA_LOAD_ENDPOINT = 'http://localhost:3000/api/data/load';
const TIMETABLE_LOAD_ENDPOINT = 'http://localhost:3000/api/getTimetable';

const defaultData = {
    user: { name: '学生用户', id: '20260001', major: '计算机科学', grade: '2026级' },
    homeworks: [
        { id: 1, subject: '高等数学', title: '第二章习题', content: '完成教材P45-P50', deadline: '2026-06-23', completed: false, priority: 'q1' },
        { id: 2, subject: '英语', title: '作文初稿', content: '环境保护主题', deadline: '2026-06-22', completed: false, priority: 'q1' },
        { id: 3, subject: '计算机基础', title: '实验报告', content: '实验三报告', deadline: '2026-06-24', completed: false, priority: 'q2' },
        { id: 4, subject: '近代史', title: '笔记整理', deadline: '2026-06-20', completed: true, priority: 'q4' }
    ],
    schedules: [
        { day: '周一', courses: [{ time: '08:00', name: '高等数学', location: 'A301' }, { time: '10:00', name: '英语', location: 'B202' }, { time: '14:00', name: '计算机基础', location: 'C101' }] },
        { day: '周二', courses: [{ time: '08:00', name: '英语', location: 'B202' }, { time: '14:00', name: '高等数学', location: 'A301' }] },
        { day: '周三', courses: [{ time: '10:00', name: '计算机基础', location: 'C101' }, { time: '14:00', name: '英语', location: 'B202' }] },
        { day: '周四', courses: [{ time: '08:00', name: '高等数学', location: 'A301' }, { time: '14:00', name: '计算机基础', location: 'C101' }] },
        { day: '周五', courses: [{ time: '10:00', name: '英语', location: 'B202' }] },
        { day: '周六', courses: [] },
        { day: '周日', courses: [] }
    ],
    tasks: [],
    materials: [
        { id: 1, name: '六级单词 List 1-10', type: 'word', count: '320 个单词', icon: '📖', content: '' }
    ],
    weeklyStats: { study: 40, homework: 20, course: 25, entertainment: 8, sports: 7 },
    chatHistory: [],
    wordList: [],
    sevenDayPlan: []
};

let appData = {};
let selectedTaskPriority = 'q1';
let selectedHomeworkPriority = 'q1';

const pageTitles = { schedule: '本周安排', homework: '我的作业', stats: '时间统计', plan: '学习计划', chat: 'AI聊天', profile: '我的' };
const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const timeSlots = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

document.addEventListener('DOMContentLoaded', function() {
    loadDataFromBackend();
    loadTimetableFromBackend(); // 专门加载课表
    initNavigation();
    renderWeekView();
    renderHomeworks();
    renderDailySummary();
    renderAIAnalysis();
    updateTodayHighlight();
    renderChatHistory();
    renderWordList();
});

async function loadDataFromBackend() {
    try {
        const response = await fetch(DATA_LOAD_ENDPOINT);
        if (response.ok) {
            const backendData = await response.json();
            
            // 合并后端数据
            if (backendData.schedules && backendData.schedules.length > 0) {
                appData.schedules = backendData.schedules;
            }
            if (backendData.homeworks) {
                appData.homeworks = backendData.homeworks;
            }
            if (backendData.wordList) {
                appData.wordList = backendData.wordList;
            }
            if (backendData.sevenDayPlan) {
                appData.sevenDayPlan = backendData.sevenDayPlan;
            }
            
            // 保存到本地存储
            saveData();
        }
    } catch (e) {
        console.log('从后端加载数据失败，使用本地数据:', e);
    }
    
    // 确保appData有基础结构
    if (!appData.schedules || appData.schedules.length === 0) {
        appData.schedules = defaultData.schedules;
    }
    if (!appData.homeworks) {
        appData.homeworks = defaultData.homeworks;
    }
    if (!appData.wordList) {
        appData.wordList = [];
    }
    if (!appData.sevenDayPlan) {
        appData.sevenDayPlan = [];
    }
    if (!appData.chatHistory) {
        appData.chatHistory = [];
    }
    if (!appData.materials) {
        appData.materials = [];
    }
    if (!appData.tasks) {
        appData.tasks = [];
    }
    
    saveData();
}

// 专门加载课表数据
async function loadTimetableFromBackend() {
    try {
        const response = await fetch(TIMETABLE_LOAD_ENDPOINT);
        if (response.ok) {
            const data = await response.json();
            if (data.schedules && data.schedules.length > 0) {
                appData.schedules = data.schedules;
                saveData();
                renderWeekView();
                renderDailySummary();
                console.log('课表加载成功:', data.schedules.length, '天课程');
            }
        }
    } catch (e) {
        console.log('从后端加载课表失败:', e);
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

async function saveDataToBackend() {
    try {
        const response = await fetch(DATA_SAVE_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                schedules: appData.schedules,
                wordList: appData.wordList,
                sevenDayPlan: appData.sevenDayPlan
            })
        });
        return response.ok;
    } catch (e) {
        console.error('保存数据到后端失败:', e);
        return false;
    }
}

function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const page = this.dataset.page;
            if (page === 'chat') {
                openChatPage();
            } else {
                switchPage(page);
            }
        });
    });
}

function switchPage(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + pageName).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector('.nav-item[data-page="' + pageName + '"]').classList.add('active');
    document.getElementById('page-title').textContent = pageTitles[pageName];
    closeFabMenu();
    if (pageName === 'schedule') {
        loadTimetableFromBackend(); // 切换到安排表时自动加载课表
    } else if (pageName === 'stats') {
        renderAIAnalysis();
    } else if (pageName === 'plan') {
        renderWordList();
    }
}

function updateTodayHighlight() {
    const today = new Date();
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const todayName = dayNames[today.getDay()];
    document.querySelectorAll('.day-col').forEach(el => {
        el.classList.remove('today');
        if (el.dataset.day === todayName) el.classList.add('today');
    });
}

function renderWeekView() {
    const grid = document.getElementById('week-grid');
    let html = '';
    
    timeSlots.forEach(time => {
        html += '<div class="week-row"><div class="time-col">' + time + '</div>';
        days.forEach(day => {
            const course = findCourse(day, time);
            const tasks = findTasks(day, time);
            html += '<div class="week-cell" data-day="' + day + '">';
            if (course) {
                html += '<div class="course-block" onclick="editCourse(\'' + day + '\', \'' + course.time + '\')">' + course.name.substring(0, 4) + '</div>';
            }
            tasks.forEach(task => {
                html += '<div class="task-block ' + task.priority + '" data-task-id="' + task.id + '" onclick="cycleTaskPriority(' + task.id + ')">' + task.name + '</div>';
            });
            html += '</div>';
        });
        html += '</div>';
    });
    grid.innerHTML = html;
}

function findCourse(day, time) {
    const schedule = appData.schedules.find(s => s.day === day);
    if (!schedule) return null;
    
    // 匹配时间段：检查课程时间段是否包含当前时间点
    return schedule.courses.find(c => {
        const courseTime = c.time; // 格式如 "08:00-09:40"
        const [start, end] = courseTime.split('-');
        return time >= start && time <= end;
    });
}

function findTasks(day, time) {
    return appData.tasks.filter(t => t.day === day && t.time === time);
}

function renderDailySummary() {
    const today = new Date();
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const todayName = dayNames[today.getDay()];
    document.getElementById('today-date').textContent = today.getFullYear() + '年' + (today.getMonth() + 1) + '月' + today.getDate() + '日';
    
    const todayCourses = appData.schedules.find(s => s.day === todayName)?.courses.length || 0;
    document.getElementById('today-courses').textContent = todayCourses;
    
    const pendingHomeworks = appData.homeworks.filter(hw => !hw.completed).length;
    document.getElementById('today-homeworks').textContent = pendingHomeworks;
    
    const todayDeadline = formatDate(today);
    const dueToday = appData.homeworks.filter(hw => !hw.completed && hw.deadline === todayDeadline).length;
    document.getElementById('due-today').textContent = dueToday;
}

function formatDate(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function renderHomeworks(filter = 'all') {
    const pendingContainer = document.getElementById('pending-homeworks');
    const completedContainer = document.getElementById('completed-homeworks');
    
    let pendingHTML = '';
    let completedHTML = '';
    
    appData.homeworks.forEach(hw => {
        if (filter !== 'all' && hw.priority !== filter) return;
        const cardClass = hw.completed ? 'completed' : '';
        const html = `<div class="homework-card ${cardClass}" data-id="${hw.id}">
            <div class="subject"><span class="priority-dot ${hw.priority}"></span>${hw.subject}</div>
            <div class="title">${hw.title}</div>
            ${hw.content ? '<div style="font-size:0.8rem;color:#888;margin:4px 0;">' + hw.content + '</div>' : ''}
            <div class="deadline">📅 ${hw.deadline} · ${getPriorityText(hw.priority)}</div>
            ${!hw.completed ? '<button class="submit-btn" style="margin-top:10px;padding:8px;font-size:0.85rem;" onclick="toggleHomeworkStatus(' + hw.id + ')">标记完成</button>' : ''}
        </div>`;
        
        if (hw.completed) completedHTML += html;
        else pendingHTML += html;
    });
    
    pendingContainer.innerHTML = pendingHTML || '<div style="text-align:center;padding:40px;color:#999;">暂无待提交作业</div>';
    completedContainer.innerHTML = completedHTML || '<div style="text-align:center;padding:40px;color:#999;">暂无已完成作业</div>';
}

function getPriorityText(priority) {
    const texts = { q1: '重要紧急', q2: '重要不紧急', q3: '紧急不重要', q4: '不紧急不重要' };
    return texts[priority] || '未知';
}

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        renderHomeworks(this.dataset.filter);
    });
});

function toggleFabMenu() {
    document.getElementById('fab-menu').classList.toggle('active');
}

function closeFabMenu() {
    document.getElementById('fab-menu').classList.remove('active');
}

// ========== AI API调用函数 ==========

async function callArkAPI(data) {
    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (!result.success) {
            showError('AI服务暂时不可用，请稍后重试');
            return null;
        }
        
        // 对于schedule类型的请求（含parseType），返回完整结果以包含isJson标志
        if (data.type === 'schedule' && data.parseType) {
            return {
                isJson: result.isJson || false,
                data: result.data
            };
        }
        
        return result.data;
        
    } catch (error) {
        console.error('API请求失败:', error);
        showError('网络连接失败，请检查后端服务');
        return null;
    }
}

function showLoading(text = '处理中...') {
    document.getElementById('loading-text').textContent = text;
    document.getElementById('loading-overlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.remove('active');
}

function showError(message) {
    showToast(message);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// ========== 模块1：日程规划功能（type=schedule）==========

async function generateAutoSchedule() {
    showLoading('AI正在生成周计划...');
    
    const requestData = {
        type: 'schedule',
        content: JSON.stringify({
            mode: 'generate_schedule',
            schedules: appData.schedules,
            homeworks: appData.homeworks.filter(h => !h.completed),
            timeSlots: timeSlots,
            days: days
        })
    };
    
    const result = await callArkAPI(requestData);
    hideLoading();
    
    if (!result) return;
    
    try {
        const scheduleData = JSON.parse(result);
        
        appData.tasks = [];
        if (scheduleData.tasks && Array.isArray(scheduleData.tasks)) {
            scheduleData.tasks.forEach(task => {
                const newId = appData.tasks.length > 0 ? Math.max(...appData.tasks.map(t => t.id)) + 1 : 1;
                appData.tasks.push({
                    id: newId,
                    name: task.name,
                    day: task.day,
                    time: task.time,
                    priority: task.priority || 'q2'
                });
            });
        }
        
        saveData();
        renderWeekView();
        showToast('✅ AI周计划生成完成！');
        
    } catch (e) {
        console.error('解析日程数据失败:', e);
        showError('生成日程失败，请重试');
    }
}

async function refreshAITip() {
    const stats = calculateWeeklyStats();
    
    const requestData = {
        type: 'schedule',
        content: JSON.stringify({
            mode: 'generate_tip',
            weeklyStats: stats,
            today: formatDate(new Date())
        })
    };
    
    const result = await callArkAPI(requestData);
    
    if (result) {
        document.getElementById('ai-tip').textContent = result.trim();
        document.getElementById('stats-ai-tip').textContent = result.trim();
        showToast('提醒已更新');
    }
}

// ========== 课表导入功能 ==========

function openImportScheduleModal() {
    document.getElementById('import-schedule-modal').classList.add('active');
}

function closeImportScheduleModal() {
    document.getElementById('import-schedule-modal').classList.remove('active');
}

function importText() {
    openWordImport();
}

function importImage() {
    showToast('图片OCR功能开发中，敬请期待');
}

function openTimetableTextImport() {
    closeImportScheduleModal();
    document.getElementById('timetable-import-modal').classList.add('active');
}

function closeTimetableImportModal() {
    document.getElementById('timetable-import-modal').classList.remove('active');
}

async function submitTimetableImport() {
    const text = document.getElementById('timetable-text-input').value.trim();
    if (!text) {
        showToast('请输入课表内容');
        return;
    }
    
    closeTimetableImportModal();
    showLoading('AI正在解析课表...');
    
    const requestData = {
        type: 'schedule',
        parseType: 'timetable',
        content: text
    };
    
    const result = await callArkAPI(requestData);
    hideLoading();
    
    if (!result) {
        showToast('课表解析失败，请重试');
        return;
    }
    
    // 检查是否返回有效JSON
    if (result.isJson && result.data.schedule) {
        // 成功返回标准课表JSON
        appData.schedules = result.data.schedule;
        saveData();
        await saveDataToBackend();
        renderWeekView();
        renderDailySummary();
        document.getElementById('timetable-text-input').value = '';
        showToast('✅ 课表导入成功！');
    } else if (result.isJson && result.data.weekDays) {
        // 返回了weekDays格式
        appData.schedules = result.data.schedule || days.map(day => ({ day, courses: [] }));
        saveData();
        await saveDataToBackend();
        renderWeekView();
        renderDailySummary();
        document.getElementById('timetable-text-input').value = '';
        showToast('✅ 课表导入成功！');
    } else {
        // 返回非标准格式，提示用户
        showToast('文本格式模糊，请重新整理课表内容再导入');
        console.log('AI返回内容:', result.data);
    }
}

// ========== Excel课表文件导入功能 ==========

async function handleScheduleFile(input) {
    const file = input.files[0];
    if (!file) return;
    
    // 验证文件格式
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
        showToast('请选择.xlsx/.xls格式的课表文件');
        input.value = ''; // 清空文件选择
        return;
    }
    
    closeImportScheduleModal();
    showLoading('正在读取课表文件...');
    
    try {
        // 使用SheetJS读取Excel文件
        const data = await readExcelFile(file);
        hideLoading();
        
        if (!data || data.length === 0) {
            showToast('文件内容为空，请检查课表文件');
            input.value = '';
            return;
        }
        
        // 将Excel数据转为文本格式发送给AI解析
        const contentText = formatExcelDataForAI(data);
        
        showLoading('AI正在解析课表...');
        const requestData = {
            type: 'schedule',
            parseType: 'excel_timetable',
            content: contentText
        };
        
        const result = await callArkAPI(requestData);
        hideLoading();
        
        if (!result) {
            showToast('课表解析失败，请重试');
            input.value = '';
            return;
        }
        
        // 检查是否返回有效JSON
        if (result.isJson && result.data.schedule) {
            appData.schedules = result.data.schedule;
            saveData();
            await saveDataToBackend();
            renderWeekView();
            renderDailySummary();
            showToast('✅ 课表导入完成，已自动更新本周安排');
        } else if (result.isJson && result.data.weekDays) {
            appData.schedules = result.data.schedule || days.map(day => ({ day, courses: [] }));
            saveData();
            await saveDataToBackend();
            renderWeekView();
            renderDailySummary();
            showToast('✅ 课表导入完成，已自动更新本周安排');
        } else {
            showToast('课表格式无法识别，请检查文件内容');
            console.log('AI返回内容:', result.data);
        }
        
        input.value = ''; // 清空文件选择
        
    } catch (error) {
        hideLoading();
        console.error('Excel文件读取错误:', error);
        showToast('文件读取失败，请检查文件是否损坏/加密');
        input.value = '';
    }
}

// SheetJS读取Excel文件
function readExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const data = e.target.result;
                const workbook = XLSX.read(data, { type: 'array', cellDates: false });
                
                // 获取第一个工作表
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                
                // 转为二维数组
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
                
                resolve(jsonData);
            } catch (err) {
                reject(err);
            }
        };
        
        reader.onerror = function(err) {
            reject(err);
        };
        
        reader.readAsArrayBuffer(file);
    });
}

// 将Excel数据格式化为AI可理解的文本
function formatExcelDataForAI(data) {
    let text = '【Excel课表内容】\n';
    
    // 遍历所有行
    data.forEach((row, rowIndex) => {
        if (row && row.length > 0) {
            // 过滤空行
            const hasContent = row.some(cell => cell !== '' && cell !== null && cell !== undefined);
            if (hasContent) {
                text += `第${rowIndex + 1}行: `;
                row.forEach((cell, colIndex) => {
                    if (cell !== '' && cell !== null && cell !== undefined) {
                        text += `[${cell}] `;
                    }
                });
                text += '\n';
            }
        }
    });
    
    return text;
}

// ========== 单词导入功能 ==========

function openWordImport() {
    document.getElementById('word-import-modal').classList.add('active');
}

function closeWordImportModal() {
    document.getElementById('word-import-modal').classList.remove('active');
}

async function submitWordImport() {
    const text = document.getElementById('word-text-input').value.trim();
    if (!text) {
        showToast('请输入单词内容');
        return;
    }
    
    // 检查是否包含有效英文单词
    const wordPattern = /[a-zA-Z]{2,}/;
    if (!wordPattern.test(text)) {
        showToast('请输入有效的英文单词文本');
        return;
    }
    
    closeWordImportModal();
    showLoading('AI正在解析单词...');
    
    const requestData = {
        type: 'schedule',
        parseType: 'word',
        content: text
    };
    
    const result = await callArkAPI(requestData);
    hideLoading();
    
    if (!result) {
        showToast('单词解析失败，请重试');
        return;
    }
    
    // 检查是否返回有效JSON
    if (result.isJson && result.data.wordList) {
        appData.wordList = result.data.wordList;
        appData.sevenDayPlan = result.data.sevenDayPlan || [];
        
        // 更新materials中的单词资料
        const wordCount = appData.wordList.length;
        let wordMaterial = appData.materials.find(m => m.type === 'word' && m.name === '导入单词');
        if (wordMaterial) {
            wordMaterial.count = wordCount + ' 个单词';
            wordMaterial.content = text;
        } else {
            const newId = appData.materials.length > 0 ? Math.max(...appData.materials.map(m => m.id)) + 1 : 1;
            appData.materials.push({
                id: newId,
                name: '导入单词',
                type: 'word',
                count: wordCount + ' 个单词',
                icon: '📖',
                content: text
            });
        }
        
        saveData();
        await saveDataToBackend();
        renderWordList();
        document.getElementById('word-text-input').value = '';
        showToast(`✅ 成功导入${wordCount}个单词！`);
    } else {
        showToast('文本格式模糊，请重新整理单词内容再导入');
        console.log('AI返回内容:', result.data);
    }
}

function renderWordList() {
    const container = document.getElementById('word-list-container');
    if (!container) return;
    
    let html = '';
    
    // 单词列表
    if (appData.wordList && appData.wordList.length > 0) {
        html += '<div style="margin-bottom:20px;"><div style="font-size:0.9rem;font-weight:600;margin-bottom:10px;">📚 全部单词（' + appData.wordList.length + '个）</div>';
        html += '<div style="display:flex;flex-wrap:wrap;gap:6px;">';
        appData.wordList.forEach(item => {
            html += '<span style="background:#f0f0f0;padding:6px 10px;border-radius:16px;font-size:0.8rem;">' + item.word + ' <span style="color:#999;">' + item.meaning + '</span></span>';
        });
        html += '</div></div>';
    }
    
    // 七日背诵计划
    if (appData.sevenDayPlan && appData.sevenDayPlan.length > 0) {
        html += '<div><div style="font-size:0.9rem;font-weight:600;margin-bottom:10px;">📅 七日背诵计划</div>';
        appData.sevenDayPlan.forEach(dayPlan => {
            html += '<div style="background:#f9f9f9;border-radius:12px;padding:12px;margin-bottom:8px;">';
            html += '<div style="font-weight:600;margin-bottom:6px;">' + dayPlan.day + '</div>';
            if (dayPlan.words && dayPlan.words.length > 0) {
                html += '<div style="display:flex;flex-wrap:wrap;gap:4px;">';
                dayPlan.words.forEach(word => {
                    html += '<span style="background:white;padding:4px 8px;border-radius:12px;font-size:0.75rem;">' + word + '</span>';
                });
                html += '</div>';
            }
            html += '</div>';
        });
        html += '</div>';
    }
    
    if (!html) {
        html = '<div style="text-align:center;padding:40px;color:#999;">暂无单词数据，请先导入单词文本</div>';
    }
    
    container.innerHTML = html;
}

// ========== 单词任务拆分（保留原有功能）==========

async function splitWordTasks() {
    if (!appData.wordList || appData.wordList.length === 0) {
        showToast('暂无单词资料，请先导入单词');
        return;
    }
    
    showLoading('AI正在拆分单词任务...');
    
    const requestData = {
        type: 'schedule',
        content: JSON.stringify({
            mode: 'split_words',
            wordList: appData.wordList,
            days: days,
            timeSlots: timeSlots
        })
    };
    
    const result = await callArkAPI(requestData);
    hideLoading();
    
    if (!result) return;
    
    try {
        const parseResult = JSON.parse(result);
        
        appData.tasks = appData.tasks.filter(t => !t.name.includes('背诵'));
        
        if (parseResult.tasks && parseResult.tasks.length > 0) {
            parseResult.tasks.forEach(task => {
                const taskId = appData.tasks.length > 0 ? Math.max(...appData.tasks.map(t => t.id)) + 1 : 1;
                appData.tasks.push({
                    id: taskId,
                    name: task.name,
                    day: task.day,
                    time: task.time,
                    priority: 'q2'
                });
            });
        }
        
        saveData();
        renderWeekView();
        showToast('✅ 单词任务拆分完成');
        
    } catch (e) {
        console.error('解析单词数据失败:', e);
        showError('拆分单词失败');
    }
}

async function generateReviewPlan() {
    showLoading('AI正在生成复习计划...');
    
    const requestData = {
        type: 'schedule',
        content: JSON.stringify({
            mode: 'review_plan',
            schedules: appData.schedules,
            timeSlots: timeSlots,
            days: days
        })
    };
    
    const result = await callArkAPI(requestData);
    hideLoading();
    
    if (!result) return;
    
    try {
        const scheduleData = JSON.parse(result);
        
        appData.tasks = appData.tasks.filter(t => !t.name.includes('复习'));
        
        if (scheduleData.tasks && Array.isArray(scheduleData.tasks)) {
            scheduleData.tasks.forEach(task => {
                const newId = appData.tasks.length > 0 ? Math.max(...appData.tasks.map(t => t.id)) + 1 : 1;
                appData.tasks.push({
                    id: newId,
                    name: task.name,
                    day: task.day,
                    time: task.time,
                    priority: task.priority || 'q2'
                });
            });
        }
        
        saveData();
        renderWeekView();
        showToast('✅ 复习计划生成完成');
        
    } catch (e) {
        console.error('解析复习计划失败:', e);
        showError('生成复习计划失败');
    }
}

function calculateWeeklyStats() {
    const totalCourses = appData.schedules.reduce((sum, s) => sum + s.courses.length, 0);
    const completedHomeworks = appData.homeworks.filter(hw => hw.completed).length;
    const totalHomeworks = appData.homeworks.length;
    const completionRate = totalHomeworks > 0 ? Math.round((completedHomeworks / totalHomeworks) * 100) : 100;
    
    return {
        studyHours: (totalCourses * 1.5 + appData.tasks.length * 0.5).toFixed(1),
        courses: totalCourses,
        pendingHomeworks: totalHomeworks - completedHomeworks,
        completedHomeworks,
        completionRate,
        weeklyStats: appData.weeklyStats
    };
}

function renderAIAnalysis() {
    const content = document.getElementById('ai-analysis-content');
    const stats = calculateWeeklyStats();
    
    let html = `
        <div class="analysis-item">
            <span class="analysis-icon">📊</span>
            <div class="analysis-content">
                <div class="title">任务完成率</div>
                <div class="desc">本周完成率${stats.completionRate}%，${stats.completionRate >= 80 ? '表现优秀' : '继续加油'}。</div>
            </div>
        </div>
        <div class="analysis-item">
            <span class="analysis-icon">📚</span>
            <div class="analysis-content">
                <div class="title">课程安排</div>
                <div class="desc">本周共${stats.courses}门课程，合理安排学习与休息。</div>
            </div>
        </div>
        <div class="analysis-item">
            <span class="analysis-icon">✅</span>
            <div class="analysis-content">
                <div class="title">待完成作业</div>
                <div class="desc">当前有${stats.pendingHomeworks}项待完成作业。</div>
            </div>
        </div>
    `;
    
    content.innerHTML = html;
}

// ========== 模块2：独立聊天窗口（type=chat）==========

function openChatPage() {
    document.getElementById('chat-page').classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector('.nav-item[data-page="chat"]').classList.add('active');
    document.getElementById('page-title').textContent = 'AI聊天';
    closeFabMenu();
    renderChatHistory();
}

function closeChatPage() {
    document.getElementById('chat-page').classList.remove('active');
}

function renderChatHistory() {
    const messagesContainer = document.getElementById('chat-messages');
    
    if (appData.chatHistory.length === 0) {
        messagesContainer.innerHTML = `
            <div class="chat-welcome">
                <div class="chat-welcome-icon">🤖</div>
                <div>我是你的校园AI陪伴助手</div>
                <div style="font-size:0.8rem;margin-top:8px;">有什么想聊的尽管问我吧~</div>
            </div>
        `;
        return;
    }
    
    let html = '';
    appData.chatHistory.forEach(chat => {
        html += `
            <div class="chat-message user">
                <div class="chat-bubble">${chat.question}</div>
                <div class="chat-time">${chat.time}</div>
            </div>
            <div class="chat-message ai">
                <div class="chat-bubble">${chat.answer}</div>
            </div>
        `;
    });
    messagesContainer.innerHTML = html;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;
    
    input.value = '';
    
    const messagesContainer = document.getElementById('chat-messages');
    const now = new Date();
    const timeStr = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
    
    messagesContainer.innerHTML += `
        <div class="chat-message user">
            <div class="chat-bubble">${message}</div>
            <div class="chat-time">${timeStr}</div>
        </div>
        <div class="chat-message ai">
            <div class="chat-bubble">正在思考...</div>
        </div>
    `;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    const requestData = {
        type: 'chat',
        content: message,
        history: appData.chatHistory
    };
    
    const result = await callArkAPI(requestData);
    
    if (result) {
        const lastAiBubble = messagesContainer.querySelector('.chat-message.ai:last-child .chat-bubble');
        if (lastAiBubble) {
            lastAiBubble.textContent = result.trim();
        }
        
        appData.chatHistory.push({
            question: message,
            answer: result.trim(),
            time: timeStr
        });
        
        if (appData.chatHistory.length > 20) {
            appData.chatHistory = appData.chatHistory.slice(-20);
        }
        
        saveData();
    } else {
        const lastAiBubble = messagesContainer.querySelector('.chat-message.ai:last-child .chat-bubble');
        if (lastAiBubble) {
            lastAiBubble.textContent = '抱歉，我现在有点忙，请稍后再试~';
        }
    }
    
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function sendQuickReply(message) {
    document.getElementById('chat-input').value = message;
    sendChatMessage();
}

function handleChatKeypress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

// ========== 任务相关 ==========

function openAddTaskModal() {
    closeFabMenu();
    document.getElementById('task-id').value = '';
    document.getElementById('task-name').value = '';
    document.getElementById('task-day').value = '周一';
    document.getElementById('task-time').value = '10:00';
    document.querySelectorAll('#add-task-modal .color-option').forEach(opt => {
        opt.classList.remove('active');
        if (opt.dataset.color === 'q1') opt.classList.add('active');
    });
    selectedTaskPriority = 'q1';
    document.getElementById('add-task-modal').classList.add('active');
}

function closeAddTaskModal() {
    document.getElementById('add-task-modal').classList.remove('active');
}

function selectTaskColor(element) {
    document.querySelectorAll('#add-task-modal .color-option').forEach(opt => opt.classList.remove('active'));
    element.classList.add('active');
    selectedTaskPriority = element.dataset.color;
}

function saveTask() {
    const id = document.getElementById('task-id').value;
    const name = document.getElementById('task-name').value.trim();
    const day = document.getElementById('task-day').value;
    const time = document.getElementById('task-time').value;
    
    if (!name) { showToast('请输入任务名称'); return; }
    
    if (id) {
        const task = appData.tasks.find(t => t.id === parseInt(id));
        if (task) { task.name = name; task.day = day; task.time = time; task.priority = selectedTaskPriority; }
    } else {
        const newId = appData.tasks.length > 0 ? Math.max(...appData.tasks.map(t => t.id)) + 1 : 1;
        appData.tasks.push({ id: newId, name, day, time, priority: selectedTaskPriority });
    }
    
    saveData();
    renderWeekView();
    closeAddTaskModal();
    showToast(id ? '任务已更新' : '任务已添加');
}

function cycleTaskPriority(taskId) {
    const task = appData.tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const priorities = ['q1', 'q2', 'q3', 'q4'];
    const currentIndex = priorities.indexOf(task.priority);
    task.priority = priorities[(currentIndex + 1) % priorities.length];
    
    saveData();
    renderWeekView();
    showToast('任务已标记为' + getPriorityText(task.priority));
}

// ========== 课程相关 ==========

function openAddCourseModal() {
    closeFabMenu();
    document.getElementById('course-name').value = '';
    document.getElementById('course-day').value = '周一';
    document.getElementById('course-time').value = '08:00';
    document.getElementById('course-location').value = '';
    document.getElementById('add-course-modal').classList.add('active');
}

function closeAddCourseModal() {
    document.getElementById('add-course-modal').classList.remove('active');
}

function editCourse(day, time) {
    const course = findCourse(day, time);
    if (!course) return;
    document.getElementById('course-name').value = course.name;
    document.getElementById('course-day').value = day;
    document.getElementById('course-time').value = course.time;
    document.getElementById('course-location').value = course.location;
    document.getElementById('add-course-modal').classList.add('active');
}

function saveCourse() {
    const name = document.getElementById('course-name').value.trim();
    const day = document.getElementById('course-day').value;
    const time = document.getElementById('course-time').value;
    const location = document.getElementById('course-location').value.trim();
    
    if (!name) { showToast('请输入课程名称'); return; }
    
    const schedule = appData.schedules.find(s => s.day === day);
    if (!schedule) return;
    
    const existingCourse = schedule.courses.find(c => c.time === time);
    if (existingCourse) {
        existingCourse.name = name;
        existingCourse.location = location;
    } else {
        schedule.courses.push({ time, name, location });
    }
    
    saveData();
    saveDataToBackend();
    renderWeekView();
    renderDailySummary();
    closeAddCourseModal();
    showToast('课程已添加');
}

// ========== 作业相关 ==========

function openAddHomeworkModal(id = null) {
    closeFabMenu();
    if (id) {
        const hw = appData.homeworks.find(h => h.id === id);
        if (hw) {
            document.getElementById('homework-id').value = hw.id;
            document.getElementById('homework-subject').value = hw.subject;
            document.getElementById('homework-title').value = hw.title;
            document.getElementById('homework-content').value = hw.content || '';
            document.getElementById('homework-deadline').value = hw.deadline;
            selectedHomeworkPriority = hw.priority;
            document.querySelectorAll('#add-homework-modal .color-option').forEach(opt => {
                opt.classList.remove('active');
                if (opt.dataset.color === hw.priority) opt.classList.add('active');
            });
        }
    } else {
        document.getElementById('homework-id').value = '';
        document.getElementById('homework-subject').value = '高等数学';
        document.getElementById('homework-title').value = '';
        document.getElementById('homework-content').value = '';
        document.getElementById('homework-deadline').value = '';
        selectedHomeworkPriority = 'q1';
    }
    document.getElementById('add-homework-modal').classList.add('active');
}

function closeAddHomeworkModal() {
    document.getElementById('add-homework-modal').classList.remove('active');
}

function selectHomeworkPriority(element) {
    document.querySelectorAll('#add-homework-modal .color-option').forEach(opt => opt.classList.remove('active'));
    element.classList.add('active');
    selectedHomeworkPriority = element.dataset.color;
}

function saveHomework() {
    const id = parseInt(document.getElementById('homework-id').value);
    const subject = document.getElementById('homework-subject').value;
    const title = document.getElementById('homework-title').value.trim();
    const content = document.getElementById('homework-content').value.trim();
    const deadline = document.getElementById('homework-deadline').value;
    
    if (!title || !deadline) { showToast('请填写完整信息'); return; }
    
    if (id) {
        const hw = appData.homeworks.find(h => h.id === id);
        if (hw) { hw.subject = subject; hw.title = title; hw.content = content; hw.deadline = deadline; hw.priority = selectedHomeworkPriority; }
    } else {
        const newId = appData.homeworks.length > 0 ? Math.max(...appData.homeworks.map(h => h.id)) + 1 : 1;
        appData.homeworks.push({ id: newId, subject, title, content, deadline, completed: false, priority: selectedHomeworkPriority });
    }
    
    saveData();
    saveDataToBackend();
    renderHomeworks();
    renderDailySummary();
    closeAddHomeworkModal();
    showToast(id ? '作业已更新' : '作业已添加');
}

function toggleHomeworkStatus(id) {
    const hw = appData.homeworks.find(h => h.id === id);
    if (hw) {
        hw.completed = !hw.completed;
        saveData();
        saveDataToBackend();
        renderHomeworks();
        renderDailySummary();
        showToast(hw.completed ? '作业已完成！' : '作业已标记为未完成');
    }
}

// ========== 资料管理 ==========

function deleteMaterial(index) {
    const material = appData.materials[index];
    if (material && material.type === 'word') {
        // 如果删除单词资料，同时清除单词数据
        appData.wordList = [];
        appData.sevenDayPlan = [];
        saveData();
        saveDataToBackend();
        renderWordList();
    }
    if (confirm('确定要删除这个资料吗？')) {
        appData.materials.splice(index, 1);
        saveData();
        showToast('资料已删除');
    }
}

// ========== 个人中心 ==========

function editProfile() {
    document.getElementById('edit-name').value = appData.user.name;
    document.getElementById('edit-id').value = appData.user.id;
    document.getElementById('edit-profile-modal').classList.add('active');
}

function closeEditProfileModal() {
    document.getElementById('edit-profile-modal').classList.remove('active');
}

function saveProfile() {
    const name = document.getElementById('edit-name').value.trim();
    const id = document.getElementById('edit-id').value.trim();
    
    if (!name || !id) { showToast('请填写姓名和学号'); return; }
    
    appData.user.name = name;
    appData.user.id = id;
    saveData();
    document.getElementById('user-name').textContent = name;
    document.getElementById('user-id').textContent = '学号: ' + id;
    closeEditProfileModal();
    showToast('个人信息已更新');
}

function manageData() {
    const action = prompt('请选择操作:\n1. 备份数据\n2. 清空数据\n3. 导出课表');
    if (action === '1') {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'campus_ai_backup.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('数据备份成功！');
    } else if (action === '2') {
        if (confirm('确定要清空所有数据吗？')) {
            localStorage.removeItem(STORAGE_KEY);
            appData = JSON.parse(JSON.stringify(defaultData));
            saveData();
            saveDataToBackend();
            renderHomeworks();
            renderWeekView();
            renderDailySummary();
            renderWordList();
            showToast('数据已清空');
        }
    } else if (action === '3') {
        const blob = new Blob([JSON.stringify({ schedules: appData.schedules }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'schedule.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('课表导出成功！');
    }
}

function showHelp() {
    alert('使用帮助:\n\n📅 安排表: 查看课程和任务，AI自动生成周计划\n📚 作业: 管理作业任务，四象限优先级\n📊 统计: 查看学习数据和AI分析\n📓 计划: 导入学习资料，支持OCR识别\n💬 聊天: AI陪伴对话，放松心情\n👤 我的: 个人信息和设置\n\n💡 AI功能需先启动后端服务');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function(e) {
        if (e.target === this) this.classList.remove('active');
    });
});

document.addEventListener('click', function(e) {
    if (!e.target.closest('.fab') && !e.target.closest('.fab-menu')) {
        closeFabMenu();
    }
});
