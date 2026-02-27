<script setup>
import { ref, onMounted, nextTick, onUnmounted, watch } from "vue";
import { enable, isEnabled, disable } from '@tauri-apps/plugin-autostart';
import { DBService } from "./db.js";
import { invoke } from "@tauri-apps/api/core";
import * as d3 from "d3";
import MessageToast from './components/MessageToast.vue';
import { getCurrentWindow } from '@tauri-apps/api/window';

// 状态管理
const activityCount = ref(0);
const waterCount = ref(0);
const isAnimating = ref(false);
const chartRecords = ref([]);
const isTimerRunning = ref(false);
const isAutoStart = ref(false); // 自动启动状态
const timerId = ref(null); // 定时器ID

// 从本地存储读取定时器间隔，如果没有则使用默认值45分钟
const timerInterval = ref(parseInt(localStorage.getItem('timerInterval') || '20'));
// 从本地存储读取休息时间，如果没有则使用默认值300秒（5分钟）
const restTime = ref(parseInt(localStorage.getItem('restTime') || '20'));

// 监听 timerInterval 变化，自动保存到本地存储
watch(timerInterval, (newVal) => {
  localStorage.setItem('timerInterval', newVal.toString());
});

// 监听 restTime 变化，自动保存到本地存储
watch(restTime, (newVal) => {
  localStorage.setItem('restTime', newVal.toString());
});

// 图表配置
const chartData = ref({
  labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  activity: [0, 0, 0, 0, 0, 0, 0],
  water: [0, 0, 0, 0, 0, 0, 0]
});

// 图表容器引用
const chartContainer = ref(null);
const messageToast = ref(null);

// 初始化数据
async function loadData() {
  console.log('开始加载数据...');
  try {
    console.log('1. 初始化数据库...');
    await DBService.initDatabase();
    console.log('✅ 数据库初始化完成');
    
    console.log('2. 获取今日统计数据...');
    const todayStats = await DBService.getTodayStats();
    console.log('今日统计数据:', todayStats);
    activityCount.value = todayStats.activityCount;
    waterCount.value = todayStats.waterCount;
    
    console.log('3. 获取周统计数据...');
    const weeklyStats = await DBService.getWeeklyStats();
    console.log('周统计数据:', weeklyStats);
    chartRecords.value = weeklyStats;
    
    console.log('4. 更新图表数据...');
    updateChart();
    console.log('✅ 数据加载完成');
  } catch (error) {
    console.error('❌ 加载数据失败:', error);
  }
}

