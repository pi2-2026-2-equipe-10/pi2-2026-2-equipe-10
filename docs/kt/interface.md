# interface.md — Interface do Dsilk

Este documento explica como é a interface do sistema Dsilk: onde está o protótipo, como editá-lo, quais são os padrões visuais e quais componentes existem.

---

## 1. Onde está o protótipo e como editá-lo

**Protótipo no Figma:** https://www.figma.com/design/FF1HrAXFPJsD9gXraq0Kdi/Dsilk?node-id=0-1&t=tqLlM2GXkhZKxG8y-1

As telas também estão neste repositório:

- `prototipo/pdf/`: uma tela por arquivo, em PDF.
- `docs/img/`: as mesmas telas em imagem, usadas no manual.

### Como abrir

1. Clique no link do Figma acima. É preciso ter uma conta no Figma e permissão de acesso ao arquivo.
2. Se não tiver permissão, peça acesso a quem criou o arquivo.
3. Na barra lateral esquerda, em **Layers**, escolha o quadro (a tela) que quer ver.

### Como editar

1. Peça permissão de **edição** (quem só visualiza não consegue alterar).
2. Clique no quadro da tela e dê dois cliques no texto, no botão ou no campo que quer mudar.
3. Para mudar cor, fonte ou tamanho, selecione o elemento e use o painel da direita (**Design**).
4. Se o elemento for um componente (por exemplo, um botão), altere o componente original. Assim a mudança vale para todas as telas que o usam.
5. Mantenha os nomes dos quadros no padrão `número - nome da tela`, como em `04 - clientes`.

### Como exportar as telas

1. Selecione os quadros que mudaram.
2. No painel da direita, em **Export**, escolha **PDF** (ou PNG para as imagens do manual) e clique em **Export**.
3. Salve os PDFs em `prototipo/pdf/` e as imagens em `docs/img/`.

### Mapa das telas

| Quadro | Tela |
|--------|------|
| 01 - login | Entrada no sistema |
| 01.02 - senha incorreta | Login com mensagem de erro |
| 01.03 - esqueceu a senha | Pedido de recuperação de senha |
| 01.04 / 01.05 - código de verificação | Código de 5 dígitos enviado por e-mail |
| 01.06 - criar nova senha | Definir a nova senha |
| 01.07 - senha atualizada | Confirmação da troca de senha |
| visão geral | Painel inicial |
| visão geral - ver todos | Lista completa de pedidos |
| 02 - materiais | Lista de materiais e estoque |
| 03 - novo material | Cadastro de material |
| 04 - clientes | Lista de clientes |
| 05 - detalhes do cliente | Dados e histórico do cliente |
| 5.1 - detalhes do pedido | Itens, valores e andamento do pedido |
| 5.2 - pré-visualização de orçamento | Janela do orçamento em PDF |
| 06 - novo cliente | Cadastro de cliente |
| 07 - serviços | Lista de serviços |
| 08 - novo serviço / editar | Cadastro de serviço |
| 8 - orçamento | Montagem do orçamento |
| 9 - planejamento | Controle da produção |
| sucesso - orçamento gerado | Aviso "Orçamento gerado!" |
| mensagem - orçamento baixado | Aviso "Orçamento salvo com sucesso!" |

---

## 2. Padrões visuais

### Identidade

- Logotipo **Dsilk**, com a hélice nas cores ciano, magenta, amarelo e preto.
- Slogan: *"Gestão simples para ideias que ganham forma."*
- Textos curtos, diretos e sem termos técnicos.

### Cores

| Uso | Cor | Código |
|-----|-----|--------|
| Cor principal (botões de destaque, links, menu ativo) | Azul | `#0284C7` |
| Ciano da marca | Ciano | `#079BD3` |
| Magenta da marca | Magenta | `#EC008C` |
| Amarelo da marca | Amarelo | `#FFD400` |
| Textos e painel escuro | Azul-marinho | `#0F172A` |
| Superfície escura secundária | Azul-ardósia | `#1E293B` |
| Fundo das telas internas | Cinza muito claro | `#F8FAFC` |
| Fundo da área da marca no login | Cinza claro | `#F6F7F9` |
| Item selecionado do menu e etapa selecionada | Azul claro | `#F0F9FF` |
| Cartões e menu | Branco | `#FFFFFF` |
| Botão de entrar | Preto | `#000000` |

### Cores das etiquetas de situação do pedido

| Situação | Fundo | Texto |
|----------|-------|-------|
| Aguardando | `#FEF3C7` | `#D97706` (âmbar) |
| Arte aprovada | `#E0F2FE` | `#0284C7` (azul) |
| Produção | `#FCE7F3` | `#DB2777` (rosa) |
| Finalizado | `#DCFCE7` | `#16A34A` (verde) |

### Cores de erro

Caixa e campos com fundo `#FEF2F2`, borda vermelha clara `#FDA3A3` e texto vermelho `#FE484A`.

### Fonte

Fonte sem serifa e arredondada, de aparência igual à **DM Sans**, em todas as telas.

### Organização e formas

