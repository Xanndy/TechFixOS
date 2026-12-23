// TechFix OS — Lógica Completa (Offline-First com LocalStorage para Web e APK)

const STORAGE_KEY_CLIENTS = 'techfix_clients_v1';
const STORAGE_KEY_ORDERS = 'techfix_orders_v1';
const STORAGE_KEY_THEME = 'techfix_theme_v1';
const STORAGE_KEY_SHOP = 'techfix_shop_v1';

const DEFAULT_SHOP = {
  name: 'TechFix OS',
  phone: '',
  subtitle: 'Assistência & Bancada',
  signatureDataUrl: '',
  warrantyMonths: 1
};

function getShopWarrantyMonths() {
  const m = Number(state.shop && state.shop.warrantyMonths);
  return (!isNaN(m) && m >= 1) ? Math.floor(m) : 1;
}

function getShopWarrantyDays() {
  return getShopWarrantyMonths() * 30;
}

function getShopWarrantyLabel() {
  const m = getShopWarrantyMonths();
  return m === 1 ? '1 mês (30 dias)' : `${m} meses (${m * 30} dias)`;
}

const STATUS_OPTIONS = [
  'Aguardando Orçamento',
  'Aprovado / Em Manutenção',
  'Aguardando Peça',
  'Pronto para Retirada',
  'Entregue',
  'Cancelado'
];

const CHECKLIST_ITEMS = [
  'Liga normalmente',
  'Tela sem trincos',
  'Touch funcionando',
  'Câmera frontal/traseira',
  'Áudio / Microfone',
  'Conector de carga',
  'Gaveta de chip / SD'
];

let state = {
  tab: 'dashboard',
  search: '',
  osFilter: 'Todas',
  warrantyFilter: 'Todas',
  financeFilter: 'all',
  clients: [],
  orders: [],
  shop: { ...DEFAULT_SHOP },
  theme: 'dark'
};

function init() {
  const savedClients = localStorage.getItem(STORAGE_KEY_CLIENTS);
  const savedOrders = localStorage.getItem(STORAGE_KEY_ORDERS);
  const savedTheme = 'dark';
  const savedShop = localStorage.getItem(STORAGE_KEY_SHOP);

  state.clients = savedClients ? JSON.parse(savedClients) : [];
  state.orders = savedOrders ? JSON.parse(savedOrders) : [];
  state.shop = savedShop ? { ...DEFAULT_SHOP, ...JSON.parse(savedShop) } : { ...DEFAULT_SHOP };
  state.theme = savedTheme;

  applyShopBranding();
  applyTheme();
  render();
}

function saveClients() {
  localStorage.setItem(STORAGE_KEY_CLIENTS, JSON.stringify(state.clients));
}

function saveOrders() {
  localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(state.orders));
}

function saveShop() {
  localStorage.setItem(STORAGE_KEY_SHOP, JSON.stringify(state.shop));
  applyShopBranding();
}

function applyShopBranding() {
  const shopName = (state.shop && state.shop.name ? state.shop.name : DEFAULT_SHOP.name).trim() || DEFAULT_SHOP.name;
  const shopPhone = (state.shop && state.shop.phone ? state.shop.phone : '').trim();
  const desktopTitle = document.getElementById('brand-title-desktop');
  const mobileTitle = document.getElementById('brand-title-mobile');
  const desktopPhone = document.getElementById('brand-phone-desktop');

  if (desktopTitle) desktopTitle.textContent = shopName;
  if (mobileTitle) mobileTitle.textContent = shopName;
  if (desktopPhone) {
    desktopPhone.textContent = shopPhone ? `Contato: ${shopPhone}` : (state.shop.subtitle || DEFAULT_SHOP.subtitle);
  }
  document.title = `${shopName} — Gestão de Assistência Técnica`;
}

async function exportBackupJson() {
  const payload = {
    app: 'TechFix OS',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      clients: state.clients,
      orders: state.orders,
      shop: state.shop,
      theme: state.theme
    }
  };

  const jsonStr = JSON.stringify(payload, null, 2);
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `techfix-backup-${dateStr}.json`;

  if (window.Capacitor && window.Capacitor.isNativePlatform()) {
    try {
      backupExportPlugin ||= window.Capacitor.registerPlugin('BackupExport');
      const result = await backupExportPlugin.saveBackup({ fileName, content: jsonStr });
      if (result.saved) {
        showToast('Backup salvo com sucesso!');
      } else {
        showToast('Salvamento do backup cancelado.');
      }
    } catch (error) {
      console.error('Não foi possível salvar o backup:', error);
      showToast('Não foi possível salvar o backup.');
    }
    return;
  }

  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast('Backup exportado com sucesso!');
}

let backupExportPlugin;

function triggerBackupImport() {
  const input = document.getElementById('backup-file-input');
  if (!input) return;
  input.value = '';
  input.click();
}

function handleBackupFileImport(event) {
  const file = event && event.target && event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      const source = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

      const clients = Array.isArray(source.clients) ? source.clients : null;
      const orders = Array.isArray(source.orders) ? source.orders : null;

      if (!clients || !orders) {
        showToast('Arquivo de backup inválido: faltam clientes ou ordens.');
        return;
      }

      if (!confirm(`Importar backup substituirá os dados atuais (${state.clients.length} clientes e ${state.orders.length} OS). Deseja continuar?`)) {
        return;
      }

      state.clients = clients;
      state.orders = orders;
      state.shop = source.shop && typeof source.shop === 'object'
        ? { ...DEFAULT_SHOP, ...source.shop }
        : { ...DEFAULT_SHOP };
      state.theme = 'dark';

      saveClients();
      saveOrders();
      saveShop();
      localStorage.setItem(STORAGE_KEY_THEME, state.theme);

      applyShopBranding();
      applyTheme();
      render();
      showToast(`Backup restaurado (${clients.length} clientes, ${orders.length} OS)!`);
    } catch (err) {
      showToast('Erro ao ler o arquivo JSON de backup.');
    }
  };
  reader.readAsText(file);
}

function openShopSettingsModal() {
  const s = state.shop || { ...DEFAULT_SHOP };
  openModal(`
    <form onsubmit="saveShopSettingsForm(event)" class="p-5 md:p-6 space-y-4 text-slate-100">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-blue-600/20 text-sky-400 flex items-center justify-center">
            <i data-lucide="store" class="w-5 h-5"></i>
          </div>
          <div>
            <h3 class="text-lg font-bold">Dados da Assistência</h3>
            <p class="text-xs text-slate-400">Edite o nome e o número de telefone da assistência exibidos no app e nos recibos.</p>
          </div>
        </div>
        <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <div>
        <label for="shop-name" class="block text-xs font-medium text-slate-400 mb-1">Nome da Assistência *</label>
        <input id="shop-name" required value="${s.name || ''}" placeholder="Ex: TechFix Assistência / Pelotas Cell"
          class="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="shop-phone" class="block text-xs font-medium text-slate-400 mb-1">Número de Telefone da Assistência</label>
          <input id="shop-phone" value="${s.phone || ''}" placeholder="Ex: (53) 99999-8888"
            class="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
        </div>
        <div>
          <label for="shop-warranty-months" class="block text-xs font-medium text-slate-400 mb-1">Tempo de Garantia (meses) *</label>
          <input id="shop-warranty-months" type="number" min="1" max="60" step="1" required value="${s.warrantyMonths || 1}"
            class="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
        </div>
      </div>
      <p class="text-[11px] text-slate-500 -mt-2">O telefone aparece no cabeçalho e recibo. O tempo de garantia em meses é aplicado automaticamente nas OS, no painel e no termo impresso.</p>

      <div class="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] text-amber-300 flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span> Início (1)</span>
          <label class="block text-xs font-medium text-slate-300">Assinatura da Empresa (S Pen / Toque / Mouse)</label>
          <button type="button" onclick="clearSignaturePad()" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-medium">
            <i data-lucide="eraser" class="w-3.5 h-3.5"></i>
            Limpar Campo
          </button>
        </div>
        <div class="relative bg-white rounded-xl border border-slate-700 overflow-hidden">
          <canvas id="shop-signature-canvas" width="520" height="165" class="w-full h-40 block touch-none select-none cursor-crosshair"></canvas>
          <div class="pointer-events-none absolute inset-x-8 bottom-7 border-b border-slate-500"></div>
          <div class="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[11px] text-slate-500">Assine sobre a linha com a S Pen</div>
        </div>
        <input id="shop-signature-data" type="hidden" value="${s.signatureDataUrl || ''}" />
        <p class="text-[11px] text-slate-500">Assine diretamente no campo com a S Pen e clique em <strong>Salvar Dados</strong> para gravar e exibir no recibo da OS.</p>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800">Cancelar</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20">
          Salvar Dados
        </button>
      </div>
    </form>
  `);
}

let sigPadState = {
  drawing: false,
  lastX: 0,
  lastY: 0,
  hasStroke: false
};

function getCanvasPoint(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (evt.clientX - rect.left) * scaleX,
    y: (evt.clientY - rect.top) * scaleY
  };
}

function syncSignaturePadToHidden(canvas) {
  const hidden = document.getElementById('shop-signature-data');
  if (!hidden || !canvas) return;
  hidden.value = sigPadState.hasStroke ? canvas.toDataURL('image/png') : '';
}