// 绘制D3图表
function drawChart() {
  console.log('=== 绘制D3图表 ===');
  console.log('chartData:', chartData.value);
  
  // 清除之前的图表
  d3.select(chartContainer.value).select("svg").remove();
  
  // 设置图表尺寸
  const width = chartContainer.value.clientWidth || 600;
  const height = chartContainer.value.clientHeight || 300;
  const margin = { top: 30, right: 30, bottom: 50, left: 50 };
  
  // 创建SVG
  const svg = d3.select(chartContainer.value)
    .append("svg")
    .attr("width", width)
    .attr("height", height);
  
  // 创建图表组
  const g = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  
  // 数据处理
  const data = chartData.value.labels.map((label, i) => ({
    label: label,
    activity: chartData.value.activity[i] || 0,
    water: chartData.value.water[i] || 0
  }));
  
  console.log('处理后的数据:', data);
  
  // 设置比例尺
  const xScale = d3.scaleBand()
    .domain(chartData.value.labels)
    .range([0, width - margin.left - margin.right])
    .padding(0.2);
  
  const yScale = d3.scaleLinear()
    .domain([0, d3.max(data, d => Math.max(d.activity, d.water)) + 1])
    .range([height - margin.top - margin.bottom, 0]);
  
  // 添加坐标轴
  g.append("g")
    .attr("transform", `translate(0,${height - margin.top - margin.bottom})`)
    .call(d3.axisBottom(xScale));
  
  g.append("g")
    .call(d3.axisLeft(yScale));
  
  // 添加标题
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .style("font-size", "16px")
    .style("font-weight", "bold")
    .text("最近一周统计");
  
  // 绘制活动柱状图
  g.selectAll(".bar-activity")
    .data(data)
    .enter()
    .append("rect")
    .attr("class", "bar-activity")
    .attr("x", d => xScale(d.label))
    .attr("y", d => yScale(d.activity))
    .attr("width", xScale.bandwidth() / 2 - 2)
    .attr("height", d => height - margin.top - margin.bottom - yScale(d.activity))
    .attr("fill", "#0ea5e9");
  
  // 绘制喝水柱状图
  g.selectAll(".bar-water")
    .data(data)
    .enter()
    .append("rect")
    .attr("class", "bar-water")
    .attr("x", d => xScale(d.label) + xScale.bandwidth() / 2 + 2)
    .attr("y", d => yScale(d.water))
    .attr("width", xScale.bandwidth() / 2 - 2)
    .attr("height", d => height - margin.top - margin.bottom - yScale(d.water))
    .attr("fill", "#10b981");
  
  // 添加图例
  const legend = svg.append("g")
    .attr("transform", `translate(${width - 120}, 40)`);
  
  legend.append("rect")
    .attr("x", 0)
    .attr("y", 0)
    .attr("width", 15)
    .attr("height", 15)
    .attr("fill", "#0ea5e9");
  
  legend.append("text")
    .attr("x", 20)
    .attr("y", 12)
    .text("活动")
    .style("font-size", "12px");
  
  legend.append("rect")
    .attr("x", 0)
    .attr("y", 25)
    .attr("width", 15)
    .attr("height", 15)
    .attr("fill", "#10b981");
  
  legend.append("text")
    .attr("x", 20)
    .attr("y", 37)
    .text("喝水")
    .style("font-size", "12px");
}

// 更新图表
function updateChart() {
  console.log('=== 更新图表 ===');
  console.log('chartRecords.value:', chartRecords.value);
  
  // 如果没有数据，使用默认值
  if (!chartRecords.value || chartRecords.value.length === 0) {
    console.log('没有数据，使用默认值');
    nextTick(() => {
      drawChart();
    });
    return;
  }
  
  const dates = chartRecords.value.map(item => item.date);
  const activityData = chartRecords.value.map(item => item.activityCount);
  const waterData = chartRecords.value.map(item => item.waterCount);
  
  console.log('dates:', dates);
  console.log('activityData:', activityData);
  console.log('waterData:', waterData);
  
  // 更新图表数据
  chartData.value.labels = dates;
  chartData.value.activity = activityData;
  chartData.value.water = waterData;
  
  console.log('更新后的图表配置:', chartData.value);
  
  // 绘制图表
  nextTick(() => {
    drawChart();
  });
}

// 添加活动记录
async function addActivity() {
  console.log('=== 添加活动记录 ===');
  
  try {
    isAnimating.value = true;
    
    console.log('1. 调用数据库添加记录');
    await DBService.addRecord('activity');
    console.log('✅ 数据库记录添加成功');
    
    console.log('2. 重新加载数据');
    await loadData();
    console.log('✅ 活动记录完成');
    
    // 显示成功消息
    messageToast.value?.success('活动记录添加成功！', 2000);
    
    setTimeout(() => {
      isAnimating.value = false;
    }, 300);
  } catch (error) {
    console.error('❌ 添加活动记录失败:', error);
    messageToast.value?.error('活动记录添加失败：' + error.message, 3000);
  }
}

// 添加喝水记录
async function addWater() {
  console.log('=== 添加喝水记录 ===');
  
  try {
    isAnimating.value = true;
    
    console.log('1. 调用数据库添加记录');
    await DBService.addRecord('water');
    console.log('✅ 数据库记录添加成功');
    
    console.log('2. 重新加载数据');
    await loadData();
    console.log('✅ 喝水记录完成');
    
    // 显示成功消息
    messageToast.value?.success('喝水记录添加成功！', 2000);
    
    setTimeout(() => {
      isAnimating.value = false;
      console.log('✅ 活动记录完成');
    }, 300);
  } catch (error) {
    console.error('❌ 添加喝水记录失败:', error);
    messageToast.value?.error('喝水记录添加失败：' + error.message, 3000);
  }
}

