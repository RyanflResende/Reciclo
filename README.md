# Reciclo — Documentação Técnica do Projeto Front-End

Este repositório contém a implementação da interface web e da camada de dados do projeto **Reciclo**. O documento a seguir detalha o cumprimento dos critérios de avaliação técnica (Organização, Acessibilidade, Responsividade e Dinâmica).

---

## 🌐 Hospedagem e Acesso

- **Aplicação no ar:** [https://clickthrough-storyboard-studio.lovable.app](https://clickthrough-storyboard-studio.lovable.app)
- **Status do protótipo:** 100% navegável, com banco de dados na nuvem e dados sintéticos da Região Metropolitana do Recife.

---

## 📂 1. Organização e Estrutura de Arquivos

O projeto é separado por **responsabilidade**: cada pasta guarda um tipo de arquivo, e cada arquivo tem um papel único e declarado. Nenhum arquivo mistura layout, regra de negócio e acesso a dados.

### 1.1 Árvore de diretórios

```text
reciclo/
├── public/                     # Arquivos estáticos servidos sem processamento
│   ├── favicon.png             # Ícone da aba do navegador
│   └── robots.txt              # Regras para indexadores de busca
│
├── src/                        # Código-fonte da aplicação
│   ├── assets/                 # Imagens e mídias usadas dentro da interface
│   │   ├── reciclo-logo.png    # Logotipo do Reciclo
│   │   └── recife.jpg          # Foto de abertura da tela de entrada
│   │
│   ├── routes/                 # Telas (um arquivo = uma URL)
│   │   ├── __root.tsx          # Casca da aplicação: <html>, metadados e layout fixo
│   │   └── index.tsx           # Fluxo do Reciclo: Início, Demandas, Matches, Rota,
│   │                           #   Relatórios, Notificações e Configurações
│   │
│   ├── lib/                    # Lógica da aplicação, sem JSX
│   │   ├── reciclo.ts          # Regras de negócio puras: matching, score, rota, datas
│   │   ├── reciclo-data.ts     # Camada de dados: lê e grava no banco, guarda o estado
│   │   ├── utils.ts            # Funções auxiliares de formatação
│   │   ├── error-page.ts       # Página exibida quando o servidor falha
│   │   └── error-capture.ts    # Captura de erros em tempo de execução
│   │
│   ├── components/
│   │   └── ui/                 # Peças visuais reutilizáveis (botão, cartão, carrossel,
│   │                           #   diálogo, tabela, abas etc.)
│   │
│   ├── hooks/                  # Funções de estado reutilizáveis entre telas
│   │   └── use-mobile.tsx      # Detecta se a tela é de celular
│   │
│   ├── integrations/
│   │   └── supabase/           # Cliente do banco de dados na nuvem (gerado)
│   │       ├── client.ts       # Conexão usada pelo navegador
│   │       ├── client.server.ts# Conexão usada pelo servidor
│   │       └── types.ts        # Tipos de todas as tabelas do banco
│   │
│   ├── test/                   # Testes automatizados
│   │   ├── reciclo.test.ts     # Testa matching, score, rota e formatos de data
│   │   ├── app-routing.test.tsx# Testa a navegação entre as telas
│   │   └── setup.ts            # Preparação do ambiente de teste
│   │
│   ├── styles.css              # Estilos globais, tokens de cor e pontos de quebra
│   ├── router.tsx              # Configuração de navegação
│   ├── start.ts                # Inicialização da aplicação
│   └── routeTree.gen.ts        # Mapa de rotas gerado automaticamente
│
├── drizzle/                    # Definição e histórico do banco de dados
│   ├── schema.ts               # Estrutura das tabelas
│   └── migrations/             # Migrações (criação de tabelas e dados de exemplo)
│
├── supabase/
│   └── config.toml             # Configuração do serviço de banco na nuvem
│
├── package.json                # Dependências e scripts (dev, build, test)
├── bun.lock                    # Versões exatas de cada dependência instalada
├── tsconfig.json               # Configuração do TypeScript
├── vite.config.ts              # Configuração do compilador/empacotador
├── vitest.config.ts            # Configuração da ferramenta de testes
├── eslint.config.js            # Regras de qualidade de código
├── .prettierrc                 # Regras de formatação automática
├── .env                        # Variáveis de ambiente da nuvem (não versionado)
├── AGENTS.md                   # Convenções técnicas do projeto
└── README.md                   # Esta documentação
```

### 1.2 O que cada pasta entrega

| Pasta | Papel no projeto | O que nunca entra aqui |
| :--- | :--- | :--- |
| `public/` | Entregue ao navegador exatamente como está, sem compilação. | Lógica de aplicação. |
| `src/assets/` | Imagens e mídias importadas pela interface. | Textos de regra, dados. |
| `src/routes/` | As telas e as URLs do site. Cada arquivo é uma página. | Regras de cálculo, consultas ao banco. |
| `src/lib/` | O "cérebro": regras de negócio puras e a camada de dados. | JSX, marcação visual. |
| `src/components/ui/` | Componentes visuais genéricos, reutilizados por várias telas. | Regras específicas do Reciclo. |
| `src/hooks/` | Estado reutilizável compartilhado entre telas. | Consultas ao banco. |
| `src/integrations/supabase/` | Ponte com o banco de dados na nuvem (arquivos gerados). | Edições manuais — são regenerados. |
| `src/test/` | Testes que provam que as regras continuam corretas. | Código executado em produção. |
| `drizzle/` | Definição das tabelas e o histórico de mudanças do banco. | Regras de interface. |

### 1.3 Separação de responsabilidades

- **`src/lib/reciclo.ts`** — só regras de negócio: cálculo de compatibilidade (*score*), seleção de lotes, montagem de rota e formatação de datas. Não conhece o banco nem a interface.
- **`src/lib/reciclo-data.ts`** — só dados: busca as tabelas, monta o estado que a interface consome e expõe as operações (criar demanda, publicar lote, iniciar negociação, avançar rastreabilidade).
- **`src/routes/index.tsx`** — só apresentação e navegação: renderiza as telas e chama as operações da camada de dados.

### 1.4 Links clicáveis

- Toda a navegação é feita por links e botões reais: menu lateral, atalhos do início, cartões de match, etapas de rastreabilidade e ações de negociação.
- Nenhuma seção do protótipo é decorativa: todas as telas abrem, todos os botões executam uma ação e os dados gravados voltam do banco na próxima leitura.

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
