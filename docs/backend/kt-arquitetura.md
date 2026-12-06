# KT: Arquitetura do Backend

Este documento explica como o backend está organizado, onde fica cada regra de negócio, como rodar os testes e como adicionar uma rota nova. Ele reflete o código do Backend 2 (issue de orçamento completo).

## 1. Tecnologias

- Java 21 e Spring Boot 4.1.1 (`backend/pom.xml`)
- Spring JDBC com `JdbcClient` (sem JPA): as consultas SQL ficam nos controllers e repositórios
- PostgreSQL 16 em Docker (`docker-compose.yml`)
- JWT (jjwt 0.12.6) para autenticação
- BCrypt (`spring-security-crypto`) para senhas
- springdoc-openapi 2.8.5 para o Swagger (`/swagger-ui/index.html`)

## 2. Estrutura de pastas

```
backend/src/main/java/com/grafica/api/
├── ApiApplication.java          ponto de entrada
├── config/                      configuração do Spring
│   ├── WebConfig.java           CORS e registro do interceptor de autenticação
│   └── OpenApiConfig.java       informações do Swagger
├── controller/                  rotas HTTP e regras de negócio das rotas
│   ├── OrcamentoController.java orçamentos, itens, custos, status e proposta
│   └── ClienteController.java   clientes e histórico de orçamentos
├── model/                       records que representam as respostas da API
│   ├── Orcamento.java           cabeçalho do orçamento e campos comerciais
│   └── ItemOrcamento.java       linha de item do orçamento (preço de venda)
├── repository/                  acesso ao banco para funcionário e perfil
├── security/                    autenticação e autorização
│   ├── AuthInterceptor.java     valida o token e o perfil
│   └── JwtUtil.java             gera e valida o token JWT
├── exception/                   erros da API
│   ├── ApiException.java        exceção com status HTTP e mensagem
│   └── TratadorDeErros.java     transforma a exceção em { "erro": "..." }
└── util/                        regras puras, sem banco, com teste unitário
    ├── Validacao.java           conversão e validação de números e textos
    ├── CalculadoraOrcamento.java cálculo em 4 blocos (material, pessoal, equipamentos, margem)
    ├── RateioVenda.java         reparte o valor final entre os itens
    └── TransicaoStatus.java     status do orçamento, transições e bloqueio de edição
```

Além do código, a raiz do projeto tem:

- `init/`: scripts SQL do banco, executados em ordem pelo Docker, só quando o volume do banco está vazio. Para bancos que já existem, aplique os scripts novos manualmente (ver seção 10).
- `docs/`: documentação de requisitos, regras, perfis e orçamentos de referência.
- `backend/ROTAS.md`: contrato de todas as rotas.
- `backend/requests.http`: requisições para testar manualmente.

## 3. Fluxo de uma requisição

1. O Spring recebe a requisição e passa pelo `AuthInterceptor` (`security/`), se o caminho estiver na lista de `WebConfig`.
2. O interceptor valida o token JWT e, para rotas de funcionários, exige perfil `ADMINISTRADOR` para tudo que não for `GET`.
3. O controller recebe a requisição, valida os campos e chama o banco com `JdbcClient`.
4. Quando a operação envolve mais de uma tabela (orçamento, itens e custos), o método é marcado com `@Transactional`, e tudo é gravado ou nada é gravado.
5. Se algo estiver errado, o controller lança `ApiException`, e o `TratadorDeErros` devolve `{ "erro": "mensagem" }` com o status certo.

## 4. Onde fica cada regra de negócio

