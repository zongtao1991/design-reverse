function generate(system, url) {
  const lines = [];
  const ln = (...args) => lines.push(...args);

  ln('# DESIGN.md', '');
  ln(`> Auto-extracted design system from [${system.meta.title || url}](${url})`);
  ln(`> Generated: ${new Date().toISOString()} | Elements analyzed: ${system.meta.elementCount}`);
  ln('');

  // ─── 色彩系统 ───
  ln('## Color System', '');
  ln('### Palette', '');
  ln('| Token | Hex | HSL | Role | Usage | Semantic |');
  ln('|-------|-----|-----|------|-------|----------|');
  system.colors.palette.slice(0, 20).forEach((c, i) => {
    ln(`| color-${i + 1} | \`${c.hex}\` | ${c.hsl.h}/${c.hsl.s}%/${c.hsl.l}% | ${c.roles.join(', ')} | ${c.count}× | ${c.semantic.join(', ')} |`);
  });
  ln('');

  if (system.colors.contrastMatrix.length > 0) {
    ln('### Contrast Matrix (Top 5)', '');
    ln('| Pair | Ratio | WCAG AA | WCAG AAA |');
    ln('|------|-------|---------|----------|');
    for (const c of system.colors.contrastMatrix) {
      ln(`| ${c.pair[0]} ↔ ${c.pair[1]} | ${c.ratio}:1 | ${c.wcagAA ? '✅' : '❌'} | ${c.wcagAAA ? '✅' : '❌'} |`);
    }
    ln('');
  }

  // ─── 字体系统 ───
  ln('## Typography', '');

  ln('### Font Stacks', '');
  system.typography.families.slice(0, 8).forEach(f => {
    ln(`- \`${f.family}\` — ${f.count} elements`);
  });
  ln('');

  ln('### Type Scale', '');
  if (system.typography.scale.ratio) {
    ln(`- Base: \`${system.typography.scale.base}px\``);
    ln(`- Ratio: \`${system.typography.scale.ratio}\` (≈ ${system.typography.scale.closestNamed}, deviation: ${system.typography.scale.deviation})`);
  }
  ln('');

  ln('### Size Hierarchy', '');
  ln('| Size (px) | Role | Weights | Line Heights | Usage |');
  ln('|-----------|------|---------|--------------|-------|');
  system.typography.sizes.slice(0, 15).forEach(s => {
    ln(`| ${s.size} | ${s.role} | ${s.weights.join(', ')} | ${s.lineHeights.slice(0, 3).join(', ')} | ${s.count}× |`);
  });
  ln('');

  ln('### Weight Distribution', '');
  system.typography.weights.forEach(w => {
    ln(`- \`${w.weight}\` — ${w.count}×`);
  });
  ln('');

  // ─── 间距系统 ───
  ln('## Spacing System', '');
  ln(`Base unit: \`${system.spacing.baseUnit}px\``, '');

  if (system.spacing.scale.length > 0) {
    ln('### Scale', '');
    ln('| Token | Value | Multiple | Usage |');
    ln('|-------|-------|----------|-------|');
    system.spacing.scale.forEach(s => {
      ln(`| ${s.token} | ${s.value}px | ${s.multiple}× base | ${s.count}× |`);
    });
    ln('');
  }

  ln('### Raw Distribution (Top 20)', '');
  ln('```');
  system.spacing.rawDistribution.forEach(([v, c]) => {
    ln(`${String(v).padStart(4)}px  ${'█'.repeat(Math.min(c, 50))} (${c})`);
  });
  ln('```', '');

  // ─── 组件模式 ───
  if (Object.keys(system.components).length > 0) {
    ln('## Component Patterns', '');
    for (const [type, data] of Object.entries(system.components)) {
      ln(`### ${type} (${data.count})`, '');
      if (Object.keys(data.commonStyles).length > 0) {
        ln('Common styles:');
        for (const [k, v] of Object.entries(data.commonStyles)) {
          ln(`- ${k}: \`${v}\``);
        }
        ln('');
      }
      if (data.variants.length > 0) {
        ln('Variants:');
        ln('| Background | Text Color | Border Radius | Count |');
        ln('|------------|------------|---------------|-------|');
        data.variants.forEach(v => {
          ln(`| ${v.backgroundColor} | ${v.color} | ${v.borderRadius} | ${v.count}× |`);
        });
        ln('');
      }
    }
  }

  // ─── 布局 ───
  ln('## Layout', '');
  ln(`- Dominant: **${system.layout.dominantLayout}**`);
  ln(`- Flex containers: ${system.layout.flexCount}`);
  ln(`- Grid containers: ${system.layout.gridCount}`);
  ln(`- Fixed elements: ${system.layout.fixedCount}`);
  ln(`- Absolute elements: ${system.layout.absoluteCount}`);
  if (system.layout.containerWidths.length > 0) {
    ln(`- Container widths: ${system.layout.containerWidths.map(w => w + 'px').join(', ')}`);
  }
  if (system.layout.gridPatterns.length > 0) {
    ln('', 'Grid patterns:');
    system.layout.gridPatterns.forEach(p => ln(`- \`${p}\``));
  }
  ln('');

  // ─── 装饰 ───
  ln('## Decorations', '');
  if (system.decorations.borderRadii.length > 0) {
    ln('### Border Radii', '');
    system.decorations.borderRadii.forEach(r => {
      ln(`- \`${r.value}\` — ${r.count}×`);
    });
    ln('');
  }
  if (system.decorations.shadows.length > 0) {
    ln('### Box Shadows', '');
    system.decorations.shadows.forEach(s => {
      ln(`- \`${s.value}\` — ${s.count}×`);
    });
    ln('');
  }

  // ─── CSS 变量 ───
  const vars = system.cssVars;
  const hasVars = Object.values(vars).some(v => Object.keys(v).length > 0);
  if (hasVars) {
    ln('## CSS Custom Properties', '');
    for (const [category, entries] of Object.entries(vars)) {
      if (Object.keys(entries).length === 0) continue;
      ln(`### ${category}`, '');
      ln('```css');
      for (const [name, value] of Object.entries(entries)) {
        ln(`${name}: ${value};`);
      }
      ln('```', '');
    }
  }

  // ─── AI 消费指南 ───
  ln('---', '');
  ln('## AI Consumption Guide', '');
  ln('This file is structured for direct consumption by AI coding assistants.', '');
  ln('### Quick Reference', '');

  // 主色提取
  const primary = system.colors.palette.find(c => c.semantic.includes('primary-candidate'));
  const textColor = system.colors.palette.find(c => c.semantic.includes('text') || c.semantic.includes('text-primary'));
  const bgColor = system.colors.palette.find(c => c.semantic.includes('background-light') || c.semantic.includes('surface'));

  ln('```yaml');
  ln('colors:');
  if (primary) ln(`  primary: "${primary.hex}"`);
  if (textColor) ln(`  text: "${textColor.hex}"`);
  if (bgColor) ln(`  background: "${bgColor.hex}"`);
  system.colors.palette.slice(0, 6).forEach((c, i) => {
    ln(`  palette-${i + 1}: "${c.hex}"  # ${c.semantic[0]}, ${c.count}×`);
  });
  ln('');
  ln('typography:');
  if (system.typography.families[0]) ln(`  primary-font: "${system.typography.families[0].family}"`);
  if (system.typography.families[1]) ln(`  secondary-font: "${system.typography.families[1].family}"`);
  if (system.typography.scale.base) ln(`  base-size: ${system.typography.scale.base}px`);
  if (system.typography.scale.ratio) ln(`  scale-ratio: ${system.typography.scale.ratio}`);
  ln('');
  ln('spacing:');
  ln(`  base: ${system.spacing.baseUnit}px`);
  system.spacing.scale.slice(0, 8).forEach(s => {
    ln(`  ${s.token}: ${s.value}px`);
  });
  ln('');
  ln('layout:');
  ln(`  type: ${system.layout.dominantLayout}`);
  if (system.layout.containerWidths[0]) ln(`  max-width: ${system.layout.containerWidths[0]}px`);
  ln('```');
  ln('');

  return lines.join('\n');
}

module.exports = { generate };
