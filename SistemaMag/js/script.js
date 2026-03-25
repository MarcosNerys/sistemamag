/* ============================================================
   CheckLab 3D – JavaScript Principal
   ============================================================ */

'use strict';

// ----------------------------------------------------------------
// INICIALIZAÇÃO
// ----------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  setFooterYear();
  setTodayDate();
  checkDraftBanner();
  attachProgressListeners();
  updateProgress();
  initOutroArquivoToggle();
});

function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = new Date().getFullYear();
}

function setTodayDate() {
  const dataInput = document.getElementById('data');
  if (dataInput && !dataInput.value) {
    const today = new Date().toISOString().split('T')[0];
    dataInput.value = today;
  }
}

// ----------------------------------------------------------------
// OUTRO ARQUIVO DE EXPOSIÇÃO
// ----------------------------------------------------------------
function initOutroArquivoToggle() {
  const radios = document.querySelectorAll('input[name="arquivoExposicao"]');
  const outroInput = document.getElementById('outroArquivoTexto');
  if (!outroInput) return;

  radios.forEach(r => {
    r.addEventListener('change', () => {
      if (r.value === 'outro' && r.checked) {
        outroInput.style.display = 'inline-block';
        outroInput.focus();
      } else {
        outroInput.style.display = 'none';
      }
    });
  });
}

// Expõe função global para compatibilidade com onchange inline
function toggleOutroArquivo() { /* mantido para compatibilidade */ }

// ----------------------------------------------------------------
// CÁLCULO DIMENSIONAL AUTOMÁTICO
// ----------------------------------------------------------------
/**
 * Calcula a diferença e indica tolerância (±0,1 mm)
 * @param {string} axis - 'x', 'y' ou 'z'
 */
function calcDiff(axis) {
  const espInput = document.getElementById(`${axis}Esperado`);
  const medInput = document.getElementById(`${axis}Medido`);
  const diffInput = document.getElementById(`${axis}Diff`);
  const tolCell   = document.getElementById(`${axis}Tol`);

  const esp = parseFloat(espInput.value);
  const med = parseFloat(medInput.value);

  if (isNaN(esp) || isNaN(med)) {
    diffInput.value = '';
    tolCell.textContent = '—';
    tolCell.className = 'tol-cell';
    updateGeneralTolerance();
    return;
  }

  const diff = med - esp;
  const absDiff = Math.abs(diff);
  const sign = diff > 0 ? '+' : '';
  diffInput.value = `${sign}${diff.toFixed(3)}`;

  const dentro = absDiff <= 0.1;
  if (dentro) {
    tolCell.textContent = '✅ Dentro';
    tolCell.className = 'tol-cell tol-within';
  } else {
    tolCell.textContent = '❌ Fora';
    tolCell.className = 'tol-cell tol-outside';
  }

  // Colorir diff input
  diffInput.style.color = dentro ? '#16a34a' : '#dc2626';
  diffInput.style.fontWeight = '700';

  updateGeneralTolerance();
}

/**
 * Atualiza automaticamente o campo Tolerância Geral baseado nos 3 eixos
 */
function updateGeneralTolerance() {
  const axes = ['x', 'y', 'z'];
  let allDentro = true;
  let hasAnyValue = false;

  axes.forEach(axis => {
    const diffInput = document.getElementById(`${axis}Diff`);
    if (diffInput.value && diffInput.value !== '—') {
      hasAnyValue = true;
      const tol = document.getElementById(`${axis}Tol`);
      if (tol.classList.contains('tol-outside')) allDentro = false;
    }
  });

  if (!hasAnyValue) return;

  const tolDentro = document.getElementById('tolDentro');
  const tolFora   = document.getElementById('tolFora');

  if (allDentro) {
    tolDentro.checked = true;
    tolFora.checked = false;
  } else {
    tolFora.checked = true;
    tolDentro.checked = false;
  }
}

// ----------------------------------------------------------------
// SUGESTÃO AUTOMÁTICA DE AJUSTE DE EXPOSIÇÃO
// ----------------------------------------------------------------
function updateExposureAdjust() {
  const resultado = document.querySelector('input[name="resultadoExposicao"]:checked');
  if (!resultado) return;

  const radios = document.querySelectorAll('input[name="ajusteExposicao"]');
  radios.forEach(r => r.checked = false);

  const map = {
    'subexposto': 'aumentar',
    'ideal': 'manter',
    'superexposto': 'diminuir'
  };

  const sugerido = map[resultado.value];
  if (sugerido) {
    const radio = document.querySelector(`input[name="ajusteExposicao"][value="${sugerido}"]`);
    if (radio) radio.checked = true;
  }
}