function initSignaturePadIfPresent() {
  const canvas = document.getElementById('shop-signature-canvas');
  const hidden = document.getElementById('shop-signature-data');
  if (!canvas || !hidden) return;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  sigPadState = { drawing: false, lastX: 0, lastY: 0, hasStroke: false };

  if (hidden.value) {
    const img = new Image();
    img.onload = function() {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      sigPadState.hasStroke = true;
    };
    img.src = hidden.value;
  }

  canvas.onpointerdown = function(evt) {
    evt.preventDefault();
    canvas.setPointerCapture(evt.pointerId);
    const pt = getCanvasPoint(canvas, evt);
    sigPadState.drawing = true;
    sigPadState.lastX = pt.x;
    sigPadState.lastY = pt.y;
    sigPadState.hasStroke = true;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
  };

  canvas.onpointermove = function(evt) {
    if (!sigPadState.drawing) return;
    evt.preventDefault();
    const pt = getCanvasPoint(canvas, evt);
    ctx.beginPath();
    ctx.moveTo(sigPadState.lastX, sigPadState.lastY);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = evt.pointerType === 'pen' ? 2.6 : 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    sigPadState.lastX = pt.x;
    sigPadState.lastY = pt.y;
    syncSignaturePadToHidden(canvas);
  };

  const stopDraw = function(evt) {
    if (!sigPadState.drawing) return;
    sigPadState.drawing = false;
    if (evt && evt.pointerId !== undefined && canvas.hasPointerCapture(evt.pointerId)) {
      canvas.releasePointerCapture(evt.pointerId);
    }
    syncSignaturePadToHidden(canvas);
  };

  canvas.onpointerup = stopDraw;
  canvas.onpointercancel = stopDraw;
}

function clearSignaturePad() {
  const canvas = document.getElementById('shop-signature-canvas');
  const hidden = document.getElementById('shop-signature-data');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  sigPadState.drawing = false;
  sigPadState.hasStroke = false;
  if (hidden) hidden.value = '';
}

let patternPadState = {
  drawing: false,
  sequence: [],
  pointer: null,
  hasPattern: false,
  saved: false
};

const PATTERN_GRID_COORDS = [
  { id: 1, nx: 0.2, ny: 0.2 },
  { id: 2, nx: 0.5, ny: 0.2 },
  { id: 3, nx: 0.8, ny: 0.2 },
  { id: 4, nx: 0.2, ny: 0.5 },
  { id: 5, nx: 0.5, ny: 0.5 },
  { id: 6, nx: 0.8, ny: 0.5 },
  { id: 7, nx: 0.2, ny: 0.8 },
  { id: 8, nx: 0.5, ny: 0.8 },
  { id: 9, nx: 0.8, ny: 0.8 }
];

function togglePasscodeMode(mode) {
  const textWrap = document.getElementById('os-passcode-text-wrap');
  const drawWrap = document.getElementById('os-passcode-draw-wrap');
  const btnText = document.getElementById('mode-passcode-text');
  const btnDraw = document.getElementById('mode-passcode-draw');
  if (!textWrap || !drawWrap) return;

  const isDraw = mode === 'pattern';
  textWrap.classList.toggle('hidden', isDraw);
  drawWrap.classList.toggle('hidden', !isDraw);

  if (btnText && btnDraw) {
    btnText.className = `px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
      !isDraw ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900 text-slate-400 border-slate-700'
    }`;
    btnDraw.className = `px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
      isDraw ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'
    }`;
  }
  if (isDraw) initPatternPadIfPresent();
}

function getPatternNodes(canvas) {
  return PATTERN_GRID_COORDS.map(n => ({
    id: n.id,
    x: n.nx * canvas.width,
    y: n.ny * canvas.height
  }));
}

function drawPatternCanvas(canvas, sequence = [], pointer = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const nodes = getPatternNodes(canvas);
  const radius = Math.max(12, Math.min(canvas.width, canvas.height) * 0.065);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pts = sequence.map(id => nodes.find(n => n.id === id)).filter(Boolean);
  if (pts.length > 0) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    if (pointer && patternPadState.drawing) ctx.lineTo(pointer.x, pointer.y);
    ctx.strokeStyle = patternPadState.saved ? '#10b981' : '#06b6d4';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  const startNodeId = sequence.length > 0 ? sequence[0] : null;

  nodes.forEach(node => {
    const isStart = startNodeId === node.id;
    const active = sequence.includes(node.id);

    ctx.beginPath();
    ctx.arc(node.x, node.y, isStart ? radius * 1.65 : radius * 1.45, 0, Math.PI * 2);
    if (isStart) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
    } else if (active) {
      ctx.fillStyle = patternPadState.saved ? 'rgba(16, 185, 129, 0.18)' : 'rgba(6, 182, 212, 0.16)';
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
    }
    ctx.fill();

    ctx.beginPath();
    ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
    if (isStart) {
      ctx.strokeStyle = '#fbbf24';
    } else if (active) {
      ctx.strokeStyle = patternPadState.saved ? '#34d399' : '#22d3ee';
    } else {
      ctx.strokeStyle = '#475569';
    }
    ctx.lineWidth = isStart ? 3.5 : 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(node.x, node.y, isStart ? 9 : (active ? 6 : 4), 0, Math.PI * 2);
    if (isStart) {
      ctx.fillStyle = '#f59e0b';
    } else if (active) {
      ctx.fillStyle = '#10b981';
    } else {
      ctx.fillStyle = '#94a3b8';
    }
    ctx.fill();

    if (isStart) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', node.x, node.y + 0.5);
    }
  });
}

function updatePatternStatusBadge() {
  const badge = document.getElementById('os-pattern-status');
  if (!badge) return;
  if (!patternPadState.sequence.length) {
    badge.textContent = 'Sem desenho';
    badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700';
  } else if (patternPadState.saved) {
    badge.textContent = 'Salvo e travado';
    badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
  } else {
    badge.textContent = 'Rascunho (clique Salvar)';
    badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30';
  }
}

function syncPatternPadToFields(canvas) {
  const hiddenData = document.getElementById('os-pattern-data');
  const hiddenSeq = document.getElementById('os-pattern-seq');
  const label = document.getElementById('os-pattern-label');
  const seqText = patternPadState.sequence.join(' → ');

  if (hiddenSeq) hiddenSeq.value = seqText;
  if (label) label.textContent = seqText ? `Sequência: ${seqText}` : 'Nenhum ponto desenhado';
  if (hiddenData && canvas) {
    hiddenData.value = patternPadState.sequence.length ? canvas.toDataURL('image/png') : '';
  }
  updatePatternStatusBadge();
}

function savePatternDrawing() {
  const canvas = document.getElementById('os-pattern-canvas');
  if (!patternPadState.sequence.length) {
    showToast('Desenhe o padrão antes de salvar.');
    return;
  }
  patternPadState.drawing = false;
  patternPadState.pointer = null;
  patternPadState.saved = true;
  patternPadState.hasPattern = true;
  drawPatternCanvas(canvas, patternPadState.sequence, null);
  syncPatternPadToFields(canvas);
  showToast('Desenho da senha salvo e travado!');
}

function initPatternPadIfPresent() {
  const canvas = document.getElementById('os-pattern-canvas');
  const hiddenSeq = document.getElementById('os-pattern-seq');
  const hiddenData = document.getElementById('os-pattern-data');
  if (!canvas || !hiddenSeq || !hiddenData) return;

  const initialSeq = hiddenSeq.value
    ? hiddenSeq.value.split('→').map(s => Number(s.trim())).filter(n => n >= 1 && n <= 9)
    : [];

  patternPadState = {
    drawing: false,
    sequence: initialSeq,
    pointer: null,
    hasPattern: initialSeq.length > 0,
    saved: initialSeq.length > 0
  };

  if (initialSeq.length > 0) {
    drawPatternCanvas(canvas, initialSeq, null);
    syncPatternPadToFields(canvas);
  } else if (hiddenData.value) {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = hiddenData.value;
    updatePatternStatusBadge();
  } else {
    drawPatternCanvas(canvas, [], null);
    updatePatternStatusBadge();
  }

  const hitThreshold = Math.max(24, canvas.width * 0.09);
  const findHit = pt => getPatternNodes(canvas).find(n => Math.hypot(pt.x - n.x, pt.y - n.y) <= hitThreshold);

  canvas.onpointerdown = evt => {
    if (patternPadState.saved && patternPadState.sequence.length > 0) {
      return;
    }
    evt.preventDefault();
    canvas.setPointerCapture(evt.pointerId);
    const pt = getCanvasPoint(canvas, evt);
    const hit = findHit(pt);
    patternPadState.drawing = true;
    patternPadState.sequence = hit ? [hit.id] : [];
    patternPadState.pointer = pt;
    drawPatternCanvas(canvas, patternPadState.sequence, pt);
  };

  canvas.onpointermove = evt => {
    if (!patternPadState.drawing) return;
    evt.preventDefault();
    const pt = getCanvasPoint(canvas, evt);
    const hit = findHit(pt);
    if (hit && !patternPadState.sequence.includes(hit.id)) {
      patternPadState.sequence.push(hit.id);
    }
    patternPadState.pointer = pt;
    drawPatternCanvas(canvas, patternPadState.sequence, pt);
  };

  const finishDraw = evt => {
    if (!patternPadState.drawing) return;
    patternPadState.drawing = false;
    patternPadState.pointer = null;
    if (evt && evt.pointerId !== undefined && canvas.hasPointerCapture(evt.pointerId)) {
      canvas.releasePointerCapture(evt.pointerId);
    }
    drawPatternCanvas(canvas, patternPadState.sequence, null);
    syncPatternPadToFields(canvas);
  };

  canvas.onpointerup = finishDraw;
  canvas.onpointercancel = finishDraw;
}

function clearPatternPad() {
  if (!confirm('Tem certeza que deseja limpar o desenho da senha?')) return;
  const canvas = document.getElementById('os-pattern-canvas');
  patternPadState = { drawing: false, sequence: [], pointer: null, hasPattern: false, saved: false };
  drawPatternCanvas(canvas, [], null);
  syncPatternPadToFields(canvas);
  showToast('Desenho da senha limpo.');
}

