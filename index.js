#!/usr/bin/env node
const { Command } = require('commander');
const { crawl } = require('./src/crawl');
const { analyze } = require('./src/analyze');
const { generate } = require('./src/generate');
const fs = require('fs');
const path = require('path');

const program = new Command();

program
  .name('design-reverse')
  .description('网页设计语义化逆向工程引擎')
  .argument('<url>', '目标网页 URL')
  .option('-o, --output <path>', '输出文件路径', './DESIGN.md')
  .option('--viewport <size>', '视口尺寸 WxH', '1440x900')
  .option('--wait <ms>', '页面加载后额外等待(ms)', '0')
  .option('--no-headless', '显示浏览器窗口（调试用）')
  .action(async (url, opts) => {
    try {
      const [vw, vh] = opts.viewport.split('x').map(Number);
      console.log(`🔍 抓取中: ${url}`);
      const raw = await crawl(url, {
        viewport: { width: vw || 1440, height: vh || 900 },
        headless: opts.headless !== false,
        extraWait: parseInt(opts.wait) || 0,
      });
      console.log(`   采集到 ${raw.elements.length} 个可见元素, ${Object.keys(raw.cssVars).length} 个 CSS 变量`);

      console.log('🧠 分析设计系统...');
      const system = analyze(raw);

      const md = generate(system, url);
      const out = path.resolve(opts.output);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, md, 'utf-8');
      console.log(`✅ 输出: ${out}`);
    } catch (err) {
      console.error('❌ 失败:', err.message);
      process.exit(1);
    }
  });

program.parse();
