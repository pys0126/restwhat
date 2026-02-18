# 消息提示组件使用说明

## 组件功能

MessageToast.vue 是一个可复用的消息提示组件，支持以下功能：

### 消息类型
- `success` - 成功消息（绿色）
- `error` - 错误消息（红色）
- `warning` - 警告消息（黄色）
- `info` - 信息消息（蓝色）

### 使用方法

#### 1. 在模板中使用
```vue
<template>
  <div>
    <!-- 在应用根组件中添加 -->
    <MessageToast ref="messageToast" />
    
    <!-- 其他内容 -->
    <button @click="showSuccess">显示成功消息</button>
  </div>
</template>

<script setup>
import MessageToast from './components/MessageToast.vue'
const messageToast = ref(null)

function showSuccess() {
  messageToast.value?.success('操作成功！', 3000)
}
</script>
```

#### 2. 全局使用方式
组件会自动挂载到 `window.$message`，可以在任何地方使用：

```javascript
// 成功消息
window.$message.success('操作成功！', 3000)

// 错误消息
window.$message.error('操作失败：网络错误', 5000)

// 警告消息
window.$message.warning('请注意操作规范', 4000)

// 信息消息
window.$message.info('系统消息提示', 2000)
```

#### 3. 直接调用方法
```javascript
// 通过组件引用调用
messageToast.value?.addMessage('自定义消息', 'info', 3000)

// 快捷方法
messageToast.value?.success('成功', 2000)
messageToast.value?.error('错误', 3000)
messageToast.value?.warning('警告', 2000)
messageToast.value?.info('信息', 2000)
```

### 参数说明

所有方法都接受以下参数：
- `content` (string): 消息内容
- `duration` (number, 可选): 显示时长（毫秒），默认3000ms，设为0表示不自动消失

### 特性

- ✅ 支持多条消息同时显示
- ✅ 自动动画效果
- ✅ 可手动关闭
- ✅ 4种消息类型
- ✅ 可自定义显示时长
- ✅ 响应式设计
- ✅ 全局可用

### 在当前项目中的应用

已经在以下功能中集成：
- 活动打卡成功/失败提示
- 喝水打卡成功/失败提示
- 定时器启动/取消提示
- 立即提醒发送提示
- 自动启动状态切换提示

### 自定义样式

可以通过修改组件的CSS类来自定义外观：
- `.bg-green-500` - 成功消息背景色
- `.bg-red-500` - 错误消息背景色
- `.bg-yellow-500` - 警告消息背景色
- `.bg-blue-500` - 信息消息背景色
- `.fixed.top-4.right-4` - 消息位置