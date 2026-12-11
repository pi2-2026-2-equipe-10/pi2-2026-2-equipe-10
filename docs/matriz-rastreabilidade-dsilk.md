# Matriz de Rastreabilidade Final — Sistema DSilk

## 1. Objetivo

Relacionar os requisitos funcionais do Sistema DSilk aos casos de uso, telas, arquivos de implementação, rotas do backend, regras de negócio e testes identificados no projeto, registrando também a situação final de cada requisito.

A matriz contempla os 13 requisitos funcionais, incluindo os classificados como Essenciais e Importantes.

## 2. Convenções

- RF: Requisito funcional.
- UC: Caso de uso.
- TEL: Tela.
- RN: Regra de negócio.
- Issue: Atividade registrada no GitHub.
- N.I.: Não identificado.
- Implementado: Requisito atendido.
- Parcial: Requisito atendido parcialmente.
- Não implementado: Requisito sem implementação identificada.

## 3. Telas e arquivos do frontend

| ID | Tela ou funcionalidade | Arquivo principal |
| :--- | :--- | :--- |
| TEL-01 | Login / Autenticação | Login.tsx |
| TEL-02 | Listagem de Materiais | MaterialsList.tsx |
| TEL-03 | Cadastro de Material | MaterialsRegistration.tsx |
| TEL-04 | Listagem de Serviços | ServicesList.tsx |
| TEL-05 | Cadastro de Serviço | ServicesRegistration.tsx |
| TEL-06 | Configuração de Composição | ServicesRegistration.tsx |
| TEL-07 | Listagem de Clientes | ClientsList.tsx |
| TEL-08 | Cadastro de Cliente | ClientsList.tsx |
| TEL-09 | Perfil e Histórico do Cliente | ClientsList.tsx |
| TEL-10 | Criação e Cálculo de Orçamento | BudgetCalculator.tsx |
| TEL-11 | Consulta de Orçamentos | BudgetsList.tsx |
| TEL-12 | Planejamento Semanal | PlanningWeekly.tsx |
| TEL-13 | Gestão de Funcionários | EmployeesList.tsx e Register.tsx |

## 4. Matriz de rastreabilidade dos requisitos funcionais

| Requisito / Prioridade | Caso de uso | Tela / Frontend | Rotas do backend | Regras de negócio | Issue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| RF-01 — Cadastrar Materiais (Essencial) | UC-01 | TEL-02 e TEL-03 — MaterialsList.tsx, MaterialsRegistration.tsx | GET /materiais; POST /materiais | — | #28 |
| RF-02 — Consultar e Editar Material (Essencial) | N.I. | TEL-02 — MaterialsList.tsx | GET /materiais; GET /materiais/{id}; PUT /materiais/{id} | — | #29 |
| RF-03 — Cadastrar Clientes (Importante) | N.I. | TEL-07, TEL-08 e TEL-09 — ClientsList.tsx | GET /clientes; GET /clientes/{id}; POST /clientes; PUT /clientes/{id} | RN-04 | #30 |
| RF-04 — Cadastrar Serviço Personalizado (Essencial) | UC-02 | TEL-04 e TEL-05 — ServicesList.tsx, ServicesRegistration.tsx | GET /servicos; GET /servicos/{id}; POST /servicos; PUT /servicos/{id} | RN-03 | #31 |
| RF-05 — Configurar Composição do Serviço (Essencial) | UC-03 | TEL-06 — ServicesRegistration.tsx | GET /servicos/{id}; PUT /servicos/{id}/composicao | RN-01, RN-02 | #32 |
| RF-06 — Calcular Custo por Metragem (Essencial) | UC-04 | TEL-10 — BudgetCalculator.tsx | POST /orcamentos/calcular | RN-03 | #33 |
| RF-07 — Calcular Custo por Composição (Essencial) | UC-04 | TEL-10 — BudgetCalculator.tsx | POST /orcamentos/calcular | RN-01 | #34 |
| RF-08 — Criar e Registrar Orçamento (Essencial) | UC-04 | TEL-09 e TEL-10 — ClientsList.tsx, BudgetCalculator.tsx | POST /orcamentos | RN-04 | #35 |
| RF-09 — Consultar e Editar Orçamentos (Essencial) | N.I. | TEL-11 — BudgetsList.tsx | GET /orcamentos; GET /orcamentos/{id}; PUT /orcamentos/{id} | — | #36 |
| RF-10 — Visualizar Planejamento Semanal (Importante) | UC-05 | TEL-12 — PlanningWeekly.tsx | GET /planejamento | — | #37 |
| RF-11 — Registrar e Editar Atividade no Planejamento (Importante) | N.I. | TEL-12 — PlanningWeekly.tsx | POST /atividades; PUT /atividades/{id} | — | #38 |
| RF-12 — Cadastrar Funcionário (Essencial) | N.I. | TEL-13 — Register.tsx, EmployeesList.tsx | GET /funcionarios/todos; POST /funcionarios; PUT /funcionarios/{id} | RN-05 | #39 |
| RF-13 — Autenticar Funcionário (Essencial) | N.I. | TEL-01 — Login.tsx | GET /funcionarios; POST /login | RN-05 | #40 |

