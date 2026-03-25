/* ============================================================
   CheckLab 3D – auth.js  v2.0
   Autenticação via API REST + sessionStorage para sessão
   ============================================================ */
'use strict';

const AUTH_SESSION_KEY = 'checklab3d_session';
const API_USUARIOS     = 'tables/usuarios';
const API_SESSOES      = 'tables/sessoes';

/* ----------------------------------------------------------
   UTILITÁRIOS DE HASH (base64 simples — client-side)
   ---------------------------------------------------------- */
function hashPassword(plain) {
  return btoa(unescape(encodeURIComponent(plain)));
}

function checkPassword(plain, hash) {
  return hashPassword(plain) === hash;
}

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/* ----------------------------------------------------------
   SESSÃO (sessionStorage — limpa ao fechar aba)
   ---------------------------------------------------------- */
function getSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function setSession(data) {
  sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(data));
}

function clearSession() {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

function requireAuth(redirectTo = 'login.html') {
  const s = getSession();
  if (!s) { window.location.href = redirectTo; return null; }
  return s;
}

function requireAdmin(redirectTo = 'index.html') {
  const s = requireAuth();
  if (!s) return null;
  if (s.role !== 'admin') { window.location.href = redirectTo; return null; }
  return s;
}

function isAdmin() {
  const s = getSession();
  return s && s.role === 'admin';
}

function logout() {
  clearSession();
  window.location.href = 'login.html';
}

/* ----------------------------------------------------------
   API HELPERS
   ---------------------------------------------------------- */
async function apiGet(endpoint) {
  const r = await fetch(endpoint);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function apiPost(endpoint, body) {
  const r = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function apiPatch(endpoint, body) {
  const r = await fetch(endpoint, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function apiDelete(endpoint) {
  const r = await fetch(endpoint, { method: 'DELETE' });
  if (r.status !== 204 && !r.ok) throw new Error('HTTP ' + r.status);
}

/* ----------------------------------------------------------
   BUSCAR TODOS OS USUÁRIOS
   ---------------------------------------------------------- */
async function fetchAllUsers() {
  const res = await apiGet(`${API_USUARIOS}?limit=200&sort=created_at`);
  return res.data || [];
}

/* ----------------------------------------------------------
   LOGIN via API
   ---------------------------------------------------------- */
async function login(username, password) {
  try {
    const res   = await apiGet(`${API_USUARIOS}?limit=200`);
    const users = res.data || [];
    const user  = users.find(u =>
      u.username && u.username.toLowerCase() === username.toLowerCase()
    );

    if (!user)        return { success: false, error: 'Usuário não encontrado.' };
    if (!user.active) return { success: false, error: 'Usuário inativo. Contate o administrador.' };
    if (!checkPassword(password, user.password_hash))
                      return { success: false, error: 'Senha incorreta.' };

    const session = {
      id:       user.id,
      db_id:    user.id,
      username: user.username,
      name:     user.name,
      email:    user.email || '',
      role:     user.role,
      loginAt:  new Date().toISOString()
    };
    setSession(session);

    // Atualiza last_login (não bloqueia)
    apiPatch(`${API_USUARIOS}/${user.id}`, {
      last_login: new Date().toISOString()
    }).catch(() => {});

    // Log de acesso (não bloqueia)
    apiPost(API_SESSOES, {
      id:       generateId(),
      user_id:  user.id,
      username: user.username,
      role:     user.role,
      login_at: new Date().toISOString(),
      ip_info:  navigator.userAgent.substring(0, 200)
    }).catch(() => {});

    return { success: true, session };
  } catch (e) {
    console.error('[Auth] login error:', e);
    return { success: false, error: 'Erro de conexão. Tente novamente.' };
  }
}

/* ----------------------------------------------------------
   CRIAR USUÁRIO (ADM)
   ---------------------------------------------------------- */
async function createUser({ username, password, name, email, role }) {
  try {
    const all    = await fetchAllUsers();
    const exists = all.find(u => u.username?.toLowerCase() === username.toLowerCase());
    if (exists) return { success: false, error: 'Nome de usuário já existe.' };

    if (!password || password.length < 6)
      return { success: false, error: 'A senha deve ter ao menos 6 caracteres.' };

    const newUser = await apiPost(API_USUARIOS, {
      id:              generateId(),
      username:        username.trim(),
      password_hash:   hashPassword(password),
      name:            name.trim(),
      email:           (email || '').trim(),
      role:            role || 'user',
      active:          true,
      avatar_initials: getInitials(name),
      last_login:      ''
    });

    return { success: true, user: newUser };
  } catch (e) {
    return { success: false, error: 'Erro ao criar: ' + e.message };
  }
}

/* ----------------------------------------------------------
   ATUALIZAR USUÁRIO (ADM)
   ---------------------------------------------------------- */
async function updateUser(dbId, fields) {
  try {
    if (fields.username) {
      const all      = await fetchAllUsers();
      const conflict = all.find(u =>
        u.username?.toLowerCase() === fields.username.toLowerCase() && u.id !== dbId
      );
      if (conflict) return { success: false, error: 'Nome de usuário já em uso.' };
    }

    if (fields.password) {
      if (fields.password.length < 6)
        return { success: false, error: 'A senha deve ter ao menos 6 caracteres.' };
      fields.password_hash = hashPassword(fields.password);
      delete fields.password;
    }

    if (fields.name) {
      fields.avatar_initials = getInitials(fields.name);
    }

    const updated = await apiPatch(`${API_USUARIOS}/${dbId}`, fields);
    return { success: true, user: updated };
  } catch (e) {
    return { success: false, error: 'Erro ao atualizar: ' + e.message };
  }
}

/* ----------------------------------------------------------
   ALTERAR PRÓPRIA SENHA
   ---------------------------------------------------------- */
async function changeOwnPassword(dbId, currentPassword, newPassword) {
  try {
    const user = await apiGet(`${API_USUARIOS}/${dbId}`);
    if (!checkPassword(currentPassword, user.password_hash))
      return { success: false, error: 'Senha atual incorreta.' };
    if (newPassword.length < 6)
      return { success: false, error: 'A nova senha deve ter ao menos 6 caracteres.' };
    await apiPatch(`${API_USUARIOS}/${dbId}`, { password_hash: hashPassword(newPassword) });
    return { success: true };
  } catch (e) {
    return { success: false, error: 'Erro: ' + e.message };
  }
}

/* ----------------------------------------------------------
   TOGGLE ATIVO/INATIVO
   ---------------------------------------------------------- */
async function toggleUserActive(dbId) {
  try {
    const user = await apiGet(`${API_USUARIOS}/${dbId}`);
    if (user.role === 'admin' && user.active) {
      const all    = await fetchAllUsers();
      const admins = all.filter(u => u.role === 'admin' && u.active);
      if (admins.length <= 1)
        return { success: false, error: 'Não é possível desativar o único administrador ativo.' };
    }
    const updated = await apiPatch(`${API_USUARIOS}/${dbId}`, { active: !user.active });
    return { success: true, user: updated };
  } catch (e) {
    return { success: false, error: 'Erro: ' + e.message };
  }
}

/* ----------------------------------------------------------
   EXCLUIR USUÁRIO
   ---------------------------------------------------------- */
async function deleteUser(dbId) {
  try {
    const all    = await fetchAllUsers();
    const target = all.find(u => u.id === dbId);
    if (!target) return { success: false, error: 'Usuário não encontrado.' };

    if (target.role === 'admin') {
      const admins = all.filter(u => u.role === 'admin' && u.active);
      if (admins.length <= 1)
        return { success: false, error: 'Não é possível excluir o único administrador.' };
    }
    await apiDelete(`${API_USUARIOS}/${target.id}`);
    return { success: true };
  } catch (e) {
    return { success: false, error: 'Erro: ' + e.message };
  }
}

/* ----------------------------------------------------------
   SALVAR CHECKLIST NO BANCO
   ---------------------------------------------------------- */
async function saveChecklist(formData) {
  const session = getSession();
  try {
    const record = await apiPost('tables/checklists', {
      id:                  generateId(),
      user_id:             session?.id   || 'anon',
      user_name:           session?.name || 'Anônimo',
      data_teste:          formData.data  || '',
      responsavel:         formData.responsavel || '',
      tipo_teste:          Array.isArray(formData.tipoTeste) ? formData.tipoTeste : [],
      impressora:          formData.impressora  || '',
      tecnologia:          formData.tecnologia  || '',
      marca_modelo:        formData.marcaModelo || '',
      resina_marca:        formData.resinaMarca || '',
      resina_lote:         formData.resinaLote  || '',
      resultado_final:     formData.resultadoFinal    || '',
      resultado_exposicao: formData.resultadoExposicao || '',
      tolerancia_geral:    formData.toleranciaGeral   || '',
      observacoes:         formData.observacoes || '',
      dados_completos:     JSON.stringify(formData)
    });
    return { success: true, record };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
