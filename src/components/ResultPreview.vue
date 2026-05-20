<template>
  <div class="card">
    <div class="card-header">
      <h2 class="card-title">分析结果</h2>
      <div style="display: flex; gap: 12px;">
        <button class="btn btn-secondary btn-sm" @click="downloadMarkdown">
          下载 DESIGN.md
        </button>
        <button class="btn btn-secondary btn-sm" @click="copyMarkdown">
          {{ copied ? '已复制!' : '复制到剪贴板' }}
        </button>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">网页信息</label>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 8px;">
        <div style="background: var(--gray-50); padding: 12px; border-radius: 8px;">
          <div style="font-size: 12px; color: var(--gray-500); margin-bottom: 4px;">标题</div>
          <div style="font-weight: 500;">{{ result.title }}</div>
        </div>
        <div style="background: var(--gray-50); padding: 12px; border-radius: 8px;">
          <div style="font-size: 12px; color: var(--gray-500); margin-bottom: 4px;">URL</div>
          <div style="font-weight: 500; overflow: hidden; text-overflow: ellipsis;">
            <a :href="result.url" target="_blank" style="color: var(--primary);">{{ result.url }}</a>
          </div>
        </div>
        <div style="background: var(--gray-50); padding: 12px; border-radius: 8px;">
          <div style="font-size: 12px; color: var(--gray-500); margin-bottom: 4px;">分析元素</div>
          <div style="font-weight: 500;">{{ result.elementCount }} 个</div>
        </div>
        <div style="background: var(--gray-50); padding: 12px; border-radius: 8px;">
          <div style="font-size: 12px; color: var(--gray-500); margin-bottom: 4px;">CSS 变量</div>
          <div style="font-weight: 500;">{{ result.cssVarsCount }} 个</div>
        </div>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">DESIGN.md 预览</label>
      <div class="markdown-preview">{{ result.markdown }}</div>
    </div>

    <button class="btn btn-secondary" @click="$emit('back')">
      返回分析
    </button>
  </div>
</template>

<script>
export default {
  name: 'ResultPreview',
  props: {
    result: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      copied: false
    };
  },
  methods: {
    downloadMarkdown() {
      const blob = new Blob([this.result.markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `DESIGN-${this.result.id}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    async copyMarkdown() {
      try {
        await navigator.clipboard.writeText(this.result.markdown);
        this.copied = true;
        setTimeout(() => {
          this.copied = false;
        }, 2000);
      } catch (error) {
        console.error('复制失败:', error);
      }
    }
  }
};
</script>