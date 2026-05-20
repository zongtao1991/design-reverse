<template>
  <div class="card">
    <div class="card-header">
      <h2 class="card-title">历史记录</h2>
      <button 
        v-if="history.length > 0" 
        class="btn btn-danger btn-sm" 
        @click="showClearConfirm"
      >
        清空历史
      </button>
    </div>

    <div v-if="loading" class="empty-state">
      <div class="spinner" style="width: 40px; height: 40px; border-width: 3px;"></div>
      <p style="margin-top: 16px;">加载中...</p>
    </div>

    <div v-else-if="history.length === 0" class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
      </svg>
      <h3 style="margin-bottom: 8px;">暂无历史记录</h3>
      <p>开始分析一个网页来创建第一条记录</p>
    </div>

    <div v-else>
      <div 
        v-for="item in history" 
        :key="item.id" 
        class="list-item"
        @click="$emit('select-result', item.id)"
        style="cursor: pointer;"
      >
        <div class="list-item-content">
          <div class="list-item-title">{{ item.title }}</div>
          <div class="list-item-url">{{ item.url }}</div>
          <div class="list-item-meta">
            <span>{{ item.elementCount }} 个元素</span>
            <span>{{ item.cssVarsCount }} 个 CSS 变量</span>
            <span>{{ formatDate(item.createdAt) }}</span>
          </div>
        </div>
        <div class="list-item-actions">
          <button 
            class="btn btn-secondary btn-sm" 
            @click.stop="downloadItem(item)"
            title="下载 DESIGN.md"
          >
            下载
          </button>
          <button 
            class="btn btn-danger btn-sm" 
            @click.stop="deleteItem(item.id)"
            title="删除记录"
          >
            删除
          </button>
        </div>
      </div>
    </div>

    <div v-if="showConfirm">
      <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000;" @click="hideClearConfirm"></div>
      <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 24px; border-radius: 12px; z-index: 1001; min-width: 320px;">
        <h3 style="margin-bottom: 16px;">确认清空历史记录？</h3>
        <p style="color: var(--gray-500); margin-bottom: 24px;">此操作无法撤销，所有历史记录将被删除。</p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" @click="hideClearConfirm">取消</button>
          <button class="btn btn-danger" @click="clearAllHistory">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'HistoryList',
  emits: ['select-result'],
  data() {
    return {
      history: [],
      loading: true,
      showConfirm: false
    };
  },
  mounted() {
    this.loadHistory();
  },
  methods: {
    async loadHistory() {
      this.loading = true;
      try {
        const response = await fetch('/api/history');
        if (response.ok) {
          this.history = await response.json();
        }
      } catch (error) {
        console.error('加载历史记录失败:', error);
      } finally {
        this.loading = false;
      }
    },
    formatDate(dateStr) {
      const date = new Date(dateStr);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    },
    showClearConfirm() {
      this.showConfirm = true;
    },
    hideClearConfirm() {
      this.showConfirm = false;
    },
    async clearAllHistory() {
      try {
        const response = await fetch('/api/history', {
          method: 'DELETE'
        });
        if (response.ok) {
          this.history = [];
          this.showConfirm = false;
        }
      } catch (error) {
        console.error('清空历史记录失败:', error);
      }
    },
    async deleteItem(id) {
      try {
        const response = await fetch(`/api/history/${id}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          this.history = this.history.filter(h => h.id !== id);
        }
      } catch (error) {
        console.error('删除记录失败:', error);
      }
    },
    async downloadItem(item) {
      try {
        const response = await fetch(`/api/history/${item.id}/markdown`);
        if (response.ok) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `DESIGN-${item.id}.md`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      } catch (error) {
        console.error('下载失败:', error);
      }
    }
  }
};
</script>