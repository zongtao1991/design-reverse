// ─── 颜色工具 ───

function parseColor(str) {
  if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return null;
  const m = str.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/);
  if (!m) return null;
  const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
  if (a < 0.05) return null;
  return { r: +m[1], g: +m[2], b: +m[3], a };
}

function rgbToHex(c) {
  return '#' + [c.r, c.g, c.b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(c) {
  const r = c.r / 255, g = c.g / 255, b = c.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToLab(c) {
  let r = c.r / 255, g = c.g / 255, b = c.b / 255;
  r = r > 0.04045 ? ((r + 0.055) / 1.055) ** 2.4 : r / 12.92;
  g = g > 0.04045 ? ((g + 0.055) / 1.055) ** 2.4 : g / 12.92;
  b = b > 0.04045 ? ((b + 0.055) / 1.055) ** 2.4 : b / 12.92;
  const f = t => t > 0.008856 ? t ** (1 / 3) : 7.787 * t + 16 / 116;
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f((r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

function deltaE(c1, c2) {
  const a = rgbToLab(c1), b = rgbToLab(c2);
  return Math.sqrt((a.L - b.L) ** 2 + (a.a - b.a) ** 2 + (a.b - b.b) ** 2);
}

function luminance(c) {
  const [rs, gs, bs] = [c.r, c.g, c.b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(c1, c2) {
  const l1 = luminance(c1), l2 = luminance(c2);
  return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}

// ─── 颜色聚类 ───

function clusterColors(entries, threshold = 8) {
  const clusters = [];
  for (const { color, count, roles } of entries) {
    const match = clusters.find(c => deltaE(c.color, color) < threshold);
    if (match) {
      match.count += count;
      for (const r of roles) match.roles.add(r);
    } else {
      clusters.push({ color, count, roles: new Set(roles), hex: rgbToHex(color) });
    }
  }
  return clusters
    .map(c => ({ ...c, roles: [...c.roles], hsl: rgbToHsl(c.color) }))
    .sort((a, b) => b.count - a.count);
}

// ─── 分析入口 ───

function analyze(raw) {
  const colors = analyzeColors(raw.elements);
  const typography = analyzeTypography(raw.elements);
  const spacing = analyzeSpacing(raw.elements);
  const components = analyzeComponents(raw.elements);
  const layout = analyzeLayout(raw.elements);
  const decorations = analyzeDecorations(raw.elements);
  const cssVars = analyzeCssVars(raw.cssVars);

  return {
    meta: { title: raw.title, url: raw.url, docWidth: raw.docWidth, docHeight: raw.docHeight, elementCount: raw.elements.length, meta: raw.meta },
    colors,
    typography,
    spacing,
    components,
    layout,
    decorations,
    cssVars,
  };
}

// ─── 配色分析 ───

function analyzeColors(elements) {
  const colorMap = new Map(); // hex → { color, count, roles }

  for (const el of elements) {
    const s = el.styles;
    const pairs = [
      [s.color, 'text'],
      [s.backgroundColor, 'background'],
      [s.borderTopColor, 'border'],
      [s.borderBottomColor, 'border'],
      [s.borderLeftColor, 'border'],
      [s.borderRightColor, 'border'],
    ];

    for (const [raw, role] of pairs) {
      const c = parseColor(raw);
      if (!c) continue;
      const hex = rgbToHex(c);
      if (!colorMap.has(hex)) colorMap.set(hex, { color: c, count: 0, roles: [] });
      const entry = colorMap.get(hex);
      entry.count++;
      if (!entry.roles.includes(role)) entry.roles.push(role);
    }
  }

  const clustered = clusterColors([...colorMap.values()]);

  // 推断语义角色
  const palette = clustered.slice(0, 30).map(c => {
    const semantic = inferColorSemantic(c);
    return { ...c, semantic };
  });

  // 对比度矩阵（前5色）
  const top5 = palette.slice(0, 5);
  const contrastMatrix = [];
  for (let i = 0; i < top5.length; i++) {
    for (let j = i + 1; j < top5.length; j++) {
      const ratio = contrastRatio(top5[i].color, top5[j].color);
      contrastMatrix.push({
        pair: [top5[i].hex, top5[j].hex],
        ratio: parseFloat(ratio),
        wcagAA: parseFloat(ratio) >= 4.5,
        wcagAAA: parseFloat(ratio) >= 7,
      });
    }
  }

  return { palette, contrastMatrix };
}

function inferColorSemantic(c) {
  const { h, s, l } = c.hsl;
  const roles = c.roles;
  const tags = [];

  if (l >= 95) tags.push('background-light');
  else if (l <= 10) tags.push('text-primary');
  else if (l <= 25 && s <= 15) tags.push('text-dark');
  else if (l >= 85 && s <= 10) tags.push('background-subtle');

  if (roles.includes('text') && l <= 40) tags.push('text');
  if (roles.includes('background') && l >= 70) tags.push('surface');
  if (roles.includes('border') && s <= 20) tags.push('border');

  // 色相推断
  if (s >= 40) {
    if (h >= 200 && h <= 260) tags.push('primary-candidate');
    if ((h >= 0 && h <= 15) || h >= 345) tags.push('danger-candidate');
    if (h >= 100 && h <= 150) tags.push('success-candidate');
    if (h >= 35 && h <= 55) tags.push('warning-candidate');
  }

  if (roles.includes('background') && s >= 50 && c.count >= 3) tags.push('accent-candidate');

  return tags.length > 0 ? tags : ['decorative'];
}

// ─── 字体分析 ───

function analyzeTypography(elements) {
  const fontMap = new Map();   // family → count
  const sizeMap = new Map();   // px → { count, tags, weights, lineHeights }
  const weightMap = new Map(); // weight → count

  for (const el of elements) {
    const s = el.styles;
    if (!el.textContent && !el.semantic.isHeading) continue;

    // 字体族
    const family = normalizeFontFamily(s.fontFamily);
    fontMap.set(family, (fontMap.get(family) || 0) + 1);

    // 字号
    const size = parseFloat(s.fontSize);
    if (!isNaN(size) && size > 0) {
      if (!sizeMap.has(size)) sizeMap.set(size, { count: 0, tags: new Set(), weights: new Set(), lineHeights: new Set() });
      const entry = sizeMap.get(size);
      entry.count++;
      entry.tags.add(el.tag);
      entry.weights.add(s.fontWeight);
      const lh = parseFloat(s.lineHeight);
      if (!isNaN(lh)) entry.lineHeights.add(Math.round(lh * 100) / 100);
    }

    // 字重
    const w = s.fontWeight;
    weightMap.set(w, (weightMap.get(w) || 0) + 1);
  }

  // 字体栈排序
  const families = [...fontMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([family, count]) => ({ family, count }));

  // 字号层级
  const sizes = [...sizeMap.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([size, data]) => ({
      size,
      count: data.count,
      tags: [...data.tags],
      weights: [...data.weights],
      lineHeights: [...data.lineHeights],
      role: inferTypeRole(size, data.tags),
    }));

  // Type scale 推断
  const scale = inferTypeScale(sizes.map(s => s.size));

  // 字重分布
  const weights = [...weightMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([weight, count]) => ({ weight, count }));

  return { families, sizes, scale, weights };
}

function normalizeFontFamily(raw) {
  return raw.split(',')[0].trim().replace(/['"]/g, '');
}

function inferTypeRole(size, tags) {
  const tagSet = new Set(tags);
  if (tagSet.has('h1')) return 'heading-1';
  if (tagSet.has('h2')) return 'heading-2';
  if (tagSet.has('h3')) return 'heading-3';
  if (tagSet.has('h4')) return 'heading-4';
  if (tagSet.has('h5') || tagSet.has('h6')) return 'heading-minor';
  if (size >= 32) return 'display';
  if (size >= 24) return 'heading';
  if (size >= 18) return 'subheading';
  if (size >= 14 && size <= 17) return 'body';
  if (size >= 12 && size < 14) return 'small';
  if (size < 12) return 'caption';
  return 'body';
}

function inferTypeScale(sizes) {
  if (sizes.length < 3) return { ratio: null, base: null, name: 'insufficient-data' };
  const sorted = [...new Set(sizes)].sort((a, b) => a - b);
  const ratios = [];
  for (let i = 1; i < sorted.length; i++) {
    ratios.push(sorted[i] / sorted[i - 1]);
  }
  const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  const medianRatio = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)];

  const knownScales = [
    { name: 'minor-second', ratio: 1.067 },
    { name: 'major-second', ratio: 1.125 },
    { name: 'minor-third', ratio: 1.2 },
    { name: 'major-third', ratio: 1.25 },
    { name: 'perfect-fourth', ratio: 1.333 },
    { name: 'augmented-fourth', ratio: 1.414 },
    { name: 'perfect-fifth', ratio: 1.5 },
    { name: 'golden-ratio', ratio: 1.618 },
  ];

  const closest = knownScales.reduce((best, s) =>
    Math.abs(s.ratio - medianRatio) < Math.abs(best.ratio - medianRatio) ? s : best
  );

  const base = sorted.find(s => s >= 14 && s <= 18) || sorted[0];

  return {
    ratio: Math.round(medianRatio * 1000) / 1000,
    base,
    closestNamed: closest.name,
    closestRatio: closest.ratio,
    deviation: Math.round(Math.abs(medianRatio - closest.ratio) * 1000) / 1000,
  };
}

// ─── 间距分析 ───

function analyzeSpacing(elements) {
  const values = [];

  for (const el of elements) {
    const s = el.styles;
    const spacingProps = [
      s.marginTop, s.marginRight, s.marginBottom, s.marginLeft,
      s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft,
      s.gap, s.rowGap, s.columnGap,
    ];
    for (const raw of spacingProps) {
      const v = parseFloat(raw);
      if (!isNaN(v) && v > 0 && v < 500) values.push(v);
    }
  }

  // 频率统计
  const freq = new Map();
  for (const v of values) {
    const rounded = Math.round(v);
    freq.set(rounded, (freq.get(rounded) || 0) + 1);
  }

  const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1]);

  // 推断 base unit
  const baseUnit = inferBaseUnit(sorted.map(([v]) => v));

  // 构建 spacing scale
  const scale = buildSpacingScale(sorted, baseUnit);

  return { baseUnit, scale, rawDistribution: sorted.slice(0, 20) };
}

function inferBaseUnit(values) {
  // 检测最常见的 GCD
  const candidates = [4, 8, 6, 5, 10, 12];
  let best = { unit: 8, score: 0 };

  for (const unit of candidates) {
    let score = 0;
    for (const v of values) {
      if (v % unit === 0) score++;
      else if (Math.abs(v % unit) <= 1) score += 0.5;
    }
    if (score > best.score) best = { unit, score };
  }

  return best.unit;
}

function buildSpacingScale(sorted, base) {
  const scale = new Map();
  for (const [value, count] of sorted) {
    if (count < 2) continue;
    const multiple = Math.round(value / base);
    if (multiple >= 1 && multiple <= 20) {
      const key = `${multiple}x`;
      if (!scale.has(key)) {
        scale.set(key, { value, multiple, count, token: `space-${multiple}` });
      }
    }
  }
  return [...scale.values()].sort((a, b) => a.multiple - b.multiple);
}

// ─── 组件分析 ───

function analyzeComponents(elements) {
  const patterns = {
    buttons: [],
    inputs: [],
    cards: [],
    navItems: [],
    lists: [],
    images: [],
  };

  for (const el of elements) {
    if (isButton(el)) patterns.buttons.push(extractComponentStyle(el, 'button'));
    if (isInput(el)) patterns.inputs.push(extractComponentStyle(el, 'input'));
    if (isCard(el)) patterns.cards.push(extractComponentStyle(el, 'card'));
    if (el.semantic.isNav) patterns.navItems.push(extractComponentStyle(el, 'nav'));
    if (el.semantic.isMedia && el.tag === 'img') patterns.images.push(extractComponentStyle(el, 'image'));
  }

  // 对每种组件聚合共性
  const result = {};
  for (const [type, items] of Object.entries(patterns)) {
    if (items.length === 0) continue;
    result[type] = {
      count: items.length,
      commonStyles: extractCommonStyles(items),
      variants: findVariants(items),
    };
  }

  return result;
}

function isButton(el) {
  if (el.tag === 'button') return true;
  if (el.tag === 'a' && el.semantic.isInteractive) {
    const s = el.styles;
    if (s.display === 'inline-block' || s.display === 'flex' || s.display === 'inline-flex') {
      const bg = parseColor(s.backgroundColor);
      if (bg && bg.a > 0.1) return true;
      const br = parseFloat(s.borderRadius);
      if (br > 0) return true;
    }
  }
  if (el.classes.some(c => /btn|button/i.test(c))) return true;
  return false;
}

function isInput(el) {
  return ['input', 'textarea', 'select'].includes(el.tag);
}

function isCard(el) {
  if (el.tag === 'div' || el.tag === 'article' || el.tag === 'section') {
    const s = el.styles;
    const hasShadow = s.boxShadow && s.boxShadow !== 'none';
    const hasBorder = parseFloat(s.borderTopWidth) > 0;
    const hasRadius = parseFloat(s.borderRadius) > 0;
    const hasBg = parseColor(s.backgroundColor);
    if ((hasShadow || hasBorder) && (hasRadius || hasBg) && el.childCount >= 2) return true;
  }
  if (el.classes.some(c => /card/i.test(c))) return true;
  return false;
}

function extractComponentStyle(el, type) {
  const s = el.styles;
  return {
    type,
    tag: el.tag,
    classes: el.classes,
    backgroundColor: s.backgroundColor,
    color: s.color,
    borderRadius: s.borderRadius,
    padding: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
    fontSize: s.fontSize,
    fontWeight: s.fontWeight,
    boxShadow: s.boxShadow,
    borderWidth: s.borderTopWidth,
    borderColor: s.borderTopColor,
    width: el.rect.w,
    height: el.rect.h,
  };
}

function extractCommonStyles(items) {
  if (items.length === 0) return {};
  const common = {};
  const keys = ['borderRadius', 'fontSize', 'fontWeight'];
  for (const key of keys) {
    const vals = items.map(i => i[key]).filter(Boolean);
    const freq = {};
    for (const v of vals) freq[v] = (freq[v] || 0) + 1;
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= items.length * 0.4) common[key] = top[0];
  }
  return common;
}

function findVariants(items) {
  const bgGroups = new Map();
  for (const item of items) {
    const bg = item.backgroundColor || 'none';
    if (!bgGroups.has(bg)) bgGroups.set(bg, []);
    bgGroups.get(bg).push(item);
  }
  return [...bgGroups.entries()]
    .filter(([, v]) => v.length >= 1)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)
    .map(([bg, items]) => ({
      backgroundColor: bg,
      color: items[0].color,
      count: items.length,
      borderRadius: items[0].borderRadius,
    }));
}

// ─── 布局分析 ───

function analyzeLayout(elements) {
  let flexCount = 0, gridCount = 0, absoluteCount = 0, fixedCount = 0;
  const maxWidths = new Set();
  const gridPatterns = [];

  for (const el of elements) {
    const s = el.styles;
    if (s.display === 'flex' || s.display === 'inline-flex') flexCount++;
    if (s.display === 'grid' || s.display === 'inline-grid') {
      gridCount++;
      if (s.gridTemplateColumns && s.gridTemplateColumns !== 'none') {
        gridPatterns.push(s.gridTemplateColumns);
      }
    }
    if (s.position === 'absolute') absoluteCount++;
    if (s.position === 'fixed') fixedCount++;

    // 检测容器最大宽度
    if (el.semantic.isSection || el.tag === 'div') {
      if (el.rect.w >= 900 && el.rect.w <= 1400 && el.depth <= 5) {
        maxWidths.add(el.rect.w);
      }
    }
  }

  // 推断容器宽度
  const containerWidths = [...maxWidths].sort((a, b) => a - b);

  return {
    flexCount,
    gridCount,
    absoluteCount,
    fixedCount,
    gridPatterns: [...new Set(gridPatterns)].slice(0, 10),
    containerWidths: containerWidths.slice(0, 5),
    dominantLayout: flexCount > gridCount ? 'flexbox' : gridCount > 0 ? 'grid' : 'flow',
  };
}

// ─── 装饰分析 ───

function analyzeDecorations(elements) {
  const radiusMap = new Map();
  const shadowMap = new Map();

  for (const el of elements) {
    const s = el.styles;
    const r = s.borderRadius;
    if (r && r !== '0px') {
      radiusMap.set(r, (radiusMap.get(r) || 0) + 1);
    }
    const sh = s.boxShadow;
    if (sh && sh !== 'none') {
      shadowMap.set(sh, (shadowMap.get(sh) || 0) + 1);
    }
  }

  return {
    borderRadii: [...radiusMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({ value, count })),
    shadows: [...shadowMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({ value, count })),
  };
}

// ─── CSS 变量分析 ───

function analyzeCssVars(vars) {
  const categorized = { colors: {}, spacing: {}, typography: {}, other: {} };

  for (const [name, value] of Object.entries(vars)) {
    if (/color|bg|border|shadow|fill|stroke/i.test(name) || /^#|^rgb|^hsl/.test(value)) {
      categorized.colors[name] = value;
    } else if (/space|gap|margin|padding|size|width|height|radius/i.test(name) || /^\d+(\.\d+)?(px|rem|em)$/.test(value)) {
      categorized.spacing[name] = value;
    } else if (/font|text|letter|line|type/i.test(name)) {
      categorized.typography[name] = value;
    } else {
      categorized.other[name] = value;
    }
  }

  return categorized;
}

module.exports = { analyze };
