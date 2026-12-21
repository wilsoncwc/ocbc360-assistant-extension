const formatMoney = (value) => {
  if (!Number.isFinite(value)) {
    return 'N/A';
  }
  return `SGD ${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatChange = (value) => {
  if (!Number.isFinite(value)) {
    return 'N/A';
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `SGD ${sign}${Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const setMoney = (id, value) => {
  document.getElementById(id).textContent = formatMoney(value);
};

const formatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const createSvgElement = (name, attributes = {}, text = '') => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  if (text) {
    element.textContent = text;
  }
  return element;
};

const renderProjectionChart = (balances) => {
  const chart = document.getElementById('projection-chart');
  const legend = document.getElementById('chart-legend');
  const points = [];

  if (balances.elapsedDays > 0) {
    points.push({
      day: balances.elapsedDays,
      average: balances.currentMonthAverageBalance
    });
  }
  points.push(...balances.projectedAverages);

  if (points.length < 2) {
    chart.setAttribute('hidden', '');
    legend.hidden = true;
    return;
  }

  while (chart.firstChild) {
    chart.removeChild(chart.firstChild);
  }
  chart.removeAttribute('hidden');
  legend.hidden = false;
  chart.setAttribute(
    'aria-label',
    `Projected monthly average is ${formatMoney(balances.projectedMonthEndAverage)} at month end if the daily balance is maintained at ${formatMoney(balances.balanceToMaintain)}.`
  );

  const width = 310;
  const height = 170;
  const margin = { top: 10, right: 8, bottom: 28, left: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const values = points.map((point) => point.average).concat(balances.targetMonthlyAverage);
  const range = Math.max(...values) - Math.min(...values);
  const padding = Math.max(range * 0.12, 1);
  const minValue = Math.min(...values) - padding;
  const maxValue = Math.max(...values) + padding;
  const firstDay = points[0].day;
  const lastDay = balances.totalDays;
  const dayRange = Math.max(lastDay - firstDay, 1);
  const x = (day) => margin.left + ((day - firstDay) / dayRange) * plotWidth;
  const y = (value) => margin.top + ((maxValue - value) / (maxValue - minValue)) * plotHeight;

  chart.appendChild(createSvgElement('title', { id: 'projection-title' }, 'Projected monthly average'));
  chart.appendChild(createSvgElement(
    'desc',
    { id: 'projection-description' },
    `The average trends from ${formatMoney(points[0].average)} to ${formatMoney(balances.targetMonthlyAverage)} by month end.`
  ));

  for (let tick = 0; tick <= 2; tick += 1) {
    const value = maxValue - ((maxValue - minValue) * tick) / 2;
    const tickY = y(value);
    chart.appendChild(createSvgElement('line', {
      x1: margin.left,
      y1: tickY,
      x2: width - margin.right,
      y2: tickY,
      stroke: '#e5e8eb',
      'stroke-width': 1
    }));
    chart.appendChild(createSvgElement('text', {
      x: margin.left - 6,
      y: tickY + 3,
      'text-anchor': 'end',
      fill: '#5f6368',
      'font-size': 10
    }, Math.round(value).toLocaleString()));
  }

  const targetY = y(balances.targetMonthlyAverage);
  chart.appendChild(createSvgElement('line', {
    x1: margin.left,
    y1: targetY,
    x2: width - margin.right,
    y2: targetY,
    stroke: '#7b838a',
    'stroke-width': 1.5,
    'stroke-dasharray': '4 3'
  }));

  const pathData = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.day)} ${y(point.average)}`)
    .join(' ');
  chart.appendChild(createSvgElement('path', {
    d: pathData,
    fill: 'none',
    stroke: '#18733b',
    'stroke-width': 2.5,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }));

  [points[0], points[points.length - 1]].forEach((point) => {
    chart.appendChild(createSvgElement('circle', {
      cx: x(point.day),
      cy: y(point.average),
      r: 3.5,
      fill: '#18733b'
    }));
  });

  chart.appendChild(createSvgElement('text', {
    x: margin.left,
    y: height - 6,
    fill: '#5f6368',
    'font-size': 10
  }, balances.elapsedDays > 0 ? `Day ${balances.elapsedDays}` : 'Start'));
  chart.appendChild(createSvgElement('text', {
    x: width - margin.right,
    y: height - 6,
    'text-anchor': 'end',
    fill: '#5f6368',
    'font-size': 10
  }, 'Month end'));
};

const renderBalances = (balances) => {
  const action = document.getElementById('balance-action');
  const explanation = document.getElementById('action-explanation');
  const refreshStatus = document.getElementById('refresh-status');
  const calculationDetails = document.getElementById('calculation-details');
  const projectionSummary = document.getElementById('projection-summary');

  setMoney('current-month-balance', balances.currentMonthAverageBalance);
  document.getElementById('average-daily-increase').textContent =
    formatChange(balances.averageDailyBalanceIncrease);
  setMoney('available-balance', balances.availableBalance);
  setMoney('target-month-average', balances.targetMonthlyAverage);
  setMoney('balance-to-maintain', balances.balanceToMaintain);

  if (balances.status === 'available') {
    if (balances.balanceToTransfer > 0) {
      action.textContent = `Amount to transfer: ${formatMoney(balances.balanceToTransfer)}`;
      explanation.textContent = 'Needed to meet the target.';
      action.style.color = '#a32d2d';
    } else if (balances.balanceToTransfer < 0) {
      action.textContent = `Potential excess: ${formatMoney(Math.abs(balances.balanceToTransfer))}`;
      explanation.textContent = '';
      action.style.color = '#18733b';
    } else {
      action.textContent = 'On target';
      explanation.textContent = '';
      action.style.color = '#202124';
    }

    refreshStatus.textContent = `Updated ${formatTime(balances.calculatedAt)} | OCBC page`;
    const targetDescription = balances.targetMode === 'fixed'
      ? `Fixed target: ${formatMoney(balances.targetMonthlyAverage)}.`
      : `Automatic target: last month's average + ${formatMoney(balances.monthlyIncrease)}.`;
    calculationDetails.textContent =
      `${targetDescription} Daily cutoff: ${String(balances.resetHour).padStart(2, '0')}:00.`;
    projectionSummary.textContent =
      `At ${formatMoney(balances.balanceToMaintain)} daily, month-end avg. ` +
      `${formatMoney(balances.projectedMonthEndAverage)}; target ${formatMoney(balances.targetMonthlyAverage)}.`;
    renderProjectionChart(balances);
  } else {
    action.textContent = balances.status === 'month-complete' ? 'Monthly estimate complete' : 'Estimate unavailable';
    explanation.textContent = balances.message || 'Open your OCBC account page and refresh.';
    action.style.color = '#202124';
    refreshStatus.textContent = balances.calculatedAt
      ? `Updated ${formatTime(balances.calculatedAt)}`
      : 'Could not refresh the estimate.';
    projectionSummary.textContent = '';
    document.getElementById('projection-chart').setAttribute('hidden', '');
    document.getElementById('chart-legend').hidden = true;
  }
};

const displayBalances = async () => {
  const refreshButton = document.getElementById('refresh-button');
  const refreshStatus = document.getElementById('refresh-status');
  refreshButton.disabled = true;
  refreshStatus.textContent = 'Reading balances from the active tab...';

  try {
    const balances = await browser.runtime.sendMessage({ action: 'getBalances' });
    if (!balances || typeof balances !== 'object') {
      throw new Error('The active page did not return balance data.');
    }
    renderBalances(balances);
  } catch (error) {
    console.error('Unable to refresh OCBC360 estimate:', error);
    renderBalances({
      status: 'error',
      message: 'Could not read the active page. Open your OCBC account page and refresh.'
    });
  } finally {
    refreshButton.disabled = false;
  }
};

document.getElementById('refresh-button').addEventListener('click', displayBalances);
displayBalances();
