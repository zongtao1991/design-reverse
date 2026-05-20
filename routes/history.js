const express = require('express');
const { getHistory, getResult, deleteResult, clearHistory } = require('../src/store');

const router = express.Router();

router.get('/', (req, res) => {
  const history = getHistory();
  const summary = history.map(h => ({
    id: h.id,
    url: h.url,
    title: h.title,
    elementCount: h.elementCount,
    cssVarsCount: h.cssVarsCount,
    createdAt: h.createdAt
  }));
  res.json(summary);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const result = getResult(id);

  if (!result) {
    return res.status(404).json({ error: '记录不存在' });
  }

  res.json(result);
});

router.get('/:id/markdown', (req, res) => {
  const { id } = req.params;
  const result = getResult(id);

  if (!result) {
    return res.status(404).json({ error: '记录不存在' });
  }

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="DESIGN-${result.id}.md"`);
  res.send(result.markdown);
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const success = deleteResult(id);

  if (!success) {
    return res.status(404).json({ error: '记录不存在' });
  }

  res.json({ success: true });
});

router.delete('/', (req, res) => {
  clearHistory();
  res.json({ success: true });
});

module.exports = router;