document.addEventListener('DOMContentLoaded', () => {
  const pauseAllToggle = document.getElementById('pauseAll');
  const pausePageToggle = document.getElementById('pausePage');
  const turnOffToggle = document.getElementById('turnOff');
  const statusText = document.getElementById('statusText');
  const statusIndicator = document.getElementById('statusIndicator');
  const blockedCount = document.getElementById('blockedCount');
  const siteName = document.getElementById('siteName');
  const siteStatusText = document.getElementById('siteStatusText');
  const refreshPageBtn = document.getElementById('refreshPage');
  const resetStatsBtn = document.getElementById('resetStats');
  const whitelistInput = document.getElementById('whitelistInput');
  const addWhitelistBtn = document.getElementById('addWhitelist');
  const whitelistList = document.getElementById('whitelistList');

  let currentDomain = '';
  let isPaused = false;
  let isSitePaused = false;
  let whitelist = [];

  // Load state from storage
  chrome.storage.local.get(['isPaused', 'pausedSites', 'whitelist'], (result) => {
    if (result.isPaused !== undefined) {
      isPaused = result.isPaused;
      pauseAllToggle.checked = isPaused;
    }
    if (result.pausedSites) {
      whitelist = result.pausedSites;
      updateWhitelistUI();
    }
  });

  // Get current tab info and status
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      try {
        const url = new URL(tabs[0].url);
        currentDomain = url.hostname;
        siteName.textContent = currentDomain;
        
        // Check if site is paused
        chrome.storage.local.get(['pausedSites'], (result) => {
          if (result.pausedSites && result.pausedSites.includes(currentDomain)) {
            isSitePaused = true;
            pausePageToggle.checked = true;
            siteStatusText.textContent = 'Paused';
            siteStatusText.style.color = '#fbbf24';
          } else {
            isSitePaused = false;
            pausePageToggle.checked = false;
            siteStatusText.textContent = 'Active';
            siteStatusText.style.color = '#4ade80';
          }
        });
      } catch (e) {
        siteName.textContent = 'Unknown';
      }
    }
  });

  // Get blocked count
  chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
    if (response && response.blockedCount !== undefined) {
      blockedCount.textContent = `${response.blockedCount} blocked`;
    }
  });

  // Update UI based on paused state
  function updateUI() {
    if (isPaused) {
      statusText.textContent = 'Paused (All)';
      statusIndicator.querySelector('.dot').className = 'dot paused';
      statusText.style.color = '#fbbf24';
      turnOffToggle.checked = true;
      pauseAllToggle.checked = true;
    } else if (isSitePaused) {
      statusText.textContent = 'Paused (Site)';
      statusIndicator.querySelector('.dot').className = 'dot paused';
      statusText.style.color = '#fbbf24';
    } else {
      statusText.textContent = 'Active';
      statusIndicator.querySelector('.dot').className = 'dot active';
      statusText.style.color = '#4ade80';
    }
  }

  // Pause All toggle
  pauseAllToggle.addEventListener('change', (e) => {
    isPaused = e.target.checked;
    chrome.runtime.sendMessage({ action: 'togglePause' }, (response) => {
      if (response.success) {
        isPaused = response.isPaused;
        updateUI();
        // Reload current tab to apply changes
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            chrome.tabs.reload(tabs[0].id);
          }
        });
      }
    });
  });

  // Pause Page toggle
  pausePageToggle.addEventListener('change', (e) => {
    const domain = currentDomain;
    if (!domain || domain === 'Unknown' || domain === 'Loading...') {
      e.target.checked = false;
      return;
    }

    chrome.runtime.sendMessage({ 
      action: 'toggleSitePause', 
      domain: domain 
    }, (response) => {
      if (response.success) {
        isSitePaused = response.paused;
        if (isSitePaused) {
          siteStatusText.textContent = 'Paused';
          siteStatusText.style.color = '#fbbf24';
          // Add to whitelist
          if (!whitelist.includes(domain)) {
            whitelist.push(domain);
            updateWhitelistUI();
            saveWhitelist();
          }
        } else {
          siteStatusText.textContent = 'Active';
          siteStatusText.style.color = '#4ade80';
          // Remove from whitelist
          whitelist = whitelist.filter(item => item !== domain);
          updateWhitelistUI();
          saveWhitelist();
        }
        updateUI();
        // Reload current tab
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            chrome.tabs.reload(tabs[0].id);
          }
        });
      }
    });
  });

  // Turn Off toggle (same as pause all)
  turnOffToggle.addEventListener('change', (e) => {
    pauseAllToggle.checked = e.target.checked;
    pauseAllToggle.dispatchEvent(new Event('change'));
  });

  // Refresh Page button
  refreshPageBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        // Send message to content script to reapply ad blocking
        chrome.tabs.sendMessage(tabs[0].id, { action: 'refreshAdBlock' }, () => {
          // Then reload
          chrome.tabs.reload(tabs[0].id);
        });
      }
    });
  });

  // Reset Stats button
  resetStatsBtn.addEventListener('click', () => {
    chrome.storage.local.set({ blockedCount: 0 }, () => {
      blockedCount.textContent = '0 blocked';
    });
  });

  // Whitelist functions
  function updateWhitelistUI() {
    whitelistList.innerHTML = '';
    whitelist.forEach(site => {
      const item = document.createElement('span');
      item.className = 'whitelist-item';
      item.innerHTML = `${site} <span class="remove" data-site="${site}">✕</span>`;
      whitelistList.appendChild(item);
    });
    
    // Add remove event listeners
    document.querySelectorAll('.whitelist-item .remove').forEach(el => {
      el.addEventListener('click', (e) => {
        const site = e.target.dataset.site;
        removeFromWhitelist(site);
      });
    });
  }

  function saveWhitelist() {
    chrome.storage.local.set({ pausedSites: whitelist });
  }

  function removeFromWhitelist(site) {
    whitelist = whitelist.filter(item => item !== site);
    updateWhitelistUI();
    saveWhitelist();
    
    // If current site is removed, unpause it
    if (site === currentDomain) {
      isSitePaused = false;
      pausePageToggle.checked = false;
      siteStatusText.textContent = 'Active';
      siteStatusText.style.color = '#4ade80';
      updateUI();
      // Reload current tab
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.reload(tabs[0].id);
        }
      });
    }
  }

  addWhitelistBtn.addEventListener('click', () => {
    const site = whitelistInput.value.trim();
    if (site && !whitelist.includes(site)) {
      whitelist.push(site);
      updateWhitelistUI();
      saveWhitelist();
      whitelistInput.value = '';
    }
  });

  whitelistInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addWhitelistBtn.click();
    }
  });

  // Initial UI update
  updateUI();
});