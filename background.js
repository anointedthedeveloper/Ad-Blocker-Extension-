// Ad blocking engine with pause controls
let isPaused = false;
let pausedSites = new Set();
let blockedCount = 0;

// Comprehensive ad filter lists
const adFilters = [
  // Ad networks
  '*://*.doubleclick.net/*',
  '*://*.googleadservices.com/*',
  '*://*.googlesyndication.com/*',
  '*://*.google-analytics.com/*',
  '*://*.facebook.com/tr/*',
  '*://*.facebook.com/plugins/*',
  '*://*.amazon-adsystem.com/*',
  '*://*.criteo.com/*',
  '*://*.pubmatic.com/*',
  '*://*.openx.net/*',
  '*://*.indexexchange.com/*',
  '*://*.rubiconproject.com/*',
  '*://*.appnexus.com/*',
  '*://*.adnxs.com/*',
  '*://*.adsrvr.org/*',
  '*://*.casalemedia.com/*',
  '*://*.contextweb.com/*',
  '*://*.lijit.com/*',
  '*://*.onetag.com/*',
  '*://*.sovrn.com/*',
  '*://*.specificmedia.com/*',
  '*://*.taboola.com/*',
  '*://*.outbrain.com/*',
  '*://*.revcontent.com/*',
  '*://*.content.ad/*',
  '*://*.exoclick.com/*',
  '*://*.popads.net/*',
  '*://*.popcash.net/*',
  '*://*.propellerads.com/*',
  
  // Common ad domains
  '*://ad.*',
  '*://ads.*',
  '*://adserver.*',
  '*://adservice.*',
  '*://advert.*',
  '*://advertising.*',
  '*://banner.*',
  '*://banners.*',
  '*://click.*',
  '*://tracking.*',
  '*://analytics.*',
  '*://pixel.*',
  '*://stats.*',
  
  // Specific ad URLs
  '*://*/ad/*',
  '*://*/ads/*',
  '*://*/banner/*',
  '*://*/banners/*',
  '*://*/sponsored/*',
  '*://*/promo/*',
  '*://*/promotion/*',
  '*://*/partner/*',
  '*://*/affiliate/*',
  
  // Social media trackers
  '*://*.twitter.com/tracking/*',
  '*://*.instagram.com/tracking/*',
  '*://*.linkedin.com/tracking/*',
  '*://*.pinterest.com/tracking/*',
  '*://*.snapchat.com/tracking/*',
  '*://*.tiktok.com/tracking/*',
  
  // Video ads
  '*://*.youtube.com/annotations/*',
  '*://*.youtube.com/api/stats/*',
  '*://*.vimeo.com/ad/*',
  '*://*.dailymotion.com/ad/*',
  
  // Popup and overlay ads
  '*://*/popup/*',
  '*://*/popunder/*',
  '*://*/overlay/*',
  '*://*/interstitial/*',
  
  // Common ad script patterns
  '*://*/js/ads/*',
  '*://*/js/advertising/*',
  '*://*/js/adblock/*',
  '*://*/js/popup/*',
  
  // Known ad servers
  'https://*.zedo.com/*',
  'https://*.adcolony.com/*',
  'https://*.admarvel.com/*',
  'https://*.adroll.com/*',
  'https://*.adswizz.com/*',
  'https://*.adtech.com/*',
  'https://*.adap.tv/*',
  'https://*.adform.com/*',
  'https://*.adfox.ru/*',
  'https://*.adfusion.com/*',
  'https://*.adgebra.com/*',
  'https://*.adhigh.net/*',
  'https://*.adiquity.com/*',
  'https://*.adition.com/*',
  'https://*.admanmedia.com/*',
  'https://*.adnami.io/*',
  'https://*.adobe.com/tracking/*',
  'https://*.adobe.com/analytics/*',
  'https://*.bluekai.com/*',
  'https://*.demdex.net/*',
  'https://*.everesttech.net/*',
  'https://*.exelator.com/*',
  'https://*.experiencecloud.com/*',
  'https://*.gigya.com/*',
  'https://*.gravity.com/*',
  'https://*.krux.com/*',
  'https://*.krxd.net/*',
  'https://*.mathtag.com/*',
  'https://*.media.net/*',
  'https://*.millennialmedia.com/*',
  'https://*.moat.com/*',
  'https://*.outbrainimg.com/*',
  'https://*.postrelease.com/*',
  'https://*.pubads.*',
  'https://*.pubmatic.*',
  'https://*.pulsemgr.com/*',
  'https://*.quantcast.com/*',
  'https://*.quantserve.com/*',
  'https://*.rhythmone.com/*',
  'https://*.scorecardresearch.com/*',
  'https://*.sharethrough.com/*',
  'https://*.simpli.fi/*',
  'https://*.smartadserver.com/*',
  'https://*.spotx.tv/*',
  'https://*.springserve.com/*',
  'https://*.tapad.com/*',
  'https://*.thetradedesk.com/*',
  'https://*.tidaltv.com/*',
  'https://*.tremorhub.com/*',
  'https://*.triplelift.com/*',
  'https://*.undertone.com/*',
  'https://*.unrulymedia.com/*',
  'https://*.verizonmedia.com/*',
  'https://*.vungle.com/*',
  'https://*.washingtonpost.com/advertising/*',
  'https://*.yahoo.com/ads/*',
  'https://*.yieldmo.com/*',
  'https://*.yieldoptimizer.com/*'
];

