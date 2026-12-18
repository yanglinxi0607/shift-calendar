// ============================================================
// script.js —— 只负责“怎么算、怎么动”
// ============================================================

// ---------- 0. 新增：本地排班数据 ----------
const STORAGE_KEY = 'shift-calendar-data';
let allData = {};
try {
  allData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
} catch (e) {
  allData = {};
}

// ---------- 1. 基础变量 ----------
const today = new Date();               // 今天（页面打开时取一次，不会变）
let viewYear = today.getFullYear();     // 当前正在显示的年，比如 2026
let viewMonth = today.getMonth();       // 当前正在显示的月，注意：0 代表 1 月

const titleEl = document.getElementById('title'); // 顶部“2026年12月”文字
const daysEl = document.getElementById('days');   // 日期网格容器

// ---------- 2. 核心函数：把当前年月画成日历 ----------
function render() {
  // 2.1 更新顶部标题（月份要 +1，因为 getMonth() 从 0 开始）
  titleEl.textContent = `${viewYear}年${viewMonth + 1}月`;

  // 2.2 清空上一次画出来的格子
  daysEl.innerHTML = '';

  // 2.3 看这个月 1 号是星期几
  //     getDay() 返回 0~6：0 是周日、1 是周一……6 是周六
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();

  //     日历第一列是“周一”，换算成前面要补几个空格：
  //     周一 → 0 个，周日 → 6 个
  const emptyCount = (firstDay + 6) % 7;

  // 2.4 算这个月一共有多少天
  //     “下个月的第 0 天”就是这个月的最后一天，闰年也能自动处理
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

  // 2.5 先画开头的空格，把 1 号推到正确的列
  for (let i = 0; i < emptyCount; i++) {
    const empty = document.createElement('div');
    empty.className = 'day empty';
    daysEl.appendChild(empty);
  }

  // 2.6 依次画 1 号到本月最后一天
  for (let d = 1; d <= totalDays; d++) {
    const cell = document.createElement('div');
    cell.className = 'day';

    // 年、月、日都和真实今天一致，就加上高亮样式
    const isToday =
      viewYear === today.getFullYear() &&
      viewMonth === today.getMonth() &&
      d === today.getDate();

    if (isToday) {
      cell.classList.add('today');
    }

    // 新增：生成日期键并读取已保存的排班
    const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const record = allData[dateKey];

    const numEl = document.createElement('div');
    numEl.textContent = d;
    cell.appendChild(numEl);

    if (record) {
      const infoEl = document.createElement('div');
      infoEl.className = 'day-info';
      const label = [record.shift, record.person].filter(Boolean).join(' ');
      infoEl.textContent = label || '已备注';
      cell.appendChild(infoEl);
      cell.title = `班次：${record.shift || '无'}\n人员：${record.person || '无'}\n备注：${record.note || '无'}`;
    }

    // 新增：点击某天弹出排班输入框
    cell.addEventListener('click', () => openShiftModal(dateKey, d));

    daysEl.appendChild(cell);
  }
}

// ---------- 3. 切换月份 ----------
function goPrevMonth() {
  viewMonth--;                 // 月份减 1
  if (viewMonth < 0) {         // 减过头了（变成 -1）
    viewMonth = 11;            // 回到上一年的 12 月
    viewYear--;                // 年份减 1
  }
  render();                    // 重新画一次
}

function goNextMonth() {
  viewMonth++;                 // 月份加 1
  if (viewMonth > 11) {        // 超过 12 月了
    viewMonth = 0;             // 回到下一年的 1 月
    viewYear++;                // 年份加 1
  }
  render();                    // 重新画一次
}

// ---------- 4. 绑定按钮点击事件 ----------
document.getElementById('prevBtn').addEventListener('click', goPrevMonth);
document.getElementById('nextBtn').addEventListener('click', goNextMonth);

// ---------- 5. 页面打开时先画当前月份 ----------
render();

// ---------- 6. 新增：排班弹窗逻辑 ----------
const shiftModal = document.getElementById('shiftModal');
const modalDateTitle = document.getElementById('modalDateTitle');
const shiftInput = document.getElementById('shiftInput');
const personInput = document.getElementById('personInput');
const noteInput = document.getElementById('noteInput');
const deleteShiftBtn = document.getElementById('deleteShiftBtn'); // 新增：删除按钮
let editingKey = null;

function openShiftModal(dateKey, dayNum) {
  editingKey = dateKey;
  const record = allData[dateKey] || {};
  modalDateTitle.textContent = `${viewYear}年${viewMonth + 1}月${dayNum}日 排班`;
  shiftInput.value = record.shift || '';
  personInput.value = record.person || '';
  noteInput.value = record.note || '';

  // 新增：只有该日期已有排班时才显示“删除”按钮
  deleteShiftBtn.style.display = allData[dateKey] ? 'inline-block' : 'none';

  shiftModal.classList.add('open');
}

function closeShiftModal() {
  shiftModal.classList.remove('open');
  editingKey = null;
}

document.getElementById('cancelShiftBtn').addEventListener('click', closeShiftModal);

shiftModal.addEventListener('click', (e) => {
  if (e.target === shiftModal) closeShiftModal();
});

document.getElementById('saveShiftBtn').addEventListener('click', () => {
  if (!editingKey) return;
  const shift = shiftInput.value;
  const person = personInput.value.trim();
  const note = noteInput.value.trim();

  if (!shift && !person && !note) {
    delete allData[editingKey];
  } else {
    allData[editingKey] = { shift, person, note };
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
  closeShiftModal();
  render();
});

// 新增：点击“删除”按钮，删除该排班并同步清理 localStorage
deleteShiftBtn.addEventListener('click', () => {
  if (!editingKey) return;
  delete allData[editingKey];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
  closeShiftModal();
  render();
});