// 立即提醒
async function triggerImmediateReminder() {
  console.log('=== 立即提醒 ===');
  try {
    // 将窗口带到前台
    const nowWindow = await getCurrentWindow();
    try {
      nowWindow.show();       // 显示窗口
      nowWindow.setFocus();   // 设置焦点
    } catch (err) {
      console.warn('窗口操作失败:', err);
    }

    await invoke("show_reminder_notification", { 
      intervalMinutes: timerInterval.value 
    });
    console.log('✅ 立即提醒已发送');
  } catch (error) {
    console.error('❌ 发送提醒失败:', error);
  }
}

// 切换定时器状态
function toggleTimer() {
  if (isTimerRunning.value) {
    // 取消定时器
    console.log('=== 取消定时提醒 ===');
    if (timerId.value) {
      clearInterval(timerId.value);
      timerId.value = null;
      isTimerRunning.value = false;
      console.log('✅ 定时器已取消');
      messageToast.value?.success('定时器已取消', 2000);
    }
  } else {
    // 开启定时器
    startTimer();
  }
}

// 启动定时器
async function startTimer() {
  console.log('=== 启动定时器 ===');
  console.log('间隔时间:', timerInterval.value, '分钟');
  console.log('休息时间:', restTime.value, '秒');

  // 获取当前窗口
  const nowWindow = await getCurrentWindow();
  
  // 先取消现有的定时器
  if (timerId.value) {
    clearInterval(timerId.value);
  }
  
  // 设置新的定时器
  timerId.value = setInterval(async () => {
    // 页面跳转到休息页面，传递工作时间和休息时间
    window.location.href = `rest.html?timer=${restTime.value}`;
    // 将窗口带到前台
    try {
      nowWindow.setAlwaysOnTop(true);  // 始终保持在最前面
      nowWindow.center();  // 居中窗口
      nowWindow.show();       // 显示窗口
      nowWindow.setFocus();   // 设置焦点
    } catch (err) {
      console.warn('窗口操作失败:', err);
    }

    console.log('⏰ 定时提醒触发');
    try {
      await invoke("show_reminder_notification", { 
        intervalMinutes: timerInterval.value 
      });
      console.log('✅ 提醒通知已发送');
    } catch (error) {
      console.error('❌ 发送提醒失败:', error);
    }
  }, timerInterval.value * 60 * 1000);

  isTimerRunning.value = true;
  console.log('✅ 定时器已设置，间隔:', timerInterval.value, '分钟');
  messageToast.value?.success(`定时器已设置，间隔 ${timerInterval.value} 分钟`, 2000);
}

// 切换自动启动状态
async function toggleAutoStart() {
  isAutoStart.value = !isAutoStart.value;
  console.log('自动启动状态:', isAutoStart.value);
  messageToast.value?.info(`自动启动已${isAutoStart.value ? '开启' : '关闭'}`, 2000);
  // 启用 autostart
  if (!await isEnabled()) {
    await enable();
  } else {
    // 禁用 autostart
    await disable();
  }
}

// 组件挂载时加载数据
onMounted(() => {  
  loadData();
  // 自动启动定时器
  startTimer();
  
  // 初始化图表
  nextTick(() => {
    drawChart();
  });
});

