const DEFAULT_MONTHLY_INCREASE = 500;
const DEFAULT_RESET_HOUR = 21;

const findElementByText = (elements, text) =>
  Array.from(elements).find((element) => element.textContent.trim() === text);

const extractNumericValue = (text) => {
  if (!text) {
    return null;
  }

  const numericText = text.replace(/[^0-9.-]/g, '');
  if (!numericText || numericText === '-' || numericText === '.') {
    return null;
  }
  const value = Number(numericText);
  return Number.isFinite(value) ? value : null;
};

const extractBalances = () => {
  const currentMonthElement = findElementByText(
    document.querySelectorAll('.bonus-int-panel--grid-category'),
    'Current Month Average Daily Balance'
  );
  const averageDailyBalanceElement = findElementByText(
    document.querySelectorAll('.bonus-int-panel--grid-category'),
    'Average Daily Balance Increase vs. Last Month'
  );

  return {
    currentMonthAverageBalance: extractNumericValue(
      currentMonthElement?.previousElementSibling?.textContent
    ),
    averageDailyBalanceIncrease: extractNumericValue(
      averageDailyBalanceElement?.previousElementSibling?.textContent
    ),
    availableBalance: extractNumericValue(
      document.querySelector('.casa-available-balance .casa-balance-amount')?.textContent
    )
  };
};

const daysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

const calculateEstimate = (balances, settings, now = new Date()) => {
  const monthlyIncrease = settings.monthlyIncrease === undefined
    ? DEFAULT_MONTHLY_INCREASE
    : Number(settings.monthlyIncrease);
  const hasTargetOverride =
    settings.targetMonthlyBalance !== undefined &&
    settings.targetMonthlyBalance !== null &&
    settings.targetMonthlyBalance !== '';
  const targetMonthlyBalance = hasTargetOverride
    ? Number(settings.targetMonthlyBalance)
    : null;
  const resetHour = settings.resetHour === undefined
    ? DEFAULT_RESET_HOUR
    : Number(settings.resetHour);

  if (
    !Number.isFinite(monthlyIncrease) ||
    monthlyIncrease < 0 ||
    (hasTargetOverride && (!Number.isFinite(targetMonthlyBalance) || targetMonthlyBalance < 0)) ||
    !Number.isInteger(resetHour) ||
    resetHour < 0 ||
    resetHour > 23
  ) {
    return { status: 'error', message: 'Your settings are invalid. Review them and try again.' };
  }

  const {
    currentMonthAverageBalance,
    averageDailyBalanceIncrease,
    availableBalance
  } = balances;
  if (
    ![currentMonthAverageBalance, averageDailyBalanceIncrease, availableBalance]
      .every(Number.isFinite)
  ) {
    return { status: 'unavailable', message: 'Some balances could not be read from the page.' };
  }

  const effectiveDate = new Date(now);
  if (now.getHours() >= resetHour) {
    effectiveDate.setDate(effectiveDate.getDate() + 1);
  }

  const totalDays = daysInMonth(now);
  const previousMonthAverage = currentMonthAverageBalance - averageDailyBalanceIncrease;
  const targetMonthlyAverage = hasTargetOverride
    ? targetMonthlyBalance
    : Math.max(0, previousMonthAverage + monthlyIncrease);
  const targetMode = hasTargetOverride ? 'fixed' : 'automatic';
  const effectiveDateIsInCurrentMonth =
    effectiveDate.getMonth() === now.getMonth() &&
    effectiveDate.getFullYear() === now.getFullYear();
  const elapsedDays = effectiveDateIsInCurrentMonth ? effectiveDate.getDate() - 1 : totalDays;
  const remainingDays = totalDays - elapsedDays;

  if (remainingDays === 0) {
    return {
      ...balances,
      status: 'month-complete',
      message: 'No days remain in this month. Refresh after the bank updates its figures.',
      monthlyIncrease,
      targetMonthlyBalance,
      targetMonthlyAverage,
      targetMode,
      resetHour,
      calculatedAt: now.toISOString()
    };
  }

  const balanceToMaintain = Math.max(
    0,
    (targetMonthlyAverage * totalDays - currentMonthAverageBalance * elapsedDays) / remainingDays
  );
  const difference = balanceToMaintain - availableBalance;
  const balanceToTransfer = difference > 0
    ? Math.ceil(difference * 100) / 100
    : Math.floor(difference * 100) / 100;
  const projectedAverages = Array.from({ length: remainingDays }, (_, index) => {
    const projectedDays = index + 1;
    const elapsedDaysAtPoint = elapsedDays + projectedDays;
    return {
      day: elapsedDaysAtPoint,
      average: (
        currentMonthAverageBalance * elapsedDays +
        balanceToMaintain * projectedDays
      ) / elapsedDaysAtPoint
    };
  });

  return {
    status: 'available',
    ...balances,
    targetMonthlyAverage,
    targetMonthlyBalance,
    targetMode,
    elapsedDays,
    totalDays,
    projectedAverages,
    projectedMonthEndAverage: projectedAverages[projectedAverages.length - 1].average,
    balanceToMaintain,
    balanceToTransfer,
    monthlyIncrease,
    resetHour,
    calculatedAt: now.toISOString()
  };
};

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractBalances') {
    browser.storage.sync.get(['monthlyIncrease', 'targetMonthlyBalance', 'resetHour'])
      .then((settings) => sendResponse(calculateEstimate(extractBalances(), settings)))
      .catch((error) => {
        console.error('Unable to calculate OCBC360 estimate:', error);
        sendResponse({
          status: 'error',
          message: 'Could not load your settings. Try again or review the extension settings.'
        });
      });
    return true;
  }
});
