## Convenções gerais

- **URL base:** `http://localhost:3000`
- **Documentação Interativa (Swagger / OpenAPI 3):** `http://localhost:3000/swagger-ui.html` (ou `/swagger-ui/index.html`) e especificação JSON em `http://localhost:3000/v3/api-docs`.
- **Formato:** requisições e respostas em JSON (`Content-Type: application/json; charset=utf-8`). Use sempre `charset=utf-8` ao enviar textos com acentos.
- **Autenticação:** as rotas marcadas como 🔒 exigem o cabeçalho `Authorization: Bearer <token>`, obtido em `POST /login`. O token expira em 12 horas.
- **Autorização baseada em perfil (RBAC):** a matriz de permissões define dois perfis: `ADMINISTRADOR` e `FUNCIONARIO`. Rotas exclusivas de gestão (como `POST /funcionarios`) retornam `403 Forbidden` quando acessadas por perfis sem autorização.
- **Formato de erro:** todas as falhas retornam `{ "erro": "mensagem" }`.

| Status | Significado |
|--------|-------------|
| 200 | Sucesso |
| 201 | Registro criado |
| 400 | Dado obrigatório ausente ou inválido |
| 401 | Não autenticado, token ausente/inválido/expirado, senha incorreta ou funcionário inativo |
| 403 | Proibido: perfil do usuário autenticado não possui permissão para esta operação |
| 404 | Registro não encontrado |
| 409 | Conflito: valor único já existente (nome de material ou e-mail de cliente), transição de status não permitida, orçamento em AGUARDANDO ou etapa posterior que não pode ser editado, ou rascunho usado em rota que não aceita rascunhos |
| 500 | Erro interno |

- **Campos numéricos** aceitam número ou texto numérico (`"12.5"`). Quantidades, dimensões, horas e custos precisam ser **maiores que zero**, exceto `margemBase`, `desconto` e `valorHora`, que aceitam zero.
- **Campos de texto** obrigatórios não podem ser vazios nem só espaços.
- **Datas** usam o formato `AAAA-MM-DD`.

## Rotas

| Verbo | Caminho | Auth | Requisito | Descrição |
|-------|---------|:----:|-----------|-----------|
| GET | `/funcionarios` | — | RF013 | Lista funcionários ativos para a tela inicial (sem senha nem custo/hora) |
| GET | `/funcionarios/todos` | 🔒 (Admin) | RF012 | Lista todos os funcionários (ativos e inativos) com `custoHora` (403 para Funcionário) |
| POST | `/funcionarios` | 🔒 (Admin) | RF012 | Cadastra funcionário com perfil e `custoHora` (exclusivo para Administrador; 403 para Funcionário) |
| PUT | `/funcionarios/:id` | 🔒 (Admin) | RF012 | Edita nome, perfil, `ativo`, `custoHora` e opcionalmente `senha` (exclusivo para Administrador) |
| POST | `/login` | — | RF013 | Autentica o funcionário e devolve o token JWT com perfil |
| GET | `/materiais` | 🔒 | RF002 | Lista materiais |
| GET | `/materiais/:id` | 🔒 | RF002 | Consulta um material |
| POST | `/materiais` | 🔒 | RF001 | Cadastra material |
| PUT | `/materiais/:id` | 🔒 | RF002 | Edita material |
| DELETE | `/materiais/:id` | 🔒 | RF002 | Exclui material sem vínculos em serviços/composições (`409` se em uso) |
| GET | `/clientes` | 🔒 | RF003 | Lista clientes |
| GET | `/clientes/:id` | 🔒 | RF003 | Consulta um cliente |
| POST | `/clientes` | 🔒 | RF003 | Cadastra cliente |
| GET | `/clientes/:id/orcamentos` | 🔒 | RF003 | Histórico de orçamentos do cliente |
| PUT | `/clientes/:id` | 🔒 | RF003 | Edita cliente |
| DELETE | `/clientes/:id` | 🔒 | RF003 | Exclui cliente sem orçamentos vinculados (`409` se em uso) |
| GET | `/servicos` | 🔒 | RF004 | Lista serviços |
| GET | `/servicos/:id` | 🔒 | RF004/RF005 | Consulta serviço com material e composição |
| POST | `/servicos` | 🔒 | RF004 | Cadastra serviço |
| PUT | `/servicos/:id` | 🔒 | RF004 | Edita nome, tipo de cálculo e material vinculado do serviço |
| PUT | `/servicos/:id/composicao` | 🔒 | RF005 | Configura a composição do serviço |
| DELETE | `/servicos/:id` | 🔒 | RF004 | Exclui serviço sem orçamentos vinculados (`409` se em uso) |
| POST | `/orcamentos/calcular` | 🔒 | RF006/RF007 | Calcula o custo sem gravar (formato simples ou em 4 blocos) |
| GET | `/orcamentos` | 🔒 | RF009 | Lista orçamentos (sem itens) |
| GET | `/orcamentos/:id` | 🔒 | RF009 | Consulta um orçamento com itens e campos comerciais |
| POST | `/orcamentos` | 🔒 | RF008 | Registra orçamento (formato simples ou completo) ou salva rascunho |
| PUT | `/orcamentos/:id` | 🔒 | RF009 | Edita orçamento ou finaliza rascunho (não permitido a partir de AGUARDANDO) |
| PATCH | `/orcamentos/:id/status` | 🔒 | Sem RF (extra) | Avança o status comercial e de produção |
| DELETE | `/orcamentos/:id` | 🔒 | RF009 | Exclui orçamento em `RASCUNHO` ou `CANCELADO` (`409` nos demais status) |
| GET | `/orcamentos/:id/proposta-cliente` | 🔒 | RF009 | Proposta comercial para o cliente, sem custos internos |
| GET | `/planejamento` | 🔒 | RF010 | Agenda semanal agrupada por dia |
| POST | `/atividades` | 🔒 | RF011 | Registra atividade em um dia |
| PUT | `/atividades/:id` | 🔒 | RF011 | Edita atividade |
| DELETE | `/atividades/:id` | 🔒 | RF011 | Remove uma atividade do planejamento |
| GET | `/equipamentos` | 🔒 | Custos | Lista equipamentos de produção (`?apenasAtivos=true` opcional) |
| GET | `/equipamentos/:id` | 🔒 | Custos | Consulta um equipamento |
| POST | `/equipamentos` | 🔒 | Custos | Cadastra equipamento com `custoHora` |
| PUT | `/equipamentos/:id` | 🔒 | Custos | Edita equipamento (`nome`, `custoHora`, `ativo`) |
| GET | `/despesas-fixas` | 🔒 | Custos | Lista despesas fixas rateadas por hora (`?apenasAtivos=true` opcional) |
| GET | `/despesas-fixas/:id` | 🔒 | Custos | Consulta uma despesa fixa |
| POST | `/despesas-fixas` | 🔒 | Custos | Cadastra despesa fixa com `custoHora` |
| PUT | `/despesas-fixas/:id` | 🔒 | Custos | Edita despesa fixa (`nome`, `custoHora`, `ativo`) |

