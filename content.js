// Content script to remove ad elements from the page
const adSelectors = [
  // Common ad classes and IDs
  '[class*="ad"]',
  '[class*="ads"]',
  '[class*="advert"]',
  '[class*="sponsored"]',
  '[class*="banner"]',
  '[class*="promo"]',
  '[id*="ad"]',
  '[id*="ads"]',
  '[id*="advert"]',
  '[id*="sponsored"]',
  '[id*="banner"]',
  '[id*="promo"]',
  
  // Specific ad services
  '.google-ads',
  '.google-ad',
  '.adsbygoogle',
  '.ad-container',
  '.ad-wrapper',
  '.ad-banner',
  '.ad-frame',
  '.ad-unit',
  '.ad-slot',
  '.ad-box',
  '.ad-label',
  '.ad-tag',
  '.advertisement',
  '.advertorial',
  '.sponsored-content',
  '.sponsored-post',
  '.promoted-content',
  '.promoted-post',
  
  // Social media ads
  '.fb-ad',
  '.twitter-ad',
  '.instagram-ad',
  '.linkedin-ad',
  '.pinterest-ad',
  
  // Video ads
  '.video-ads',
  '.video-ad',
  '.youtube-ad',
  '.youtube-annotation',
  
  // Popup ads
  '.popup-ad',
  '.popunder-ad',
  '.overlay-ad',
  '.interstitial-ad',
  
  // Newsletter and subscription ads
  '.newsletter-signup',
  '.subscription-ad',
  '.email-capture',
  
  // Common ad sizes
  '[width="728"][height="90"]',
  '[width="300"][height="250"]',
  '[width="160"][height="600"]',
  '[width="336"][height="280"]',
  '[width="970"][height="250"]',
  '[width="320"][height="50"]',
  '[width="320"][height="100"]',
  '[width="468"][height="60"]',
  '[width="234"][height="60"]',
  '[width="120"][height="600"]',
  '[width="120"][height="240"]'
];

// Function to remove ad elements
function removeAdElements() {
  // Skip if ad blocker is paused
  chrome.storage.local.get(['isPaused', 'pausedSites'], (result) => {
    if (result.isPaused) return;
    
    // Check if current site is paused
    const currentDomain = window.location.hostname;
    if (result.pausedSites && result.pausedSites.includes(currentDomain)) {
      return;
    }
    
    // Remove elements matching ad selectors
    adSelectors.forEach(selector => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => {
          // Check if element is visible and likely an ad
          if (el.offsetParent !== null || el.getBoundingClientRect().width > 0) {
            // Check for ad-like attributes
            const hasAdAttr = el.hasAttribute('data-ad') || 
                            el.hasAttribute('data-ads') ||
                            el.hasAttribute('data-advertisement');
            
            // Check if it's likely an ad based on inner text
            const innerText = el.innerText || '';
            const hasAdText = /ad|sponsored|promotion|advertisement|banner|promo/i.test(innerText);
            
            if (hasAdAttr || hasAdText || 
                el.className.toLowerCase().includes('ad') || 
                el.id.toLowerCase().includes('ad')) {
              el.style.display = 'none';
              el.style.visibility = 'hidden';
              el.style.pointerEvents = 'none';
              el.removeAttribute('href');
            }
          }
        });
      } catch (e) {
        // Selector might be invalid, skip
      }
    });
    
    // Remove iframe ads
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(iframe => {
      const src = iframe.src || '';
      if (src.includes('doubleclick') || 
          src.includes('googleads') || 
          src.includes('googlesyndication') ||
          src.includes('facebook.com/tr') ||
          src.includes('amazon-adsystem') ||
          src.includes('criteo') ||
          src.includes('pubmatic') ||
          src.includes('openx') ||
          src.includes('indexexchange') ||
          src.includes('appnexus') ||
          src.includes('adnxs') ||
          src.includes('adsrvr') ||
          src.includes('taboola') ||
          src.includes('outbrain')) {
        iframe.style.display = 'none';
        iframe.style.visibility = 'hidden';
        iframe.style.width = '0';
        iframe.style.height = '0';
      }
    });
  });
}

// Initial cleanup
removeAdElements();

// Watch for DOM changes to catch dynamically loaded ads
const observer = new MutationObserver((mutations) => {
  let shouldCheck = false;
  
  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      shouldCheck = true;
      break;
    }
  }
  
  if (shouldCheck) {
    removeAdElements();
  }
});

// Start observing
observer.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['class', 'id', 'style', 'src']
});

// Check periodically for ads that might have been missed
setInterval(removeAdElements, 2000);

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refreshAdBlock') {
    removeAdElements();
    sendResponse({ success: true });
  }
});

console.log('🔒 Content script loaded - Ads will be blocked');