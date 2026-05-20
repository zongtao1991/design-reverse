const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { crawl } = require('../src/crawl');
const { analyze } = require('../src/analyze');
const { generate } = require('../src/generate');
const { addResult } = require('../src/store');

const router = express.Router();

const activeJobs = new Map();

router.post('/', async (req, res) => {
  const { url, options = {} } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL 不能为空' });
  }

  try {
    new URL(url);
  } catch (e) {
    return res.status(400).json({ error: '无效的 URL' });
  }

  const jobId = uuidv4();
  const job = {
    id: jobId,
    url,
    status: 'pending',
    progress: 0,
    createdAt: new Date().toISOString()
  };

  activeJobs.set(jobId, job);
  res.json({ jobId });

  processJob(jobId, url, options);
});

router.get('/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = activeJobs.get(jobId);

  if (!job) {
    return res.status(404).json({ error: '任务不存在或已完成' });
  }

  res.json(job);
});

async function processJob(jobId, url, options) {
  const job = activeJobs.get(jobId);
  if (!job) return;

  try {
    console.log(`[${jobId}] 开始处理任务: ${url}`);
    
    job.status = 'crawling';
    job.progress = 10;
    activeJobs.set(jobId, job);

    const viewport = options.viewport || { width: 1440, height: 900 };
    const headless = options.headless !== false;
    const extraWait = options.extraWait || 0;

    console.log(`[${jobId}] 启动浏览器抓取...`);
    const raw = await crawl(url, {
      viewport,
      headless,
      extraWait
    });
    console.log(`[${jobId}] 抓取完成: ${raw.elements.length} 个元素, ${Object.keys(raw.cssVars).length} 个 CSS 变量`);

    job.progress = 50;
    job.status = 'analyzing';
    activeJobs.set(jobId, job);

    console.log(`[${jobId}] 分析设计系统...`);
    const system = analyze(raw);
    console.log(`[${jobId}] 分析完成`);

    job.progress = 80;
    job.status = 'generating';
    activeJobs.set(jobId, job);

    console.log(`[${jobId}] 生成 DESIGN.md...`);
    const markdown = generate(system, url);

    const result = {
      id: jobId,
      url,
      title: raw.title || url,
      elementCount: raw.elements.length,
      cssVarsCount: Object.keys(raw.cssVars).length,
      system,
      markdown,
      createdAt: new Date().toISOString()
    };

    const savedResult = addResult(result);
    console.log(`[${jobId}] 结果已保存，存储 ID: ${savedResult.id}`);

    job.status = 'completed';
    job.progress = 100;
    job.result = {
      id: savedResult.id,
      title: savedResult.title,
      elementCount: savedResult.elementCount,
      cssVarsCount: savedResult.cssVarsCount
    };
    activeJobs.set(jobId, job);

    console.log(`[${jobId}] 任务完成`);

    setTimeout(() => {
      activeJobs.delete(jobId);
      console.log(`[${jobId}] 任务已从活跃列表中移除`);
    }, 60000);

  } catch (error) {
    console.error(`[${jobId}] 任务失败:`, error.message);
    console.error(`[${jobId}] 错误堆栈:`, error.stack);
    
    job.status = 'failed';
    job.error = error.message || '未知错误';
    activeJobs.set(jobId, job);

    setTimeout(() => {
      activeJobs.delete(jobId);
    }, 60000);
  }
}

module.exports = router;