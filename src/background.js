browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getBalances') {
    browser.tabs.query({ active: true, currentWindow: true })
      .then((tabs) => {
        const activeTab = tabs[0];
        if (!activeTab || activeTab.id === undefined) {
          sendResponse({
            status: 'error',
            message: 'No active tab is available. Open your OCBC account page and try again.'
          });
          return;
        }

        return browser.tabs.sendMessage(activeTab.id, { action: 'extractBalances' })
          .then(sendResponse)
          .catch((error) => {
            console.error('Unable to read balances from the active tab:', error);
            sendResponse({
              status: 'error',
              message: 'Could not read this page. Open your OCBC account page and refresh.'
            });
          });
      })
      .catch((error) => {
        console.error('Unable to find the active tab:', error);
        sendResponse({
          status: 'error',
          message: 'Could not access the active tab. Try refreshing the extension.'
        });
      });
    return true;
  }
});