| Regra | Onde está | Como funciona |
|-------|-----------|---------------|
| Login e senha com hash (RN-05) | `FuncionarioController.login` | Compara a senha com BCrypt. Funcionário inativo não entra. |
| Só ADMINISTRADOR gerencia funcionários | `AuthInterceptor` | Para `/funcionarios` e métodos diferentes de GET, exige perfil ADMINISTRADOR. Senão, 403. |
| Cálculo por metragem (RN-03) | `OrcamentoController.custoDoServico` | `largura × altura × custo do material`. Exige dimensões maiores que zero. |
| Cálculo por composição (RN-01) | `OrcamentoController.custoDoServico` | Soma `quantidade × custo` de cada item, mais o tempo de operação. Exige composição cadastrada. |
| Cliente opcional no orçamento (RN-04) | `OrcamentoController.gravar` | `clienteId` pode ser nulo. Se informado, precisa existir. |
| Rascunho sem serviço | Banco (`init/01-schema.sql`) e `OrcamentoController.gravar` | Só rascunho pode ficar sem serviço. |
| Quantidade do item | `OrcamentoController.quantidadeItem` | Padrão 1. Se informada, precisa ser maior que zero. |
| Custo de pessoal e equipamentos | `OrcamentoController.lerCustos` | Cada custo é `horas × valorHora`. Horas precisam ser maiores que zero. |
| Margem líquida e desconto | `CalculadoraOrcamento.calcular` | `margemLiquida = margemBase − desconto`. Desconto não pode passar da margem. |
| Valor final (4 blocos) | `CalculadoraOrcamento.calcular` | `valorFinal = totalMaterial + totalPessoal + totalEquipamentos + margemLiquida`. |
| Valor de venda por item | `RateioVenda.precosTotais` | Reparte o valor final proporcional ao custo de cada item. A última linha recebe a diferença de centavos, então a soma sempre bate. |
| Número do orçamento | `OrcamentoController.gravar` | Gerado no formato `<id>/1` ao registrar. Rascunhos não recebem número. |
| Status inicial | `TransicaoStatus.statusInicial` | `RASCUNHO` se for rascunho; `AGUARDANDO` caso contrário. |
| Transições de status | `TransicaoStatus.validarTransicao` | Mapa de etapas permitidas. Transição inválida ou status desconhecido geram erro. |
| Bloqueio de edição | `TransicaoStatus.bloqueiaEdicao` e `OrcamentoController.atualizar` | A partir de `AGUARDANDO`, o orçamento não pode ser editado (409). |
| Rascunho não muda por PATCH | `OrcamentoController.trocarStatus` | Responde 409. Rascunhos são finalizados pelo `PUT`. |
| Proposta sem custos internos | `OrcamentoController.proposta` | Monta o payload só com dados do cliente, itens de venda e total. Rascunhos não têm proposta (409). |
| Histórico do cliente sem rascunhos e sem custo | `ClienteController.historicoOrcamentos` | Filtra `rascunho = FALSE` e não expõe custos. |

## 5. Status do orçamento

Os status estão em `util/TransicaoStatus.java`. Os nomes são os da issue de orçamento completo:

| Status | Significado | Pode editar? | Próximos status (PATCH) |
|--------|-------------|:------------:|-------------------------|
| `RASCUNHO` | Salvo sem cálculo | sim | nenhum (finaliza pelo `PUT`) |
| `AGUARDANDO` | Registrado ou finalizado; pode já ter sido enviado ao cliente | não | `APROVADO`, `CANCELADO` |
| `APROVADO` | Aprovado pelo cliente | não | `EM_PRODUCAO`, `CANCELADO` |
| `EM_PRODUCAO` | Em produção | não | `FINALIZADO`, `CANCELADO` |
| `FINALIZADO` | Entregue (etapa final) | não | nenhum |
| `CANCELADO` | Cancelado (etapa final) | não | nenhum |

Regras que ficam no código:

- `statusInicial(rascunho)` define o status ao gravar.
- `validarTransicao(atual, novo)` recusa valores fora da lista (400) e transições fora do mapa (409).
- `bloqueiaEdicao(status)` é usado pelo `PUT` antes de qualquer alteração.
- A regra de que `status = RASCUNHO` se e somente se `rascunho = TRUE` está no banco (`init/10-status-comercial.sql`) e no código.

Status antigos (`EM_ELABORACAO`, `ENVIADO`, `RECUSADO`) não existem mais. A migração `init/10` converteu os dados existentes.

## 6. Orçamento com itens, custos e campos comerciais

Um orçamento é gravado em quatro tabelas:

- **`orcamento`:** cabeçalho, com cliente, número, status, os quatro blocos (`custo_materiais`, `custo_pessoal`, `custo_equipamentos_fixas`, `margem_base`, `desconto`), `valor_final` e os campos comerciais (`validade_ate`, `condicao_pagamento`, `prazo_entrega`, `observacoes`).
- **`item_orcamento`:** uma linha por serviço vendido, com `codigo`, `descricao`, medidas, `quantidade`, `valor_unitario` e `valor_total` (ambos são **valores de venda**).
- **`custo_orcamento`:** os custos internos lançados (pessoal e equipamentos), com horas e valor por hora. Nunca aparecem na proposta.
- **`servico`** e **`cliente`:** tabelas existentes, referenciadas.

O fluxo de gravação, em `OrcamentoController.gravar`:

1. Lê os itens (`lerItens`), os custos de pessoal e equipamentos (`lerCustos`), a margem e o desconto.
2. Calcula o custo de cada item pelo serviço e pela quantidade.
3. Calcula o resumo em 4 blocos com `CalculadoraOrcamento`.
4. Reparte o `valorFinal` entre os itens com `RateioVenda`, que devolve o preço de venda de cada linha.
5. Grava o cabeçalho, os itens e os custos na mesma transação.

Formato simples (`{ servicoId, largura, altura }`): continua funcionando. Ele vira um orçamento com um único item.

A rota `POST /orcamentos/calcular` escolhe o formato pela presença dos campos: sem `itens`, `pessoal`, `equipamentos`, `margemBase` ou `desconto`, retorna `{ custo }`; com eles, retorna o resumo em 4 blocos. Não grava nada.

## 7. Proposta ao cliente

`GET /orcamentos/:id/proposta-cliente` monta o payload para o PDF. Ele inclui:

- dados da empresa (vindos de `empresa.*` em `application.properties`, com valores padrão);
- dados do cliente, quando houver;
- `numero`, `emissao`, `validadeAte`;
- itens com `codigo`, `descricao`, medidas, `quantidade`, `valorUnitario` e `valorTotal`;
- `total`, `condicaoPagamento`, `prazoEntrega` e `observacoes`.

Não inclui: `custoMateriais`, `custoPessoal`, `custoEquipamentosFixas`, `margemBase`, `desconto`, `margemLiquida` nem os custos lançados. Esse payload é construído por um record próprio (`PropostaCliente`), e não pelo modelo `Orcamento`, para que um campo interno não vaze por engano.

A geração do arquivo PDF ainda não foi feita. A rota entrega os dados para o gerador.

## 8. Como rodar os testes

Na pasta `backend`:

```powershell
.\mvnw.cmd -q test
echo "codigo de saida: $LASTEXITCODE"
```

Código de saída `0` significa que todos os testes passaram. Os testes ficam em `backend/src/test/java/com/grafica/api/`:

- `ApiApplicationTests.java`: sobe o contexto do Spring.
- `util/CalculadoraOrcamentoTest.java`: fórmula em 4 blocos, com os valores de referência das planilhas (Placa Top Film = R$ 3.816,00; Acaraú Cenário 3 = R$ 7.500,00), arredondamento e validações.
- `util/RateioVendaTest.java`: rateio proporcional, com diferença de centavos indo para o último item.
- `util/TransicaoStatusTest.java`: transições válidas e inválidas, status inicial e bloqueio de edição.

Os testes de regra pura (`util/`) não dependem do banco. Os testes manuais das rotas ficam em `backend/requests.http`. Rode as requisições na ordem, porque a 02 gera o token usado nas demais. Os blocos 35 a 49 criam os próprios orçamentos de teste, então podem ser repetidos.

## 9. Como adicionar uma rota, passo a passo

Exemplo: uma rota `GET /materiais/categoria/{nome}`.

1. **Escolha o controller certo.** Se a rota trata de materiais, use `MaterialController.java`. Se for uma área nova, crie um controller novo.