// 组件卸载时清理定时器
onUnmounted(() => {
  console.log('=== 组件卸载，清理资源 ===');
  if (timerId.value) {
    clearInterval(timerId.value);
    timerId.value = null;
    console.log('✅ 定时器已清理');
  }
});
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
    <!-- 消息提示组件 -->
    <MessageToast ref="messageToast" />
    
    <!-- 主要内容 -->
    <div class="max-w-4xl mx-auto">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800 mb-2">休了么</h1>
        <p class="text-gray-600">健康办公提醒助手</p>
      </div>

      <!-- 定时器控制区域 -->
      <div class="bg-white rounded-2xl shadow-lg p-6 mb-8">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-bold text-gray-800">定时提醒设置</h3>
          <div class="flex items-center space-x-4">
            <div class="flex items-center space-x-2">
              <span class="text-sm text-gray-600">状态:</span>
              <span :class="isTimerRunning ? 'text-green-600' : 'text-red-600'" class="font-semibold">
                {{ isTimerRunning ? '运行中' : '已停止' }}
              </span>
            </div>
            <button 
              @click="toggleAutoStart"
              :class="[
                'px-3 py-1 rounded text-sm font-medium transition-all duration-200',
                isAutoStart ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
              ]"
            >
              {{ isAutoStart ? '自动启动 ✔' : '自动启动' }}
            </button>
          </div>
        </div>
        <div class="flex items-center space-x-4">
          <div class="flex items-center">
            <label class="text-gray-700 mr-2">工作时间:</label>
            <input 
              v-model.number="timerInterval"
              type="number" 
              min="1" 
              max="120"
              class="w-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
            <span class="ml-2 text-gray-600">分钟</span>
          </div>
          <div class="flex items-center">
            <label class="text-gray-700 mr-2">休息时间:</label>
            <input 
              v-model.number="restTime"
              type="number" 
              min="10" 
              max="600"
              class="w-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
            <span class="ml-2 text-gray-600">秒</span>
          </div>
          <button 
            @click="startTimer"
            class="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
          >
            重置提醒
          </button>
          <button 
            @click="toggleTimer"
            :class="[
              'px-4 py-2 rounded-md transition-colors',
              isTimerRunning ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
            ]"
            class="text-white"
          >
            {{ isTimerRunning ? '取消提醒' : '开启提醒' }}
          </button>
        </div>
      </div>

      <!-- 活动区域（包含统计数据） -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <!-- 活动打卡 -->
        <div class="bg-white rounded-2xl shadow-lg p-8">
          <div class="text-center mb-6">
            <div class="text-2xl font-bold text-blue-600 mb-2">活动打卡</div>
            <div class="text-blue-500">
              今日活动次数：{{ activityCount }}
            </div>
          </div>
          <div class="text-center">
            <button 
              @click="addActivity"
              :disabled="isAnimating"
              class="w-24 h-24 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 shadow-lg flex items-center justify-center text-white font-bold text-lg hover:scale-110 transition-transform duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mx-auto"
              :class="{ 'animate-pulse': isAnimating }"
            >
              活动
            </button>
          </div>
        </div>

        <!-- 喝水打卡 -->
        <div class="bg-white rounded-2xl shadow-lg p-8">
          <div class="text-center mb-6">
            <div class="text-2xl font-bold text-green-600 mb-2">喝水打卡</div>
            <div class="text-green-500">
              今日喝水次数：{{ waterCount }}
            </div>
          </div>
          <div class="text-center">
            <button 
              @click="addWater"
              :disabled="isAnimating"
              class="w-24 h-24 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 shadow-lg flex items-center justify-center text-white font-bold text-lg hover:scale-110 transition-transform duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mx-auto"
              :class="{ 'animate-pulse': isAnimating }"
            >
              喝水
            </button>
          </div>
        </div>
      </div>

      <!-- 图表区域 -->
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <div ref="chartContainer" class="w-full h-80"></div>
      </div>
    </div>
  </div>
</template>

<style>
body {
  margin: 0;
  padding: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* 按钮动画效果 */
@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 25px 50px -12px rgba(59, 130, 246, 0.25);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 35px 60px -12px rgba(59, 130, 246, 0.35);
  }
}

.animate-pulse {
  animation: pulse 0.3s ease-in-out;
}

/* 图表容器样式 */
.echarts {
  width: 100% !important;
  height: 100% !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .w-48 {
    width: 12rem;
  }
  
  .h-48 {
    height: 12rem;
  }
  
  .text-5xl {
    font-size: 3rem;
  }
}
</style>