## 5. Rastreabilidade da implementação e dos testes

| Requisito | Arquivos relacionados | Testes relacionados |
| :--- | :--- | :--- |
| RF-01 | MaterialsRegistration.tsx, MaterialsList.tsx, MaterialController.java, materialService.ts | — |
| RF-02 | MaterialsList.tsx, MaterialController.java, materialService.ts | — |
| RF-03 | ClientsList.tsx, ClienteController.java, clienteService.ts | — |
| RF-04 | ServicesList.tsx, ServicesRegistration.tsx, ServicoController.java, servicoService.ts | — |
| RF-05 | ServicesRegistration.tsx, ServicoController.java, servicoService.ts | — |
| RF-06 | BudgetCalculator.tsx, OrcamentoController.java, CalculadoraOrcamento.java | CalculadoraOrcamentoTest.java |
| RF-07 | BudgetCalculator.tsx, OrcamentoController.java, ServicoController.java | CalculadoraOrcamentoTest.java |
| RF-08 | BudgetCalculator.tsx, OrcamentoController.java, orcamentoService.ts, Orcamento.java, ItemOrcamento.java | RateioVendaTest.java |
| RF-09 | BudgetsList.tsx, OrcamentoController.java, orcamentoService.ts | TransicaoStatusTest.java |
| RF-10 | PlanningWeekly.tsx, PlanejamentoController.java, planejamentoService.ts | — |
| RF-11 | PlanningWeekly.tsx, PlanejamentoController.java, planejamentoService.ts | — |
| RF-12 | Register.tsx, EmployeesList.tsx, FuncionarioController.java, FuncionarioRepository.java | — |
| RF-13 | Login.tsx, FuncionarioController.java, FuncionarioRepository.java, authService.ts, AuthInterceptor.java, JwtUtil.java | — |

## 6. Situação final dos requisitos funcionais

