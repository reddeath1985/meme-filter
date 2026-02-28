// 互联网烂梗过滤器 - 弹出界面脚本

document.addEventListener('DOMContentLoaded', async () => {
  const CONFIG_KEY = 'meme-filter-config';
  
  // DOM元素
  const enableToggle = document.getElementById('enableToggle');
  const blockedCount = document.getElementById('blockedCount');
  const memeCount = document.getElementById('memeCount');
  const remoteCount = document.getElementById('remoteCount');
  const useRemote = document.getElementById('useRemote');
  const apiConfig = document.getElementById('apiConfig');
  const apiUrl = document.getElementById('apiUrl');
  const testConnection = document.getElementById('testConnection');
  const connectionStatus = document.getElementById('connectionStatus');
  const remoteInfo = document.getElementById('remoteInfo');
  const lastUpdate = document.getElementById('lastUpdate');
  const filterModeRadios = document.querySelectorAll('input[name="filterMode"]');
  const newMemeInput = document.getElementById('newMeme');
  const addMemeBtn = document.getElementById('addMeme');
  const replaceTextInput = document.getElementById('replaceText');
  const exportMemesBtn = document.getElementById('exportMemes');
  const importMemesBtn = document.getElementById('importMemes');
  const importFileInput = document.getElementById('importFile');
  const memeList = document.getElementById('memeList');
  const emptyMessage = document.getElementById('emptyMessage');
  const toggleMemeList = document.getElementById('toggleMemeList');
  const memeListContainer = document.getElementById('memeListContainer');
  const resetStatsBtn = document.getElementById('resetStats');
  const refreshPageBtn = document.getElementById('refreshPage');
  const toast = document.getElementById('toast');

  // 状态
  let config = { apiUrl: 'http://1.202.82.212:54331', useRemoteMemes: false };
  let localMemes = [];
  let isEnabled = true;
  let filterMode = 'blur';
  let stats = { blocked: 0 };
  let remoteMemeCount = 0;
  let remoteWhitelist = [];

  // 初始化
  async function init() {
    await loadSettings();
    
    // 初始化UI状态
    useRemote.checked = config.useRemoteMemes;
    apiConfig.style.display = config.useRemoteMemes ? 'flex' : 'none';
    remoteInfo.style.display = config.useRemoteMemes ? 'inline' : 'none';
    apiUrl.value = config.apiUrl || 'http://1.202.82.212:54331';
    
    filterModeRadios.forEach(radio => {
      radio.checked = radio.value === filterMode;
    });
    
    blockedCount.textContent = stats.blocked;
    memeCount.textContent = config.useRemoteMemes ? `${remoteMemeCount} (${localMemes.length})` : localMemes.length;
    
    // 渲染本地词库
    renderMemeList();
    
    // 如果启用远程，自动连接
    if (config.useRemoteMemes) {
      await testAndLoadRemote();
    }
  }

  // 加载设置
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([CONFIG_KEY, 'localMemes', 'enabled', 'filterMode', 'stats'], (result) => {
        if (result[CONFIG_KEY]) {
          config = { ...config, ...result[CONFIG_KEY] };
        }
        localMemes = result.localMemes || [];
        isEnabled = result.enabled !== false;
        filterMode = result.filterMode || 'blur';
        stats = result.stats || { blocked: 0 };
        resolve();
      });
    });
  }

  // 保存设置
  function saveSettings() {
    chrome.storage.local.set({
      [CONFIG_KEY]: config,
      localMemes,
      enabled: isEnabled,
      filterMode,
      stats
    });
  }

  // 更新UI
  function updateUI() {
    enableToggle.checked = isEnabled;
    document.body.classList.toggle('disabled', !isEnabled);
    
    useRemote.checked = config.useRemoteMemes;
    apiConfig.style.display = config.useRemoteMemes ? 'flex' : 'none';
    remoteInfo.style.display = config.useRemoteMemes ? 'inline' : 'none';
    apiUrl.value = config.apiUrl || 'http://1.202.82.212:54331';
    
    filterModeRadios.forEach(radio => {
      radio.checked = radio.value === filterMode;
    });
    
    blockedCount.textContent = stats.blocked;
    memeCount.textContent = config.useRemoteMemes ? `${remoteMemeCount} (${localMemes.length})` : localMemes.length;
  }

  // 测试并加载远程数据
  async function testAndLoadRemote() {
    const url = config.apiUrl || 'http://1.202.82.212:54331';
    connectionStatus.textContent = '连接中...';
    connectionStatus.className = 'badge';
    
    try {
      const response = await fetch(`${url}/api/extension/memes`);
      if (response.ok) {
        const data = await response.json();
        remoteMemeCount = data.memes?.length || 0;
        connectionStatus.textContent = '已连接';
        connectionStatus.className = 'badge success';
        
        // 更新时间（防止无效日期）
        if (data.updated && data.updated !== '') {
          const date = new Date(data.updated);
          if (!isNaN(date.getTime())) {
            lastUpdate.textContent = `· ${date.toLocaleString()}`;
          } else {
            lastUpdate.textContent = `· ${new Date().toLocaleString()}`;
          }
        } else {
          lastUpdate.textContent = `· ${new Date().toLocaleString()}`;
        }
        
        // 获取白名单
        try {
          const wlResponse = await fetch(`${url}/api/extension/whitelist`);
          if (wlResponse.ok) {
            const wlData = await wlResponse.json();
            remoteWhitelist = wlData.whitelist || [];
          }
        } catch (e) {
          console.warn('获取白名单失败:', e);
        }
        
        memeCount.textContent = `${remoteMemeCount} (${localMemes.length})`;
        if (remoteCount) {
          remoteCount.textContent = remoteMemeCount;
        }
        showToast(`成功加载 ${remoteMemeCount} 条词库`);
      } else {
        connectionStatus.textContent = '连接失败';
        connectionStatus.className = 'badge error';
        showToast('连接失败，请检查地址', true);
      }
    } catch (error) {
      connectionStatus.textContent = '连接失败';
      connectionStatus.className = 'badge error';
      showToast('连接失败: ' + error.message, true);
    }
  }

  // 渲染本地词库列表
  function renderMemeList() {
    if (localMemes.length === 0) {
      memeList.style.display = 'none';
      emptyMessage.style.display = 'block';
    } else {
      memeList.style.display = 'flex';
      emptyMessage.style.display = 'none';
      memeList.innerHTML = localMemes.map((item, index) => {
        const word = typeof item === 'string' ? item : item.word;
        const replaceText = typeof item === 'object' && item.replace ? item.replace : '';
        const replaceLabel = replaceText ? ` → "${replaceText}"` : '';
        return `
          <span class="meme-tag meme-tag-with-replace" data-index="${index}">
            <span class="meme-word">${escapeHtml(word)}</span>
            ${replaceLabel ? `<span class="meme-replace">${escapeHtml(replaceLabel)}</span>` : ''}
            <span class="remove" data-index="${index}">×</span>
          </span>
        `;
      }).join('');

      memeList.querySelectorAll('.remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const index = parseInt(e.target.dataset.index);
          removeMeme(index);
        });
      });

      // 点击标签编辑替换词
      if (filterMode === 'replace') {
        memeList.querySelectorAll('.meme-tag-with-replace').forEach(tag => {
          tag.style.cursor = 'pointer';
          tag.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove')) return;
            const index = parseInt(tag.dataset.index);
            editReplaceText(index);
          });
        });
      }
    }
    memeCount.textContent = config.useRemoteMemes ? `${remoteMemeCount} (${localMemes.length})` : localMemes.length;
  }

  // 编辑替换词
  function editReplaceText(index) {
    const item = localMemes[index];
    const word = typeof item === 'string' ? item : item.word;
    const currentReplace = typeof item === 'object' && item.replace ? item.replace : '';
    
    const newReplace = prompt(`设置 "${word}" 的替换词:`, currentReplace);
    if (newReplace !== null) {
      localMemes[index] = { word, replace: newReplace.trim() };
      saveSettings();
      renderMemeList();
      showToast('替换词已更新');
      notifyContentScript();
    }
  }

  // 添加词汇
  function addMeme() {
    const word = newMemeInput.value.trim();
    if (!word) {
      showToast('请输入要过滤的词');
      return;
    }

    const exists = localMemes.some(item => {
      const existingWord = typeof item === 'string' ? item : item.word;
      return existingWord === word;
    });

    if (exists) {
      showToast('该词汇已存在');
      return;
    }

    if (word.length > 50) {
      showToast('词汇长度不能超过50个字符');
      return;
    }

    // 始终获取替换词
    const replaceText = replaceTextInput.value.trim();

    // 添加到词库
    if (replaceText) {
      localMemes.push({ word, replace: replaceText });
    } else {
      localMemes.push({ word });
    }

    newMemeInput.value = '';
    replaceTextInput.value = '';
    saveSettings();
    renderMemeList();
    showToast('添加成功');
    notifyContentScript();
  }

  // 删除词汇
  function removeMeme(index) {
    localMemes.splice(index, 1);
    saveSettings();
    renderMemeList();
    showToast('删除成功');
    notifyContentScript();
  }

  // 导出词库
  function exportMemes() {
    const exportData = {
      version: '1.3.0',
      exportDate: new Date().toISOString(),
      memes: localMemes,
      filterMode: filterMode
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const filename = `meme-filter-${new Date().toISOString().slice(0, 10)}.json`;

    chrome.downloads.download({ url, filename }, () => {
      URL.revokeObjectURL(url);
      showToast('词库已导出');
    });
  }

  // 导入词库
  function importMemes(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        if (!data.memes || !Array.isArray(data.memes)) {
          showToast('无效的词库文件');
          return;
        }

        const count = data.memes.length;
        if (confirm(`确定要导入 ${count} 个词汇吗？`)) {
          localMemes = data.memes.map(item => {
            if (typeof item === 'string') return { word: item };
            return item;
          });
          
          saveSettings();
          renderMemeList();
          showToast(`成功导入 ${count} 个词汇`);
          notifyContentScript();
        }
      } catch (err) {
        showToast('文件解析失败');
      }
    };
    reader.readAsText(file);
  }

  // 显示提示
  function showToast(message, isError = false) {
    toast.textContent = message;
    toast.className = 'toast show' + (isError ? ' error' : '');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }

  // HTML转义
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 通知内容脚本
  function notifyContentScript() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'updateSettings',
          filterMode,
          apiUrl: config.apiUrl,
          useRemoteMemes: config.useRemoteMemes,
          localMemes
        });
      }
    });
  }

  // 强制刷新（清除缓存）
  async function forceRefresh() {
    if (!config.useRemoteMemes) return;
    
    try {
      const url = config.apiUrl || 'http://1.202.82.212:54331';
      const response = await fetch(`${url}/api/extension/memes`);
      if (response.ok) {
        const data = await response.json();
        remoteMemeCount = data.memes?.length || 0;
        
        // 获取最新白名单
        try {
          const wlResponse = await fetch(`${url}/api/extension/whitelist`);
          if (wlResponse.ok) {
            const wlData = await wlResponse.json();
            remoteWhitelist = wlData.whitelist || [];
          }
        } catch (e) {
          console.warn('获取白名单失败:', e);
        }
        
        memeCount.textContent = `${remoteMemeCount} (${localMemes.length})`;
        connectionStatus.textContent = '已连接';
        lastUpdate.textContent = `· ${new Date().toLocaleString()}`;
        
        // 通知content script强制刷新
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, {
              action: 'forceRefresh'
            }, (response) => {
              if (chrome.runtime.lastError) {
                // 页面可能没有加载content script
              } else {
                showToast('已刷新');
              }
            });
          }
        });
      }
    } catch (error) {
      showToast('刷新失败: ' + error.message, true);
    }
  }

  // 事件监听
  enableToggle.addEventListener('change', () => {
    isEnabled = enableToggle.checked;
    document.body.classList.toggle('disabled', !isEnabled);
    saveSettings();
    
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle', enabled: isEnabled });
      }
    });
  });

  useRemote.addEventListener('change', async () => {
    config.useRemoteMemes = useRemote.checked;
    apiConfig.style.display = config.useRemoteMemes ? 'flex' : 'none';
    remoteInfo.style.display = config.useRemoteMemes ? 'inline' : 'none';
    saveSettings();
    
    if (config.useRemoteMemes) {
      await testAndLoadRemote();
    } else {
      connectionStatus.textContent = '未连接';
      connectionStatus.className = 'badge';
      remoteMemeCount = 0;
      memeCount.textContent = localMemes.length;
      remoteWhitelist = [];
    }
    
    notifyContentScript();
  });

  apiUrl.addEventListener('change', () => {
    config.apiUrl = apiUrl.value.trim();
    saveSettings();
  });

  testConnection.addEventListener('click', async () => {
    // 测试前先启用远程词库
    config.useRemoteMemes = true;
    useRemote.checked = true;
    apiConfig.style.display = 'flex';
    remoteInfo.style.display = 'inline';
    saveSettings();
    await testAndLoadRemote();
    notifyContentScript();
  });

  filterModeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        filterMode = radio.value;
        saveSettings();
        notifyContentScript();
        renderMemeList();
        showToast('模式已切换');
      }
    });
  });

  addMemeBtn.addEventListener('click', addMeme);
  
  newMemeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      replaceTextInput.focus();
    }
  });

  replaceTextInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addMeme();
  });

  exportMemesBtn.addEventListener('click', exportMemes);
  
  importMemesBtn.addEventListener('click', () => importFileInput.click());
  
  importFileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) {
      importMemes(e.target.files[0]);
      importFileInput.value = '';
    }
  });

  toggleMemeList.addEventListener('click', () => {
    memeListContainer.classList.toggle('collapsed');
    toggleMemeList.classList.toggle('rotated');
  });

  resetStatsBtn.addEventListener('click', () => {
    stats = { blocked: 0 };
    saveSettings();
    blockedCount.textContent = 0;
    showToast('统计已重置');
  });

  refreshPageBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        // 强制刷新数据
        if (config.useRemoteMemes) {
          forceRefresh();
        } else {
          chrome.tabs.reload(tabs[0].id);
        }
        showToast('刷新中...');
      }
    });
  });

  // 启动
  init();
});