// ----------------------------------------------------------------
// RESULTADO FINAL – VISUAL
// ----------------------------------------------------------------
function updateResultCard() {
  const sel = document.querySelector('input[name="resultadoFinal"]:checked');
  const cardAp = document.getElementById('cardAprovado');
  const cardRp = document.getElementById('cardReprovado');
  cardAp.classList.remove('selected');
  cardRp.classList.remove('selected');
  if (!sel) return;
  if (sel.value === 'aprovado') cardAp.classList.add('selected');
  if (sel.value === 'reprovado') cardRp.classList.add('selected');
}

// Também dispara ao clicar nas result-cards
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.result-card input[type="radio"]').forEach(r => {
    r.addEventListener('change', updateResultCard);
  });
});

// ----------------------------------------------------------------
// BARRA DE PROGRESSO
// ----------------------------------------------------------------
function attachProgressListeners() {
  const form = document.getElementById('checklistForm');
  if (!form) return;
  form.addEventListener('input', updateProgress);
  form.addEventListener('change', updateProgress);
}

function countFilledFields() {
  const form = document.getElementById('checklistForm');
  if (!form) return { total: 0, filled: 0 };

  let total = 0;
  let filled = 0;

  // Text, number, date inputs
  form.querySelectorAll('input[type="text"], input[type="number"], input[type="date"]').forEach(el => {
    if (el.readOnly || el.classList.contains('inline-input')) return;
    total++;
    if (el.value.trim() !== '') filled++;
  });

  // Textarea
  form.querySelectorAll('textarea').forEach(el => {
    total++;
    if (el.value.trim() !== '') filled++;
  });

  // Radio groups (count each group as 1)
  const radioGroups = new Set();
  form.querySelectorAll('input[type="radio"]').forEach(r => radioGroups.add(r.name));
  radioGroups.forEach(groupName => {
    total++;
    const checked = form.querySelector(`input[name="${groupName}"]:checked`);
    if (checked) filled++;
  });

  // Checkbox groups (count each group as 1 – at least one checked)
  const checkboxGroups = new Set();
  form.querySelectorAll('input[type="checkbox"]').forEach(c => checkboxGroups.add(c.name));
  checkboxGroups.forEach(groupName => {
    total++;
    const checked = form.querySelector(`input[name="${groupName}"]:checked`);
    if (checked) filled++;
  });

  return { total, filled };
}

function updateProgress() {
  const { total, filled } = countFilledFields();
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0;
  const bar = document.getElementById('progressBar');
  const txt = document.getElementById('progressText');
  if (bar) bar.style.width = pct + '%';
  if (txt) txt.textContent = pct + '%';

  // Mudar cor conforme progresso
  if (bar) {
    if (pct < 30) {
      bar.style.background = 'linear-gradient(90deg, #f87171, #fb923c)';
    } else if (pct < 70) {
      bar.style.background = 'linear-gradient(90deg, #fbbf24, #34d399)';
    } else {
      bar.style.background = 'linear-gradient(90deg, #2563eb, #22d3ee)';
    }
  }
}

// ----------------------------------------------------------------
// VALIDAÇÃO BÁSICA
// ----------------------------------------------------------------
function validateForm() {
  const errors = [];

  // Data
  const data = document.getElementById('data');
  if (!data.value) {
    errors.push('Data do teste é obrigatória.');
    data.classList.add('error');
  } else {
    data.classList.remove('error');
  }

  // Responsável
  const resp = document.getElementById('responsavel');
  if (!resp.value.trim()) {
    errors.push('Nome do responsável é obrigatório.');
    resp.classList.add('error');
  } else {
    resp.classList.remove('error');
  }

  // Tipo de teste (pelo menos um)
  const tipoTeste = document.querySelectorAll('input[name="tipoTeste"]:checked');
  if (tipoTeste.length === 0) {
    errors.push('Selecione pelo menos um tipo de teste.');
  }

  // Temperatura
  const temp = document.getElementById('temperatura');
  if (!temp.value) {
    errors.push('Temperatura ambiente é obrigatória.');
    temp.classList.add('error');
  } else {
    temp.classList.remove('error');
  }

  return errors;
}