function saveShopSettingsForm(e) {
  e.preventDefault();
  const nameInput = document.getElementById('shop-name').value.trim();
  const phoneInput = document.getElementById('shop-phone').value.trim();
  const sigCanvas = document.getElementById('shop-signature-canvas');
  if (sigCanvas) syncSignaturePadToHidden(sigCanvas);
  const sigInput = document.getElementById('shop-signature-data');
  const warrantyInput = document.getElementById('shop-warranty-months');
  const parsedMonths = warrantyInput ? Math.max(1, Math.floor(Number(warrantyInput.value || 1))) : getShopWarrantyMonths();
  state.shop = {
    ...(state.shop || DEFAULT_SHOP),
    name: nameInput || DEFAULT_SHOP.name,
    phone: phoneInput,
    warrantyMonths: parsedMonths,
    signatureDataUrl: sigInput ? sigInput.value : (state.shop.signatureDataUrl || '')
  };
  saveShop();
  closeModal();
  showToast('Dados da assistência salvos!');
  render();
}

function formatClientAddress(c) {
  if (!c || !c.hasAddress) return '';
  const parts = [];
  if (c.street) parts.push(c.street);
  if (c.number) parts.push(`nº ${c.number}`);
  if (c.neighborhood) parts.push(`- ${c.neighborhood}`);
  return parts.join(', ').replace(', -', ' -').trim();
}

function applyTheme() {
  document.documentElement.classList.add('dark');
  document.body.className = 'bg-slate-950 text-slate-100 antialiased selection:bg-blue-600 selection:text-white min-h-screen flex flex-col md:flex-row';
  lucide.createIcons();
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  toast.classList.remove('hidden');
  lucide.createIcons();
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

function navigate(tab) {
  state.tab = tab;
  render();
}

function handleSearch(val) {
  state.search = val.toLowerCase().trim();
  render();
}

function formatMoney(val) {
  return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDateBR(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function getClient(id) {
  return state.clients.find(c => c.id === id) || { name: 'Cliente Removido', phone: '' };
}

function calcOrderTotal(os) {
  if (os.warrantyFrom) return 0;
  return Math.max(0, Number(os.servicePrice || 0) - Number(os.discount || 0));
}

function calcOrderProfit(os) {
  if (os.warrantyFrom) return -Number(os.partCost || 0);
  return calcOrderTotal(os) - Number(os.partCost || 0);
}

function getWarrantyInfo(os) {
  const totalDays = getShopWarrantyDays();
  if (os.status !== 'Entregue' || !os.deliveredAt) {
    return { active: false, status: 'none', daysLeft: 0, totalDays, expiresAt: '' };
  }
  const delivered = new Date(os.deliveredAt + 'T00:00:00');
  const expires = new Date(delivered);
  expires.setMonth(expires.getMonth() + getShopWarrantyMonths());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = expires.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const expiresAt = expires.toISOString().split('T')[0];

  if (daysLeft >= 0) {
    return {
      active: true,
      status: daysLeft <= 5 ? 'expiring' : 'active',
      daysLeft,
      totalDays,
      expiresAt
    };
  }
  return { active: false, status: 'expired', daysLeft: 0, totalDays, expiresAt };
}

function getStatusBadge(status) {
  const map = {
    'Aguardando Orçamento': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    'Aprovado / Em Manutenção': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    'Aguardando Peça': 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    'Pronto para Retirada': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    'Entregue': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    'Cancelado': 'bg-rose-500/15 text-rose-400 border-rose-500/30'
  };
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${map[status] || 'bg-slate-800 text-slate-300 border-slate-700'}">${status}</span>`;
}

function getWarrantyBadge(os) {
  const w = getWarrantyInfo(os);
  if (w.status === 'none') return `<span class="text-xs text-slate-500">Inicia na entrega</span>`;
  if (w.status === 'active') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
      <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Em Garantia (${w.daysLeft}d)
    </span>`;
  }
  if (w.status === 'expiring') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
      <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Vence em ${w.daysLeft}d
    </span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/15 text-rose-400 border border-rose-500/30">
    Garantia Expirada
  </span>`;
}

function filterOrdersList(list) {
  if (!state.search) return list;
  return list.filter(os => {
    const client = getClient(os.clientId);
    const addr = formatClientAddress(client);
    const haystack = `${os.id} ${os.brand} ${os.model} ${os.problem} ${client.name} ${client.phone} ${addr}`.toLowerCase();
    return haystack.includes(state.search);
  });
}

function updateNavStyles() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === state.tab;
    btn.className = `nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      active
        ? 'bg-blue-600/15 text-sky-400 border border-blue-500/30'
        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
    }`;
  });
  document.querySelectorAll('.mob-btn').forEach(btn => {
    const active = btn.dataset.tab === state.tab;
    btn.className = `mob-btn flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
      active ? 'text-sky-400' : 'text-slate-400'
    }`;
  });
}

function cardClass() {
  return state.theme === 'dark'
    ? 'bg-slate-900 border border-slate-800 rounded-2xl'
    : 'bg-white border border-slate-200 rounded-2xl shadow-sm';
}

function render() {
  updateNavStyles();
  const container = document.getElementById('app-view');

  if (state.tab === 'dashboard') container.innerHTML = renderDashboard();
  else if (state.tab === 'orders') container.innerHTML = renderOrders();
  else if (state.tab === 'warranty') container.innerHTML = renderWarranty();
  else if (state.tab === 'clients') container.innerHTML = renderClients();
  else if (state.tab === 'finance') container.innerHTML = renderFinance();
  else if (state.tab === 'reset') container.innerHTML = renderResetCenter();

  lucide.createIcons();
}

