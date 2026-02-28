// 互联网烂梗过滤器 - 内容脚本
(function() {
  'use strict';

  // 配置
  const CONFIG = {
    defaultApiUrl: 'http://192.168.11.101:5000',
    localStorageKey: 'meme-filter-config',
    cacheExpiry: 5 * 60 * 1000 // 5分钟缓存
  };

  // 状态
  let apiUrl = CONFIG.defaultApiUrl;
  let useRemoteMemes = false;
  let remoteMemes = [];
  let localMemes = [];
  let isEnabled = true;
  let filterMode = 'blur';
  let stats = { blocked: 0 };
  let lastFetchTime = 0;
  let isLoading = false;
  let whitelist = [];

  // 轻量默认词库（仅作为fallback）
  const fallbackMemes = [
    { word: 'yyds', replace: '[永远的神]' },
    { word: 'emo', replace: '[情绪低落]' },
    { word: '绝绝子', replace: '[太绝了]' },
    { word: '栓Q', replace: '[谢谢]' },
    { word: '破防', replace: '[被感动]' },
    { word: '内卷', replace: '[过度竞争]' },
    { word: '躺平', replace: '[放弃竞争]' },
    { word: '摆烂', replace: '[破罐子破摔]' },
    { word: '凡尔赛', replace: '[低调炫耀]' },
    { word: '社死', replace: '[尴尬时刻]' },
  ];

  // 从存储加载配置
  async function loadConfig() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.get([CONFIG.localStorageKey, 'localMemes', 'enabled', 'filterMode', 'stats'], (result) => {
          const savedConfig = result[CONFIG.localStorageKey] || {};
          apiUrl = savedConfig.apiUrl || CONFIG.defaultApiUrl;
          useRemoteMemes = savedConfig.useRemoteMemes || false;
          localMemes = result.localMemes || [];
          isEnabled = result.enabled !== false;
          filterMode = result.filterMode || 'blur';
          stats = result.stats || { blocked: 0 };
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // 保存配置
  async function saveConfig() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({
        [CONFIG.localStorageKey]: {
          apiUrl,
          useRemoteMemes,
          lastUpdate: Date.now()
        },
        localMemes,
        enabled: isEnabled,
        filterMode,
        stats
      });
    }
  }

  // 获取白名单
  async function fetchWhitelist() {
    if (!useRemoteMemes) {
      whitelist = [];
      return;
    }
    
    try {
      const response = await fetch(`${apiUrl}/api/extension/whitelist`);
      if (response.ok) {
        const data = await response.json();
        whitelist = data.whitelist || [];
        console.log('[Meme Filter] 白名单已更新:', whitelist);
      }
    } catch (error) {
      console.warn('[Meme Filter] 获取白名单失败:', error.message);
      whitelist = [];
    }
  }

  // 检查当前域名是否在白名单中
  function isWhitelisted() {
    if (!useRemoteMemes || whitelist.length === 0) return false;
    
    const hostname = window.location.hostname.toLowerCase();
    
    return whitelist.some(domain => {
      // 精确匹配
      if (hostname === domain) return true;
      // 后缀匹配 *.example.com -> any.example.com
      if (domain.startsWith('*.')) {
        const suffix = domain.slice(2);
        return hostname.endsWith(suffix);
      }
      return false;
    });
  }

  // 从后端API获取词库
  async function fetchRemoteMemes() {
    if (!useRemoteMemes || isLoading) return false;
    
    // 检查缓存
    if (Date.now() - lastFetchTime < CONFIG.cacheExpiry) {
      return true;
    }

    isLoading = true;
    
    try {
      const response = await fetch(`${apiUrl}/api/extension/memes`);
      if (response.ok) {
        const data = await response.json();
        remoteMemes = data.memes || [];
        lastFetchTime = Date.now();
        console.log(`[Meme Filter] 从 ${apiUrl} 获取到 ${remoteMemes.length} 条词库`);
        // 同时获取白名单
        await fetchWhitelist();
        return true;
      } else {
        console.warn('[Meme Filter] 获取词库失败:', response.status);
        return false;
      }
    } catch (error) {
      console.warn('[Meme Filter] 连接后端失败:', error.message);
      return false;
    } finally {
      isLoading = false;
    }
  }

  // 获取所有词库
  async function getAllMemes() {
    // 如果启用远程词库且需要刷新
    if (useRemoteMemes) {
      await fetchRemoteMemes();
    }
    
    if (useRemoteMemes && remoteMemes.length > 0) {
      return [...remoteMemes, ...localMemes];
    }
    
    // 否则使用本地词库
    if (localMemes.length > 0) {
      return [...fallbackMemes, ...localMemes];
    }
    
    // 最后使用fallback
    return fallbackMemes;
  }

  // 创建正则表达式
  async function createRegex() {
    const memes = await getAllMemes();
    if (memes.length === 0) return null;

    const escaped = memes
      .map(m => {
        const word = m.word || m;
        return word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .sort((a, b) => b.length - a.length);

    return new RegExp('(' + escaped.join('|') + ')', 'gi');
  }

  // 创建替换映射
  function createReplaceMap(memes) {
    const map = new Map();
    memes.forEach(item => {
      const word = item.word || item;
      const replace = (item.replace || '[已过滤]').trim();
      map.set(word.toLowerCase(), { word, replace });
    });
    return map;
  }

  // 过滤文本节点
  async function filterTextNode(node) {
    if (!isEnabled || isWhitelisted()) return;
    
    const regex = await createRegex();
    if (!regex) return;

    const text = node.textContent;
    if (!regex.test(text)) return;

    regex.lastIndex = 0;

    const parent = node.parentNode;
    if (!parent || parent.classList?.contains('meme-filter-wrapper')) return;

    const memes = await getAllMemes();
    const replaceMap = createReplaceMap(memes);
    const matches = text.match(regex);

    if (matches) {
      stats.blocked += matches.length;
      await saveConfig();
    }

    const filterClass = `meme-filter-${filterMode}`;
    const filteredHtml = text.replace(regex, (match) => {
      const lowerMatch = match.toLowerCase();
      const replaceInfo = replaceMap.get(lowerMatch);
      const replaceText = replaceInfo?.replace || '[已过滤]';

      if (filterMode === 'remove') {
        return '';
      } else if (filterMode === 'replace') {
        return `<span class="${filterClass}">${replaceText}</span>`;
      } else {
        return `<span class="${filterClass}" title="已过滤烂梗: ${match}">${match}</span>`;
      }
    });

    const wrapper = document.createElement('span');
    wrapper.className = 'meme-filter-wrapper';
    wrapper.innerHTML = filteredHtml;

    try {
      parent.replaceChild(wrapper, node);
    } catch (e) {
      // 节点可能已被移除，忽略错误
    }
  }

  // 遍历DOM
  async function walkDOM(node) {
    if (!isEnabled || isWhitelisted()) return;
    
    const skipTags = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'CODE', 'PRE'];
    if (skipTags.includes(node.tagName)) return;
    
    if (node.classList?.contains('meme-filter-wrapper') ||
        node.classList?.contains('meme-filter-blur') ||
        node.classList?.contains('meme-filter-highlight') ||
        node.classList?.contains('meme-filter-replace')) {
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent.trim()) {
        await filterTextNode(node);
      }
    } else {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        await walkDOM(child);
      }
    }
  }

  // MutationObserver
  let observer = null;
  
  function startObserver() {
    if (observer) return;
    
    observer = new MutationObserver((mutations) => {
      if (!isEnabled || isWhitelisted()) return;
      
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
            setTimeout(() => walkDOM(node), 10);
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // 初始化
  async function init() {
    await loadConfig();
    
    if (!isEnabled) return;

    // 如果使用远程词库，先获取
    if (useRemoteMemes) {
      await fetchRemoteMemes();
    }

    if (document.body) {
      await walkDOM(document.body);
      startObserver();
    } else {
      window.addEventListener('DOMContentLoaded', async () => {
        await walkDOM(document.body);
        startObserver();
      });
    }
  }

  // 消息监听
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      (async () => {
        if (request.action === 'toggle') {
          isEnabled = request.enabled;
          if (isEnabled) {
            await walkDOM(document.body);
            startObserver();
          } else {
            stopObserver();
            document.querySelectorAll('.meme-filter-wrapper').forEach(el => {
              const parent = el.parentNode;
              if (parent) {
                const text = document.createTextNode(el.textContent);
                parent.replaceChild(text, el);
                parent.normalize();
              }
            });
          }
          sendResponse({ success: true });
        } else if (request.action === 'updateSettings') {
          filterMode = request.filterMode || filterMode;
          if (request.apiUrl !== undefined) apiUrl = request.apiUrl;
          if (request.useRemoteMemes !== undefined) useRemoteMemes = request.useRemoteMemes;
          if (request.localMemes) {
            localMemes = request.localMemes;
          }
          await saveConfig();
          
          // 清除并重新过滤
          if (isEnabled) {
            document.querySelectorAll('.meme-filter-wrapper').forEach(el => {
              const parent = el.parentNode;
              if (parent) {
                const text = document.createTextNode(el.textContent);
                parent.replaceChild(text, el);
                parent.normalize();
              }
            });
            
            // 如果使用远程，重新获取
            if (useRemoteMemes) {
              lastFetchTime = 0;
              await fetchRemoteMemes();
            }
            
            await walkDOM(document.body);
          }
          sendResponse({ success: true });
        } else if (request.action === 'getStats') {
          sendResponse({ stats });
        } else if (request.action === 'refresh') {
          if (isEnabled) {
            if (useRemoteMemes) {
              lastFetchTime = 0;
              await fetchRemoteMemes();
            }
            await walkDOM(document.body);
          }
          sendResponse({ success: true });
        } else if (request.action === 'forceRefresh') {
          // 强制刷新所有数据
          lastFetchTime = 0;
          whitelist = [];
          await fetchRemoteMemes();
          if (isEnabled && !isWhitelisted()) {
            // 清除并重新过滤
            document.querySelectorAll('.meme-filter-wrapper').forEach(el => {
              const parent = el.parentNode;
              if (parent) {
                const text = document.createTextNode(el.textContent);
                parent.replaceChild(text, el);
                parent.normalize();
              }
            });
            await walkDOM(document.body);
          }
          sendResponse({ success: true, whitelist });
        } else if (request.action === 'testConnection') {
          try {
            const response = await fetch(`${request.apiUrl}/api/extension/memes`);
            const data = await response.ok ? await response.json() : null;
            sendResponse({ success: response.ok, memeCount: data?.memes?.length || 0 });
          } catch (error) {
            sendResponse({ success: false, error: error.message });
          }
        }
      })();
      return true;
    });
  }

  init();
})();
