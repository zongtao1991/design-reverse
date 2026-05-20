const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadHistory() {
  if (!fs.existsSync(HISTORY_FILE)) {
    return [];
  }
  try {
    const content = fs.readFileSync(HISTORY_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (e) {
    return [];
  }
}

function saveHistory(history) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
}

function addResult(result) {
  const history = loadHistory();
  const existing = history.findIndex(h => h.url === result.url);
  let finalResult;
  
  if (existing >= 0) {
    const oldId = history[existing].id;
    const oldCreatedAt = history[existing].createdAt;
    finalResult = { ...result, id: oldId, createdAt: oldCreatedAt };
    history[existing] = finalResult;
  } else {
    finalResult = result;
    history.unshift(result);
  }
  
  if (history.length > 50) {
    history.splice(50);
  }
  saveHistory(history);
  return finalResult;
}

function getHistory() {
  return loadHistory();
}

function getResult(id) {
  const history = loadHistory();
  return history.find(h => h.id === id) || null;
}

function deleteResult(id) {
  const history = loadHistory();
  const index = history.findIndex(h => h.id === id);
  if (index >= 0) {
    history.splice(index, 1);
    saveHistory(history);
    return true;
  }
  return false;
}

function clearHistory() {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2), 'utf-8');
}

module.exports = {
  addResult,
  getHistory,
  getResult,
  deleteResult,
  clearHistory
};