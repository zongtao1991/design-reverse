<template>
  <div class="card">
    <div class="card-header">
      <h2 class="card-title">分析网页设计系统</h2>
    </div>

    <div v-if="error" class="alert alert-error">
      {{ error }}
    </div>

    <form @submit.prevent="handleSubmit">
      <div class="form-group">
        <label class="form-label">目标网页 URL</label>
        <input
          type="url"
          v-model="url"
          class="form-input"
          placeholder="例如: https://example.com"
          required
        />
      </div>

      <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
        <div>
          <label class="form-label">视口宽度 (px)</label>
          <input
            type="number"
            v-model="viewportWidth"
            class="form-input"
            min="320"
            max="3840"
          />
        </div>
        <div>
          <label class="form-label">视口高度 (px)</label>
          <input
            type="number"
            v-model="viewportHeight"
            class="form-input"
            min="240"
            max="2160"
          />
        </div>
      </div>

      <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
        <div>
          <label class="form-label">页面加载后额外等待 (ms)</label>
          <input
            type="number"
            v-model="extraWait"
            class="form-input"
            min="0"
            max="30000"
            step="1000"
            placeholder="0"
          />
        </div>
      </div>

      <div class="form-group">
        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
          <input
            type="checkbox"
            v-model="headless"
          />
          <span class="form-label" style="margin-bottom: 0;">无头模式（不显示浏览器窗口）</span>
        </label>
      </div>

      <button
        type="submit"
        class="btn btn-primary"
        :disabled="loading || !url"
      >
        <span v-if="loading" class="spinner"></span>
        <span v-else>开始分析</span>
      </button>
    </form>
  </div>
</template>

<script>
export default {
  name: 'UrlForm',
  props: {
    loading: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      url: '',
      viewportWidth: 1440,
      viewportHeight: 900,
      extraWait: 0,
      headless: true,
      error: null
    };
  },
  methods: {
    handleSubmit() {
      if (!this.url) {
        this.error = '请输入有效的 URL';
        return;
      }

      try {
        new URL(this.url);
      } catch (e) {
        this.error = '请输入有效的 URL 格式';
        return;
      }

      this.error = null;
      this.$emit('start-analyze', {
        url: this.url,
        options: {
          viewport: {
            width: this.viewportWidth,
            height: this.viewportHeight
          },
          extraWait: this.extraWait,
          headless: this.headless
        }
      });
    }
  }
};
</script>