# 🧪 CheckLab 3D — Sistema de Calibração para Impressão 3D em Resina

## 📋 Visão Geral

Sistema web completo com **autenticação, banco de dados e painel administrativo** para preenchimento, validação e registro de checklists de teste e calibração de impressão 3D em resina odontológica/prototipagem.

---

## ✅ Funcionalidades Implementadas

### 🔐 Autenticação via API
| Funcionalidade | Status |
|---|---|
| Login com verificação no banco de dados | ✅ |
| Sessão via `sessionStorage` (limpa ao fechar aba) | ✅ |
| Perfis: Admin e Usuário | ✅ |
| Proteção de rotas (`requireAuth`, `requireAdmin`) | ✅ |
| Registro de log de acesso no banco | ✅ |
| Atualização automática de `last_login` | ✅ |
| Chip de usuário logado no header | ✅ |
| Preenchimento automático do campo Responsável | ✅ |

### 👑 Painel Administrativo (`admin.html`)
| Funcionalidade | Status |
|---|---|
| Dashboard com estatísticas em tempo real | ✅ |
| Criação de usuário com formulário completo | ✅ |
| Seletor visual de perfil (Admin/Usuário) com permissões | ✅ |
| Indicador de força de senha | ✅ |
| Preview de avatar com iniciais | ✅ |
| Edição de usuário (nome, e-mail, login, senha, perfil) | ✅ |
| Ativar / Desativar usuário | ✅ |
| Excluir usuário com confirmação | ✅ |
| Busca em tempo real na listagem | ✅ |
| Histórico de acessos recentes | ✅ |
| Alterar própria senha | ✅ |
| Informações do banco de dados | ✅ |
| Proteção: não remove o único administrador | ✅ |

### 📋 Formulário de Checklist (`index.html`)
| Funcionalidade | Status |
|---|---|
| Todas as 16 seções do checklist | ✅ |
| Cálculo automático diferenças X/Y/Z | ✅ |
| Indicação visual tolerância ±0,1 mm | ✅ |
| Sugestão automática de ajuste de exposição | ✅ |
| Barra de progresso de preenchimento | ✅ |
| **Salvar no Banco de Dados** (API REST) | ✅ |
| Salvar rascunho local (localStorage) | ✅ |
| Validação de campos obrigatórios | ✅ |
| Alerta de resina vencida | ✅ |
| Impressão preenchida otimizada (A4) | ✅ |
| Impressão em branco (formulário físico) | ✅ |

---

## 🗄️ Banco de Dados — Tabelas

### `usuarios`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | text | UUID único |
| `username` | text | Login (único) |
| `password_hash` | text | Hash base64 da senha |
| `name` | text | Nome completo |
| `email` | text | E-mail (opcional) |
| `role` | text | `admin` ou `user` |
| `active` | bool | Se está ativo |
| `avatar_initials` | text | Iniciais para avatar |
| `last_login` | text | Data do último login (ISO) |

### `sessoes`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | text | UUID da sessão |
| `user_id` | text | ID do usuário |
| `username` | text | Login do usuário |
| `role` | text | Perfil na sessão |
| `login_at` | text | Timestamp do login |
| `ip_info` | text | User-agent do navegador |

### `checklists`
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | text | UUID do registro |
| `user_id` | text | ID do usuário |
| `user_name` | text | Nome do usuário |
| `data_teste` | text | Data do teste |
| `responsavel` | text | Nome do responsável |
| `tipo_teste` | array | Tipos realizados |
| `impressora` | text | Impressora usada |
| `resultado_final` | text | `aprovado` ou `reprovado` |
| `observacoes` | rich_text | Observações |
| `dados_completos` | rich_text | JSON completo do formulário |

---

## 📁 Estrutura de Arquivos

```
login.html    → Autenticação (ponto de entrada)
index.html    → Formulário completo
admin.html    → Painel administrativo (somente admin)
blank.html    → Checklist em branco para impressão
css/
  style.css   → Estilos globais
js/
  auth.js     → Módulo de autenticação + CRUD via API REST
  script.js   → Lógica do formulário
README.md
```

---

## 🗺️ Fluxo de Navegação

```
login.html
  ├─ [Admin]   → admin.html  (painel completo de gestão)
  │                ├─ Criar / Editar / Ativar / Excluir usuários
  │                ├─ Ver acessos recentes
  │                └─ → index.html / blank.html
  └─ [Usuário] → index.html  (formulário)
                   ├─ Salvar no banco / rascunho local
                   └─ → blank.html (impressão em branco)
```

---

## 🔑 Credenciais Padrão

| Perfil | Usuário | Senha |
|---|---|---|
| 👑 Administrador | `marcosnerys` | `M95nery$07` |

> ⚠️ **Crie novos usuários pelo Painel ADM** e altere a senha padrão após o primeiro acesso.

---

## 🔐 Segurança

- Senhas armazenadas em **hash base64** (adequado para uso interno/intranet)
- Sessão em `sessionStorage` — expira ao fechar a aba
- Proteção de rota client-side em todas as páginas
- Verificação de unicidade de username no banco antes de criar
- Proteção contra remoção do único administrador ativo

---

## 🔧 Tecnologias

- HTML5, CSS3, JavaScript ES6+ (vanilla)
- API REST interna (`tables/usuarios`, `tables/sessoes`, `tables/checklists`)
- Google Fonts — Inter | Font Awesome 6.4 (CDN)
- `sessionStorage` para sessão | `localStorage` para rascunho

---

## 📌 Próximos Passos Sugeridos

- [ ] Tela de histórico de checklists salvos por usuário
- [ ] Dashboard com gráfico de resultados (aprovado/reprovado)
- [ ] Exportação de checklists para PDF/CSV
- [ ] Notificações de validade de resina

---

*CheckLab 3D v2.0 — Sistema de Calibração para Impressão 3D em Resina*