function renderDashboard() {
  const openOrders = state.orders.filter(o => !['Entregue', 'Cancelado'].includes(o.status));
  const readyOrders = state.orders.filter(o => o.status === 'Pronto para Retirada');
  const activeWarranties = state.orders.filter(o => getWarrantyInfo(o).active);
  const expiringWarranties = state.orders.filter(o => getWarrantyInfo(o).status === 'expiring');
  const pendingApproval = state.orders.filter(o => o.status === 'Aguardando Orçamento');

  const monthlyRevenue = state.orders
    .filter(o => o.status !== 'Cancelado')
    .reduce((acc, o) => acc + calcOrderTotal(o), 0);

  const recentOrders = filterOrdersList(state.orders).slice(0, 6);

  return `
    <div class="hidden sm:flex justify-end">
      <button onclick="openNewOSModal()" class="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/20">
        <i data-lucide="plus" class="w-4 h-4"></i>
        Abrir Nova OS
      </button>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      <div class="${cardClass()} p-4 md:p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-400">Em Bancada</span>
          <div class="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
            <i data-lucide="wrench" class="w-4 h-4"></i>
          </div>
        </div>
        <p class="text-2xl md:text-3xl font-bold mt-2">${openOrders.length}</p>
        <p class="text-xs text-slate-400 mt-1">${pendingApproval.length} aguardando orçamento</p>
      </div>

      <div class="${cardClass()} p-4 md:p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-400">Prontos Retirada</span>
          <div class="w-8 h-8 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            <i data-lucide="check-circle" class="w-4 h-4"></i>
          </div>
        </div>
        <p class="text-2xl md:text-3xl font-bold mt-2 text-cyan-400">${readyOrders.length}</p>
        <p class="text-xs text-slate-400 mt-1">Avisar cliente no WhatsApp</p>
      </div>

      <div class="${cardClass()} p-4 md:p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-400">Garantia Ativa</span>
          <div class="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <i data-lucide="shield-check" class="w-4 h-4"></i>
          </div>
        </div>
        <p class="text-2xl md:text-3xl font-bold mt-2 text-emerald-400">${activeWarranties.length}</p>
        <p class="text-xs text-slate-400 mt-1">${expiringWarranties.length} vencendo em ≤ 5 dias</p>
      </div>

      <div class="${cardClass()} p-4 md:p-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-400">Faturamento Total</span>
          <div class="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
            <i data-lucide="dollar-sign" class="w-4 h-4"></i>
          </div>
        </div>
        <p class="text-xl md:text-2xl font-bold mt-2">${formatMoney(monthlyRevenue)}</p>
        <p class="text-xs text-slate-400 mt-1">${state.orders.length} ordens registradas</p>
      </div>
    </div>

    <div class="${cardClass()} overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <h3 class="font-semibold text-base">Últimas Ordens de Serviço</h3>
        <button onclick="navigate('orders')" class="text-xs font-medium text-sky-400 hover:underline">Ver todas →</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-950/50 text-slate-400 text-xs uppercase">
            <tr>
              <th class="px-4 py-3">OS</th>
              <th class="px-4 py-3">Cliente / Aparelho</th>
              <th class="px-4 py-3">Status Rápido</th>
              <th class="px-4 py-3">Garantia (${getShopWarrantyMonths()}m)</th>
              <th class="px-4 py-3 text-right">Total</th>
              <th class="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            ${recentOrders.length === 0 ? `
              <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400 text-xs">Nenhuma Ordem de Serviço cadastrada.</td></tr>
            ` : recentOrders.map(os => {
              const client = getClient(os.clientId);
              return `
                <tr class="hover:bg-slate-800/30 transition-colors">
                  <td class="px-4 py-3.5 font-mono text-xs font-semibold text-sky-400">${os.id}</td>
                  <td class="px-4 py-3.5">
                    <div class="font-medium">${client.name}</div>
                    <div class="text-xs text-slate-400">${os.brand} ${os.model} • ${os.problem.slice(0, 38)}</div>
                  </td>
                  <td class="px-4 py-3.5">
                    <select onchange="quickChangeStatus('${os.id}', this.value)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 outline-none focus:border-blue-500">
                      ${STATUS_OPTIONS.map(st => `<option value="${st}" ${os.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                  <td class="px-4 py-3.5">${getWarrantyBadge(os)}</td>
                  <td class="px-4 py-3.5 text-right font-semibold">${formatMoney(calcOrderTotal(os))}</td>
                  <td class="px-4 py-3.5 text-right">
                    <div class="inline-flex items-center gap-1">
                      <button onclick="openReceiptModal('${os.id}')" title="Recibo / Imprimir" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300">
                        <i data-lucide="printer" class="w-4 h-4"></i>
                      </button>
                      <button onclick="openEditOSModal('${os.id}')" title="Editar OS" class="p-1.5 rounded-lg hover:bg-slate-800 text-sky-400">
                        <i data-lucide="edit-3" class="w-4 h-4"></i>
                      </button>
                      <button onclick="deleteOrder('${os.id}')" title="Excluir OS" class="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderOrders() {
  const filters = ['Todas', ...STATUS_OPTIONS];
  let list = filterOrdersList(state.orders);
  if (state.osFilter !== 'Todas') {
    list = list.filter(o => o.status === state.osFilter);
  }
  const shopName = (state.shop && state.shop.name ? state.shop.name : DEFAULT_SHOP.name);

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-bold tracking-tight">Ordens de Serviço (OS)</h2>
        <p class="text-sm text-slate-400">Gerencie diagnósticos, checklists, status e recibos de entrega.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button onclick="openNewOSModal()" class="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/20">
          <i data-lucide="plus" class="w-4 h-4"></i>
          Nova Ordem de Serviço
        </button>
      </div>
    </div>

    <div class="flex items-center gap-2 overflow-x-auto pb-1">
      ${filters.map(f => `
        <button onclick="state.osFilter='${f}'; render()" class="px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors ${
          state.osFilter === f
            ? 'bg-blue-600 text-white border-blue-500'
            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
        }">${f}</button>
      `).join('')}
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${list.length === 0 ? `
        <div class="${cardClass()} p-8 text-center col-span-full">
          <p class="text-slate-400 text-sm">Nenhuma Ordem de Serviço encontrada.</p>
        </div>
      ` : list.map(os => {
        const client = getClient(os.clientId);
        const w = getWarrantyInfo(os);
        return `
          <div class="${cardClass()} p-5 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-500/15 text-sky-400">${os.id}</span>
                    ${os.warrantyFrom ? `<span class="text-[11px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">Retorno Garantia (${os.warrantyFrom})</span>` : ''}
                  </div>
                  <h3 class="font-bold text-base mt-1.5">${os.brand} ${os.model} <span class="text-xs font-normal text-slate-400">(${os.color || 'Cor N/I'})</span></h3>
                  <p class="text-xs text-slate-400 mt-0.5">Cliente: <strong class="text-slate-200">${client.name}</strong> • Entrada: ${formatDateBR(os.createdAt)}</p>
                </div>
                <div class="text-right">
                  ${getStatusBadge(os.status)}
                  <div class="mt-1.5">${getWarrantyBadge(os)}</div>
                </div>
              </div>
              <div class="mt-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs space-y-1">
                <p><span class="text-slate-400">Defeito:</span> ${os.problem}</p>
                ${os.diagnosis ? `<p><span class="text-slate-400">Laudo:</span> ${os.diagnosis}</p>` : ''}
                ${os.partsUsed ? `<p><span class="text-slate-400">Peça:</span> ${os.partsUsed}</p>` : ''}
              </div>
            </div>
            <div class="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-[11px] text-slate-400 block">Valor ao Cliente</span>
                <span class="text-base font-bold text-emerald-400">${formatMoney(calcOrderTotal(os))}</span>
                <span class="text-[11px] text-slate-500 ml-1">(${os.paymentMethod})</span>
              </div>
              <div class="flex items-center gap-1.5">
                ${client.phone ? `
                  <a href="https://wa.me/${client.phone.replace(/\D/g,'')}?text=${encodeURIComponent(`Olá ${client.name}! Aqui é da ${shopName}. Sobre seu ${os.brand} ${os.model} (${os.id}): Status atual - ${os.status}. Valor: ${formatMoney(calcOrderTotal(os))}.`)}" target="_blank"
                    class="p-2 rounded-xl bg-emerald-600/15 text-emerald-400 hover:bg-emerald-600/25 border border-emerald-500/30" title="Chamar no WhatsApp">
                    <i data-lucide="message-circle" class="w-4 h-4"></i>
                  </a>
                ` : ''}
                ${w.active ? `
                  <button onclick="triggerWarrantyReturn('${os.id}')" class="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-medium">
                    Acionar Garantia
                  </button>
                ` : ''}
                <button onclick="openReceiptModal('${os.id}')" class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200" title="Comprovante / Recibo">
                  <i data-lucide="printer" class="w-4 h-4"></i>
                </button>
                <button onclick="openEditOSModal('${os.id}')" class="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-sky-400 border border-blue-500/30 text-xs font-medium">
                  Editar
                </button>
                <button onclick="deleteOrder('${os.id}')" class="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30" title="Excluir OS">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderWarranty() {
  const delivered = filterOrdersList(state.orders).filter(o => o.status === 'Entregue');
  const filtered = delivered.filter(o => {
    const w = getWarrantyInfo(o);
    if (state.warrantyFilter === 'Ativas') return w.active;
    if (state.warrantyFilter === 'Expiradas') return !w.active;
    return true;
  });

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-bold tracking-tight">Controle de Garantia (${getShopWarrantyLabel()})</h2>
        <p class="text-sm text-slate-400">Contagem automática a partir da data de entrega ao cliente.</p>
      </div>
      <div class="flex gap-2">
        ${['Todas', 'Ativas', 'Expiradas'].map(f => `
          <button onclick="state.warrantyFilter='${f}'; render()" class="px-3 py-1.5 rounded-xl text-xs font-medium border ${
            state.warrantyFilter === f ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900 text-slate-400 border-slate-800'
          }">${f}</button>
        `).join('')}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${filtered.length === 0 ? `
        <div class="${cardClass()} p-8 text-center col-span-full">
          <p class="text-sm text-slate-400">Nenhuma ordem entregue encontrada nesta categoria.</p>
        </div>
      ` : filtered.map(os => {
        const client = getClient(os.clientId);
        const w = getWarrantyInfo(os);
        const progress = w.active ? Math.min(100, Math.round((w.daysLeft / Math.max(1, w.totalDays || 30)) * 100)) : 0;

        return `
          <div class="${cardClass()} p-5 space-y-4">
            <div class="flex items-start justify-between">
              <div>
                <span class="font-mono text-xs text-sky-400 font-bold">${os.id}</span>
                <h3 class="font-bold text-base">${os.brand} ${os.model}</h3>
                <p class="text-xs text-slate-400">${client.name}</p>
              </div>
              ${getWarrantyBadge(os)}
            </div>
            <div class="text-xs space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <div class="flex justify-between">
                <span class="text-slate-400">Data de Entrega:</span>
                <span class="font-medium">${formatDateBR(os.deliveredAt)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Vencimento (${getShopWarrantyMonths()}m):</span>
                <span class="font-medium">${formatDateBR(w.expiresAt)}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Serviço realizado:</span>
                <span class="font-medium truncate max-w-[150px]">${os.partsUsed || os.problem}</span>
              </div>
            </div>
            <div>
              <div class="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Cobertura restante</span>
                <span>${w.active ? `${w.daysLeft} de ${w.totalDays || 30} dias` : 'Encerrada'}</span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full ${w.status === 'expiring' ? 'bg-amber-500' : 'bg-emerald-500'}" style="width: ${progress}%"></div>
              </div>
            </div>
            <div class="flex items-center justify-between pt-2 border-t border-slate-800">
              <button onclick="openReceiptModal('${os.id}')" class="text-xs text-slate-300 hover:text-white flex items-center gap-1">
                <i data-lucide="file-text" class="w-3.5 h-3.5"></i> Termo / Recibo
              </button>
              ${w.active ? `
                <button onclick="triggerWarrantyReturn('${os.id}')" class="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-semibold">
                  Abrir Retorno R$ 0,00
                </button>
              ` : `<span class="text-xs text-slate-500">Fora do prazo</span>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderClients() {
  const list = state.clients.filter(c => {
    if (!state.search) return true;
    const addr = formatClientAddress(c);
    return `${c.name} ${c.phone} ${c.doc} ${addr}`.toLowerCase().includes(state.search);
  });

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-bold tracking-tight">Clientes Cadastrados</h2>
        <p class="text-sm text-slate-400">Histórico de aparelhos, endereço e contato rápido pelo WhatsApp.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button onclick="openClientModal()" class="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/20">
          <i data-lucide="user-plus" class="w-4 h-4"></i>
          Novo Cliente
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${list.length === 0 ? `
        <div class="${cardClass()} p-8 text-center col-span-full">
          <p class="text-sm text-slate-400">Nenhum cliente cadastrado.</p>
        </div>
      ` : list.map(c => {
        const clientOrders = state.orders.filter(o => o.clientId === c.id);
        const totalSpent = clientOrders.filter(o => o.status !== 'Cancelado').reduce((a, b) => a + calcOrderTotal(b), 0);
        const addr = formatClientAddress(c);

        return `
          <div class="${cardClass()} p-5 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="font-bold text-base">${c.name}</h3>
                  <p class="text-xs text-slate-400 mt-0.5">${c.phone || 'Sem telefone'} ${c.doc ? `• ${c.doc}` : ''}</p>
                </div>
                <button onclick="openClientModal('${c.id}')" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                  <i data-lucide="edit-2" class="w-4 h-4"></i>
                </button>
              </div>
              ${addr ? `
                <p class="text-xs text-slate-300 mt-2 flex items-center gap-1.5 bg-slate-950/50 border border-slate-800/80 px-2.5 py-1.5 rounded-lg">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5 text-sky-400 shrink-0"></i>
                  <span>${addr}</span>
                </p>
              ` : ''}
              ${c.notes ? `<p class="text-xs text-slate-400 mt-2 italic">"${c.notes}"</p>` : ''}
              <div class="mt-3 pt-3 border-t border-slate-800/80">
                <p class="text-[11px] uppercase font-semibold text-slate-400 mb-1.5">Aparelhos (${clientOrders.length})</p>
                <div class="space-y-1">
                  ${clientOrders.length === 0 ? `<p class="text-xs text-slate-500">Nenhum serviço registrado.</p>` : clientOrders.map(o => `
                    <div class="flex items-center justify-between text-xs bg-slate-950/60 px-2.5 py-1.5 rounded-lg">
                      <span><strong>${o.id}</strong> • ${o.brand} ${o.model}</span>
                      <span class="text-slate-400">${o.status}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
            <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div>
                <span class="text-[11px] text-slate-400 block">Total Gasto</span>
                <span class="text-sm font-bold text-emerald-400">${formatMoney(totalSpent)}</span>
              </div>
              <div class="flex gap-2">
                ${c.phone ? `
                  <a href="https://wa.me/${c.phone.replace(/\D/g,'')}" target="_blank" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/15 text-emerald-400 border border-emerald-500/30 text-xs font-medium">
                    <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> WhatsApp
                  </a>
                ` : ''}
                <button onclick="openNewOSModal('${c.id}')" class="px-3 py-1.5 rounded-xl bg-blue-600/20 text-sky-400 border border-blue-500/30 text-xs font-medium">
                  + OS
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderFinance() {
  const validOrders = state.orders.filter(o => o.status !== 'Cancelado');
  const filtered = validOrders.filter(o => {
    if (state.financeFilter === 'paid') return o.paid;
    if (state.financeFilter === 'pending') return !o.paid;
    return true;
  });

  const gross = validOrders.reduce((a, o) => a + calcOrderTotal(o), 0);
  const partsCost = validOrders.reduce((a, o) => a + Number(o.partCost || 0), 0);
  const netProfit = gross - partsCost;
  const pendingAmount = validOrders.filter(o => !o.paid).reduce((a, o) => a + calcOrderTotal(o), 0);

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-bold tracking-tight">Financeiro & Lucro Líquido</h2>
        <p class="text-sm text-slate-400">Controle de entradas, custo de peças, lucro real e pagamentos pendentes.</p>
      </div>
      <div class="flex gap-2">
        ${[
          { id: 'all', label: 'Todos' },
          { id: 'paid', label: 'Pagos' },
          { id: 'pending', label: 'Pendentes' }
        ].map(f => `
          <button onclick="state.financeFilter='${f.id}'; render()" class="px-3 py-1.5 rounded-xl text-xs font-medium border ${
            state.financeFilter === f ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900 text-slate-400 border-slate-800'
          }">${f.label}</button>
        `).join('')}
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      <div class="${cardClass()} p-4">
        <span class="text-xs text-slate-400">Receita Bruta</span>
        <p class="text-xl md:text-2xl font-bold mt-1 text-white">${formatMoney(gross)}</p>
      </div>
      <div class="${cardClass()} p-4">
        <span class="text-xs text-slate-400">Custo de Peças</span>
        <p class="text-xl md:text-2xl font-bold mt-1 text-rose-400">- ${formatMoney(partsCost)}</p>
      </div>
      <div class="${cardClass()} p-4">
        <span class="text-xs text-slate-400">Lucro Líquido</span>
        <p class="text-xl md:text-2xl font-bold mt-1 text-emerald-400">${formatMoney(netProfit)}</p>
      </div>
      <div class="${cardClass()} p-4">
        <span class="text-xs text-slate-400">A Receber (Pendente)</span>
        <p class="text-xl md:text-2xl font-bold mt-1 text-amber-400">${formatMoney(pendingAmount)}</p>
      </div>
    </div>

    <div class="${cardClass()} overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-950/50 text-slate-400 text-xs uppercase">
            <tr>
              <th class="px-4 py-3">OS / Cliente</th>
              <th class="px-4 py-3">Pagamento</th>
              <th class="px-4 py-3 text-right">Peça (Custo)</th>
              <th class="px-4 py-3 text-right">Total Cobrado</th>
              <th class="px-4 py-3 text-right">Lucro</th>
              <th class="px-4 py-3 text-right">Situação</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800">
            ${filtered.length === 0 ? `
              <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400 text-xs">Nenhum lançamento financeiro encontrado.</td></tr>
            ` : filtered.map(os => {
              const client = getClient(os.clientId);
              const total = calcOrderTotal(os);
              const profit = calcOrderProfit(os);
              return `
                <tr class="hover:bg-slate-800/30">
                  <td class="px-4 py-3">
                    <div class="font-medium">${os.id} • ${client.name}</div>
                    <div class="text-xs text-slate-400">${os.brand} ${os.model} (${os.status})</div>
                  </td>
                  <td class="px-4 py-3 text-xs">${os.paymentMethod}</td>
                  <td class="px-4 py-3 text-right text-rose-400">${formatMoney(os.partCost)}</td>
                  <td class="px-4 py-3 text-right font-semibold">${formatMoney(total)}</td>
                  <td class="px-4 py-3 text-right font-semibold ${profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${formatMoney(profit)}</td>
                  <td class="px-4 py-3 text-right">
                    ${os.paid
                      ? `<span class="px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Pago</span>`
                      : `<button onclick="markOrderPaid('${os.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30">Baixar Pagamento</button>`
                    }
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderResetCenter() {
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-bold tracking-tight text-rose-400">Central de Reset e Limpeza</h2>
        <p class="text-sm text-slate-400">Faça backup/restauração em JSON ou, para resetar, digite <strong class="text-white font-mono">Reset</strong> (maiúscula, minúscula ou mista).</p>
      </div>
    </div>

    <div class="${cardClass()} p-5 border-sky-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <div class="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
            <i data-lucide="database-backup" class="w-5 h-5"></i>
          </div>
          <div>
            <h3 class="font-bold text-base text-white">Backup e Restauração de Registros</h3>
            <p class="text-xs text-slate-400">Salva ou restaura clientes, OS, garantias, assinaturas e dados da assistência (${state.clients.length} cliente(s), ${state.orders.length} OS).</p>
          </div>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 shrink-0">
        <input id="backup-file-input" type="file" accept=".json,application/json" onchange="handleBackupFileImport(event)" class="hidden" />
        <button type="button" onclick="exportBackupJson()" class="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20">
          <i data-lucide="download" class="w-4 h-4"></i>
          Fazer Backup
        </button>
        <button type="button" onclick="triggerBackupImport()" class="py-2.5 px-4 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-sky-300 border border-blue-500/40 text-xs font-bold flex items-center justify-center gap-2">
          <i data-lucide="upload" class="w-4 h-4"></i>
          Importar Backup
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="${cardClass()} p-5 border-rose-500/25 flex flex-col justify-between gap-4">
        <div>
          <div class="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
            <i data-lucide="wrench" class="w-5 h-5"></i>
          </div>
          <h3 class="font-bold text-base">Resetar Todos os Serviços</h3>
          <p class="text-xs text-slate-400 mt-1">Apaga todas as Ordens de Serviço, garantias e lançamentos financeiros vinculados às OS.</p>
          <p class="text-xs font-semibold text-amber-400 mt-2">Total atual: ${state.orders.length} serviço(s)</p>
        </div>
        <button onclick="openResetModal('orders')" class="w-full py-2.5 px-4 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-2">
          <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
          Resetar Todos os Serviços
        </button>
      </div>

      <div class="${cardClass()} p-5 border-rose-500/25 flex flex-col justify-between gap-4">
        <div>
          <div class="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center mb-3">
            <i data-lucide="users" class="w-5 h-5"></i>
          </div>
          <h3 class="font-bold text-base">Resetar Todos os Clientes</h3>
          <p class="text-xs text-slate-400 mt-1">Remove todos os clientes cadastrados do sistema.</p>
          <p class="text-xs font-semibold text-orange-400 mt-2">Total atual: ${state.clients.length} cliente(s)</p>
        </div>
        <button onclick="openResetModal('clients')" class="w-full py-2.5 px-4 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 border border-orange-500/40 text-xs font-bold flex items-center justify-center gap-2">
          <i data-lucide="user-x" class="w-4 h-4"></i>
          Resetar Todos os Clientes
        </button>
      </div>

      <div class="${cardClass()} p-5 border-rose-500/40 flex flex-col justify-between gap-4">
        <div>
          <div class="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-3">
            <i data-lucide="alert-octagon" class="w-5 h-5"></i>
          </div>
          <h3 class="font-bold text-base text-rose-400">Resetar Todo o Aplicativo</h3>
          <p class="text-xs text-slate-400 mt-1">Zera completamente todos os clientes, ordens de serviço, garantias, financeiro e preferências salvas.</p>
          <p class="text-xs font-semibold text-rose-400 mt-2">Limpeza total do armazenamento local</p>
        </div>
        <button onclick="openResetModal('all')" class="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
          Resetar Todo o Aplicativo
        </button>
      </div>
    </div>
  `;
}

function isResetKeywordValid(value) {
  return String(value || '').trim().toLowerCase() === 'reset';
}

function openResetModal(mode) {
  const configs = {
    orders: {
      title: 'Resetar Todos os Serviços',
      desc: 'Esta ação excluirá permanentemente todas as Ordens de Serviço e registros financeiros.',
      btnText: 'Confirmar Reset de Serviços'
    },
    clients: {
      title: 'Resetar Todos os Clientes',
      desc: 'Esta ação excluirá permanentemente todos os clientes cadastrados.',
      btnText: 'Confirmar Reset de Clientes'
    },
    all: {
      title: 'Resetar Todo o Aplicativo',
      desc: 'Esta ação apagará absolutamente todos os dados (serviços, clientes, caixa e configurações) do aplicativo.',
      btnText: 'Confirmar Reset Total do App'
    }
  };
  const cfg = configs[mode];

  openModal(`
    <form onsubmit="executeReset(event, '${mode}')" class="p-5 md:p-6 space-y-4 text-slate-100">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
            <i data-lucide="shield-alert" class="w-5 h-5"></i>
          </div>
          <h3 class="text-lg font-bold text-rose-400">${cfg.title}</h3>
        </div>
        <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>
      <p class="text-sm text-slate-300">${cfg.desc}</p>
      <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2">
        <label for="reset-confirm-input" class="block text-xs text-slate-300">
          Digite <strong class="font-mono text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">Reset</strong> (maiúscula ou minúscula) para confirmar:
        </label>
        <input id="reset-confirm-input" type="text" autocomplete="off" oninput="validateResetInput('${mode}')" placeholder="Digite Reset"
          class="w-full bg-slate-900 border border-slate-700 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest text-white outline-none" />
        <p id="reset-error-msg" class="text-xs text-rose-400 hidden">É necessário digitar a palavra Reset (maiúscula ou minúscula).</p>
      </div>
      <div class="flex items-center justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800">Cancelar</button>
        <button id="reset-submit-btn" type="submit" disabled
          class="px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 text-white opacity-40 cursor-not-allowed transition-all">
          ${cfg.btnText}
        </button>
      </div>
    </form>
  `);
}

function validateResetInput() {
  const input = document.getElementById('reset-confirm-input');
  const btn = document.getElementById('reset-submit-btn');
  const err = document.getElementById('reset-error-msg');
  if (!input || !btn) return;
  const isValid = isResetKeywordValid(input.value);
  btn.disabled = !isValid;
  if (isValid) {
    btn.classList.remove('opacity-40', 'cursor-not-allowed');
    btn.classList.add('hover:bg-rose-500', 'shadow-lg', 'shadow-rose-600/20');
    if (err) err.classList.add('hidden');
  } else {
    btn.classList.add('opacity-40', 'cursor-not-allowed');
    btn.classList.remove('hover:bg-rose-500', 'shadow-lg', 'shadow-rose-600/20');
  }
}

function executeReset(e, mode) {
  e.preventDefault();
  const input = document.getElementById('reset-confirm-input');
  const err = document.getElementById('reset-error-msg');
  if (!input || !isResetKeywordValid(input.value)) {
    if (err) err.classList.remove('hidden');
    return;
  }
  if (mode === 'orders') {
    state.orders = [];
    saveOrders();
    showToast('Todos os serviços foram resetados!');
  } else if (mode === 'clients') {
    state.clients = [];
    saveClients();
    showToast('Todos os clientes foram resetados!');
  } else if (mode === 'all') {
    state.orders = [];
    state.clients = [];
    state.shop = { ...DEFAULT_SHOP };
    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEY_CLIENTS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEY_SHOP);
    localStorage.removeItem(STORAGE_KEY_THEME);
    state.theme = 'dark';
    applyShopBranding();
    applyTheme();
    showToast('Todo o aplicativo foi resetado com sucesso!');
  }
  closeModal();
  render();
}

function deleteOrder(osId) {
  const os = state.orders.find(o => o.id === osId);
  if (!os) return;
  if (!confirm(`Tem certeza que deseja excluir a Ordem de Serviço ${os.id}? Esta ação não pode ser desfeita.`)) return;
  state.orders = state.orders.filter(o => o.id !== osId);
  saveOrders();
  closeModal();
  showToast(`Ordem de Serviço ${os.id} excluída!`);
  render();
}

function quickChangeStatus(osId, newStatus) {
  const os = state.orders.find(o => o.id === osId);
  if (!os) return;
  os.status = newStatus;
  if (newStatus === 'Entregue' && !os.deliveredAt) {
    os.deliveredAt = new Date().toISOString().split('T')[0];
    showToast(`${os.id} entregue! Garantia de ${getShopWarrantyLabel()} iniciada.`);
  } else {
    showToast(`Status de ${os.id} atualizado para ${newStatus}.`);
  }
  saveOrders();
  render();
}

function markOrderPaid(osId) {
  const os = state.orders.find(o => o.id === osId);
  if (!os) return;
  os.paid = true;
  saveOrders();
  showToast(`Pagamento da ${os.id} confirmado!`);
  render();
}

function triggerWarrantyReturn(originalOsId) {
  const orig = state.orders.find(o => o.id === originalOsId);
  if (!orig) return;
  const nextNum = 1001 + state.orders.length;
  const newOs = {
    id: `OS-${nextNum}`,
    clientId: orig.clientId,
    brand: orig.brand,
    model: orig.model,
    color: orig.color,
    imei: orig.imei,
    passcode: orig.passcode,
    patternSequence: orig.patternSequence || '',
    patternDataUrl: orig.patternDataUrl || '',
    checklist: [...orig.checklist],
    problem: `[GARANTIA ${orig.id}] Retorno para reavaliação do serviço: ${orig.diagnosis || orig.problem}`,
    diagnosis: `Análise em garantia de ${getShopWarrantyLabel()} (sem custo ao cliente).`,
    partsUsed: '',
    status: 'Aprovado / Em Manutenção',
    createdAt: new Date().toISOString().split('T')[0],
    deliveredAt: '',
    partCost: 0,
    servicePrice: 0,
    discount: 0,
    paymentMethod: 'Garantia',
    paid: true,
    warrantyFrom: orig.id
  };
  state.orders.unshift(newOs);
  saveOrders();
  showToast(`OS de Garantia ${newOs.id} aberta a R$ 0,00!`);
  navigate('orders');
}

function openModal(html) {
  const backdrop = document.getElementById('modal-backdrop');
  const box = document.getElementById('modal-box');
  box.innerHTML = html;
  backdrop.classList.remove('hidden');
  lucide.createIcons();
  initSignaturePadIfPresent();
  initPatternPadIfPresent();
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

let receiptPrintPlugin;

function printReceipt() {
  const capacitor = window.Capacitor;
  if (capacitor && capacitor.isNativePlatform() && capacitor.registerPlugin) {
    receiptPrintPlugin ||= capacitor.registerPlugin('ReceiptPrint');
    receiptPrintPlugin.print().catch(error => {
      console.error('Não foi possível imprimir o comprovante:', error);
      showToast('Não foi possível abrir a impressão.');
    });
    return;
  }
  window.print();
}

function openNewOSModal(preselectedClientId = '') {
  openOSFormModal(null, preselectedClientId);
}

function openEditOSModal(osId) {
  const os = state.orders.find(o => o.id === osId);
  openOSFormModal(os, os.clientId);
}

function openOSFormModal(os = null, preselectedClientId = '') {
  const isEdit = !!os;
  const nextId = isEdit ? os.id : `OS-${1001 + state.orders.length}`;
  const selectedChecks = isEdit ? os.checklist : ['Liga normalmente', 'Tela sem trincos', 'Touch funcionando'];
  const hasPattern = Boolean(isEdit && (os.patternDataUrl || os.patternSequence));

  openModal(`
    <form onsubmit="saveOSForm(event, '${isEdit ? os.id : ''}')" class="p-5 md:p-6 space-y-5 text-slate-100">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-bold">${isEdit ? `Editar ${os.id}` : `Nova Ordem de Serviço (${nextId})`}</h3>
          <p class="text-xs text-slate-400">Preencha os dados do aparelho, checklist e valores.</p>
        </div>
        <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Cliente *</label>
          <select id="os-client" required class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500">
            <option value="">Selecione um cliente...</option>
            ${state.clients.map(c => `<option value="${c.id}" ${(isEdit ? os.clientId : preselectedClientId) === c.id ? 'selected' : ''}>${c.name} (${c.phone || 'Sem tel'})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Status da OS</label>
          <select id="os-status" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500">
            ${STATUS_OPTIONS.map(st => `<option value="${st}" ${(isEdit ? os.status : 'Aguardando Orçamento') === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Marca *</label>
          <input id="os-brand" required value="${isEdit ? os.brand : ''}" placeholder="Ex: Apple, Samsung" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Modelo *</label>
          <input id="os-model" required value="${isEdit ? os.model : ''}" placeholder="Ex: iPhone 13" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Cor</label>
          <input id="os-color" value="${isEdit ? os.color : ''}" placeholder="Preto" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div class="col-span-2 md:col-span-1 space-y-1.5">
          <div class="flex items-center justify-between gap-1">
            <label class="block text-xs font-medium text-slate-400">Senha / Padrão</label>
            <div class="inline-flex gap-1">
              <button type="button" id="mode-passcode-text" onclick="togglePasscodeMode('text')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-medium border ${!hasPattern ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900 text-slate-400 border-slate-700'}">
                PIN/Texto
              </button>
              <button type="button" id="mode-passcode-draw" onclick="togglePasscodeMode('pattern')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-medium border ${hasPattern ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'}">
                Desenho
              </button>
            </div>
          </div>
          <div id="os-passcode-text-wrap" class="${hasPattern ? 'hidden' : ''}">
            <input id="os-passcode" value="${isEdit ? (os.passcode || '') : ''}" placeholder="PIN ou senha" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
          </div>
          <div id="os-passcode-draw-wrap" class="${hasPattern ? '' : 'hidden'} p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div class="flex items-center justify-between gap-1.5 text-[11px]">
              <span id="os-pattern-label" class="text-cyan-400 font-mono truncate">${isEdit && os.patternSequence ? `Sequência: ${os.patternSequence}` : 'Nenhum ponto desenhado'}</span>
              <span id="os-pattern-status" class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 shrink-0">Sem desenho</span>
            </div>
            <canvas id="os-pattern-canvas" width="240" height="240" class="w-44 h-44 mx-auto block rounded-xl border border-slate-800 touch-none select-none cursor-crosshair"></canvas>
            <div class="flex items-center justify-between gap-2">
              <button type="button" onclick="clearPatternPad()" class="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-[11px] font-semibold">
                Limpar
              </button>
              <button type="button" onclick="savePatternDrawing()" class="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold">
                Salvar Desenho
              </button>
            </div>
            <input id="os-pattern-seq" type="hidden" value="${isEdit ? (os.patternSequence || '') : ''}" />
            <input id="os-pattern-data" type="hidden" value="${isEdit ? (os.patternDataUrl || '') : ''}" />
          </div>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">IMEI / Nº de Série</label>
          <input id="os-imei" value="${isEdit ? os.imei : ''}" placeholder="Opcional" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Data de Entrada *</label>
          <input id="os-created" type="date" required value="${isEdit && os.createdAt ? os.createdAt : new Date().toISOString().split('T')[0]}" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Data de Entrega (Garantia ${getShopWarrantyLabel()})</label>
          <input id="os-delivered" type="date" value="${isEdit ? os.deliveredAt : ''}" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-400 mb-2">Checklist de Entrada do Aparelho</label>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${CHECKLIST_ITEMS.map(item => `
            <label class="flex items-center gap-2 text-xs bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl cursor-pointer">
              <input type="checkbox" name="os-check" value="${item}" ${selectedChecks.includes(item) ? 'checked' : ''} class="rounded text-blue-600 focus:ring-0" />
              <span>${item}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="space-y-3">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">Defeito Relatado pelo Cliente *</label>
          <textarea id="os-problem" required rows="2" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500">${isEdit ? os.problem : ''}</textarea>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-400 mb-1">Laudo Técnico / Serviço</label>
            <input id="os-diagnosis" value="${isEdit ? os.diagnosis : ''}" placeholder="Ex: Troca de tela frontal" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-400 mb-1">Peças Utilizadas</label>
            <input id="os-parts" value="${isEdit ? os.partsUsed : ''}" placeholder="Ex: Tela OLED iPhone 13" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
          </div>
        </div>
      </div>
      <div class="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
        <h4 class="text-xs font-semibold uppercase tracking-wider text-sky-400">Valores e Pagamento</h4>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Custo Peça (R$)</label>
            <input id="os-cost" type="number" step="0.01" value="${isEdit ? os.partCost : 0}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Valor Serviço (R$)</label>
            <input id="os-price" type="number" step="0.01" value="${isEdit ? os.servicePrice : 0}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Desconto (R$)</label>
            <input id="os-discount" type="number" step="0.01" value="${isEdit ? os.discount : 0}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Forma Pgto</label>
            <select id="os-payment" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm outline-none">
              ${['Pix', 'Dinheiro', 'Cartão de Crédito', 'Débito', 'Garantia'].map(p => `<option value="${p}" ${(isEdit ? os.paymentMethod : 'Pix') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>
        <label class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input id="os-paid" type="checkbox" ${isEdit && os.paid ? 'checked' : ''} class="rounded text-emerald-500" />
          <span>Pagamento já recebido / quitado</span>
        </label>
      </div>
      <div class="flex items-center justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800">Cancelar</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20">
          ${isEdit ? 'Salvar Alterações' : 'Criar Ordem de Serviço'}
        </button>
      </div>
    </form>
  `);
}

function saveOSForm(e, existingId) {
  e.preventDefault();
  const status = document.getElementById('os-status').value;
  let deliveredAt = document.getElementById('os-delivered').value;

  if (status === 'Entregue' && !deliveredAt) {
    deliveredAt = new Date().toISOString().split('T')[0];
  }

  const checks = Array.from(document.querySelectorAll('input[name="os-check"]:checked')).map(el => el.value);
  const patternCanvas = document.getElementById('os-pattern-canvas');
  const drawWrap = document.getElementById('os-passcode-draw-wrap');
  if (patternCanvas && drawWrap && !drawWrap.classList.contains('hidden')) {
    syncPatternPadToFields(patternCanvas);
  }
  const patternSequence = document.getElementById('os-pattern-seq')?.value.trim() || '';
  const patternDataUrl = document.getElementById('os-pattern-data')?.value || '';
  const passcodeInput = document.getElementById('os-passcode')?.value.trim() || '';
  const existingOrder = existingId ? state.orders.find(o => o.id === existingId) : null;

  const payload = {
    id: existingId || `OS-${1001 + state.orders.length}`,
    clientId: document.getElementById('os-client').value,
    status,
    brand: document.getElementById('os-brand').value.trim(),
    model: document.getElementById('os-model').value.trim(),
    color: document.getElementById('os-color').value.trim(),
    passcode: patternSequence ? `Padrão (${patternSequence})` : passcodeInput,
    patternSequence,
    patternDataUrl,
    imei: document.getElementById('os-imei').value.trim(),
    deliveredAt,
    checklist: checks,
    problem: document.getElementById('os-problem').value.trim(),
    diagnosis: document.getElementById('os-diagnosis').value.trim(),
    partsUsed: document.getElementById('os-parts').value.trim(),
    partCost: Number(document.getElementById('os-cost').value || 0),
    servicePrice: Number(document.getElementById('os-price').value || 0),
    discount: Number(document.getElementById('os-discount').value || 0),
    paymentMethod: document.getElementById('os-payment').value,
    paid: document.getElementById('os-paid').checked,
    createdAt: (document.getElementById('os-created')?.value || (existingOrder ? existingOrder.createdAt : new Date().toISOString().split('T')[0])),
    warrantyFrom: existingOrder ? existingOrder.warrantyFrom : null,
    clientSignatureDataUrl: existingOrder ? (existingOrder.clientSignatureDataUrl || '') : ''
  };

  if (existingId) {
    const idx = state.orders.findIndex(o => o.id === existingId);
    state.orders[idx] = payload;
    showToast(`${payload.id} atualizada com sucesso!`);
  } else {
    state.orders.unshift(payload);
    showToast(`${payload.id} criada com sucesso!`);
  }

  saveOrders();
  closeModal();
  render();
}

function openClientModal(clientId = null) {
  const c = clientId ? state.clients.find(x => x.id === clientId) : null;
  const hasAddress = c ? Boolean(c.hasAddress || c.street || c.number || c.neighborhood) : false;

  openModal(`
    <form onsubmit="saveClientForm(event, '${c ? c.id : ''}')" class="p-5 md:p-6 space-y-4 text-slate-100">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 class="text-lg font-bold">${c ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}</h3>
        <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-400 mb-1">Nome Completo *</label>
        <input id="cli-name" required value="${c ? c.name : ''}" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">WhatsApp (com DDD) *</label>
          <input id="cli-phone" required value="${c ? c.phone : ''}" placeholder="5553999998888" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1">CPF / CNPJ (Opcional)</label>
          <input id="cli-doc" value="${c ? c.doc : ''}" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" />
        </div>
      </div>
      <div class="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
        <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer select-none">
          <input id="cli-has-address" type="checkbox" onchange="toggleAddressFields(this.checked)" ${hasAddress ? 'checked' : ''} class="rounded text-blue-600 focus:ring-0" />
          <i data-lucide="map-pin" class="w-4 h-4 text-sky-400"></i>
          <span>Salvar endereço do cliente (Rua, Número e Bairro)</span>
        </label>
        <div id="cli-address-fields" class="${hasAddress ? '' : 'hidden'} grid grid-cols-1 sm:grid-cols-6 gap-3 pt-1">
          <div class="sm:col-span-3">
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Rua</label>
            <input id="cli-street" value="${c && c.street ? c.street : ''}" placeholder="Ex: Rua das Flores" class="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
          <div class="sm:col-span-1">
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Número</label>
            <input id="cli-number" value="${c && c.number ? c.number : ''}" placeholder="123" class="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Bairro</label>
            <input id="cli-neighborhood" value="${c && c.neighborhood ? c.neighborhood : ''}" placeholder="Ex: Centro" class="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-sm outline-none" />
          </div>
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-400 mb-1">Observações</label>
        <textarea id="cli-notes" rows="2" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500">${c ? c.notes : ''}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800">Cancelar</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white">Salvar Cliente</button>
      </div>
    </form>
  `);
}

function toggleAddressFields(checked) {
  const fields = document.getElementById('cli-address-fields');
  if (!fields) return;
  if (checked) fields.classList.remove('hidden');
  else fields.classList.add('hidden');
}

function saveClientForm(e, existingId) {
  e.preventDefault();
  const hasAddress = document.getElementById('cli-has-address').checked;
  const street = hasAddress ? document.getElementById('cli-street').value.trim() : '';
  const number = hasAddress ? document.getElementById('cli-number').value.trim() : '';
  const neighborhood = hasAddress ? document.getElementById('cli-neighborhood').value.trim() : '';

  const payload = {
    id: existingId || `c_${Date.now()}`,
    name: document.getElementById('cli-name').value.trim(),
    phone: document.getElementById('cli-phone').value.trim(),
    doc: document.getElementById('cli-doc').value.trim(),
    hasAddress: hasAddress && Boolean(street || number || neighborhood),
    street,
    number,
    neighborhood,
    notes: document.getElementById('cli-notes').value.trim()
  };

  if (existingId) {
    const idx = state.clients.findIndex(c => c.id === existingId);
    state.clients[idx] = payload;
    showToast('Cliente atualizado!');
  } else {
    state.clients.unshift(payload);
    showToast('Cliente cadastrado!');
  }

  saveClients();
  closeModal();
  render();
}

function openClientSignatureModal(osId) {
  const os = state.orders.find(o => o.id === osId);
  if (!os) return;
  const client = getClient(os.clientId);
  const currentSig = os.clientSignatureDataUrl || '';

  openModal(`
    <form onsubmit="saveClientSignatureForm(event, '${os.id}')" class="p-5 md:p-6 space-y-4 text-slate-100">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-lg font-bold">Assinatura do Cliente (${os.id})</h3>
          <p class="text-xs text-slate-400">Cliente: <strong class="text-slate-200">${client.name}</strong> • Assine com a S Pen</p>
        </div>
        <button type="button" onclick="openReceiptModal('${os.id}')" class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <div class="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <label class="block text-xs font-medium text-slate-300">Campo de Assinatura (S Pen / Toque / Mouse)</label>
          <button type="button" onclick="clearSignaturePad()" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-medium">
            <i data-lucide="eraser" class="w-3.5 h-3.5"></i>
            Limpar
          </button>
        </div>
        <div class="relative bg-white rounded-xl border border-slate-700 overflow-hidden">
          <canvas id="shop-signature-canvas" width="520" height="165" class="w-full h-40 block touch-none select-none cursor-crosshair"></canvas>
          <div class="pointer-events-none absolute inset-x-8 bottom-7 border-b border-slate-500"></div>
          <div class="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[11px] text-slate-500">Assine sobre a linha com a S Pen</div>
        </div>
        <input id="shop-signature-data" type="hidden" value="${currentSig}" />
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="openReceiptModal('${os.id}')" class="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800">Voltar</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20">
          Salvar Assinatura
        </button>
      </div>
    </form>
  `);
}

function saveClientSignatureForm(e, osId) {
  e.preventDefault();
  const os = state.orders.find(o => o.id === osId);
  if (!os) return;
  const sigCanvas = document.getElementById('shop-signature-canvas');
  if (sigCanvas) syncSignaturePadToHidden(sigCanvas);
  const sigInput = document.getElementById('shop-signature-data');
  os.clientSignatureDataUrl = sigInput ? sigInput.value : (os.clientSignatureDataUrl || '');
  saveOrders();
  showToast(`Assinatura do cliente salva na ${os.id}!`);
  openReceiptModal(os.id);
}

function openReceiptModal(osId) {
  const os = state.orders.find(o => o.id === osId);
  const client = getClient(os.clientId);
  const w = getWarrantyInfo(os);
  const total = calcOrderTotal(os);
  const addr = formatClientAddress(client);
  const shopName = (state.shop && state.shop.name ? state.shop.name : DEFAULT_SHOP.name).toUpperCase();
  const shopPhone = (state.shop && state.shop.phone ? state.shop.phone : '').trim();

  openModal(`
    <div class="p-4 md:p-6 space-y-4">
      <div class="flex items-center justify-between gap-2 no-print">
        <h3 class="font-bold text-sm sm:text-base text-white truncate">Comprovante & Garantia</h3>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="openClientSignatureModal('${os.id}')" title="Assinatura do Cliente (S Pen)" aria-label="Assinatura do Cliente" class="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30">
            <i data-lucide="pen-tool" class="w-4 h-4"></i>
          </button>
          <button type="button" onclick="printReceipt()" title="Imprimir" aria-label="Imprimir" class="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white">
            <i data-lucide="printer" class="w-4 h-4"></i>
          </button>
          <button type="button" onclick="closeModal()" title="Fechar" aria-label="Fechar" class="p-2 rounded-xl hover:bg-slate-800 text-slate-400">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <div id="print-area" class="bg-white text-slate-900 rounded-xl p-6 space-y-4 text-xs leading-relaxed shadow">
        <div class="flex justify-between items-start border-b border-slate-300 pb-3">
          <div>
            <h2 class="text-lg font-extrabold tracking-tight text-slate-900">${shopName} — ASSISTÊNCIA TÉCNICA</h2>
            <p class="text-slate-600">Manutenção Especializada em Smartphones & Tablets</p>
            ${shopPhone ? `<p class="text-slate-700 font-medium mt-0.5">Contato: ${shopPhone}</p>` : ''}
          </div>
          <div class="text-right">
            <span class="font-mono font-bold text-sm px-2.5 py-1 bg-slate-900 text-white rounded">${os.id}</span>
            <p class="text-slate-600 mt-1">Entrada: ${formatDateBR(os.createdAt)}</p>
            ${os.deliveredAt ? `<p class="text-slate-600">Entrega: ${formatDateBR(os.deliveredAt)}</p>` : ''}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 border-b border-slate-200 pb-3">
          <div>
            <p class="font-bold uppercase text-[10px] text-slate-500">Dados do Cliente</p>
            <p class="font-semibold text-sm">${client.name}</p>
            <p>Tel/WhatsApp: ${client.phone || '—'}</p>
            ${addr ? `<p>Endereço: ${addr}</p>` : ''}
            ${client.doc ? `<p>CPF/CNPJ: ${client.doc}</p>` : ''}
          </div>
          <div>
            <p class="font-bold uppercase text-[10px] text-slate-500">Aparelho</p>
            <p class="font-semibold text-sm">${os.brand} ${os.model} (${os.color || 'N/I'})</p>
            <p>IMEI/Série: ${os.imei || 'Não informado'}</p>
            ${os.patternSequence ? `<p>Padrão de Desbloqueio: <strong>${os.patternSequence}</strong></p>` : (os.passcode ? `<p>Senha: <strong>${os.passcode}</strong></p>` : '')}
            <p>Status: <strong>${os.status}</strong></p>
          </div>
        </div>

        ${os.patternDataUrl ? `
          <div class="flex items-center gap-4 border-b border-slate-200 pb-3">
            <img src="${os.patternDataUrl}" alt="Padrão de Desenho ${os.id}" class="w-24 h-24 rounded-lg border border-slate-300 object-contain bg-slate-950" />
            <div class="text-[11px] text-slate-700">
              <p class="font-bold uppercase text-[10px] text-slate-500">Senha por Desenho</p>
              <p class="mt-0.5">Sequência registrada: <strong>${os.patternSequence || '—'}</strong></p>
            </div>
          </div>
        ` : ''}

        <div class="space-y-1.5 border-b border-slate-200 pb-3">
          <p><strong>Defeito Relatado:</strong> ${os.problem}</p>
          <p><strong>Laudo / Serviço Executado:</strong> ${os.diagnosis || 'Em análise técnica'}</p>
          <p><strong>Peças Utilizadas:</strong> ${os.partsUsed || 'Nenhuma peça substituída'}</p>
          <p><strong>Checklist de Entrada:</strong> ${os.checklist.join(', ') || 'Nenhum item marcado'}</p>
        </div>

        <div class="flex justify-between items-center bg-slate-100 p-3 rounded-lg">
          <div>
            <p class="text-slate-600">Forma de Pagamento: <strong>${os.paymentMethod}</strong> (${os.paid ? 'PAGO' : 'PENDENTE'})</p>
            ${os.discount > 0 ? `<p class="text-slate-500">Desconto aplicado: ${formatMoney(os.discount)}</p>` : ''}
          </div>
          <div class="text-right">
            <span class="text-[10px] uppercase text-slate-500 block">Valor Total</span>
            <span class="text-lg font-extrabold text-slate-900">${formatMoney(total)}</span>
          </div>
        </div>

        <div class="border border-slate-300 rounded-lg p-3 bg-slate-50">
          <p class="font-bold uppercase text-[11px] mb-1">Termo de Garantia (${getShopWarrantyLabel()})</p>
          <p class="text-[11px] text-slate-700">
            Fica assegurada garantia de <strong>${getShopWarrantyLabel()}</strong> exclusivamente sobre a peça substituída e o serviço executado descritos nesta Ordem de Serviço, contados a partir da data de entrega (${os.deliveredAt ? formatDateBR(os.deliveredAt) : 'a definir na entrega'}${w.expiresAt ? `, válida até <strong>${formatDateBR(w.expiresAt)}</strong>` : ''}). A garantia perde validade em caso de queda, tela trincada, contato com líquidos, violação do selo ou intervenção de terceiros.
          </p>
        </div>

        <div class="grid grid-cols-2 gap-6 pt-4 text-center text-[11px] text-slate-600 items-end">
          <div class="flex flex-col justify-end">
            <div class="h-14 flex items-end justify-center pb-1">
              ${state.shop && state.shop.signatureDataUrl
                ? `<img src="${state.shop.signatureDataUrl}" alt="Assinatura ${shopName}" class="max-h-14 max-w-full object-contain" />`
                : ``}
            </div>
            <div class="border-t border-slate-400 pt-1 truncate">Assinatura (${shopName})</div>
          </div>
          <div class="flex flex-col justify-end">
            <div onclick="openClientSignatureModal('${os.id}')" title="Toque para assinar com a S Pen" class="h-14 flex items-end justify-center pb-1 cursor-pointer">
              ${os.clientSignatureDataUrl
                ? `<img src="${os.clientSignatureDataUrl}" alt="Assinatura do Cliente ${client.name}" class="max-h-14 max-w-full object-contain" />`
                : `<span class="text-[10px] text-slate-400 pb-1 no-print">Toque para assinar</span>`}
            </div>
            <div class="border-t border-slate-400 pt-1 truncate">Assinatura do Cliente (${client.name})</div>
          </div>
        </div>
      </div>
    </div>
  `);
}

document.addEventListener('DOMContentLoaded', init);