// Helper function to check if ad blocking should be applied
function shouldBlockAd(url) {
  if (isPaused) return false;
  
  // Check if the site is paused
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    
    for (let site of pausedSites) {
      if (domain.includes(site) || site.includes(domain)) {
        return false;
      }
    }
  } catch (e) {
    // Invalid URL, block it
    return true;
  }
  
  // Check against ad filters
  for (let filter of adFilters) {
    // Convert filter to regex pattern
    let pattern = filter.replace(/\./g, '\\.').replace(/\*/g, '.*');
    // Handle special cases
    pattern = pattern.replace(/\\\*:\\\/\\\/\\\*/, '.*://.*');
    pattern = pattern.replace(/\\\*:\\\/\\\//, '.*://');
    
    try {
      const regex = new RegExp(pattern, 'i');
      if (regex.test(url)) {
        return true;
      }
    } catch (e) {
      // Invalid regex, skip
      continue;
    }
  }
  
  return false;
}

// Listen for web requests
chrome.webRequest.onBeforeRequest.addListener(
  function(details) {
    if (shouldBlockAd(details.url)) {
      blockedCount++;
      return { cancel: true };
    }
    return { cancel: false };
  },
  { urls: ["<all_urls>"] },
  ["blocking"]
);

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'togglePause':
      isPaused = !isPaused;
      chrome.storage.local.set({ isPaused: isPaused });
      sendResponse({ success: true, isPaused: isPaused });
      break;
      
    case 'toggleSitePause':
      const domain = request.domain;
      if (pausedSites.has(domain)) {
        pausedSites.delete(domain);
      } else {
        pausedSites.add(domain);
      }
      chrome.storage.local.set({ pausedSites: Array.from(pausedSites) });
      sendResponse({ success: true, paused: pausedSites.has(domain) });
      break;
      
    case 'getStatus':
      // Check if current tab is in paused sites
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          try {
            const url = new URL(tabs[0].url);
            const domain = url.hostname;
            const isSitePaused = pausedSites.has(domain);
            sendResponse({
              isPaused: isPaused,
              isSitePaused: isSitePaused,
              domain: domain,
              blockedCount: blockedCount
            });
          } catch (e) {
            sendResponse({
              isPaused: isPaused,
              isSitePaused: false,
              domain: 'unknown',
              blockedCount: blockedCount
            });
          }
        } else {
          sendResponse({
            isPaused: isPaused,
            isSitePaused: false,
            domain: 'unknown',
            blockedCount: blockedCount
          });
        }
      });
      return true; // Keep message channel open for async response
      
    default:
      sendResponse({ error: 'Unknown action' });
      break;
  }
});

// Restore state from storage
chrome.storage.local.get(['isPaused', 'pausedSites'], (result) => {
  if (result.isPaused !== undefined) {
    isPaused = result.isPaused;
  }
  if (result.pausedSites) {
    pausedSites = new Set(result.pausedSites);
  }
});

console.log('🚀 Pro Ad Blocker initialized');