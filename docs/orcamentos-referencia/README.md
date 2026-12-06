# Orçamentos e Planilhas de Referência — Dsilk

Esta pasta reúne a documentação estruturada dos documentos reais de orçamentação e composição de custos fornecidos pela gráfica **Dsilk (Deusimar Ferreira de Carvalho Ltda.)** como referência de domínio para o sistema.

## Documentos Incluídos

| Arquivo | Tipo | Cliente / Projeto | Original | Resumo |
| :--- | :--- | :--- | :--- | :--- |
| [orcamento-2911-1-bobs-crateus.md](./orcamento-2911-1-bobs-crateus.md) | Orçamento ao cliente (PDF) | BOB'S — Crateús | [PDF](./originais/Or%C3%A7amento_BOBs_sinaliza%C3%A7%C3%A3o%20interna.pdf) | Sinalização interna (9 itens), total de **R\$ 5.242,35**, gerado no OrçaVisual V5. |
| [planilha-placa-top-film.md](./planilha-placa-top-film.md) | Planilha de custos | Placa Top Film | [XLSX](./originais/OR%C3%87AMENTO%20placa%20top%20film.xlsx) | Composição de material, pessoal, equipamentos, despesas fixas e margem. |
| [planilha-fachada-casa-do-acai.md](./planilha-fachada-casa-do-acai.md) | Planilha de custos | Fachada Casa do Açaí | [XLSX](./originais/OR%C3%87AMENTO%20CASA%20DO%20A%C3%87A%C3%8D.xlsx) | Dois módulos: *Placa Caixa de ACM* e *Revestimento da Frente*. |
| [planilha-letreiro-pvc-acarau-home-center.md](./planilha-letreiro-pvc-acarau-home-center.md) | Planilha de custos | Letreiro PVC — Acaraú Home Center | [XLSX 1](./originais/OR%C3%87AMENTO%20ACARA%C3%9A%20HOME%20CENTER.xlsx) / [XLSX 2](./originais/OR%C3%87AMENTO%20ESSENSE%20ODONTOLOGIA.xlsx) | Simulações de composição em chapa PVC 20mm (cenários de 5 e 4 chapas). |
| [planilha-fachada-sudoeste-morangos.md](./planilha-fachada-sudoeste-morangos.md) | Planilha de custos | Fachada Sudoeste Morangos | [XLSX](./originais/OR%C3%87AMENTO%20SUDOESTE%20MORANGOS.xlsx) | Composição completa de fachada em ACM, PVC, acrílico, LED e serralheria. |

## Estrutura Padrão das Planilhas de Composição

As planilhas internas calculam o **Valor Final** a partir de quatro blocos somados:

$$\text{Valor Final} = \text{Total Material} + \text{Total Pessoal} + \text{Total Equipamentos/Despesas Fixas} + \text{Margem}$$

- **Material:** `Quantidade × Valor Unitário`
- **Pessoal:** `Tempo (h) × Valor Unitário (R$/h)` por colaborador
- **Equipamentos e Despesas Fixas:** `Tempo (h) × Valor Unitário (R$/h)` por recurso (computadores, plotters, router, gravadora laser, serralheria, Saveiro) e rateio de despesas fixas (energia, água, telefone, aluguel, contador, impostos)
- **Margem:** valor de margem líquida (`Margem Bruta - Desconto/Dedução`)
