# PlayLink

Plataforma web LFG (Looking For Group) para encontrar parceiros de jogos multiplayer, organizar equipes e participar de comunidades. As recomendações consideram jogos em comum, horários e estilos de jogo informados no perfil.

## Tecnologias

HTML, CSS, JavaScript, Node.js (20 ou superior), Express, Zod e PostgreSQL. Os testes locais utilizam PGlite e Playwright.

## Estrutura

| Caminho | Finalidade |
| --- | --- |
| `public/` | Interface web |
| `src/` | API, acesso ao banco e instalação |
| `api/` | Entrada da API na Vercel |
| `sql/` | Modelagem, dados de exemplo, consultas, migração e testes |
| `test/` | Testes da API e do navegador |
| `diagrama-aprovado.jpg` | Diagrama inicial do banco |
| `server.js` | Servidor local |

## Execução local

Na raiz do repositório:

```sh
npm ci
npm start
```

Acesse http://localhost:3100. Sem `DATABASE_URL`, o servidor utiliza um banco temporário com dados de demonstração. Os dados são descartados ao reiniciar.

## Banco de dados

O schema `playlink` possui 16 tabelas, cinco triggers e duas views. A modelagem inicial abrange usuários, países, idiomas, categorias, jogos, grupos, membros e avaliações. As extensões armazenam perfis, jogos por usuário, seguidores, mensagens, tópicos, respostas, curtidas e referências de contas do Resenha.

- `01_schema.sql`: criação inicial das tabelas, índices, restrições, funções e views.
- `02_dados_exemplo.sql`: dados fictícios para demonstração, incluindo contas que não permitem login.
- `03_consultas.sql`: sete consultas de demonstração.
- `04_migracao_integridade.sql`: atualização do schema existente, sem recriá-lo.

O banco impede cadastros ambíguos, restringe entradas em grupos lotados e calcula a reputação pela média das avaliações recebidas. A avaliação exige que os dois jogadores sejam membros do grupo no momento da operação.

## Configuração e publicação

Configure `DATABASE_URL` e `SESSION_SECRET` no ambiente. O segredo de sessão deve ter pelo menos 32 caracteres em produção. `DATABASE_CA_CERT` aceita o certificado CA em PEM quando necessário para validar a conexão TLS. O modelo `.env.example` lista as variáveis; o Node não carrega automaticamente esse arquivo. Não publique credenciais.

Para um banco novo e vazio, execute `npm run db:setup` com `DATABASE_URL` definida. A instalação inclui dados de demonstração. Para um banco existente, faça backup, confira duplicidades e teste a migração `sql/04_migracao_integridade.sql` em uma cópia antes de aplicá-la. Não execute o script de instalação novamente.

Na Vercel, configure a raiz do repositório como diretório do projeto e defina as variáveis de ambiente. Utilize uma conexão PostgreSQL do projeto PlayLink, independente do Resenha.

## Testes

```sh
npx playwright install chromium
npm run test:all
```

| Comando | Escopo |
| --- | --- |
| `npm run test:sql` | Consultas e regras SQL |
| `npm test` | API |
| `npm run test:integridade` | Instalação, migração e integridade |
| `npm run test:site` | Fluxo de navegação com Playwright |

Os testes usam bancos temporários. Não substituem a validação do ambiente de produção ou testes de concorrência.

## Integração com o Resenha

O usuário pode informar seu nome de usuário no Resenha. O perfil oferece um link externo para a plataforma, com o parâmetro `add`. A titularidade da conta não é verificada pelo PlayLink, e não existe autenticação unificada. O comportamento do parâmetro depende do Resenha e precisa ser confirmado no ambiente publicado.

## Segurança e limitações

Senhas são armazenadas com scrypt e salt. As sessões utilizam cookies assinados, HttpOnly e SameSite. As consultas recebem parâmetros e os dados de entrada são validados. O limite de requisições é mantido em memória por instância, não sendo um controle distribuído. A plataforma é um projeto acadêmico e não possui auditoria completa de segurança.