2. **Escreva o método.** Use a anotação do verbo (`@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`) e documente com `@Operation` e `@ApiResponses`, como as outras rotas:

   ```java
   @GetMapping("/categoria/{nome}")
   @Operation(summary = "Listar materiais por categoria", description = "Retorna os materiais de uma categoria.")
   @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
   public List<Material> listarPorCategoria(@PathVariable String nome) {
       // consulta com JdbcClient e retorna a lista
   }
   ```

3. **Valide e lance erros com `ApiException`.** Use o status HTTP certo: 400 para dado inválido, 404 para registro inexistente, 409 para conflito de regra.

   ```java
   throw new ApiException(400, "A categoria informada é inválida.");
   ```

4. **Se a rota criar um caminho novo** (por exemplo, `/relatorios`), adicione o caminho em `WebConfig.addInterceptors`. Sem isso, a rota fica sem autenticação.

5. **Coloque a regra de negócio em um lugar reutilizável** quando ela for complexa. Regras puras, como transições e cálculos, vão para `util/`, com teste unitário.

6. **Se a rota gravar em mais de uma tabela**, marque o método com `@Transactional`.

7. **Teste a rota.** Adicione um bloco em `backend/requests.http` com o número seguinte e o status esperado.

8. **Documente no `ROTAS.md`.** Adicione a linha na tabela de rotas e uma seção com "O que faz", "Recebe", "Retorna" e "Erros".

9. **Confira o Swagger.** Abra `http://localhost:3000/swagger-ui/index.html` e veja se a rota aparece.

10. **Rode os testes.** O código de saída precisa ser `0` antes de commitar.

## 10. Migrações e ordem de aplicação

Os scripts de `init/` rodam em ordem na criação de um banco novo. Para um banco que já existe, aplique os novos manualmente, na ordem:

| Script | O que faz | Situação |
|--------|-----------|----------|
| `01` a `07` | Schema, seed, perfis e usuários | aplicados na criação do banco |
| `08-status-orcamento.sql` | Adiciona a coluna `status` com os status antigos | aplicado; **substituído pelo 10** |
| `09-orcamento-itens-lucro.sql` | Cria `orcamento_item` e a coluna `lucro` | aplicado; **substituído pelo 11** |
| `10-status-comercial.sql` | Troca os status pelos da issue e converte os dados existentes | aplicar antes do 11 |
| `11-orcamento-completo.sql` | Campos comerciais e de custo, `item_orcamento`, `custo_orcamento`; remove `orcamento_item` se estiver vazia | aplicar por último |

Para aplicar em um banco existente:

```powershell
docker compose cp init\10-status-comercial.sql db:/tmp/10.sql
docker compose exec -T db psql -U grafica_user -d grafica -v ON_ERROR_STOP=1 -f /tmp/10.sql
docker compose cp init\11-orcamento-completo.sql db:/tmp/11.sql
docker compose exec -T db psql -U grafica_user -d grafica -v ON_ERROR_STOP=1 -f /tmp/11.sql
```

As mensagens `NOTICE ... does not exist, skipping` na migração 11 são normais: significam que a constraint antiga não existia.

## 11. Pendências conhecidas

- **Visão interna só para ADMINISTRADOR:** `GET /orcamentos` e `GET /orcamentos/:id` retornam custos e margem para qualquer perfil autenticado. A restrição ainda não foi implementada. A proposta ao cliente já é segura.
- **Orçamento provisório sem cliente:** o fluxo de gerar a proposta sem gravar o orçamento ainda não tem rota própria. Hoje, orçamento sem cliente é gravado normalmente.
- **Cadastros de equipamento, despesa fixa e custo por hora do funcionário:** não existem. Pessoal e equipamentos são informados por horas e valor por hora em cada orçamento.
- **Geração do PDF:** a proposta em JSON está pronta. O gerador do arquivo ainda não foi implementado.
- **Reprodução das planilhas pela API:** os valores de referência estão provados nos testes unitários da `CalculadoraOrcamento`. A reprodução pela API depende do cadastro dos materiais das planilhas.
- **Tabela `orcamento_item` da migração 09:** se ela existir no banco com dados, a migração 11 para com erro. Nesse caso, migre os dados antes de remover a tabela.