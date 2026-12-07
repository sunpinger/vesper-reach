// The DOM heads-up display: resource readouts, the survey log, the scanner bar and the small
// prompts. Keeping text in DOM rather than the canvas gives crisp type at any window size.
export function createHUD() {
  const elements = {
    fuelLabel: document.getElementById('fuel-label'),
    hullLabel: document.getElementById('hull-label'),
    fuel: document.getElementById('fuel-fill'),
    fuelValue: document.getElementById('fuel-val'),
    hull: document.getElementById('hull-fill'),
    hullValue: document.getElementById('hull-val'),
    data: document.getElementById('data-val'),
    credits: document.getElementById('credits-val'),
    objective: document.getElementById('objective-text'),
    progress: document.getElementById('objective-progress'),
    log: document.getElementById('log-list'),
    scanTarget: document.getElementById('scan-target'),
    scanFill: document.getElementById('scan-fill'),
    scanHint: document.getElementById('scan-hint'),
    toast: document.getElementById('toast'),
    toastTitle: document.getElementById('toast-title'),
    toastSub: document.getElementById('toast-sub'),
    prompt: document.getElementById('prompt'),
    commandbar: document.getElementById('commandbar'),
    promptKey: document.getElementById('prompt-key'),
    promptText: document.getElementById('prompt-text'),
    boot: document.getElementById('boot'),
    topbar: document.getElementById('topbar'),
    objectiveBox: document.getElementById('objective'),
    contractsBox: document.getElementById('contracts'),
    logBox: document.getElementById('log'),
    scannerBox: document.getElementById('scanner'),
  };
  let toastTimer = 0;
  let lastLogSignature = '';

  function renderLog(entries) {
    const signature = entries.slice(0, 4).map((entry) => entry.name + entry.detail).join('|');
    if (signature === lastLogSignature) return;
    lastLogSignature = signature;
    elements.log.innerHTML = '';
    for (const entry of entries.slice(0, 4)) {
      const item = document.createElement('li');
      const time = document.createElement('time');
      time.textContent = entry.time ?? '--:--';
      const body = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = entry.name;
      const detail = document.createElement('em');
      detail.textContent = entry.detail;
      body.append(name, detail);
      const gain = document.createElement('span');
      gain.className = 'gain';
      gain.textContent = entry.reward ? `+${entry.reward}` : '';
      item.append(time, body, gain);
      elements.log.append(item);
    }
  }

  return {
    elements,
    sync(world) {
      const ship = world.ship;
      const surface = world.mode === 'surface';
      elements.fuelLabel.textContent = surface ? 'BATTERY' : 'FUEL';
      elements.hullLabel.textContent = surface ? 'DRILL' : 'HULL';
      elements.commandbar.innerHTML = surface
        ? '<span><kbd>A D</kbd>DRIVE</span><span><kbd>SPACE</kbd>DRILL</span><span><kbd>E</kbd>EXIT</span><span><kbd>M</kbd>CHART</span>'
        : '<span><kbd>W</kbd>THRUST</span><span><kbd>SPACE</kbd>SCAN</span><span><kbd>E</kbd>LAND</span><span><kbd>M</kbd>CHART</span><span><kbd>SHIFT</kbd>BOOST</span>';
      elements.fuel.style.width = `${Math.max(0, ship.fuel)}%`;
      elements.fuelValue.textContent = `${Math.round(ship.fuel)}%`;
      elements.hull.style.width = `${Math.max(0, ship.hull)}%`;
      elements.hullValue.textContent = `${Math.round(ship.hull)}%`;
      elements.data.textContent = world.data.toLocaleString('en-US');
      elements.credits.textContent = world.credits.toLocaleString('en-US');
      const scanned = world.system.scannedCount;
      elements.progress.textContent = `${String(scanned).padStart(2, '0')} / 07`;
      elements.objective.textContent = scanned >= 7 ? 'Return to Wayfarer Station' : 'Chart the Vesper Reach';
      renderLog(world.log);
    },
    setScan(body, progress, hint) {
      elements.scanTarget.textContent = body ? body.name : 'NO TARGET';
      elements.scanFill.style.width = `${Math.min(100, progress * 100)}%`;
      elements.scanHint.textContent = hint;
    },
    toast(entry) {
      elements.toastTitle.textContent = entry.name;
      elements.toastSub.textContent = `${entry.detail}${entry.reward ? ` · +${entry.reward} data` : ''}`;
      elements.toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => elements.toast.classList.remove('show'), 3400);
    },
    prompt(key, text) {
      if (!key) {
        elements.prompt.classList.remove('show');
        return;
      }
      elements.promptKey.textContent = key;
      elements.promptText.textContent = text;
      elements.prompt.classList.add('show');
    },
    setVisible(visible) {
      const display = visible ? '' : 'none';
      elements.topbar.style.display = display;
      elements.objectiveBox.style.display = display;
      elements.contractsBox.style.display = display;
      elements.logBox.style.display = display;
      elements.scannerBox.style.display = display;
      elements.commandbar.style.display = display;
    },
    setBoot(hidden) {
      elements.boot.classList.toggle('hide', hidden);
    },
  };
}
