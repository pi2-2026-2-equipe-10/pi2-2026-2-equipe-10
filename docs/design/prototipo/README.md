# Documentação do protótipo — Dsilk
 
**Gestão simples para ideias que ganham forma.**
 
Este documento apresenta, tela por tela, o protótipo do sistema Dsilk: para que serve cada tela, o que ela mostra e para onde o usuário vai depois.
 
**Protótipo no Figma:** [abrir o arquivo](https://www.figma.com/design/FF1HrAXFPJsD9gXraq0Kdi/Dsilk?node-id=0-1&t=tqLlM2GXkhZKxG8y-1)
 
## Índice
 
1. [Login](#1-login)
2. [Login com erro](#2-login-com-erro)
3. [Esqueceu a senha](#3-esqueceu-a-senha)
4. [Código de verificação](#4-código-de-verificação)
5. [Código de verificação (digitando)](#5-código-de-verificação-digitando)
6. [Criar nova senha](#6-criar-nova-senha)
7. [Senha atualizada](#7-senha-atualizada)
8. [Visão geral](#8-visão-geral)
9. [Visão geral - ver todos](#9-visão-geral---ver-todos)
10. [Materiais](#10-materiais)
11. [Novo material](#11-novo-material)
12. [Clientes](#12-clientes)
13. [Novo cliente](#13-novo-cliente)
14. [Detalhes do cliente](#14-detalhes-do-cliente)
15. [Detalhes do pedido](#15-detalhes-do-pedido)
16. [Pré-visualização do orçamento](#16-pré-visualização-do-orçamento)
17. [Aviso de download](#17-aviso-de-download)
18. [Serviços](#18-serviços)
19. [Novo serviço ou editar](#19-novo-serviço-ou-editar)
20. [Novo orçamento](#20-novo-orçamento)
21. [Orçamento gerado](#21-orçamento-gerado)
22. [Planejamento](#22-planejamento)
 
---
 
## 1. Login
 
*Entrada no sistema*
 
![Login](docs/img/login.png)
 
**Para que serve:** Tela inicial da área administrativa. O usuário entra com e-mail e senha.
 
**O que aparece na tela:**
 
- Campos E-mail e Senha
- Opção Manter conectado
- Link Esqueci a senha
- Botão Entrar no sistema
 
**Para onde vai:** Entrar no sistema leva à Visão geral. Esqueci a senha leva à recuperação de senha.
 
---
 
## 2. Login com erro
 
*Aviso de e-mail ou senha incorretos*
 
![Login com erro](docs/img/login-erro.png)
 
**Para que serve:** Mostra o que acontece quando os dados de entrada não conferem.
 
**O que aparece na tela:**
 
- Caixa vermelha: E-mail ou senha incorretos. Confira seus dados e tente novamente.
- Campos de e-mail e senha com destaque vermelho
 
**Para onde vai:** O usuário corrige os dados e tenta de novo, ou usa Esqueci a senha.
 
---
 
## 3. Esqueceu a senha
 
*Pedido de recuperação de acesso*
 
![Esqueceu a senha](docs/img/esqueci-senha.png)
 
**Para que serve:** O usuário informa o e-mail para receber as instruções de recuperação.
 
**O que aparece na tela:**
 
- Campo E-mail
- Botão Enviar link de recuperação
- Aviso: por segurança, o link expira em 30 minutos
- Link Voltar para login
 
**Para onde vai:** Depois do envio, o usuário vai para a tela do código de verificação.
 
---
 
## 4. Código de verificação
 
*Código ainda não digitado*
 
![Código de verificação](docs/img/codigo-desativado.png)
 
**Para que serve:** O sistema pede o código de 5 dígitos enviado por e-mail.
 
**O que aparece na tela:**
 
- Cinco caixas para os dígitos
- Botão Validar código desativado (cinza) enquanto o código não é digitado
- Link Não recebeu? Enviar novamente
 
**Para onde vai:** Ao digitar o código, o botão fica ativo.
 
---
 
## 5. Código de verificação (digitando)
 
*Código com o botão ativo*
 
![Código de verificação (digitando)](docs/img/codigo.png)
 
**Para que serve:** Mesma tela, com a primeira caixa selecionada e o botão pronto para uso.
 
**O que aparece na tela:**
 
- Primeira caixa com borda azul
- Botão Validar código ativo (preto)
- Link Não recebeu? Enviar novamente
 
**Para onde vai:** Validar código leva à criação da nova senha.
 
---
 
## 6. Criar nova senha
 
*Definição da nova senha*
 
![Criar nova senha](docs/img/nova-senha.png)
 
**Para que serve:** O usuário escolhe uma nova senha de acesso.
 
**O que aparece na tela:**
 
- Campo Nova senha (mínimo de 8 caracteres)
- Campo Confirmar nova senha
- Botão Salvar nova senha
- Orientação: a senha deve ser diferente da anterior
 
**Para onde vai:** Salvar nova senha leva à confirmação.
 
---
 
## 7. Senha atualizada
 
*Confirmação da troca de senha*
 
![Senha atualizada](docs/img/senha-atualizada.png)
 
**Para que serve:** Avisa que a nova senha foi criada.
 
**O que aparece na tela:**
 
- Mensagem: Senha atualizada. Sua nova senha foi criada com sucesso.
- Botão Entrar com nova senha
 
**Para onde vai:** Volta para o login.
 
---
 
## 8. Visão geral
 
*Painel inicial*
 
![Visão geral](docs/img/visao-geral.png)
 
**Para que serve:** Resume a situação da gráfica em uma tela.
 
**O que aparece na tela:**
 
- Quatro quadros: Orçamentos em aberto, Em produção, Finalizados no mês e Faturamento estimado
- Lista Pedidos recentes, com a situação de cada um
- Gráfico Produção da semana, com as peças finalizadas por dia
- Link Ver todos
 
**Para onde vai:** Ver todos abre a lista completa de pedidos. O menu à esquerda leva às outras áreas.
 
---
 
## 9. Visão geral - ver todos
 
*Lista completa de pedidos*
 
![Visão geral - ver todos](docs/img/visao-geral-todos.png)
 
**Para que serve:** Mostra todos os pedidos recentes, com busca.
 
**O que aparece na tela:**
 
- Campo Buscar pedido...
- Lista com número do pedido, cliente, descrição e situação
- Link Voltar para visão geral
 
**Para onde vai:** Voltar para visão geral retorna ao painel.
 
---
 
## 10. Materiais
 
*Lista de materiais e estoque*
 
![Materiais](docs/img/materiais.png)
 
**Para que serve:** Controla os itens usados na produção.
 
**O que aparece na tela:**
 
- Campo Buscar material...
- Filtro de materiais (todos, estoque baixo, categorias)
- Tabela com material, categoria, estoque e valor unitário
- Botão Novo material
 
**Para onde vai:** Novo material abre o cadastro.
 
---
 
## 11. Novo material
 
*Cadastro de material*
 
![Novo material](docs/img/novo-material.png)
 
**Para que serve:** Formulário para incluir um item no estoque.
 
**O que aparece na tela:**
 
- Nome do material e Categoria
- Estoque inicial, Unidade e Valor unitário
- Campo Observações
- Botões Cancelar e Salvar material
 
**Para onde vai:** Salvar material volta para a lista de materiais.
 
---
 
## 12. Clientes
 
*Lista de clientes*
 
![Clientes](docs/img/clientes.png)
 
**Para que serve:** Reúne os contatos e o histórico de pedidos.
 
**O que aparece na tela:**
 
- Cartões com iniciais, nome, telefone e número de pedidos
- Data do último pedido em cada cartão
- Botão Novo cliente
 
**Para onde vai:** Clicar em um cartão abre os dados do cliente. Novo cliente abre o cadastro.
 
---
 
## 13. Novo cliente
 
*Cadastro de cliente*
 
![Novo cliente](docs/img/novo-cliente.png)
 
**Para que serve:** Formulário para incluir um cliente na base.
 
**O que aparece na tela:**
 
- Nome completo / empresa
- Telefone e E-mail
- CPF / CNPJ e Cidade
- Botões Cancelar e Salvar cliente
 
**Para onde vai:** Salvar cliente volta para a lista de clientes.
 
---
 
## 14. Detalhes do cliente
 
*Perfil e histórico do cliente*
 
![Detalhes do cliente](docs/img/detalhes-cliente.png)
 
**Para que serve:** Mostra os dados de contato e todos os pedidos de um cliente.
 
**O que aparece na tela:**
 
- Informações de contato (telefone, e-mail, CPF/CNPJ e cidade)
- Resumo: total em pedidos, pedidos realizados e último pedido
- Histórico de pedidos com a situação de cada um
- Botão Novo orçamento e link Voltar para clientes
 
**Para onde vai:** Clicar em um pedido abre os detalhes. Novo orçamento abre a montagem do orçamento.
 
---
 
## 15. Detalhes do pedido
 
*Itens, valores e andamento*
 
![Detalhes do pedido](docs/img/detalhes-pedido.png)
 
**Para que serve:** Reúne tudo sobre um pedido.
 
**O que aparece na tela:**
 
- Itens do pedido (produto, cores, tamanhos e estampa)
- Resumo financeiro: produtos, impressão, arte-final e total
- Andamento: etapas com data e hora
- Botões Gerenciar produção, Marcar como finalizado e Baixar Orçamento
 
**Para onde vai:** Baixar Orçamento abre a pré-visualização. Gerenciar produção leva ao Planejamento.
 
---
 
## 16. Pré-visualização do orçamento
 
*Conferência antes de baixar*
 
![Pré-visualização do orçamento](docs/img/preview-orcamento.png)
 
**Para que serve:** Janela que mostra como ficará o orçamento em PDF.
 
**O que aparece na tela:**
 
- Data e status do orçamento
- Descrição dos itens com os valores
- Resumo com produtos, impressão, arte-final e total
- Previsão de finalização
- Botões Cancelar e Confirmar Download (PDF)
 
**Para onde vai:** Confirmar Download (PDF) baixa o arquivo e mostra o aviso de sucesso.
 
---
 
## 17. Aviso de download
 
*Orçamento salvo*
 
![Aviso de download](docs/img/aviso-baixado.png)
 
**Para que serve:** Aviso rápido que aparece depois do download.
 
**O que aparece na tela:**
 
- Mensagem: Orçamento salvo com sucesso!
 
**Para onde vai:** O aviso some sozinho.
 
---
 
## 18. Serviços
 
*Lista de serviços*
 
![Serviços](docs/img/servicos.png)
 
**Para que serve:** Mostra os tipos de serviço que a gráfica oferece.
 
**O que aparece na tela:**
 
- Tabela com nome do serviço e tipo de cálculo (Metragem ou Composição)
- Ações Editar e Composição em cada linha
- Botão Novo serviço
 
**Para onde vai:** Novo serviço e Editar abrem o formulário do serviço.
 
---
 
## 19. Novo serviço ou editar
 
*Cadastro de serviço*
 
![Novo serviço ou editar](docs/img/novo-servico.png)
 
**Para que serve:** Define o nome do serviço e como ele é calculado nos orçamentos.
 
**O que aparece na tela:**
 
- Campo Nome do serviço
- Escolha do tipo de cálculo: Por metragem ou Por composição
- Botões Cancelar e Salvar e configurar composição
 
**Para onde vai:** Salvar e configurar composição leva à configuração dos itens do serviço.
 
---
 
## 20. Novo orçamento
 
*Montagem do orçamento*
 
![Novo orçamento](docs/img/novo-orcamento.png)
 
**Para que serve:** Monta a proposta de preço em três passos.
 
**O que aparece na tela:**
 
- Passo 1: cliente e validade da proposta
- Passo 2: material, quantidade, cor, tamanhos e áreas de impressão (Frente A4, Costas A4, Manga)
- Passo 3: observações
- Resumo da proposta, com desconto e total estimado
- Botões Salvar rascunho e Gerar orçamento
 
**Para onde vai:** Gerar orçamento mostra a confirmação.
 
---
 
## 21. Orçamento gerado
 
*Confirmação*
 
![Orçamento gerado](docs/img/orcamento-gerado.png)
 
**Para que serve:** Janela que avisa que o orçamento foi criado.
 
**O que aparece na tela:**
 
- Mensagem: Orçamento gerado!
- Botão OK
 
**Para onde vai:** OK fecha a janela.
 
---
 
## 22. Planejamento
 
*Controle de produção*
 
![Planejamento](docs/img/planejamento.png)
 
**Para que serve:** Acompanha e atualiza a produção dos pedidos de todos os clientes.
 
**O que aparece na tela:**
 
- Quadros: pedidos ativos, aguardando, em produção e finalizados hoje
- Fila de pedidos, com busca e filtro
- Etapas de produção do pedido selecionado
- Prazo, responsável e observação
- Botão Salvar alterações
 
**Para onde vai:** Salvar alterações grava a etapa, o prazo e as observações do pedido.
 
---
 
