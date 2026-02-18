<template>
  <div class="fixed top-4 right-4 z-50">
    <transition-group name="toast" tag="div" class="space-y-3">
      <div
        v-for="message in messages"
        :key="message.id"
        class="mb-3 last:mb-0"
        :class="[
          'px-6 py-4 rounded-lg shadow-lg transform transition-all duration-300 flex items-start gap-3',
          message.type === 'success' && 'bg-green-500 text-white',
          message.type === 'error' && 'bg-red-500 text-white',
          message.type === 'warning' && 'bg-yellow-500 text-white',
          message.type === 'info' && 'bg-blue-500 text-white'
        ]"
      >
        <div class="flex-shrink-0 mt-0.5">
          <svg
            v-if="message.type === 'success'"
            class="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clip-rule="evenodd"
            />
          </svg>
          <svg
            v-else-if="message.type === 'error'"
            class="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clip-rule="evenodd"
            />
          </svg>
          <svg
            v-else-if="message.type === 'warning'"
            class="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clip-rule="evenodd"
            />
          </svg>
          <svg
            v-else
            class="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clip-rule="evenodd"
            />
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium">{{ message.content }}</p>
        </div>
        <button
          @click="removeMessage(message.id)"
          class="flex-shrink-0 ml-2 rounded-md p-1 hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clip-rule="evenodd"
            />
          </svg>
        </button>
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

// 消息存储
const messages = ref([])

// 添加消息
function addMessage(content, type = 'info', duration = 3000) {
  const id = Date.now() + Math.random()
  const message = { id, content, type }
  
  messages.value.push(message)
  
  // 自动移除消息
  if (duration > 0) {
    setTimeout(() => {
      removeMessage(id)
    }, duration)
  }
  
  return id
}

// 移除消息
function removeMessage(id) {
  const index = messages.value.findIndex(msg => msg.id === id)
  if (index !== -1) {
    messages.value.splice(index, 1)
  }
}

// 暴露方法给全局使用
defineExpose({
  addMessage,
  removeMessage,
  success: (content, duration) => addMessage(content, 'success', duration),
  error: (content, duration) => addMessage(content, 'error', duration),
  warning: (content, duration) => addMessage(content, 'warning', duration),
  info: (content, duration) => addMessage(content, 'info', duration)
})

// 全局消息方法
onMounted(() => {
  // 将消息方法挂载到全局
  window.$message = {
    success: (content, duration) => addMessage(content, 'success', duration),
    error: (content, duration) => addMessage(content, 'error', duration),
    warning: (content, duration) => addMessage(content, 'warning', duration),
    info: (content, duration) => addMessage(content, 'info', duration)
  }
})
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.toast-move {
  transition: transform 0.3s ease;
}

/* 确保消息之间有足够的间距 */
:deep(.space-y-3) > :not([hidden]) ~ :not([hidden]) {
  --tw-space-y-reverse: 0;
  margin-top: calc(0.75rem * calc(1 - var(--tw-space-y-reverse)));
  margin-bottom: calc(0.75rem * var(--tw-space-y-reverse));
}
</style>