# Reciclo — Documentação Técnica do Projeto Front-End

Este repositório contém a implementação da interface web e da camada de dados do projeto **Reciclo**. O documento a seguir detalha o cumprimento dos critérios de avaliação técnica (Organização, Acessibilidade, Responsividade e Dinâmica).

---

## 🌐 Hospedagem e Acesso

- **Aplicação no ar:** [https://clickthrough-storyboard-studio.lovable.app](https://clickthrough-storyboard-studio.lovable.app)
- **Status do protótipo:** 100% navegável, com banco de dados na nuvem e dados sintéticos da Região Metropolitana do Recife.

---

## 📂 1. Organização e Estrutura de Arquivos

```text
├── public/                 # Favicon e arquivos estáticos
├── src/
│   ├── assets/             # Logotipo do Reciclo e mídias
│   ├── lib/
│   │   ├── reciclo.ts      # Regras de negócio, algoritmo de matching e cálculos
│   │   └── reciclo-data.ts # Integração com o banco de dados e estado global
│   ├── routes/
│   │   ├── __root.tsx      # Layout raiz e metadados
│   │   └── index.tsx       # Telas do fluxo (Início, Demandas, Matches, Relatórios etc.)
│   ├── test/               # Testes automatizados das regras de negócio
│   ├── styles.css          # Estilos globais, tokens de cor e regras @media
│   ├── router.tsx          # Configuração de roteamento
│   └── start.ts            # Inicialização da aplicação
├── package.json            # Dependências e scripts
└── README.md               # Documentação técnica
```

- **Links clicáveis:** navegação completa entre todas as telas, perfis (Indústria, Cooperativa e Catador) e ações de negociação, sem seções mortas.

---

## ♿ 2. Acessibilidade

- **Tags semânticas:** uso de `<header>`, `<nav>`, `<main>`, `<section>`, `<article>` e `<aside>`, permitindo navegação hierárquica por leitores de tela.
- **Listas estruturadas:** elementos `<ul>` e `<li>` no menu, nos materiais do carrossel, nos avisos e nas etapas de rastreabilidade.
- **Modo Alto Contraste:**
  - Botão dedicado no topo, acessível por teclado e mouse.
  - Alterna a classe `.hc` no elemento `<html>`, deixando a interface com fundo preto e destaques em amarelo de alta visibilidade.

---

## 📱 3. Responsividade e Pontos de Quebra

| Ponto de quebra | Resolução | Comportamento |
| :--- | :--- | :--- |
| **Mobile** | `< 640px` | Coluna única, cartões em 100% da largura e menu acessado pelo botão "Menu". |
| **Intermediário** | `640px` a `767px` | Grade de cartões passa de 1 para 2 colunas. |
| **Desktop** | `≥ 768px` | Menu lateral fixo e tela de entrada dividida com a foto do Recife. |

---

## ⚡ 4. Dinâmica e Interatividade

- **Página ativa no menu:** o item da tela atual recebe destaque visual e o atributo `aria-current="page"`.
- **Carrossel dinâmico de materiais:**
  - Mostra a quantidade disponível por material (PET, PEAD, Alumínio etc.), calculada a partir dos lotes do banco.
  - Avança sozinho a cada 4 segundos, com botões de anterior, próximo, pausar e indicadores (bolinhas).
- **Contador (estilo carrinho):** o sino exibe um contador vermelho com o número de avisos não lidos.
- **Ativação e remoção de classes:**
  - Classe de alto contraste (`.hc`) ligada e desligada ao clique.
  - Barra do topo ganha sombra e fundo ao rolar a página (evento `scroll`).
  - Mudança visual dos cartões ao selecionar fornecedores para negociação.

---

## 🛠️ Como Executar Localmente

1. Clone o repositório:
   ```bash
   git clone <URL_DO_REPOSITORIO>
   cd <NOME_DO_REPOSITORIO>
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Acesse `http://localhost:8080` no navegador.
