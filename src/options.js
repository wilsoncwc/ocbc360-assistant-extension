// Options page logic for OCBC360 Assistant
const form = document.getElementById('settings-form');
const monthlyIncreaseInput = document.getElementById('monthly-increase');
const targetMonthlyBalanceInput = document.getElementById('target-monthly-balance');
const resetHourInput = document.getElementById('reset-hour');
const resetTargetButton = document.getElementById('reset-target-button');
const targetMode = document.getElementById('target-mode');
const statusSpan = document.getElementById('status');

const formatMoney = (value) => `SGD ${value.toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

const updateTargetMode = () => {
  const override = targetMonthlyBalanceInput.value.trim();
  if (override !== '' && Number.isFinite(Number(override)) && Number(override) >= 0) {
    targetMode.textContent = `Fixed target: ${formatMoney(Number(override))}.`;
    return;
  }

  const monthlyIncrease = Number(monthlyIncreaseInput.value);
  targetMode.textContent = Number.isFinite(monthlyIncrease) && monthlyIncrease >= 0
    ? `Automatic target: last month's average plus ${formatMoney(monthlyIncrease)}.`
    : "Automatic target: last month's average plus the increase target above.";
};

// Load settings from storage
function loadSettings() {
  browser.storage.sync.get(['monthlyIncrease', 'targetMonthlyBalance', 'resetHour']).then((result) => {
    if (result.monthlyIncrease !== undefined) {
      monthlyIncreaseInput.value = result.monthlyIncrease;
    }
    if (result.targetMonthlyBalance !== undefined && result.targetMonthlyBalance !== null) {
      targetMonthlyBalanceInput.value = result.targetMonthlyBalance;
    }
    if (result.resetHour !== undefined) {
      resetHourInput.value = result.resetHour;
    }
    updateTargetMode();
  }).catch((error) => {
    console.error('Unable to load OCBC360 settings:', error);
    statusSpan.textContent = 'Could not load saved settings.';
  });
}

// Save settings to storage
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const monthlyIncrease = Number(monthlyIncreaseInput.value);
  const targetValue = targetMonthlyBalanceInput.value.trim();
  const targetMonthlyBalance = targetValue === '' ? null : Number(targetValue);
  const resetHour = Number(resetHourInput.value);

  if (
    !Number.isFinite(monthlyIncrease) ||
    monthlyIncrease < 0 ||
    (targetMonthlyBalance !== null &&
      (!Number.isFinite(targetMonthlyBalance) || targetMonthlyBalance < 0)) ||
    !Number.isInteger(resetHour) ||
    resetHour < 0 ||
    resetHour > 23
  ) {
    statusSpan.textContent = 'Enter a valid monthly increase and cutoff hour.';
    return;
  }

  browser.storage.sync.set({ monthlyIncrease, targetMonthlyBalance, resetHour }).then(() => {
    updateTargetMode();
    statusSpan.textContent = 'Saved!';
    setTimeout(() => statusSpan.textContent = '', 1500);
  }).catch((error) => {
    console.error('Unable to save OCBC360 settings:', error);
    statusSpan.textContent = 'Could not save settings. Try again.';
  });
});

monthlyIncreaseInput.addEventListener('input', updateTargetMode);
targetMonthlyBalanceInput.addEventListener('input', updateTargetMode);
resetTargetButton.addEventListener('click', () => {
  targetMonthlyBalanceInput.value = '';
  updateTargetMode();
  statusSpan.textContent = 'Automatic target selected. Save to apply.';
});

loadSettings();
