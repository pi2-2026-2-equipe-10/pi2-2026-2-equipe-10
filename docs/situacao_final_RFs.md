# Situação Final dos Requisitos Funcionais — Sistema DSilk

## 1. Objetivo

Apresentar a situação final dos requisitos funcionais do sistema DSilk, considerando a comparação entre as funcionalidades especificadas e suas implementações no frontend e backend.

## 2. Situação dos Requisitos Funcionais

A classificação considera o atendimento às funcionalidades e aos critérios de aceitação definidos para cada requisito.

| Requisito Funcional | Situação | Justificativa |
| :--- | :--- | :--- |
| RF-01 — Cadastrar Materiais | Implementado | Cadastro de materiais com validações, integração com a API e persistência dos dados. |
| RF-02 — Consultar e Editar Material | Implementado | Listagem, consulta individual e edição de materiais implementadas. |
| RF-03 — Cadastrar Clientes | Implementado | Cadastro e listagem de clientes com validação dos dados e persistência. |
| RF-04 — Cadastrar Serviço Personalizado | Implementado | Cadastro de serviços por metragem ou composição, com validações. |
| RF-05 — Configurar Composição do Serviço | Implementado | Associação de materiais, definição de quantidades e configuração do tempo de operação. |
| RF-06 — Calcular Custo por Metragem | Implementado | Cálculo por metragem implementado, considerando largura, altura e custo do material. |
| RF-07 — Calcular Custo por Composição | Implementado | Cálculo baseado nos materiais, quantidades e custos de operação, quando aplicável. |
| RF-08 — Criar e Registrar Orçamento | Parcial | O registro de orçamentos funciona, mas os rascunhos não preservam os itens e custos internos informados. |
| RF-09 — Consultar e Editar Orçamentos | Parcial | A consulta e edição estão implementadas, mas o sistema restringe a edição de orçamentos conforme seu status. |
| RF-10 — Visualizar Planejamento Semanal | Implementado | Visualização das atividades organizadas em uma agenda semanal, com navegação entre semanas. |
| RF-11 — Registrar e Editar Atividade no Planejamento | Implementado | Cadastro e edição de atividades com validações e persistência. |
| RF-12 — Cadastrar Funcionário | Parcial | O cadastro está implementado, mas o fluxo de acesso e a definição do status do funcionário apresentam divergências em relação à especificação. |
| RF-13 — Autenticar Funcionário | Implementado | Autenticação por seleção do funcionário e senha, com validação das credenciais e controle de acesso por token. |

## 3. Resumo da Situação

| Situação | Quantidade |
| :--- | :--- |
| Implementados | 10 |
| Parciais | 3 |
| Não implementados | 0 |
| **Total** | **13** |

## 4. Pendências Identificadas

Foram identificadas pendências em três requisitos funcionais:

- **RF-08:** ajustar a persistência dos rascunhos para preservar os itens e custos internos informados.
- **RF-09:** revisar as restrições de edição dos orçamentos conforme seus status.
- **RF-12:** adequar o fluxo de cadastro e permitir a definição do status do funcionário durante o cadastro, conforme especificado.

## 5. Considerações Finais

A análise identificou que dez requisitos funcionais estão implementados e três apresentam atendimento parcial, com pendências relacionadas às funcionalidades especificadas.

Não foram identificados requisitos totalmente não implementados.

A situação apresentada registra o estado encontrado na análise do código e serve como referência para o acompanhamento das pendências e a continuidade do desenvolvimento do sistema DSilk.