---

## 1. Funcionários e autenticação

### GET `/funcionarios`

**O que faz:** alimenta a tela inicial com os funcionários que podem entrar no sistema. Retorna apenas os **ativos**, em ordem alfabética. Nunca expõe a senha.

**Recebe:** nada.

**Retorna (200):**
```json
[
  { "id": 1, "nome": "Ana Beatriz Souza", "perfil": "ADMINISTRADOR" },
  { "id": 2, "nome": "Carlos Eduardo Lima", "perfil": "FUNCIONARIO" }
]
```

---

### POST `/funcionarios` 🔒

**O que faz:** cadastra um novo funcionário no sistema (RF012). Conforme a Matriz de Requisitos e a especificação de Perfis de Acesso (`docs/perfis-de-acesso.md`), **apenas usuários com perfil `ADMINISTRADOR` têm permissão para gerenciar funcionários**. A senha é persistida com hash criptográfico seguro (BCrypt).

**Recebe (cabeçalho):** `Authorization: Bearer <token-de-administrador>`

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `nome` | string | sim | Nome completo do funcionário |
| `senha` | string | sim | Senha de acesso |
| `perfil` | string | não | `'ADMINISTRADOR'` ou `'FUNCIONARIO'` (padrão: `'FUNCIONARIO'`) |
| `ativo` | boolean | não | padrão `true` |

```json
{
  "nome": "Mariana Ribeiro",
  "senha": "senhaSegura123",
  "perfil": "FUNCIONARIO",
  "ativo": true
}
```

**Retorna (201):**
```json
{
  "id": 11,
  "nome": "Mariana Ribeiro",
  "perfil": "FUNCIONARIO",
  "ativo": true
}
```

**Erros:**
- `400`: se `nome` ou `senha` faltarem, ou se `perfil` for diferente de `ADMINISTRADOR` e `FUNCIONARIO`.
- `401`: token JWT ausente, inválido ou expirado.
- `403`: se o token pertencer a um usuário com perfil `FUNCIONARIO` (`{ "erro": "Acesso negado: seu perfil de usuário não tem permissão para gerenciar funcionários." }`).

---

### POST `/login`

**O que faz:** autentica o funcionário escolhido na tela inicial e devolve um token JWT (válido por 12h) contendo `id`, `nome` e `perfil` para uso nas rotas protegidas. Funcionário inativo não consegue entrar.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `funcionarioId` | number | sim | `id` obtido em `GET /funcionarios` |
| `senha` | string | sim | |

```json
{ "funcionarioId": 1, "senha": "123456" }
```

