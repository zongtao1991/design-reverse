const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const analyzeRoutes = require('./routes/analyze');
const historyRoutes = require('./routes/history');

const app = express();
const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, 'dist');
const DIST_INDEX = path.join(DIST_DIR, 'index.html');

app.use(cors());
app.use(express.json());

app.use('/api/analyze', analyzeRoutes);
app.use('/api/history', historyRoutes);

app.get('/api', (req, res) => {
  res.json({
    name: 'Design Reverse API',
    version: '1.0.0',
    endpoints: {
      analyze: {
        POST: '/api/analyze - 提交 URL 进行分析',
        GET: '/api/analyze/:jobId - 查询任务进度'
      },
      history: {
        GET: '/api/history - 获取历史记录列表',
        GET: '/api/history/:id - 获取指定记录详情',
        GET: '/api/history/:id/markdown - 下载 DESIGN.md',
        DELETE: '/api/history/:id - 删除单条记录',
        DELETE: '/api/history - 清空所有历史'
      }
    }
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}

app.get('/', (req, res) => {
  if (fs.existsSync(DIST_INDEX)) {
    res.sendFile(DIST_INDEX);
  } else {
    res.send(`
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Design Reverse - 开发模式</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: white;
      border-radius: 16px;
      padding: 40px;
      max-width: 600px;
      width: 100%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 {
      font-size: 2rem;
      margin-bottom: 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .subtitle {
      color: #718096;
      margin-bottom: 32px;
    }
    .warning {
      background: #fff3cd;
      border: 1px solid #ffc107;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 24px;
      color: #856404;
    }
    .warning strong {
      display: block;
      margin-bottom: 8px;
    }
    .command {
      background: #1a202c;
      color: #e2e8f0;
      padding: 12px 16px;
      border-radius: 6px;
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-size: 13px;
      margin-top: 8px;
      overflow-x: auto;
    }
    .command:before {
      content: '$ ';
      color: #68d391;
    }
    .section {
      margin-bottom: 24px;
    }
    .section:last-child {
      margin-bottom: 0;
    }
    .section h3 {
      font-size: 1rem;
      color: #2d3748;
      margin-bottom: 12px;
    }
    ul {
      list-style: none;
      padding: 0;
    }
    li {
      padding: 8px 0;
      color: #4a5568;
    }
    li:before {
      content: '• ';
      color: #667eea;
      font-weight: bold;
    }
    .api-link {
      display: inline-block;
      margin-top: 8px;
      padding: 8px 16px;
      background: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      font-size: 14px;
    }
    .api-link:hover {
      background: #5a67d8;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Design Reverse</h1>
    <p class="subtitle">网页设计语义化逆向工程引擎</p>
    
    <div class="warning">
      <strong>⚠️ 开发模式提示</strong>
      <p>前端构建产物 (dist 目录) 不存在。</p>
      <p>这是开发环境，需要单独启动前端开发服务器。</p>
    </div>

    <div class="section">
      <h3>🚀 如何启动前端</h3>
      <p>在新的终端窗口中运行：</p>
      <div class="command">npm run client</div>
      <p style="margin-top: 16px; color: #718096;">
        前端服务器将运行在: <strong>http://localhost:5173</strong>
      </p>
    </div>

    <div class="section">
      <h3>📋 可用命令</h3>
      <ul>
        <li><code>npm run server</code> - 启动后端 API 服务器 (当前)</li>
        <li><code>npm run client</code> - 启动前端开发服务器</li>
        <li><code>npm run dev</code> - 同时启动前后端 (推荐)</li>
        <li><code>npm run build</code> - 构建前端到 dist 目录</li>
      </ul>
    </div>

    <div class="section">
      <h3>🔧 API 服务</h3>
      <p>后端 API 服务已正常运行：</p>
      <ul>
        <li>POST /api/analyze - 提交 URL 分析</li>
        <li>GET /api/analyze/:jobId - 查询任务进度</li>
        <li>GET /api/history - 历史记录</li>
      </ul>
      <a href="/api" class="api-link">查看 API 文档 →</a>
    </div>
  </div>
</body>
</html>
    `);
  }
});

app.use((err, req, res, next) => {
  console.error('Express Error:', err);
  if (err.code === 'ENOENT') {
    res.status(404).json({ error: '资源不存在' });
  } else {
    res.status(500).json({ error: err.message || '服务器内部错误' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 后端服务器运行在 http://localhost:${PORT}`);
  console.log(`   API 文档: http://localhost:${PORT}/api`);
  if (!fs.existsSync(DIST_DIR)) {
    console.log('');
    console.log('📌 提示: dist 目录不存在（开发模式）');
    console.log('   请在另一个终端运行: npm run client');
    console.log('   或同时运行前后端: npm run dev');
    console.log('   前端将在 http://localhost:5173 运行');
  }
});