// ----------------------------------------------------------------
// IMPRIMIR / EXPORTAR PDF
// ----------------------------------------------------------------
function printForm() {
  const errors = validateForm();
  if (errors.length > 0) {
    showToast('⚠️ ' + errors[0], 'warning');
    // Scroll para o primeiro erro
    const firstError = document.querySelector('.error');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Garantir que cards de resultado estejam selecionados visualmente
  updateResultCard();

  setTimeout(() => {
    window.print();
  }, 200);
}

// ----------------------------------------------------------------
// SALVAR / CARREGAR RASCUNHO (LocalStorage)
// ----------------------------------------------------------------
const STORAGE_KEY = 'checklab3d_draft';

function getFormData() {
  const form = document.getElementById('checklistForm');
  const data = {};

  // text / number / date / textarea
  form.querySelectorAll('input[type="text"], input[type="number"], input[type="date"], textarea').forEach(el => {
    if (el.name) data[el.name] = el.value;
  });

  // select
  form.querySelectorAll('select').forEach(el => {
    if (el.name) data[el.name] = el.value;
  });

  // radio
  form.querySelectorAll('input[type="radio"]:checked').forEach(el => {
    if (!data[el.name]) data[el.name] = [];
    data[el.name] = el.value;
  });

  // checkbox
  const checkboxData = {};
  form.querySelectorAll('input[type="checkbox"]').forEach(el => {
    if (!checkboxData[el.name]) checkboxData[el.name] = [];
    if (el.checked) checkboxData[el.name].push(el.value);
  });
  Object.assign(data, checkboxData);

  return data;
}

function saveToLocalStorage() {
  const data = getFormData();
  data._savedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    showToast('✅ Rascunho salvo com sucesso!', 'success');
  } catch (e) {
    showToast('❌ Erro ao salvar rascunho.', 'error');
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    restoreFormData(data);
    hideDraftBanner();
    showToast('📂 Rascunho carregado!', 'success');
    updateProgress();
    updateResultCard();
  } catch (e) {
    showToast('❌ Erro ao carregar rascunho.', 'error');
  }
}

function restoreFormData(data) {
  const form = document.getElementById('checklistForm');

  // text / number / date / textarea
  form.querySelectorAll('input[type="text"], input[type="number"], input[type="date"], textarea').forEach(el => {
    if (el.name && data[el.name] !== undefined) {
      el.value = data[el.name];
    }
  });

  // select
  form.querySelectorAll('select').forEach(el => {
    if (el.name && data[el.name] !== undefined) {
      el.value = data[el.name];
    }
  });

  // radio
  form.querySelectorAll('input[type="radio"]').forEach(el => {
    if (el.name && data[el.name] !== undefined) {
      el.checked = (el.value === data[el.name]);
    }
  });

  // checkbox
  form.querySelectorAll('input[type="checkbox"]').forEach(el => {
    if (el.name && Array.isArray(data[el.name])) {
      el.checked = data[el.name].includes(el.value);
    }
  });

  // Recalcular diferenças dimensionais
  ['x', 'y', 'z'].forEach(axis => calcDiff(axis));

  // Mostrar/ocultar campo "outro" se necessário
  const outroRadio = document.querySelector('input[name="arquivoExposicao"][value="outro"]');
  const outroInput = document.getElementById('outroArquivoTexto');
  if (outroRadio && outroRadio.checked && outroInput) {
    outroInput.style.display = 'inline-block';
  }
}

function checkDraftBanner() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    document.getElementById('draftBanner').style.display = 'flex';
  }
}

function hideDraftBanner() {
  document.getElementById('draftBanner').style.display = 'none';
}

function dismissDraft() {
  localStorage.removeItem(STORAGE_KEY);
  hideDraftBanner();
  showToast('🗑️ Rascunho descartado.', 'warning');
}

// ----------------------------------------------------------------
// LIMPAR FORMULÁRIO
// ----------------------------------------------------------------
function resetForm() {
  const confirmReset = confirm('Tem certeza que deseja limpar todos os campos do formulário?');
  if (!confirmReset) return;

  const form = document.getElementById('checklistForm');
  form.reset();

  // Limpar resultados calculados
  ['x', 'y', 'z'].forEach(axis => {
    const diffInput = document.getElementById(`${axis}Diff`);
    const tolCell   = document.getElementById(`${axis}Tol`);
    if (diffInput) { diffInput.value = ''; diffInput.style.color = ''; }
    if (tolCell)   { tolCell.textContent = '—'; tolCell.className = 'tol-cell'; }
  });

  // Limpar cards de resultado
  document.getElementById('cardAprovado').classList.remove('selected');
  document.getElementById('cardReprovado').classList.remove('selected');

  // Esconder campo "outro arquivo"
  const outroInput = document.getElementById('outroArquivoTexto');
  if (outroInput) outroInput.style.display = 'none';

  // Redefinir data para hoje
  setTodayDate();
  updateProgress();

  showToast('🔄 Formulário limpo!', 'warning');
}