| Requisito | Prioridade | Situação | Justificativa |
| :--- | :--- | :--- | :--- |
| RF-01 — Cadastrar Materiais | Essencial | Implementado | Cadastro com validação e persistência. |
| RF-02 — Consultar e Editar Material | Essencial | Implementado | Listagem, consulta e edição disponíveis. |
| RF-03 — Cadastrar Clientes | Importante | Implementado | Cadastro, consulta e edição disponíveis. |
| RF-04 — Cadastrar Serviço Personalizado | Essencial | Implementado | Cadastro e definição do tipo de serviço. |
| RF-05 — Configurar Composição do Serviço | Essencial | Implementado | Associação de materiais, quantidades e dados de operação. |
| RF-06 — Calcular Custo por Metragem | Essencial | Implementado | Cálculo por metragem considerando largura, altura e custo do material. |
| RF-07 — Calcular Custo por Composição | Essencial | Implementado | Cálculo dos materiais e consideração do tempo de operação quando informado. |
| RF-08 — Criar e Registrar Orçamento | Essencial | Parcial | O registro está implementado, mas o salvamento como rascunho não persiste os itens e custos enviados. |
| RF-09 — Consultar e Editar Orçamentos | Essencial | Parcial | Consulta e edição disponíveis, mas existem restrições de edição conforme o status do orçamento. |
| RF-10 — Visualizar Planejamento Semanal | Importante | Implementado | Visualização das atividades organizadas por dia. |
| RF-11 — Registrar e Editar Atividade no Planejamento | Importante | Implementado | Registro e edição de atividades disponíveis. |
| RF-12 — Cadastrar Funcionário | Essencial | Parcial | Cadastro disponível, mas o funcionário é definido como ativo automaticamente e a escolha do status ocorre apenas na edição. O fluxo de cadastro também apresenta divergência em relação à opção prevista na tela inicial de acesso. |
| RF-13 — Autenticar Funcionário | Essencial | Implementado | Autenticação por credenciais e controle de acesso de funcionários ativos. |

### 6.1 Resumo da situação final

| Situação | Quantidade |
| :--- | :--- |
| Implementado | 10 |
| Parcial | 3 |
| Não implementado | 0 |
| Total | 13 |

## 7. Issues relacionadas

| Issue | Descrição |
| :--- | :--- |
| #28 | RF-01 — Cadastrar Materiais |
| #29 | RF-02 — Consultar e Editar Material |
| #30 | RF-03 — Cadastrar Clientes |
| #31 | RF-04 — Cadastrar Serviço Personalizado |
| #32 | RF-05 — Configurar Composição do Serviço |
| #33 | RF-06 — Calcular Custo por Metragem |
| #34 | RF-07 — Calcular Custo por Composição |
| #35 | RF-08 — Criar e Registrar Orçamento |
| #36 | RF-09 — Consultar e Editar Orçamentos |
| #37 | RF-10 — Visualizar Planejamento Semanal |
| #38 | RF-11 — Registrar e Editar Atividade |
| #39 | RF-12 — Cadastrar Funcionário |
| #40 | RF-13 — Autenticar Funcionário |
| #41 a #45 | Requisitos não funcionais |
| #46 | Documentação dos Casos de Uso |
| #48 | Critérios de aceitação em Gherkin |
| #49 | Regras de negócio |
| #50 | Perfis de acesso |
| #51 | Mapeamento das rotas da API |

## 8. Regras de negócio relacionadas

| Regra | Descrição | Requisitos relacionados |
| :--- | :--- | :--- |
| RN-01 | Composição obrigatória para cálculo por composição. | RF-05, RF-07 |
| RN-02 | Quantidade obrigatória dos materiais da composição. | RF-05 |
| RN-03 | Cálculo do custo por metragem. | RF-04, RF-06 |
| RN-04 | Associação opcional de cliente ao orçamento. | RF-03, RF-08 |
| RN-05 | Autenticação de funcionário. | RF-12, RF-13 |
| RN-06 | Solicitação de recuperação de senha. | RF-13 — associação a validar |
| RN-07 | Validação do código de recuperação. | RF-13 — associação a validar |
| RN-08 | Redefinição de senha. | RF-13 — associação a validar |

## 9. Observações

- RF-03, RF-10 e RF-11 possuem prioridade Importante.
- A ausência de um caso de uso específico não significa ausência de implementação.
- As telas representam a interface documentada; os arquivos complementam a identificação das funcionalidades implementadas.
- As classificações parciais estão justificadas na seção 6.
- As principais pendências identificadas concentram-se nos requisitos RF-08, RF-09 e RF-12.

## 10. Conclusão

A matriz relaciona os 13 requisitos funcionais aos casos de uso, telas, implementação, rotas, regras de negócio, issues e testes identificados.

A análise classificou 10 requisitos como implementados e 3 como parcialmente implementados, sem requisitos totalmente não implementados. O documento registra a situação final do sistema e suas principais limitações.
