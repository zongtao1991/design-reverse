<template>
  <div>
    <header class="header">
      <div class="header-content">
        <div>
          <h1 class="header-title">Design Reverse</h1>
          <p class="header-subtitle">网页设计语义化逆向工程引擎</p>
        </div>
        <div class="tabs">
          <button class="tab" :class="{ active: activeTab === 'analyze' }" @click="activeTab = 'analyze'">
            分析
          </button>
          <button class="tab" :class="{ active: activeTab === 'history' }" @click="activeTab = 'history'">
            历史记录
          </button>
        </div>
      </div>
    </header>

    <div class="container">
      <div v-if="activeTab === 'analyze'">
        <UrlForm 
          @start-analyze="startAnalyze"
          :loading="isAnalyzing"
        />

        <ProgressBar 
          v-if="isAnalyzing || jobError"
          :status="jobStatus"
          :progress="jobProgress"
          :error="jobError"
          @retry="resetAnalyze"
        />

        <ResultPreview 
          v-if="currentResult"
          :result="currentResult"
          @back="resetAnalyze"
        />
      </div>

      <div v-else>
        <HistoryList 
          @select-result="showResult"
        />
      </div>
    </div>
  </div>
</template>

<script>
import UrlForm from './components/UrlForm.vue';
import ProgressBar from './components/ProgressBar.vue';
import ResultPreview from './components/ResultPreview.vue';
import HistoryList from './components/HistoryList.vue';

export default {
  name: 'App',
  components: {
    UrlForm,
    ProgressBar,
    ResultPreview,
    HistoryList
  },
  data() {
    return {
      activeTab: 'analyze',
      isAnalyzing: false,
      jobId: null,
      jobStatus: 'pending',
      jobProgress: 0,
      jobError: null,
      currentResult: null,
      pollInterval: null
    };
  },
  methods: {
    async startAnalyze({ url, options }) {
      this.isAnalyzing = true;
      this.jobStatus = 'pending';
      this.jobProgress = 0;
      this.jobError = null;
      this.currentResult = null;

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ url, options })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || '请求失败');
        }

        const data = await response.json();
        this.jobId = data.jobId;
        this.startPolling();
      } catch (error) {
        this.jobError = error.message;
        this.jobStatus = 'failed';
      }
    },
    startPolling() {
      this.pollInterval = setInterval(async () => {
        try {
          const response = await fetch(`/api/analyze/${this.jobId}`);
          
          if (response.status === 404) {
            this.stopPolling();
            return;
          }

          const data = await response.json();
          this.jobStatus = data.status;
          this.jobProgress = data.progress;

          if (data.status === 'completed' && data.result) {
            this.loadResult(data.result.id);
            this.stopPolling();
          } else if (data.status === 'failed') {
            this.jobError = data.error || '分析失败';
            this.jobStatus = 'failed';
            this.isAnalyzing = false;
            this.stopPolling();
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 1000);
    },
    stopPolling() {
      if (this.pollInterval) {
        clearInterval(this.pollInterval);
        this.pollInterval = null;
      }
    },
    async loadResult(id) {
      try {
        const response = await fetch(`/api/history/${id}`);
        if (!response.ok) {
          throw new Error('加载结果失败');
        }
        const result = await response.json();
        this.currentResult = result;
        this.isAnalyzing = false;
      } catch (error) {
        this.jobError = error.message;
        this.isAnalyzing = false;
      }
    },
    async showResult(id) {
      this.activeTab = 'analyze';
      this.currentResult = null;
      this.isAnalyzing = false;
      await this.loadResult(id);
    },
    resetAnalyze() {
      this.currentResult = null;
      this.jobId = null;
      this.jobStatus = 'pending';
      this.jobProgress = 0;
      this.jobError = null;
      this.isAnalyzing = false;
    }
  },
  unmounted() {
    this.stopPolling();
  }
};
</script>