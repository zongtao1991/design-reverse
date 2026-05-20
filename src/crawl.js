const puppeteer = require('puppeteer');

function getDefaultResult(url) {
  return {
    elements: [],
    cssVars: {},
    title: '',
    meta: {},
    url: url,
    docWidth: 1440,
    docHeight: 900,
  };
}

async function crawl(url, opts = {}) {
  const { viewport = { width: 1440, height: 900 }, headless = true, extraWait = 0 } = opts;

  let browser = null;
  let page = null;

  try {
    console.log('启动 Puppeteer 浏览器...');
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
        '--disable-infobars',
        '--no-first-run',
        '--no-default-browser-check',
      ],
    });
    console.log('浏览器启动成功');

    page = await browser.newPage();
    
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    await page.setViewport(viewport);
    console.log(`导航到: ${url}`);

    let pageLoaded = false;
    const loadStrategies = [
      { waitUntil: 'networkidle2', timeout: 45000 },
      { waitUntil: 'domcontentloaded', timeout: 30000 },
      { waitUntil: 'load', timeout: 30000 },
    ];

    for (const strategy of loadStrategies) {
      try {
        console.log(`尝试使用 ${strategy.waitUntil} 策略加载...`);
        await page.goto(url, { 
          waitUntil: strategy.waitUntil, 
          timeout: strategy.timeout 
        });
        pageLoaded = true;
        console.log(`页面加载成功 (${strategy.waitUntil})`);
        break;
      } catch (loadError) {
        console.log(`加载策略 ${strategy.waitUntil} 失败: ${loadError.message}`);
        continue;
      }
    }

    if (!pageLoaded) {
      console.log('所有加载策略都失败了，尝试继续处理已加载的内容...');
    }

    if (extraWait > 0) {
      console.log(`额外等待 ${extraWait}ms...`);
      await new Promise(r => setTimeout(r, extraWait));
    }

    console.log('开始执行页面评估脚本...');
    
    let data;
    let evaluateError = null;

    try {
      data = await page.evaluate(() => {
        const result = {
          elements: [],
          cssVars: {},
          title: '',
          meta: {},
          url: location.href,
          docWidth: 1440,
          docHeight: 900,
        };

        try {
          result.title = document.title || '';
        } catch (e) {
          console.log('获取 title 失败:', e.message);
        }

        try {
          if (document.documentElement) {
            result.docWidth = document.documentElement.scrollWidth || 1440;
            result.docHeight = document.documentElement.scrollHeight || 900;
          }
        } catch (e) {
          console.log('获取文档尺寸失败:', e.message);
        }

        try {
          document.querySelectorAll('meta').forEach(m => {
            try {
              const name = m.getAttribute('name') || m.getAttribute('property');
              if (name) {
                result.meta[name] = m.getAttribute('content') || '';
              }
            } catch (_) {}
          });
        } catch (e) {
          console.log('获取 meta 失败:', e.message);
        }

        try {
          for (const sheet of document.styleSheets) {
            try {
              if (!sheet.cssRules) continue;
              for (const rule of sheet.cssRules) {
                try {
                  if (!rule || !rule.selectorText) continue;
                  const selector = rule.selectorText;
                  if (selector === ':root' || selector === 'html' || 
                      selector === ':root, :host' || selector.includes(':root')) {
                    if (!rule.style) continue;
                    for (let i = 0; i < rule.style.length; i++) {
                      try {
                        const prop = rule.style[i];
                        if (prop && prop.startsWith('--')) {
                          const value = rule.style.getPropertyValue(prop);
                          result.cssVars[prop] = value ? value.trim() : '';
                        }
                      } catch (_) {}
                    }
                  }
                } catch (_) {}
              }
            } catch (_) {}
          }
        } catch (e) {
          console.log('获取 CSS 变量失败:', e.message);
        }

        try {
          const allElements = document.querySelectorAll('body *');
          if (allElements && allElements.length > 0) {
            for (const el of allElements) {
              try {
                if (!el) continue;

                let style;
                try {
                  style = window.getComputedStyle(el);
                } catch (_) {
                  continue;
                }

                let rect;
                try {
                  rect = el.getBoundingClientRect();
                } catch (_) {
                  rect = { x: 0, y: 0, width: 0, height: 0 };
                }

                if (rect.width === 0 && rect.height === 0) continue;
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                if (style.opacity === '0') continue;

                const tag = el.tagName ? el.tagName.toLowerCase() : 'div';
                const isInteractive = ['a', 'button', 'input', 'select', 'textarea'].includes(tag);
                const isHeading = /^h[1-6]$/.test(tag);
                const isList = ['ul', 'ol', 'li'].includes(tag);
                const isMedia = ['img', 'video', 'svg', 'canvas'].includes(tag);
                
                let isNav = false;
                try {
                  isNav = tag === 'nav' || el.getAttribute('role') === 'navigation';
                } catch (_) {}
                
                const isSection = ['section', 'article', 'aside', 'main', 'header', 'footer'].includes(tag);

                let classes = [];
                try {
                  if (el.classList) {
                    classes = [...el.classList].slice(0, 10);
                  }
                } catch (_) {}

                let textContent;
                try {
                  textContent = el.childNodes && el.childNodes.length > 0 && el.children && el.children.length === 0
                    ? (el.textContent || '').trim().slice(0, 80)
                    : undefined;
                } catch (_) {
                  textContent = undefined;
                }

                let childCount = 0;
                try {
                  childCount = el.children ? el.children.length : 0;
                } catch (_) {}

                let depth = 0;
                try {
                  let node = el;
                  while (node && node.parentElement) { 
                    depth++; 
                    node = node.parentElement; 
                  }
                } catch (_) {
                  depth = 0;
                }

                result.elements.push({
                  tag,
                  id: el.id || undefined,
                  classes,
                  role: el.getAttribute ? el.getAttribute('role') || undefined : undefined,
                  semantic: { isInteractive, isHeading, isList, isMedia, isNav, isSection },
                  rect: {
                    x: Math.round(rect.x || 0),
                    y: Math.round(rect.y || 0),
                    w: Math.round(rect.width || 0),
                    h: Math.round(rect.height || 0),
                  },
                  styles: {
                    color: style.color || 'rgba(0,0,0,1)',
                    backgroundColor: style.backgroundColor || 'rgba(255,255,255,0)',
                    borderTopColor: style.borderTopColor || 'rgba(0,0,0,0)',
                    borderBottomColor: style.borderBottomColor || 'rgba(0,0,0,0)',
                    borderLeftColor: style.borderLeftColor || 'rgba(0,0,0,0)',
                    borderRightColor: style.borderRightColor || 'rgba(0,0,0,0)',
                    fontFamily: style.fontFamily || 'sans-serif',
                    fontSize: style.fontSize || '16px',
                    fontWeight: style.fontWeight || '400',
                    lineHeight: style.lineHeight || '1.5',
                    letterSpacing: style.letterSpacing || 'normal',
                    textTransform: style.textTransform || 'none',
                    textDecoration: style.textDecoration || 'none',
                    marginTop: style.marginTop || '0px',
                    marginRight: style.marginRight || '0px',
                    marginBottom: style.marginBottom || '0px',
                    marginLeft: style.marginLeft || '0px',
                    paddingTop: style.paddingTop || '0px',
                    paddingRight: style.paddingRight || '0px',
                    paddingBottom: style.paddingBottom || '0px',
                    paddingLeft: style.paddingLeft || '0px',
                    gap: style.gap || '0px',
                    rowGap: style.rowGap || '0px',
                    columnGap: style.columnGap || '0px',
                    display: style.display || 'block',
                    position: style.position || 'static',
                    flexDirection: style.flexDirection || 'row',
                    justifyContent: style.justifyContent || 'flex-start',
                    alignItems: style.alignItems || 'stretch',
                    gridTemplateColumns: style.gridTemplateColumns || 'none',
                    borderRadius: style.borderRadius || '0px',
                    boxShadow: style.boxShadow || 'none',
                    opacity: style.opacity || '1',
                    overflow: style.overflow || 'visible',
                    borderTopWidth: style.borderTopWidth || '0px',
                    borderBottomWidth: style.borderBottomWidth || '0px',
                    borderLeftWidth: style.borderLeftWidth || '0px',
                    borderRightWidth: style.borderRightWidth || '0px',
                  },
                  textContent,
                  childCount,
                  depth,
                });
              } catch (elError) {
                continue;
              }
            }
          }
        } catch (e) {
          console.log('遍历元素失败:', e.message);
        }

        return result;
      });
      
      console.log('页面评估脚本执行完成');

    } catch (evalError) {
      evaluateError = evalError;
      console.error('页面评估脚本执行出错:', evalError.message);
      console.error('错误堆栈:', evalError.stack);
    }

    if (!data || !data.elements) {
      console.log('页面评估返回无效数据，使用默认值');
      if (evaluateError) {
        throw new Error(`页面分析失败: ${evaluateError.message}。目标网站可能有反爬虫机制或页面结构特殊。`);
      }
      data = getDefaultResult(url);
    }

    console.log(`抓取完成: ${data.elements.length} 个元素, ${Object.keys(data.cssVars).length} 个 CSS 变量`);
    return data;

  } catch (error) {
    console.error('抓取过程出错:', error.message);
    console.error('错误类型:', error.constructor.name);
    
    if (error.message.includes('Could not find Chromium') || error.message.includes('Failed to launch')) {
      throw new Error('Puppeteer 浏览器启动失败。首次运行需要下载 Chromium，这可能需要一些时间。请确保网络连接正常，或检查 Puppeteer 配置。');
    }
    if (error.message.includes('Navigation timeout')) {
      throw new Error(`页面加载超时。URL: ${url}。可能是网络问题或页面加载缓慢，建议增加等待时间。`);
    }
    if (error.message.includes('Execution context') || error.message.includes('Protocol error')) {
      throw new Error(`页面执行上下文错误。URL: ${url}。目标网站可能有反爬虫机制，尝试使用 --no-headless 模式或检查页面是否需要登录。`);
    }
    
    throw error;
  } finally {
    if (page) {
      try {
        console.log('关闭页面...');
        await page.close();
      } catch (e) {
        console.error('关闭页面时出错:', e.message);
      }
    }
    if (browser) {
      console.log('关闭浏览器...');
      try {
        await browser.close();
      } catch (e) {
        console.error('关闭浏览器时出错:', e.message);
      }
    }
  }
}

module.exports = { crawl };
