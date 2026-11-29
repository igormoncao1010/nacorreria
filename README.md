# NA CORRERIA — DELIVERY SIMULATOR

Jogo de entregas em navegador, em desenvolvimento. A versão atual permite explorar uma cidade 3D gerada por código, pedalar, saltar com a bicicleta, encontrar trânsito com colisões, sinais e radares, aceitar pedidos de lojas e serviços, coletar, entregar e salvar o progresso. O celular controla ofertas, rota da kitnet, comida, água, compras e seleção de veículos. No mundo público multiplayer, os aplicativos oferecem banco, ligações, mensagens por número, rede social e chat de proximidade. O escopo completo está em [docs/BRIEFING.md](docs/BRIEFING.md), com andamento em [PROGRESS.md](PROGRESS.md).

Requer Node.js 22.13 ou superior para executar localmente. No PowerShell do Windows, rode `npm.cmd install` e `npm.cmd run dev`, depois abra http://localhost:5173. O sufixo `.cmd` evita o bloqueio de `npm.ps1` pela política de execução do PowerShell. Em outros terminais, use `npm install` e `npm run dev`. Para acessar pelo celular na mesma rede, use o IP local do computador e a porta 5173, liberando essa porta no firewall quando necessário. O jogador da versão publicada acessa pelo navegador sem instalar Node.

Comandos: `npm run build`, `npm run start`, `npm test`, `npm run test:e2e`, `npm run benchmark`. O cliente gerado fica em dist. O modo offline exige uma primeira visita online para instalar o cache. Use a exportação no menu de configurações para guardar um backup.

Para testes online em um mundo compartilhado, use o projeto Supabase já configurado e a Vercel. As tabelas do jogo estão isoladas no esquema `correria`; o mundo `PUBLICO` usa a seed `aurora`. O código de produção da API está em `api/index.js` e a configuração de build em `vercel.json`. Na Vercel, configure `DATABASE_URL` com a string do **Transaction pooler** do Supabase (porta 6543), obtida em Supabase → Connect. A chave pública/anon não substitui essa string. Nunca inclua a senha do banco no Git ou no navegador. Depois conecte o repositório Git à Vercel e publique. O cliente usa a mesma origem `/api/*` e pode entrar pelo botão Multiplayer → Entrar no mundo público. O servidor local continua usando SQLite para desenvolvimento.

Esta integração ainda precisa de um teste em uma implantação real com `DATABASE_URL`, incluindo dois jogadores em redes diferentes. A API hospedada usa requisições HTTP para sincronização; o WebSocket local permanece apenas no servidor de desenvolvimento. O Dockerfile e docker-compose.yml continuam disponíveis para hospedagem com processo Node persistente. Consulte docs/rede.md para o estado do multiplayer.