**Retorna (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "funcionario": {
    "id": 1,
    "nome": "Ana Beatriz Souza",
    "perfil": "ADMINISTRADOR"
  }
}
```

**Erros:** `400` (campos ausentes); `401` (funcionário não encontrado ou inativo, ou senha incorreta).

---

## 2. Materiais 🔒

### GET `/materiais`

**O que faz:** lista os materiais cadastrados, em ordem alfabética. Retorna lista vazia quando não há nenhum, e o front-end pode então oferecer "Novo Material".

**Recebe:** nada.

**Retorna (200):**
```json
[
  { "id": 1, "nome": "Lona 440g", "unidadeMedida": "m²", "custo": 18.5 }
]
```

---

### GET `/materiais/:id`

**O que faz:** consulta os dados de um material.

**Recebe:** `id` na URL.

**Retorna (200):** `{ "id", "nome", "unidadeMedida", "custo" }`

**Erros:** `404` se não existir.

---

### POST `/materiais`

**O que faz:** cadastra um material usado na execução dos serviços. Fica disponível para serviços por metragem e composições.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `nome` | string | sim | |
| `unidadeMedida` | string | sim | ex.: `"m²"`, `"unidade"` |
| `custo` | number | sim | custo por unidade de medida, maior que 0 |

```json
{ "nome": "Lona 440g", "unidadeMedida": "m²", "custo": 18.5 }
```

**Retorna (201):** `{ "id", "nome", "unidadeMedida", "custo" }`

**Erros:** `400` para campo ausente ou custo inválido.

---

### PUT `/materiais/:id`

**O que faz:** edita um material existente. É uma substituição completa, então todos os campos precisam ser enviados.

**Recebe:** `id` na URL e o mesmo corpo do `POST /materiais` (`nome`, `unidadeMedida`, `custo`, todos obrigatórios).

**Retorna (200):** `{ "id", "nome", "unidadeMedida", "custo" }` com os valores atualizados.

**Erros:** `400` (dados inválidos); `404` (material não existe).

---

## 3. Clientes 🔒

### GET `/clientes`

**O que faz:** lista os clientes cadastrados, em ordem alfabética.

**Recebe:** nada.

**Retorna (200):**
```json
[
  {
    "id": 1,
    "nome": "Maria Souza",
    "telefone": "88999990000",
    "email": null,
    "observacoes": "Paga à vista"
  }
]
```
Campos opcionais não informados voltam como `null`.

---

### POST `/clientes`

**O que faz:** cadastra um cliente para associá-lo a orçamentos.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório |
|-------|------|:-----------:|
| `nome` | string | sim |
| `telefone` | string | não |
| `email` | string | não |
| `observacoes` | string | não |

```json
{ "nome": "Maria Souza", "telefone": "88999990000" }
```

**Retorna (201):** `{ "id", "nome", "telefone", "email", "observacoes" }`

**Erros:** `400` se `nome` faltar.

---

### GET `/clientes/:id`

**O que faz:** consulta um cliente pelo seu id.

**Recebe:** o id do cliente na URL. Não há corpo.

**Retorna (200):**
```json
{
  "id": 1,
  "nome": "Maria Souza",
  "telefone": "88999990000",
  "email": null,
  "observacoes": "Paga à vista"
}
```

**Erros:** `400` se o id não for um número inteiro positivo; `404` se o cliente não existir.

---

### GET `/clientes/:id/orcamentos`

**O que faz:** lista os orçamentos do cliente, do mais recente para o mais antigo, com o status atual. Rascunhos não aparecem e custos internos não são exibidos.

**Recebe:** o id do cliente na URL. Não há corpo.

**Retorna (200):**
```json
[
  {
    "id": 1,
    "status": "APROVADO",
    "criadoEm": "2026-09-10T09:15:00Z",
    "servicoNome": "Banner Lona 440g",
    "largura": 2.5,
    "altura": 1.2
  }
]
```

Se o cliente não tiver orçamentos, a resposta é uma lista vazia `[]`. Em orçamentos com mais de um item, `servicoNome`, `largura` e `altura` vêm do cabeçalho do orçamento; para ver os itens, use `GET /orcamentos/:id`.

**Erros:** `400` se o id não for um número inteiro positivo; `404` se o cliente não existir.

---

## 4. Serviços 🔒

Cada serviço tem um **tipo de cálculo**:

- `METRAGEM`: o custo é `largura × altura × custo do material` (dimensões em metros e custo por m²). O serviço aponta para **um material**.
- `COMPOSICAO`: o custo é a soma de `quantidade × custo` dos materiais da composição, mais `tempoOperacaoHoras × custoHoraOperacao`, quando informados.

### GET `/servicos`

**O que faz:** lista os serviços cadastrados, em ordem alfabética.

**Recebe:** nada.

**Retorna (200):**
```json
[
  {
    "id": 1,
    "nome": "Banner",
    "tipoCalculo": "METRAGEM",
    "materialId": 1,
    "tempoOperacaoHoras": null,
    "custoHoraOperacao": null
  }
]
```

---

### GET `/servicos/:id`

**O que faz:** consulta um serviço com o material associado (metragem) e os itens da composição.

**Recebe:** `id` na URL.

**Retorna (200):**
```json
{
  "id": 2,
  "nome": "Cartão de visita",
  "tipoCalculo": "COMPOSICAO",
  "materialId": null,
  "tempoOperacaoHoras": 0.5,
  "custoHoraOperacao": 40,
  "material": null,
  "itens": [
    {
      "id": 1,
      "servicoId": 2,
      "materialId": 3,
      "quantidade": 2,
      "material": { "id": 3, "nome": "Papel couché", "unidadeMedida": "folha", "custo": 0.8 }
    }
  ]
}
```
Para serviços `METRAGEM`, `material` traz o objeto do material e `itens` vem vazio.

**Erros:** `404` se não existir.

---

### POST `/servicos`

**O que faz:** cadastra um serviço personalizado da gráfica.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `nome` | string | sim | |
| `tipoCalculo` | string | sim | `"METRAGEM"` ou `"COMPOSICAO"` |
| `materialId` | number | só se `METRAGEM` | material cujo custo será usado no cálculo; ignorado em `COMPOSICAO` |

```json
{ "nome": "Banner", "tipoCalculo": "METRAGEM", "materialId": 1 }
```

**Retorna (201):** `{ "id", "nome", "tipoCalculo", "materialId", "tempoOperacaoHoras", "custoHoraOperacao" }`

**Erros:** `400` (nome ausente, tipo inválido ou `materialId` ausente em `METRAGEM`); `404` (material não existe).

---

### PUT `/servicos/:id/composicao`

**O que faz:** define a composição de um serviço do tipo `COMPOSICAO`: materiais, quantidades e, se aplicável, tempo de operação. **Substitui** a composição anterior por completo, inclusive tempo e custo da hora.

**Recebe:** `id` na URL e o corpo:

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `itens` | array | sim | ao menos 1 item |
| `itens[].materialId` | number | sim | |
| `itens[].quantidade` | number | sim | maior que 0 |
| `tempoOperacaoHoras` | number | não | tempo de operação em horas |
| `custoHoraOperacao` | number | se houver `tempoOperacaoHoras` | custo de cada hora de operação |

```json
{
  "itens": [
    { "materialId": 3, "quantidade": 2 },
    { "materialId": 4, "quantidade": 1 }
  ],
  "tempoOperacaoHoras": 0.5,
  "custoHoraOperacao": 40
}
```

**Retorna (200):** o serviço completo, no mesmo formato de `GET /servicos/:id`.

**Erros:** `400` (serviço não é `COMPOSICAO`, lista vazia, quantidade ausente, tempo sem custo da hora); `404` (serviço ou material não existe).

---

## 5. Orçamentos 🔒

Um orçamento pode ser criado de duas formas:

- **Formato simples:** `{ servicoId, largura, altura }`. Gera um orçamento com um único item. É o formato que o sistema já usava e continua funcionando.
- **Formato completo:** lista de itens, custos de pessoal e equipamentos, margem, desconto e campos comerciais. Calcula o valor final e distribui o valor de venda entre os itens.

### Status do orçamento

| Status | Significado |
|--------|-------------|
| `RASCUNHO` | Salvo sem cálculo. Finalizado pelo `PUT`. |
| `AGUARDANDO` | Registrado ou finalizado. Já pode ter sido enviado ao cliente. **Não pode mais ser editado.** |
| `APROVADO` | Aprovado pelo cliente. |
| `EM_PRODUCAO` | Em produção. |
| `FINALIZADO` | Entregue. Etapa final. |
| `CANCELADO` | Cancelado. Etapa final. |

Todo orçamento registrado recebe um `numero` no formato `<id>/1`, por exemplo `1/1`.

### POST `/orcamentos/calcular`

**O que faz:** calcula o custo sem gravar nada, para conferência antes de registrar. A rota tem dois formatos, escolhidos pelos campos enviados:

- Se o corpo tiver **apenas** `servicoId` (e opcionalmente `largura` e `altura`), retorna o formato simples, com `custo`.
- Se o corpo tiver `itens`, `pessoal`, `equipamentos`, `margemBase` ou `desconto`, retorna o resumo em 4 blocos.

**Recebe (formato simples):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `servicoId` | number | sim | |
| `largura` | number | só se `METRAGEM` | em metros |
| `altura` | number | só se `METRAGEM` | em metros |

```json
{ "servicoId": 1, "largura": 2, "altura": 1.5 }
```

**Retorna (200), formato simples:**
```json
{ "custo": 55.5 }
```

**Recebe (formato em 4 blocos):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `itens` | array | não | cada item: `servicoId` (obrigatório), `quantidade` (padrão 1), `largura` e `altura` (se `METRAGEM`), `codigo` e `descricao` (opcionais) |
| `pessoal` | array | não | cada custo: `descricao`, `horas` (> 0), `valorHora` (≥ 0) |
| `equipamentos` | array | não | mesmo formato de `pessoal` |
| `margemBase` | number | não | lucro desejado, em reais; padrão 0 |
| `desconto` | number | não | não pode ser maior que `margemBase`; padrão 0 |

```json
{
  "itens": [
    { "servicoId": 1, "largura": 2.5, "altura": 1.2, "quantidade": 2 },
    { "servicoId": 6, "quantidade": 1 }
  ],
  "pessoal": [ { "descricao": "Instalação", "horas": 4, "valorHora": 20 } ],
  "equipamentos": [ { "descricao": "Plotter", "horas": 2, "valorHora": 120 } ],
  "margemBase": 500,
  "desconto": 50
}
```

**Retorna (200), formato em 4 blocos:**
```json
{
  "totalMaterial": 121.85,
  "totalPessoal": 80.0,
  "totalEquipamentosFixas": 240.0,
  "margemBase": 500.0,
  "desconto": 50.0,
  "margemLiquida": 450.0,
  "valorFinal": 891.85
}
```

`valorFinal = totalMaterial + totalPessoal + totalEquipamentosFixas + margemLiquida`, e `margemLiquida = margemBase − desconto`.

**Erros:** `400` (dimensões ausentes ou inválidas; serviço `COMPOSICAO` sem composição configurada; serviço `METRAGEM` sem material; desconto maior que a margem; lista com formato errado); `404` (serviço não existe).

---

### GET `/orcamentos`

**O que faz:** lista os orçamentos, do mais recente para o mais antigo, já com cliente e serviço do cabeçalho. A lista **não traz os itens**: para os itens, use `GET /orcamentos/:id`.

**Recebe:** nada.

**Retorna (200):**
```json
[
  {
    "id": 1,
    "numero": "1/1",
    "clienteId": 1,
    "servicoId": 1,
    "largura": 2.5,
    "altura": 1.2,
    "custoTotal": 441.85,
    "custoMateriais": 121.85,
    "custoPessoal": 80.0,
    "custoEquipamentosFixas": 240.0,
    "margemBase": 500.0,
    "desconto": 50.0,
    "valorFinal": 891.85,
    "rascunho": false,
    "status": "AGUARDANDO",
    "validadeAte": "2026-12-31",
    "condicaoPagamento": "50% adiantamento, saldo na entrega",
    "prazoEntrega": "5 dias úteis",
    "observacoes": "Valores sujeitos à confirmação",
    "criadoEm": "2026-12-06T17:00:00Z",
    "cliente": { "id": 1, "nome": "Maria Souza", "telefone": "88999990000", "email": null, "observacoes": null },
    "servico": { "id": 1, "nome": "Banner", "tipoCalculo": "METRAGEM", "materialId": 1, "tempoOperacaoHoras": null, "custoHoraOperacao": null },
    "itens": []
  }
]
```

`cliente` e `servico` vêm `null` quando não associados. Rascunhos têm `status: "RASCUNHO"` e os campos de custo vêm `null`.

> **Atenção:** os campos `custo*`, `margemBase` e `desconto` são internos. Esta rota ainda não filtra por perfil; a visão interna restrita ao ADMINISTRADOR está prevista como pendência (ver seção 9).

---

### GET `/orcamentos/:id`

**O que faz:** consulta um orçamento completo, com cliente, serviço, itens e campos comerciais.

**Recebe:** `id` na URL.

**Retorna (200):** mesmo formato de um item de `GET /orcamentos`, com a lista `itens` preenchida:
```json
{
  "id": 1,
  "numero": "1/1",
  "status": "AGUARDANDO",
  "valorFinal": 891.85,
  "itens": [
    {
      "id": 1,
      "servicoId": 1,
      "codigo": "I01",
      "descricao": "Banner sinalização",
      "largura": 2.5,
      "altura": 1.2,
      "quantidade": 2.0,
      "valorUnitario": 395.24,
      "valorTotal": 790.48
    },
    {
      "id": 2,
      "servicoId": 6,
      "codigo": null,
      "descricao": "Cartão de visita",
      "largura": null,
      "altura": null,
      "quantidade": 1.0,
      "valorUnitario": 101.37,
      "valorTotal": 101.37
    }
  ]
}
```

`valorUnitario` e `valorTotal` são **valores de venda**: o valor final é repartido entre os itens na proporção do custo de cada um.

**Erros:** `400` (id inválido); `404` (orçamento não existe).

---

### POST `/orcamentos`

**O que faz:** registra um orçamento ou salva um rascunho.

- **Registrar** (padrão): calcula o custo, repartindo o valor final entre os itens, e grava com status `AGUARDANDO` e `numero`. Exige pelo menos um item, seja pelo formato simples (`servicoId`) ou pela lista `itens`.
- **Salvar rascunho** (`"rascunho": true`): grava o que foi informado, sem calcular nem gravar itens. Status `RASCUNHO`, sem `numero`.

**Recebe (corpo, formato completo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `rascunho` | boolean | não | `true` salva sem calcular |
| `clienteId` | number | não | cliente já cadastrado; orçamento pode ficar sem cliente |
| `itens` | array | sim, se não houver `servicoId` | cada item: `servicoId`, `quantidade` (padrão 1), `largura`/`altura` (se `METRAGEM`), `codigo` e `descricao` opcionais |
| `pessoal` | array | não | cada custo: `descricao`, `horas`, `valorHora` |
| `equipamentos` | array | não | mesmo formato de `pessoal` |
| `margemBase` | number | não | lucro desejado pelo dono, em reais; padrão 0 |
| `desconto` | number | não | não pode ser maior que `margemBase`; padrão 0 |
| `validadeAte` | string | não | `AAAA-MM-DD` |
| `condicaoPagamento` | string | não | |
| `prazoEntrega` | string | não | |
| `observacoes` | string | não | |

```json
{
  "clienteId": 1,
  "itens": [
    { "servicoId": 1, "codigo": "I01", "descricao": "Banner sinalização", "largura": 2.5, "altura": 1.2, "quantidade": 2 },
    { "servicoId": 6, "codigo": "I02", "quantidade": 1 }
  ],
  "pessoal": [ { "descricao": "Instalação", "horas": 4, "valorHora": 20 } ],
  "equipamentos": [ { "descricao": "Plotter", "horas": 2, "valorHora": 120 } ],
  "margemBase": 500,
  "desconto": 50,
  "validadeAte": "2026-12-31",
  "condicaoPagamento": "50% adiantamento, saldo na entrega",
  "prazoEntrega": "5 dias úteis",
  "observacoes": "Valores sujeitos à confirmação"
}
```

**Recebe (corpo, formato simples, compatível com versões anteriores):**
```json
{ "clienteId": 1, "servicoId": 1, "largura": 2, "altura": 1.5 }
```

**Retorna (201):** o orçamento completo, no mesmo formato de `GET /orcamentos/:id`, com `numero`, `status`, `valorFinal`, campos comerciais e a lista `itens`.

**Erros:** `400` (dados inválidos, desconto maior que a margem, item sem `servicoId`, composição não configurada, formato de data inválido); `404` (cliente ou serviço não existe).

---

### PUT `/orcamentos/:id`

**O que faz:** edita um orçamento. Substitui itens, custos e campos comerciais e recalcula o valor final. Também serve para **finalizar um rascunho**: envie os dados completos sem `rascunho` (ou com `false`). Ao finalizar, o status passa de `RASCUNHO` para `AGUARDANDO` e o `numero` é gerado.

> Substitui todos os campos. O que não for enviado é gravado como vazio ou zero, então mande o orçamento completo.

> **Regra de bloqueio:** orçamentos em `AGUARDANDO`, `APROVADO`, `EM_PRODUCAO`, `FINALIZADO` ou `CANCELADO` **não podem ser editados**. O cliente já pode ter recebido o valor. Para alterar, registre um novo orçamento. Apenas rascunhos podem ser editados livremente.

**Recebe:** `id` na URL e o mesmo corpo do `POST /orcamentos`.

**Retorna (200):** o orçamento atualizado, no mesmo formato do `GET /orcamentos/:id`.

**Erros:**
- `400`: dados inválidos.
- `404`: orçamento, cliente ou serviço não existe.
- `409`: orçamento já está em AGUARDANDO ou etapa posterior (`{ "erro": "Orçamento em AGUARDANDO não pode ser editado. Registre um novo orçamento." }`).

---

### PATCH `/orcamentos/:id/status`

**O que faz:** avança o status comercial e de produção. O fluxo é:

- `AGUARDANDO` → `APROVADO` ou `CANCELADO`
- `APROVADO` → `EM_PRODUCAO` ou `CANCELADO`
- `EM_PRODUCAO` → `FINALIZADO` ou `CANCELADO`
- `FINALIZADO` e `CANCELADO` são etapas finais.

Não é possível voltar uma etapa nem pular etapas. Rascunhos não mudam de status por esta rota: são finalizados pelo `PUT`.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `status` | string | sim | `APROVADO`, `EM_PRODUCAO`, `FINALIZADO` ou `CANCELADO` (a etapa de destino) |

```json
{ "status": "APROVADO" }
```

**Retorna (200):** o orçamento completo, com o novo status.

**Erros:**
- `400`: `status` inválido (inclusive valores antigos como `ENVIADO`) ou id inválido.
- `404`: orçamento não encontrado.
- `409`: transição não permitida (por exemplo, `EM_PRODUCAO` para `AGUARDANDO`) ou orçamento é rascunho.

---

### GET `/orcamentos/:id/proposta-cliente`

**O que faz:** monta a proposta comercial que será usada para gerar o PDF enviado ao cliente. **Não inclui nenhum custo interno**: pessoal, equipamentos, despesas fixas, margem, desconto e custo de material ficam de fora. Rascunhos não têm proposta.

**Recebe:** `id` na URL.

**Retorna (200):**
```json
{
  "empresa": {
    "nome": "Deusimar Ferreira de Carvalho Ltda. (Dsilk)",
    "cnpj": "04.644.984/0001-02",
    "telefone": "(88) 9.9956-2910",
    "email": "deusimardsilk@gmail.com",
    "endereco": "Avn. Dr. Edilberto Frota, nº. 1731 - Fátima II - Crateús/CE"
  },
  "cliente": {
    "nome": "Maria Souza",
    "telefone": "88999990000",
    "email": null
  },
  "numero": "1/1",
  "emissao": "2026-12-06",
  "validadeAte": "2026-12-31",
  "itens": [
    {
      "codigo": "I01",
      "descricao": "Banner sinalização",
      "largura": 2.5,
      "altura": 1.2,
      "quantidade": 2.0,
      "valorUnitario": 395.24,
      "valorTotal": 790.48
    },
    {
      "codigo": null,
      "descricao": "Cartão de visita",
      "largura": null,
      "altura": null,
      "quantidade": 1.0,
      "valorUnitario": 101.37,
      "valorTotal": 101.37
    }
  ],
  "total": 891.85,
  "condicaoPagamento": "50% adiantamento, saldo na entrega",
  "prazoEntrega": "5 dias úteis",
  "observacoes": "Valores sujeitos à confirmação"
}
```

`cliente` vem `null` quando o orçamento não tem cliente associado. Os dados da empresa podem ser alterados pela configuração do servidor (`empresa.*` em `application.properties`).

**Erros:**
- `400`: id inválido.
- `404`: orçamento não existe.
- `409`: orçamento é rascunho (`{ "erro": "Rascunhos não possuem proposta. Finalize o orçamento antes." }`).

---

## 6. Planejamento semanal 🔒

### GET `/planejamento`

**O que faz:** devolve a agenda de uma semana (segunda a domingo), com as atividades agrupadas por dia. Dias sem atividade voltam com lista vazia.

**Recebe (query string):**

| Parâmetro | Tipo | Obrigatório | Observação |
|-----------|------|:-----------:|------------|
| `inicio` | string | não | qualquer data `AAAA-MM-DD`; a semana que contém essa data é retornada. Sem o parâmetro, usa a semana atual |

Exemplo: `GET /planejamento?inicio=2026-09-21`

**Retorna (200):** sempre 7 objetos, um por dia.
```json
[
  {
    "dia": "2026-09-21",
    "atividades": [
      {
        "id": 1,
        "titulo": "Entregar banner da Maria",
        "descricao": "Retirada às 14h",
        "data": "2026-09-21T00:00:00.000Z"
      }
    ]
  },
  { "dia": "2026-09-22", "atividades": [] }
]
```

**Erros:** `400` se `inicio` estiver em formato inválido.

---

### POST `/atividades`

**O que faz:** registra um serviço ou atividade em um dia específico do planejamento semanal.

**Recebe (corpo):**

| Campo | Tipo | Obrigatório | Observação |
|-------|------|:-----------:|------------|
| `titulo` | string | sim | |
| `descricao` | string | não | |
| `data` | string | sim | `AAAA-MM-DD` |

```json
{ "titulo": "Entregar banner da Maria", "descricao": "Retirada às 14h", "data": "2026-09-21" }
```

**Retorna (201):**
```json
{
  "id": 1,
  "titulo": "Entregar banner da Maria",
  "descricao": "Retirada às 14h",
  "data": "2026-09-21T00:00:00.000Z"
}
```

**Erros:** `400` (título ausente, data ausente ou inválida).

---

### PUT `/atividades/:id`

**O que faz:** altera uma atividade já registrada, inclusive movendo-a para outro dia. É uma substituição completa, então `titulo` e `data` são obrigatórios e `descricao` some se não for enviada.

**Recebe:** `id` na URL e o mesmo corpo do `POST /atividades`.

**Retorna (200):** `{ "id", "titulo", "descricao", "data" }` atualizado.

**Erros:** `400` (dados inválidos); `404` (atividade não existe).

---

### DELETE `/atividades/:id`

**O que faz:** exclui uma atividade agendada no planejamento semanal.

**Recebe:** `id` na URL.

**Retorna (204):** sem corpo.

**Erros:** `400` (`id` inválido); `404` (atividade não encontrada).

---

## 7. Gestão de Equipe (Admin), Equipamentos e Despesas Fixas 🔒

### GET `/funcionarios/todos` 🔒 (Admin)

**O que faz:** lista todos os funcionários (ativos e inativos) incluindo `custoHora`. Restrito ao perfil `ADMINISTRADOR`.

**Retorna (200):**
```json
[
  { "id": 1, "nome": "Ana Beatriz Souza", "perfil": "ADMINISTRADOR", "ativo": true, "custoHora": 20.0 }
]
```

**Erros:** `401` (sem token); `403` (usuário com perfil `FUNCIONARIO`).

---

### PUT `/funcionarios/:id` 🔒 (Admin)

**O que faz:** atualiza `nome`, `perfil`, `ativo`, `custoHora` e opcionalmente `senha` de um colaborador. Restrito ao perfil `ADMINISTRADOR`.

**Recebe (corpo):** `{ "nome", "perfil", "ativo", "custoHora", "senha" (opcional) }`

**Retorna (200):** objeto `Funcionario` atualizado (sem senha).

**Erros:** `400`, `401`, `403`, `404`.

---

### GET `/equipamentos`, POST `/equipamentos`, PUT `/equipamentos/:id` 🔒

**O que faz:** gerencia equipamentos de produção e suas taxas em `R$/h` (ex.: `COMPUTADORES`, `PLOTERS`, `ROUTER`, `GRAV. LASER`, `SERRALHERIA`, `SAVEIRO`).

**Corpo (`POST`/`PUT`):**
```json
{ "nome": "PLOTTER UV", "custoHora": 135.0, "ativo": true }
```

**Retorna:** `200` / `201` com `{ "id", "nome", "custoHora", "ativo" }`. **Erros:** `400`, `404`, `409` (nome duplicado).

---

### GET `/despesas-fixas`, POST `/despesas-fixas`, PUT `/despesas-fixas/:id` 🔒

**O que faz:** gerencia despesas fixas rateadas por hora (ex.: `ENERGIA`, `AGUA`, `TELEFONE`, `ALUGUEL`, `CONTADOR`, `IMPOSTOS`).

**Corpo (`POST`/`PUT`):**
```json
{ "nome": "INTERNET FIBRA", "custoHora": 3.5, "ativo": true }
```

**Retorna:** `200` / `201` com `{ "id", "nome", "custoHora", "ativo" }`. **Erros:** `400`, `404`, `409` (nome duplicado).

---

### PUT `/clientes/:id` e PUT `/servicos/:id` 🔒

- **`PUT /clientes/:id`**: atualiza `{ "nome", "telefone", "email", "observacoes" }` (retorna `409` em caso de e-mail duplicado).
- **`PUT /servicos/:id`**: atualiza `{ "nome", "tipoCalculo", "materialId" }` (`materialId` obrigatório se `METRAGEM`).

---

## 8. Fluxo típico de uso

1. `POST /funcionarios` para cadastrar o primeiro funcionário.
2. `GET /funcionarios` e `POST /login` para entrar e obter o token.
3. `POST /materiais` para cadastrar os materiais.
4. `POST /servicos` para cadastrar o serviço. Se for `COMPOSICAO`, configure com `PUT /servicos/:id/composicao`.
5. `POST /clientes` (opcional).
6. `POST /orcamentos/calcular` para conferir o custo e o resumo em 4 blocos, e `POST /orcamentos` para registrar. Para orçamento sem cliente e que não deve ser guardado, use o cálculo sem gravar.
7. `GET /orcamentos/:id/proposta-cliente` para gerar a proposta do cliente, sem custos.
8. `PATCH /orcamentos/:id/status` para avançar o orçamento: `APROVADO`, `EM_PRODUCAO`, `FINALIZADO`, ou `CANCELADO`.
9. `GET /clientes/:id/orcamentos` para consultar o histórico do cliente.
10. `POST /atividades` e `GET /planejamento` para organizar a semana.

---

## 9. Pendências conhecidas

- **Visão interna por perfil:** `GET /orcamentos` e `GET /orcamentos/:id` retornam custos e margem para qualquer perfil autenticado. A restrição ao perfil `ADMINISTRADOR` ainda não foi implementada.
- **Orçamento sem cliente que não é guardado:** a regra de orçamento provisório (só gerar a proposta, sem gravar) ainda não tem rota própria. Por enquanto, o orçamento sem cliente é gravado normalmente.
- **Cadastros de equipamento e despesa fixa ainda não usados no orçamento:** os cadastros existem (seção 7), mas o orçamento recebe `horas` e `valorHora` digitados. A ligação para usar o `custoHora` dos cadastros ainda não foi feita.
- **Geração do PDF:** a rota `GET /orcamentos/:id/proposta-cliente` entrega os dados. A geração do arquivo PDF ainda não foi implementada.
- **Reprodução das planilhas pela API:** os valores de referência (R$ 3.816,00 e R$ 7.500,00) estão provados nos testes unitários da classe de cálculo. A reprodução pela API depende do cadastro dos materiais das planilhas.