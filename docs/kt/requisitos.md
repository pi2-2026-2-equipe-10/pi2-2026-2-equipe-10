# Transferência de Conhecimento — Requisitos do Sistema DSilk

## 1. Apresentação

Este documento reúne as principais informações relacionadas à área de Requisitos do sistema DSilk, com o objetivo de facilitar a compreensão, manutenção e continuidade do projeto por futuras equipes.

São apresentados o escopo do sistema, a situação dos requisitos funcionais, as regras de negócio, os perfis de acesso e o glossário, além de referências para a documentação complementar disponível no repositório.

## 2. Escopo Entregue

O DSilk é um sistema desenvolvido para auxiliar no gerenciamento das atividades de uma gráfica, contemplando o controle de materiais, clientes, serviços personalizados, orçamentos e planejamento da produção.

As principais funcionalidades do sistema são:

- **Materiais:** cadastro, consulta e edição de materiais.
- **Clientes:** cadastro e consulta de clientes.
- **Serviços:** cadastro de serviços personalizados e configuração de suas composições.
- **Orçamentos:** cálculo de custos por metragem ou composição, criação, registro, consulta e edição de orçamentos.
- **Planejamento:** visualização semanal, registro e edição de atividades.
- **Funcionários:** cadastro, gerenciamento e autenticação de usuários.

### 2.1 Situação dos Requisitos Funcionais

O sistema possui 13 requisitos funcionais, classificados conforme sua situação de implementação:

| Situação | Quantidade |
| :--- | :---: |
| Implementados | 10 |
| Parciais | 3 |
| Não implementados | 0 |
| **Total** | **13** |

Os requisitos que apresentam implementação parcial são:

- **RF-08 — Criar e Registrar Orçamento:** os rascunhos não preservam os itens e custos internos informados.
- **RF-09 — Consultar e Editar Orçamentos:** existem restrições de edição conforme o status do orçamento.
- **RF-12 — Cadastrar Funcionário:** existem limitações no fluxo de cadastro e na definição do status inicial do funcionário.

Para consultar as especificações, os critérios de aceitação e a situação individual dos requisitos, acesse:

- [Requisitos Funcionais](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/requisitos-funcionais.md)
- [Situação Final dos Requisitos Funcionais](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/situacao_final_RFs.md)
- [Matriz de Rastreabilidade Final](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/matriz-rastreabilidade-dsilk.md)
## 3. Regras de Negócio

As regras de negócio estabelecem condições e restrições que determinam o funcionamento das funcionalidades do sistema.

As regras documentadas para o DSilk abrangem:

| Identificador | Regra de Negócio |
| :--- | :--- |
| **RN-01** | Composição obrigatória para cálculo por composição. |
| **RN-02** | Quantidade obrigatória dos materiais da composição. |
| **RN-03** | Cálculo por metragem. |
| **RN-04** | Associação opcional de cliente ao orçamento. |
| **RN-05** | Autenticação de funcionário. |
| **RN-06** | Solicitação de recuperação de senha. |
| **RN-07** | Validação do código de recuperação. |
| **RN-08** | Redefinição de senha. |

O detalhamento das condições e dos exemplos de cada regra está disponível no [Documento de Regras de Negócio](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/regras-de-negocios.md).
## 4. Perfis de Acesso

O sistema possui dois perfis de acesso, definidos conforme as responsabilidades dos usuários.

### 4.1 Administrador

Responsável pela gestão do sistema, possui acesso às funcionalidades operacionais e ao gerenciamento dos funcionários.

Entre suas responsabilidades estão o gerenciamento de funcionários, materiais, clientes, serviços, orçamentos e planejamento.

### 4.2 Funcionário

Responsável pela execução das atividades operacionais da gráfica.

Possui acesso às funcionalidades operacionais do sistema, não sendo permitido o gerenciamento de funcionários.

### 4.3 Documentação das Permissões

As responsabilidades e permissões detalhadas de cada perfil estão disponíveis nos seguintes documentos:

- [Perfis de Acesso](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/perfis-de-acesso.md)
- [Matriz de Autorização](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/b237c2d22a4d862762350547e37d36f5f5749078/docs/matriz-de-autorizacao.md)

## 5. Glossário

Esta seção apresenta os principais termos utilizados no sistema DSilk.

| Termo | Definição |
| :--- | :--- |
| **Material** | Insumo utilizado na produção dos serviços gráficos. |
| **Serviço personalizado** | Serviço gráfico cadastrado conforme as necessidades de produção. |
| **Composição** | Conjunto de materiais, quantidades e informações de operação necessários para realizar um serviço. |
| **Metragem** | Modalidade de cálculo baseada nas dimensões do serviço, como largura e altura. |
| **Custo unitário** | Valor associado a uma unidade de medida de determinado material. |
| **Ficha técnica** | Registro dos materiais e informações utilizados na composição de um serviço. |
| **Orçamento** | Registro dos custos e valores associados a um serviço solicitado. |
| **Rascunho** | Orçamento salvo para posterior continuidade ou conclusão. |
| **Planejamento semanal** | Organização das atividades da gráfica ao longo dos dias da semana. |
| **Funcionário** | Usuário responsável pela execução das atividades operacionais do sistema. |
| **Administrador** | Usuário responsável pela gestão do sistema e dos funcionários. |
| **Requisito funcional** | Descrição de uma funcionalidade que o sistema deve oferecer. |
| **Regra de negócio** | Condição ou restrição que determina o comportamento de uma funcionalidade. |

## 6. Documentação Complementar

Os documentos abaixo contêm informações adicionais para consulta e continuidade do desenvolvimento do sistema.

| Documento | Finalidade |
| :--- | :--- |
| [Requisitos Funcionais](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/requisitos-funcionais.md) | Descrição das funcionalidades e critérios de aceitação. |
| [Requisitos Não Funcionais](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/requisitos-nao-funcionais.md) | Requisitos relacionados à qualidade e às restrições do sistema. |
| [Regras de Negócio](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/regras-de-negocios.md) | Detalhamento das regras que orientam o funcionamento do sistema. |
| [Perfis de Acesso](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/perfis-de-acesso.md) | Definição dos perfis e suas responsabilidades. |
| [Matriz de Autorização](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/matriz-de-autorizacao.md) | Permissões de acesso às telas e rotas da API. |
| [Casos de Uso](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/casos-de-uso.md) | Descrição das interações dos usuários com o sistema. |
| [Mapeamento de Rotas](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/b237c2d22a4d862762350547e37d36f5f5749078/docs/mapeamento-de-rotas.md) | Relação das rotas da API com os requisitos funcionais. |
| [Matriz de Rastreabilidade](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/matriz-rastreabilidade-dsilk.md) | Relação entre requisitos, casos de uso, telas, rotas, regras de negócio e testes. |
| [Situação Final dos RFs](https://github.com/pi2-2026-2-equipe-10/pi2-2026-2-equipe-10/blob/baf50884eba73b458f6807229446f08352fa3b6e/docs/situacao_final_RFs.md) | Registro da situação de implementação dos requisitos funcionais. |

## 7. Considerações Finais

Este documento reúne as informações essenciais da área de Requisitos do sistema DSilk, servindo como referência para futuras equipes responsáveis pela manutenção e evolução do projeto.

Os documentos complementares devem ser consultados sempre que houver necessidade de aprofundar informações sobre requisitos, regras de negócio, permissões ou funcionalidades.

A documentação deve ser mantida atualizada conforme novas alterações forem realizadas no sistema, garantindo sua consistência com a implementação.
