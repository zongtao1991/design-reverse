<template>
  <div class="card">
    <div class="card-header">
      <h2 class="card-title">分析进度</h2>
      <span class="status-badge" :class="`status-${status}`">
        {{ statusText }}
      </span>
    </div>

    <div v-if="error" class="error-section">
      <div class="alert alert-error">
        <strong>错误详情：</strong>{{ error }}
      </div>
      <div class="error-help">
        <p><strong>可能的原因：</strong></p>
        <ul>
          <li>网络连接问题或 URL 无法访问</li>
          <li>Puppeteer 浏览器启动失败</li>
          <li>页面加载超时</li>
          <li>URL 格式不正确</li>
        </ul>
        <p><strong>建议：</strong></p>
        <ul>
          <li>检查 URL 是否正确且可访问</li>
          <li>检查网络连接</li>
          <li>尝试增加页面等待时间</li>
          <li>查看后端控制台获取详细错误信息</li>
        </ul>
      </div>
      <div class="error-actions">
        <button class="btn btn-primary" @click="$emit('retry')">
          重新分析
        </button>
      </div>
    </div>

    <div v-else>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
      </div>
      <div class="progress-text">
        <span>{{ statusDescription }}</span>
        <span>{{ progress }}%</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ProgressBar',
  props: {
    status: {
      type: String,
      default: 'pending'
    },
    progress: {
      type: Number,
      default: 0
    },
    error: {
      type: String,
      default: null
    }
  },
  emits: ['retry'],
  computed: {
    statusText() {
      const texts = {
        pending: '等待中',
        crawling: '抓取中',
        analyzing: '分析中',
        generating: '生成中',
        completed: '已完成',
        failed: '失败'
      };
      return texts[this.status] || this.status;
    },
    statusDescription() {
      const descriptions = {
        pending: '准备开始分析...',
        crawling: '正在抓取网页内容和样式...（首次运行可能需要下载浏览器）',
        analyzing: '正在分析设计系统规律...',
        generating: '正在生成 DESIGN.md...',
        completed: '分析完成！',
        failed: '分析失败'
      };
      return descriptions[this.status] || '';
    }
  }
};
</script>

<style scoped>
.error-section {
  margin-top: 16px;
}

.error-help {
  background: var(--gray-50);
  padding: 16px;
  border-radius: 8px;
  margin-top: 16px;
  font-size: 13px;
  color: var(--gray-600);
}

.error-help p {
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--gray-700);
}

.error-help ul {
  margin-left: 20px;
  margin-bottom: 12px;
}

.error-help li {
  margin-bottom: 4px;
}

.error-actions {
  margin-top: 20px;
  display: flex;
  gap: 12px;
}
</style>