- Cartões brancos com cantos arredondados e borda leve.
- Campos de formulário com cantos arredondados.
- Em formulários e detalhes, o conteúdo fica à esquerda e o resumo à direita.
- Títulos de página grandes, com um subtítulo cinza logo abaixo.
- Acima do título, uma palavra em azul e maiúsculas indica a área (por exemplo, `ORÇAMENTOS`).

---

## 3. Estrutura da tela

```
┌────────────────────────────────────────────────────────────────┐
│ Logo Dsilk │ Busca │                         Usuário │ Sair    │
├────────────┼───────────────────────────────────────────────────┤
│ MENU       │ ÁREA                                              │
│ PRINCIPAL  │ Título da página                [Botão de ação]   │
│            │ Subtítulo                                         │
│ Materiais  │                                                   │
│ Clientes   │ Conteúdo: cartões, listas e formulários           │
│ Serviços   │                                                   │
│ Orçamentos │                                                   │
│ Planejamento                                                   │
└────────────┴───────────────────────────────────────────────────┘
```

- **Parte de cima:** logo, busca ("Buscar clientes, pedidos..."), nome do usuário com o perfil e o botão **Sair**.
- **Menu à esquerda:** Visão geral, Materiais, Clientes, Serviços, Orçamentos e Planejamento. O item atual fica com fundo azul claro e uma barra azul ao lado.
- **Login e recuperação de senha:** não têm menu. A marca fica à esquerda e o formulário à direita.

---

## 4. Componentes

| Componente | Onde aparece | Como é |
|-----------|--------------|--------|
| Botão principal | Gerar orçamento, Salvar material, Salvar cliente | Azul, com texto branco |
| Botão do login | Entrar no sistema, Validar código | Preto, na largura do formulário; cinza quando ainda não pode ser usado |
| Botão secundário | Cancelar, Aplicar | Fundo claro, texto escuro |
| Link | Esqueci a senha, Voltar, Ver todos | Texto azul em negrito |
| Campo de texto | Todos os formulários | Nome do campo em negrito acima; exemplo em cinza dentro do campo; vermelho quando há erro |
| Lista de opções | Categoria, filtro, validade da proposta | Campo com seta |
| Caixa de marcar | Áreas de impressão, Manter conectado | Opção com marca de check |
| Escolha entre duas opções | Tipo de cálculo do serviço | Dois botões lado a lado |
| Código de 5 dígitos | Recuperação de senha | Cinco caixas; a ativa tem borda azul |
| Cartão de cliente | Clientes | Iniciais em círculo, nome, telefone, número de pedidos e último pedido |
| Lista / tabela | Materiais, Serviços, Fila de pedidos | Títulos das colunas em maiúsculas cinza |
| Etiqueta de situação | Pedidos | Aguardando, Arte aprovada, Produção ou Finalizado |
| Quadro de número | Visão geral e Planejamento | Número grande com texto de apoio |
| Linha do tempo | Detalhes do pedido e Planejamento | Etapas com data e hora |
| Resumo do orçamento | Novo orçamento | Quadro escuro à direita com itens, desconto e total |
| Passos numerados | Novo orçamento | Círculos 1, 2 e 3 |
| Aviso rápido | Depois de baixar o orçamento | Barra curta com a mensagem de sucesso |
| Janela de confirmação | Depois de gerar o orçamento | Mensagem e botão **OK** |
| Mensagem de erro | Login | Caixa vermelha clara com o título em negrito e uma orientação |

---

## 5. Mensagens do sistema

Textos que aparecem para o usuário, já com a escrita revisada:

| Onde | Mensagem |
|------|----------|
| Login, dados errados | **E-mail ou senha incorretos.** Confira seus dados e tente novamente. |
| Login, título | Bem-vindo! |
| Recuperação de senha | Esqueceu sua senha? Informe o e-mail usado no sistema e enviaremos um link para você criar uma nova senha. |
| Recuperação de senha, prazo | Por segurança, o link expira em 30 minutos. |
| Código | Enviamos um código de 5 dígitos para o seu e-mail. Digite-o abaixo para continuar. |
| Código, reenvio | Não recebeu? Enviar novamente |
| Nova senha | Use pelo menos 8 caracteres e escolha uma senha diferente da anterior. |
| Senha trocada | Senha atualizada. Sua nova senha foi criada com sucesso. Agora você já pode acessar o sistema novamente. |
| Orçamento criado | Orçamento gerado! |
| Orçamento baixado | Orçamento salvo com sucesso! |

---

## 6. Fluxos principais

1. **Entrar:** Login → Visão geral. Se esquecer a senha: Esqueci a senha → Código por e-mail → Nova senha → Senha atualizada → Login.
2. **Cadastrar material:** Materiais → Novo material → Salvar material.
3. **Cadastrar cliente:** Clientes → Novo cliente → Salvar cliente.
4. **Cadastrar serviço:** Serviços → Novo serviço → Salvar e configurar composição.
5. **Criar orçamento:** Orçamentos → Novo orçamento → Gerar orçamento → Orçamento gerado!
6. **Baixar orçamento:** Clientes → cliente → pedido → Baixar Orçamento → Confirmar Download (PDF).
7. **Acompanhar a produção:** Planejamento → escolher o pedido → marcar a etapa concluída → Salvar alterações.