// ----------------------------------------------------------------
// TOAST NOTIFICATION
// ----------------------------------------------------------------
let toastTimeout;

function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  clearTimeout(toastTimeout);

  toast.textContent = msg;
  toast.className = `toast${type ? ' toast-' + type : ''}`;

  // Force reflow
  void toast.offsetWidth;

  toast.classList.add('show');

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

// ----------------------------------------------------------------
// AUTO-PREENCHIMENTO DE PARÂMETROS VALIDADOS (Seção 12)
// ----------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Quando o usuário preenche os parâmetros na seção 4,
  // os campos da seção 12 são preenchidos automaticamente (se vazios)
  const mappings = [
    { src: 'layerHeight',     dest: 'valLayerHeight',     suffix: ' mm' },
    { src: 'bottomExposure',  dest: 'valBottomExposure',  suffix: ' s' },
    { src: 'normalExposure',  dest: 'valNormalExposure',  suffix: ' s' },
    { src: 'liftSpeed',       dest: 'valLiftSpeed',       suffix: ' mm/min' },
  ];

  mappings.forEach(({ src, dest, suffix }) => {
    const srcEl  = document.getElementById(src);
    const destEl = document.getElementById(dest);
    if (!srcEl || !destEl) return;

    srcEl.addEventListener('change', () => {
      if (srcEl.value && !destEl.value) {
        destEl.value = srcEl.value + suffix;
      }
    });
  });
});

// ----------------------------------------------------------------
// VALIDAÇÃO DE VALIDADE DA RESINA
// ----------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const validadeInput = document.getElementById('resinaValidade');
  if (!validadeInput) return;

  validadeInput.addEventListener('change', () => {
    const validade = new Date(validadeInput.value);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (validade < hoje) {
      showToast('⚠️ Atenção: a validade desta resina já expirou!', 'warning');
      validadeInput.style.borderColor = '#d97706';
      validadeInput.style.background = '#fffbeb';
    } else {
      validadeInput.style.borderColor = '';
      validadeInput.style.background = '';
    }
  });
});

// ----------------------------------------------------------------
// ATALHOS DE TECLADO
// ----------------------------------------------------------------
document.addEventListener('keydown', (e) => {
  // Ctrl+S ou Cmd+S → Salvar rascunho
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    saveToLocalStorage();
  }
  // Ctrl+P já chama o print nativo, mas reforçamos com nossa validação
  if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
    e.preventDefault();
    printForm();
  }
});

// ----------------------------------------------------------------
// INDICADOR DE SEÇÃO ATIVA (highlight ao foco)
// ----------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.form-section input, .form-section textarea, .form-section select').forEach(el => {
    el.addEventListener('focus', () => {
      const section = el.closest('.form-section');
      if (section) section.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.15), 0 10px 30px rgba(0,0,0,0.1)';
    });
    el.addEventListener('blur', () => {
      const section = el.closest('.form-section');
      if (section) section.style.boxShadow = '';
    });
  });
});

// ----------------------------------------------------------------
// SALVAR CHECKLIST NO BANCO DE DADOS
// ----------------------------------------------------------------
async function saveChecklistToDB() {
  const errors = validateForm();
  if (errors.length > 0) {
    showToast('⚠️ ' + errors[0], 'warning');
    const firstError = document.querySelector('.error');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const data = getFormData();

  // Converter checkboxes de array (armazenados como array no getFormData)
  const tipoTesteChecked = Array.from(
    document.querySelectorAll('input[name="tipoTeste"]:checked')
  ).map(el => el.value);
  data.tipoTeste = tipoTesteChecked;

  // Botão de feedback
  const btns = document.querySelectorAll('.form-actions button');
  btns.forEach(b => b.disabled = true);

  showToast('⏳ Salvando no banco...', '');

  const result = await saveChecklist(data);

  btns.forEach(b => b.disabled = false);

  if (result.success) {
    showToast('✅ Checklist salvo no banco com sucesso!', 'success');
    // Também salva rascunho local como backup
    saveToLocalStorage();
  } else {
    showToast('❌ Erro ao salvar: ' + result.error, 'error');
  }
}
