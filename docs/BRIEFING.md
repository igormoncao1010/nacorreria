# NA CORRERIA — DELIVERY SIMULATOR

## 1. MISSÃO DO PROJETO

Atue como uma equipe sênior de desenvolvimento de jogos, composta por programadores, engenheiros de software, especialistas em geração procedural, computação gráfica, física veicular, inteligência artificial, multiplayer, economia, design de interfaces e otimização para dispositivos móveis.

Sua missão é desenvolver um simulador de entregas tridimensional completo, ambientado em uma cidade brasileira fictícia, com mundo aberto praticamente infinito, geração procedural, simulação de vida, economia dinâmica, direção de veículos e gerenciamento empresarial.

O jogo deverá funcionar diretamente no navegador de computadores e celulares, possuir modo offline e multiplayer privado entre amigos.

O jogador começa com poucos recursos, uma bicicleta usada e uma pequena moradia. Ele realiza entregas através de um aplicativo fictício inspirado no funcionamento de plataformas como iFood, evoluindo financeiramente até conseguir comprar veículos, imóveis, contratar funcionários e eventualmente construir sua própria empresa de logística e plataforma de entregas.

Não criar apenas uma demonstração técnica, uma cidade vazia ou um protótipo superficial.

Criar um jogo completo, modular, expansível, persistente e preparado para publicação.

Nome provisório: NA CORRERIA — DELIVERY SIMULATOR.

Idioma principal: português brasileiro.

Moeda: real brasileiro fictício dentro do jogo.

## 2. REGRAS OBRIGATÓRIAS

- Desenvolver todo o conteúdo audiovisual exclusivamente através de código.
- Não utilizar modelos 3D externos.
- Não utilizar imagens baixadas.
- Não utilizar texturas externas.
- Não utilizar arquivos de áudio externos.
- Não utilizar animações prontas.
- Não utilizar mapas importados.
- Não utilizar pacotes de assets.
- Não utilizar modelos GLB, GLTF, FBX ou OBJ externos.
- Não utilizar APIs de mapas reais.
- Não depender de serviços pagos obrigatórios.
- Não depender de APIs externas de inteligência artificial.
- Permitir bibliotecas de programação, renderização, física, rede e testes.
- Gerar geometrias, materiais, texturas, personagens, veículos, construções, ícones e efeitos sonoros proceduralmente.
- Não criar personagens visualmente representados apenas por cápsulas ou cilindros.
- Não criar veículos visualmente representados apenas por caixas.
- Não implementar botões decorativos sem funcionalidade.
- Não implementar sistemas falsos.
- Não deixar funcionalidades essenciais como TODO na entrega final.
- Não utilizar marcas, logotipos ou identidades comerciais reais sem autorização.
- Manter o projeto executável durante todas as etapas de desenvolvimento.
- Documentar qualquer limitação técnica encontrada.
- Não afirmar que testes foram executados quando não foram.

## 3. STACK TECNOLÓGICA

Utilizar preferencialmente:

- TypeScript.
- Three.js.
- WebGL 2.0.
- GLSL.
- Rapier.js.
- Node.js.
- WebSocket.
- Vite.
- HTML5.
- CSS3.
- Web Audio API.
- IndexedDB.
- Service Workers.
- Web Workers.
- Progressive Web App.
- SQLite para persistência inicial do servidor.
- Vitest.
- Playwright.

Preparar arquitetura para futura migração opcional para WebGPU.

O jogo deverá funcionar em navegadores modernos, incluindo Chrome, Edge, Firefox e Safari, respeitando as limitações de cada plataforma.

Não exigir que o jogador instale Node.js ou ferramentas de desenvolvimento para jogar a versão publicada.

## 4. ARQUITETURA DO PROJETO

Organizar o projeto em um monorepositório modular.

Estrutura sugerida:

```text
/na-correria
  /apps
    /client
      /src
        /core
        /renderer
        /world
        /chunks
        /terrain
        /roads
        /buildings
        /vegetation
        /characters
        /animations
        /vehicles
        /physics
        /traffic
        /pedestrians
        /navigation
        /restaurants
        /deliveries
        /economy
        /business
        /inventory
        /properties
        /phone
        /applications
        /weather
        /audio
        /particles
        /network
        /ui
        /controls
        /settings
        /storage
    /server
      /src
        /rooms
        /simulation
        /world
        /players
        /economy
        /persistence
        /validation
        /security
  /packages
    /shared
    /procedural
    /simulation
    /protocol
    /configuration
  /tests
  /docs
  README.md
  ROADMAP.md
  PROGRESS.md
  package.json
  Dockerfile
  docker-compose.yml
```

Separar completamente:

- Renderização.
- Simulação.
- Física.
- Geração procedural.
- Inteligência artificial.
- Economia.
- Persistência.
- Interface.
- Multiplayer.

Utilizar a mesma base de regras no modo offline e multiplayer.

Implementar arquitetura orientada a componentes e sistemas, evitando classes gigantescas e dependências circulares.

## 5. IDENTIDADE VISUAL

Criar estética low poly detalhada, moderna, agradável e consistente.

O jogo deverá possuir:

- Geometrias estilizadas com silhuetas reconhecíveis.
- Construções arquitetonicamente variadas.
- Personagens proporcionais.
- Veículos detalhados.
- Paleta de cores agradável.
- Sombras suaves.
- Iluminação dinâmica.
- Materiais estilizados.
- Vegetação procedural.
- Céu dinâmico.
- Ambientes urbanos brasileiros.
- Interfaces profissionais.
- Animações suaves.

Não utilizar estética voxel.

Não criar uma cidade composta exclusivamente por prédios retangulares genéricos.

Mesmo utilizando low poly, adicionar detalhes suficientes para que ruas, casas, restaurantes e veículos possuam personalidade própria.

## 6. MENU PRINCIPAL

Criar um menu principal com uma cena tridimensional dinâmica de uma cidade brasileira.

Mostrar o personagem ao lado de seu veículo atual, com trânsito e iluminação de fundo.

O menu deverá conter:

- Novo jogo.
- Continuar.
- Multiplayer.
- Criar mundo.
- Entrar em mundo.
- Selecionar personagem.
- Garagem.
- Configurações.
- Como jogar.
- Estatísticas.
- Créditos.
- Sair para tela inicial.

Implementar:

- Transições suaves.
- Animações do personagem.
- Música procedural.
- Sons de interface.
- Seleção de arquivos de salvamento.
- Exclusão de mundos com confirmação.
- Exibição da última sessão.
- Informações sobre o progresso.

Adaptar automaticamente o menu para computadores e celulares.

## 7. CRIAÇÃO DE PERSONAGEM

Criar um gerador procedural de personagens humanoides low poly detalhados.

Permitir personalização de:

- Corpo.
- Altura.
- Peso visual.
- Formato do rosto.
- Tom de pele.
- Cabelo.
- Cor do cabelo.
- Barba.
- Sobrancelhas.
- Camiseta.
- Calça.
- Bermuda.
- Jaqueta.
- Calçados.
- Boné.
- Capacete.
- Luvas.
- Mochila.
- Acessórios.

Criar diferentes modelos corporais sem alterar vantagens competitivas ou econômicas.

Gerar personagens através de malhas customizadas, superfícies paramétricas, extrusões, skinning e esqueleto hierárquico.

Criar um sistema de roupas modulares.

Evitar interseções visíveis entre roupas e corpo.

## 8. ANIMAÇÕES DOS PERSONAGENS

Implementar animações procedurais com interpolação e cinemática inversa.

Animações obrigatórias:

- Parado.
- Respiração.
- Caminhada.
- Corrida.
- Salto.
- Queda.
- Aterrissagem.
- Agachamento.
- Sentar.
- Dormir.
- Comer.
- Beber.
- Utilizar celular.
- Segurar encomenda.
- Carregar sacolas.
- Abrir portas.
- Fechar portas.
- Tocar campainha.
- Entregar encomenda.
- Receber encomenda.
- Montar bicicleta.
- Pedalar.
- Montar motocicleta.
- Conduzir motocicleta.
- Descer da motocicleta.
- Entrar em carro.
- Sair de carro.
- Conduzir carro.
- Abastecer.
- Interagir com estabelecimentos.

Implementar blending de animações.

Posicionar mãos e pés corretamente em guidões, pedais, volantes e superfícies.

## 9. SISTEMA DE CÂMERA

Implementar dois modos de câmera alternáveis.

### Primeira pessoa

- Visualização pelos olhos do personagem.
- Mãos visíveis.
- Celular visível quando utilizado.
- Volante ou guidão visível durante condução.
- Painel do veículo.
- Movimento natural da cabeça.
- Retrovisores quando habilitados.
- Campo de visão configurável.

### Terceira pessoa

- Câmera atrás do personagem.
- Rotação livre.
- Distância configurável.
- Suavização.
- Colisão da câmera com construções.
- Ajuste automático durante condução.
- Zoom.
- Enquadramento adaptável.

Permitir trocar de câmera instantaneamente.

Implementar câmera específica para carros, motocicletas, bicicletas e caminhões.

## 10. CONTROLES PARA COMPUTADOR

Implementar controles remapeáveis.

A pé:

- W, A, S, D: movimentação.
- Mouse: câmera.
- Shift: correr.
- Espaço: pular.
- Ctrl: agachar.
- E: interagir.
- F: entrar ou sair do veículo.
- M: mapa.
- Tab: celular.
- I: inventário.
- V: trocar câmera.
- Esc: pausa.

Durante condução:

- W: acelerar.
- S: frear ou marcha a ré.
- A e D: direção.
- Espaço: freio adicional.
- Q e E: indicadores de direção.
- H: buzina.
- L: faróis.
- F: sair do veículo.
- V: trocar câmera.
- C: olhar para trás.

Permitir configuração de câmbio manual e automático.

Adicionar suporte opcional a gamepads.

## 11. CONTROLES PARA CELULAR

Criar controles touch adaptáveis.

A pé:

- Joystick virtual esquerdo.
- Área de movimentação da câmera.
- Botão de corrida.
- Botão de salto.
- Botão de interação.
- Botão de celular.
- Botão de câmera.
- Botão de entrar no veículo.

Durante condução:

- Botões ou joystick de direção.
- Acelerador.
- Freio.
- Freio adicional.
- Buzina.
- Faróis.
- Indicadores de direção.
- Troca de câmera.
- Saída do veículo.

Permitir:

- Ajuste de tamanho.
- Ajuste de posição.
- Ajuste de opacidade.
- Sensibilidade.
- Direção por inclinação opcional.
- Layout para canhotos.
- Vibração quando suportada.

Priorizar orientação horizontal durante gameplay.

O celular virtual deverá possuir interface vertical dentro da tela horizontal.

Criar suporte a áreas seguras de tela, diferentes proporções e recortes de câmera dos dispositivos.

## 12. SISTEMA DE MUNDO PROCEDURAL

Desenvolver um mundo praticamente infinito baseado em chunks.

Utilizar geração determinística através de seed.

O mesmo mundo deverá sempre gerar as mesmas ruas, terrenos, construções e estabelecimentos quando utilizada a mesma seed e versão do gerador.

Configuração inicial sugerida:

- Chunk de 128 × 128 metros.
- Geração assíncrona.
- Carregamento progressivo.
- Descarregamento de regiões distantes.
- Distância de carregamento configurável.
- Diferentes níveis de detalhamento.
- Pré-carregamento na direção de deslocamento.
- Floating origin para reduzir problemas de precisão em grandes distâncias.

Não criar um mapa inteiro simultaneamente.

Gerar apenas as regiões necessárias.

Salvar somente alterações persistentes e informações que não possam ser reconstruídas pela seed.

Exemplos:

- Imóveis comprados.
- Veículos estacionados.
- Empresas criadas.
- Alterações em estabelecimentos.
- Objetos persistentes.
- Estado econômico regional.
- Pedidos ativos.

Implementar identificadores determinísticos para ruas, imóveis, restaurantes e pontos de interesse.

## 13. GERAÇÃO HIERÁRQUICA DA CIDADE

Não gerar ruas e construções de maneira completamente aleatória.

Criar um sistema hierárquico:

1. Regiões geográficas.
2. Cidades.
3. Distritos.
4. Bairros.
5. Avenidas.
6. Ruas.
7. Quadras.
8. Lotes.
9. Construções.
10. Pontos de interesse.

Gerar uma rede rodoviária regional conectando cidades e distritos.

Criar centros urbanos densos e áreas suburbanas menos densas.

Permitir que o jogador viaje entre cidades diferentes.

Garantir continuidade entre chunks.

As ruas deverão possuir conexões consistentes mesmo quando chunks forem gerados em ordens diferentes.

Utilizar planejamento macroregional determinístico para evitar ruas desconectadas, construções sobrepostas e bairros inacessíveis.

## 14. TIPOS DE REGIÕES

Criar regiões com identidades próprias:

- Centro comercial.
- Bairro residencial popular.
- Bairro residencial de classe média.
- Bairro de luxo.
- Condomínios fechados.
- Periferia.
- Região industrial.
- Região universitária.
- Zona rural.
- Região turística.
- Região hospitalar.
- Região de escritórios.
- Região logística.
- Pequenas cidades.
- Rodovias.
- Áreas de floresta.
- Parques.
- Regiões montanhosas.
- Áreas costeiras quando compatíveis com a geografia gerada.

Cada região deverá influenciar:

- Tipo de construção.
- Valor dos imóveis.
- Renda dos NPCs.
- Demanda de entregas.
- Valor das gorjetas.
- Trânsito.
- Distâncias.
- Tipos de estabelecimentos.
- Horários comerciais.
- Condições das vias.

## 15. GERAÇÃO DE TERRENOS

Criar terrenos procedurais utilizando funções de ruído e máscaras regionais.

Implementar:

- Planícies.
- Colinas.
- Montanhas.
- Vales.
- Rios.
- Lagos.
- Estradas de terra.
- Áreas verdes.
- Praias quando aplicável.
- Terrenos urbanos nivelados.
- Encostas.
- Pontes.

As ruas deverão respeitar limites de inclinação.

Evitar construções flutuando ou enterradas.

Criar materiais procedurais para:

- Grama.
- Terra.
- Areia.
- Asfalto.
- Concreto.
- Pedra.
- Lama.
- Água.

Implementar transições suaves entre materiais.

## 16. SISTEMA DE RUAS

Criar uma biblioteca procedural de vias.

Tipos:

- Rua residencial.
- Rua comercial.
- Avenida.
- Avenida com canteiro central.
- Rua de mão única.
- Rodovia.
- Estrada rural.
- Rua de paralelepípedo.
- Ciclovia.
- Calçada.
- Rotatória.
- Cruzamento.
- Ponte.
- Viaduto.
- Túnel.

Adicionar:

- Faixas de trânsito.
- Faixas de pedestres.
- Semáforos.
- Placas de trânsito.
- Lombadas.
- Meio-fio.
- Postes.
- Bueiros.
- Sinalização horizontal.
- Estacionamentos.
- Pontos de ônibus.
- Redutores de velocidade.

Toda sinalização deverá ser produzida por geometria, texto e desenho procedural.

Gerar nomes fictícios para ruas, avenidas e bairros.

## 17. CONSTRUÇÕES PROCEDURAIS

Criar uma biblioteca de arquitetura modular.

Tipos de construções:

- Casas populares.
- Casas de classe média.
- Casas de luxo.
- Kitnets.
- Prédios residenciais.
- Prédios comerciais.
- Condomínios.
- Restaurantes.
- Pizzarias.
- Hamburguerias.
- Padarias.
- Mercados.
- Farmácias.
- Hospitais.
- Escolas.
- Universidades.
- Bancos.
- Oficinas.
- Postos de combustível.
- Concessionárias.
- Delegacias.
- Galpões.
- Centros logísticos.
- Shopping centers.
- Lojas de conveniência.
- Floriculturas.
- Academias.
- Estacionamentos.

Cada construção deverá possuir:

- Fachada procedural.
- Portas.
- Janelas.
- Telhado.
- Materiais.
- Detalhes arquitetônicos.
- Placas.
- Endereço.
- Identificador persistente.
- Colisões.
- Área de interação.

Criar interiores procedurais para construções interativas.

Não gerar interiores completos de todas as construções simultaneamente.

Carregar interiores sob demanda.

## 18. MOBILIÁRIO URBANO

Gerar proceduralmente:

- Bancos.
- Lixeiras.
- Postes.
- Árvores.
- Arbustos.
- Jardins.
- Cercas.
- Muros.
- Portões.
- Caixas de correio.
- Toldos.
- Mesas externas.
- Cadeiras.
- Barracas.
- Bicicletários.
- Caçambas.
- Contêineres.
- Placas comerciais.
- Cabos elétricos.
- Hidrantes.
- Equipamentos de playground.
- Pontos de ônibus.

Utilizar instancing e variações de seed.

## 19. SISTEMA DE ENDEREÇOS

Cada construção deverá possuir endereço funcional.

Exemplo:

Rua das Palmeiras, 128 — Jardim Primavera.

Gerar:

- Nome da rua.
- Número.
- Bairro.
- Cidade.
- Complemento.
- Apartamento.
- Bloco.
- Referência.
- Coordenadas internas.

O aplicativo deverá utilizar os endereços reais gerados pelo próprio mundo.

Não gerar pedidos para locais inexistentes ou inacessíveis.

Validar a existência de uma rota navegável entre coleta e entrega.

## 20. SISTEMA DE GPS

Criar um GPS inteiramente baseado no grafo viário procedural.

Implementar:

- Algoritmo A* ou navegação hierárquica.
- Cálculo de distância.
- Estimativa de tempo.
- Rotas alternativas.
- Recálculo automático.
- Consideração de trânsito.
- Consideração de ruas bloqueadas.
- Restrições por tipo de veículo.
- Ruas de mão única.
- Conversões permitidas.
- Rotas para bicicletas.
- Rotas para motocicletas.
- Rotas para carros.
- Rotas para veículos de carga.

Mostrar:

- Trajeto no mapa.
- Próxima conversão.
- Distância restante.
- Tempo estimado.
- Endereço de destino.
- Ponto de coleta.
- Ponto de entrega.

Criar navegação por instruções textuais e sinais sonoros.

Não depender de Google Maps ou serviços externos.

## 21. MAPA E MINIMAPA

Gerar mapa bidimensional a partir dos dados da cidade.

Implementar:

- Minimap rotativo.
- Minimap fixo.
- Zoom.
- Mapa completo.
- Marcadores.
- Busca por endereço.
- Busca por estabelecimento.
- Localização do jogador.
- Localização dos amigos.
- Restaurantes.
- Postos.
- Oficinas.
- Hospitais.
- Imóveis.
- Áreas de demanda.
- Pedidos ativos.
- Congestionamentos.
- Bloqueios de vias.

O mapa deverá expandir conforme novas regiões forem descobertas.

Permitir adicionar marcadores personalizados.

## 22. SIMULAÇÃO DE TEMPO

Implementar calendário e relógio internos.

Configuração inicial sugerida:

- Um dia do jogo equivale a 48 minutos reais.
- Velocidade do tempo configurável.
- Sete dias por semana.
- Meses.
- Feriados fictícios.
- Estações do ano.
- Horários comerciais.

O jogador poderá acelerar o tempo dormindo no modo offline.

No multiplayer, não permitir que um único jogador altere o tempo de todos sem autorização.

Implementar votação ou descanso sincronizado quando necessário.

## 23. SISTEMA CLIMÁTICO

Criar clima procedural dinâmico.

Condições:

- Ensolarado.
- Parcialmente nublado.
- Nublado.
- Chuva leve.
- Chuva intensa.
- Tempestade.
- Neblina.
- Calor intenso.
- Vento forte.

Implementar:

- Nuvens procedurais.
- Céu dinâmico.
- Movimento solar.
- Lua.
- Estrelas.
- Iluminação noturna.
- Gotas de chuva.
- Poças.
- Asfalto molhado.
- Reflexos aproximados.
- Raios visuais.
- Sons de trovão.
- Vento.
- Redução de visibilidade.

O clima deverá influenciar:

- Demanda de entregas.
- Aderência dos veículos.
- Velocidade do trânsito.
- Consumo energético do personagem.
- Tempo de deslocamento.
- Temperatura.
- Qualidade de determinadas encomendas.

## 24. INÍCIO DA VIDA DO JOGADOR

O jogador começa com:

- Uma kitnet alugada.
- Uma bicicleta usada.
- Um celular básico.
- Uma mochila de entregas simples.
- R$ 100 de saldo.
- Roupas básicas.
- Nenhuma experiência profissional.
- Conta bancária fictícia.

Criar um tutorial integrado à narrativa.

O personagem recebe uma mensagem apresentando um aplicativo de entregas.

O jogador deverá:

1. Abrir o celular.
2. Criar cadastro.
3. Escolher modalidade bicicleta.
4. Ficar online.
5. Aceitar a primeira entrega.
6. Ir até o estabelecimento.
7. Coletar o pedido.
8. Seguir o GPS.
9. Entregar ao cliente.
10. Receber o pagamento.

Após o tutorial, liberar completamente o mundo aberto.

## 25. SMARTPHONE VIRTUAL

Criar um sistema operacional fictício para o celular dentro do jogo.

O smartphone deverá possuir:

- Tela de bloqueio.
- Tela inicial.
- Relógio.
- Bateria.
- Notificações.
- Configurações.
- Aplicativos.
- Central de notificações.
- Sons.
- Vibração opcional.
- Animações de abertura.
- Histórico de mensagens.

O jogador poderá abrir o celular andando, parado ou durante condução.

Durante condução, priorizar uma interface compacta e instruções de GPS para evitar obstrução excessiva da tela.

Criar modelos de celulares com diferentes:

- Capacidades de bateria.
- Velocidades de interface.
- Resistência.
- Qualidade de tela.
- Preços.

A bateria deverá descarregar conforme utilização.

Permitir carregar em casa, em estabelecimentos compatíveis, veículos ou power banks.

## 26. APLICATIVO PRINCIPAL DE ENTREGAS

Criar uma plataforma fictícia chamada provisoriamente EntregaJá.

Inspirar-se na funcionalidade de aplicativos modernos de entrega, mas criar identidade visual original.

O aplicativo deverá possuir:

- Cadastro.
- Perfil.
- Foto ou avatar procedural.
- Modalidade de veículo.
- Status online/offline.
- Mapa.
- Pedidos disponíveis.
- Pedidos ativos.
- Histórico.
- Ganhos.
- Carteira.
- Avaliações.
- Metas.
- Promoções.
- Suporte.
- Configurações.
- Notificações.
- Ranking opcional.
- Nível profissional.

A interface deverá ser moderna, intuitiva, responsiva e completamente funcional.

## 27. OFERTAS DE ENTREGA

Cada oferta deverá apresentar:

- Nome do estabelecimento.
- Endereço de coleta.
- Região de entrega.
- Distância até a coleta.
- Distância total.
- Valor da entrega.
- Tempo estimado.
- Tipo de encomenda.
- Peso.
- Volume.
- Requisitos de veículo.
- Bônus.
- Avaliação do estabelecimento.
- Temporizador para aceitar.

Criar botões de aceitar e recusar.

Caso o jogador não aceite dentro do prazo, a oferta poderá ser enviada para outro entregador.

Não gerar ofertas incompatíveis com o veículo ou capacidade disponível.

## 28. CICLO COMPLETO DE ENTREGA

Implementar estados formais para cada pedido:

- Criado.
- Aguardando entregador.
- Ofertado.
- Aceito.
- Deslocamento para coleta.
- Aguardando preparo.
- Pronto para coleta.
- Coletado.
- Em transporte.
- Chegada ao destino.
- Aguardando cliente.
- Entregue.
- Cancelado.
- Devolução necessária.
- Devolvido.

Cada transição deverá possuir validações.

O jogador deverá confirmar a coleta e a entrega.

Implementar código fictício de confirmação para determinados pedidos.

Impedir recebimento duplicado de pagamento.

Permitir retomada correta de pedidos após salvar e carregar.

## 29. TIPOS DE ENTREGAS

Criar diferentes categorias:

- Hambúrgueres.
- Pizzas.
- Comida japonesa.
- Comida brasileira.
- Marmitas.
- Lanches.
- Bebidas.
- Sorvetes.
- Cafés.
- Padarias.
- Doces.
- Compras de supermercado.
- Medicamentos fictícios.
- Flores.
- Documentos.
- Pequenas encomendas.
- Eletrônicos.
- Produtos frágeis.
- Encomendas de comércio eletrônico.
- Peças automotivas.
- Cargas comerciais.
- Mercadorias industriais.
- Mudanças pequenas.
- Contratos de abastecimento.

Cada encomenda deverá possuir propriedades:

- Peso.
- Volume.
- Fragilidade.
- Temperatura ideal.
- Prazo.
- Valor.
- Capacidade de empilhamento.
- Requisitos de transporte.
- Sensibilidade à chuva.
- Sensibilidade a impactos.

## 30. QUALIDADE DA ENCOMENDA

Implementar sistema de conservação.

Exemplos:

- Sorvete derrete com o tempo.
- Comida quente esfria.
- Bebidas podem derramar.
- Pizzas podem ser amassadas.
- Produtos frágeis podem ser danificados.
- Encomendas sem proteção podem molhar.

A qualidade deverá ser afetada por:

- Tempo.
- Clima.
- Tipo de mochila ou baú.
- Colisões.
- Quedas.
- Frenagens bruscas.
- Condições do veículo.
- Acondicionamento.

Não punir excessivamente pequenos erros.

Criar dificuldade equilibrada para manter a diversão.

## 31. ENTREGAS MÚLTIPLAS

Permitir aceitar pedidos simultâneos quando compatíveis.

Implementar:

- Coletas em diferentes estabelecimentos.
- Entregas em diferentes destinos.
- Limites de capacidade.
- Otimização de rota.
- Ordem recomendada.
- Prazos individuais.
- Identificação de cada encomenda.
- Penalidades por entregar pedido incorreto.

Criar ofertas de rota agrupada.

O jogador poderá escolher entre uma entrega rápida ou uma rota mais lucrativa.

## 32. SISTEMA DE CLIENTES

Cada cliente deverá possuir:

- Nome fictício.
- Endereço.
- Perfil econômico simulado.
- Preferências.
- Paciência.
- Probabilidade de gorjeta.
- Histórico simplificado.
- Disponibilidade.
- Tipo de moradia.

Criar comportamentos:

- Aguardar na porta.
- Aguardar na portaria.
- Solicitar entrega no apartamento.
- Demorar para responder.
- Informar complemento.
- Corrigir endereço.
- Solicitar contato.
- Cancelar pedido.
- Avaliar entrega.
- Oferecer gorjeta.

Criar diálogos procedurais através de templates e regras contextuais.

Não depender de modelos de linguagem externos.

## 33. CONDOMÍNIOS E PRÉDIOS

Criar entregas que exigem:

- Identificação na portaria.
- Interação com porteiro.
- Entrada autorizada.
- Localização de bloco.
- Localização de apartamento.
- Uso de elevador.
- Uso de escada.
- Contato com cliente.

Gerar interiores modulares quando necessário.

Permitir que alguns clientes recebam pedidos diretamente na portaria.

Adicionar tempo adicional à estimativa de entrega conforme complexidade do endereço.

## 34. SISTEMA DE RESTAURANTES

Cada estabelecimento deverá possuir uma simulação própria.

Atributos:

- Nome.
- Categoria.
- Cardápio procedural.
- Horário de funcionamento.
- Quantidade de funcionários.
- Capacidade de produção.
- Demanda.
- Estoque simplificado.
- Preço médio.
- Avaliação.
- Eficiência.
- Tempo de preparo.
- Fila de pedidos.
- Fila de entregadores.

Os pedidos deverão possuir tempo real de preparo dentro da escala temporal do jogo.

O jogador poderá chegar antes de o pedido estar pronto.

Implementar:

- Atrasos.
- Cancelamentos.
- Falta de ingredientes.
- Promoções.
- Horários de pico.
- Fechamentos inesperados.
- Restaurantes 24 horas.
- Restaurantes com retirada rápida.

## 35. ECONOMIA DE DEMANDA

A demanda deverá ser influenciada por:

- População regional.
- Horário.
- Dia da semana.
- Clima.
- Feriados.
- Eventos.
- Renda regional.
- Quantidade de restaurantes.
- Quantidade de entregadores.
- Promoções.
- Histórico de consumo.

Horários sugeridos:

- 06h às 09h: padarias e cafés.
- 09h às 11h: mercados e farmácias.
- 11h às 14h: almoço.
- 14h às 17h: lanches e encomendas.
- 17h às 19h: mercados e restaurantes.
- 19h às 23h: pizzarias e hamburguerias.
- 23h às 06h: estabelecimentos noturnos.

Criar mapa de calor de demanda.

Implementar regiões com maior remuneração quando houver poucos entregadores.

## 36. CÁLCULO DO VALOR DAS ENTREGAS

Criar sistema econômico configurável.

Considerar:

- Tarifa base.
- Distância.
- Tempo estimado.
- Peso.
- Volume.
- Tipo de veículo.
- Demanda.
- Clima.
- Complexidade do destino.
- Bônus.
- Gorjeta.

Exemplo inicial de balanceamento:

Valor da entrega = tarifa base + distância remunerada + adicionais + bônus.

Todos os valores deverão ser tratados como economia fictícia do jogo.

Utilizar valores monetários em centavos inteiros para evitar erros de ponto flutuante.

Criar mecanismos de balanceamento para impedir ganhos excessivos ou progressão impossível.

## 37. SISTEMA DE AVALIAÇÃO

Criar avaliação de uma a cinco estrelas.

Considerar:

- Pontualidade.
- Qualidade da encomenda.
- Entrega correta.
- Atendimento.
- Cancelamentos injustificados.
- Cumprimento de requisitos.

Uma avaliação ruim isolada não deverá destruir o progresso do jogador.

Implementar média móvel e recuperação de reputação.

Boa reputação poderá desbloquear:

- Contratos.
- Pedidos especiais.
- Entregas de maior valor.
- Estabelecimentos exclusivos.
- Programas de benefícios.

Não permitir que avaliações se tornem uma punição impossível de recuperar.

## 38. PROGRESSÃO DOS VEÍCULOS

Criar veículos fictícios inspirados em categorias populares brasileiras.

### Bicicletas

- Bicicleta urbana usada.
- Bicicleta de marcha.
- Mountain bike.
- Bicicleta de carga.
- Bicicleta elétrica.

### Motocicletas

- Moto popular 110.
- Moto urbana 125.
- Moto urbana 160.
- Moto utilitária 200.
- Moto 250.
- Scooter.
- Moto elétrica.
- Moto de maior cilindrada.

### Automóveis

- Hatch popular.
- Sedan compacto.
- Hatch elétrico.
- Perua.
- SUV compacto.
- Picape pequena.

### Veículos comerciais

- Furgão.
- Van.
- Picape de carga.
- Caminhão leve.
- Caminhão médio.
- Caminhão frigorífico.

Criar pelo menos 24 modelos distintos na versão completa.

Cada modelo deverá possuir geometria própria, atributos, preço e finalidade.

## 39. MODELAGEM PROCEDURAL DOS VEÍCULOS

Desenvolver um gerador modular de veículos.

Componentes:

- Chassi.
- Carroceria.
- Motor decorativo.
- Rodas.
- Pneus.
- Suspensão.
- Guidão.
- Volante.
- Bancos.
- Portas.
- Capô.
- Porta-malas.
- Para-brisa.
- Janelas.
- Faróis.
- Lanternas.
- Retrovisores.
- Painel.
- Pedais.
- Baús.
- Bagageiros.
- Escapamentos.
- Placas fictícias.

Criar geometrias customizadas com extrusões, superfícies paramétricas, curvas e malhas otimizadas.

Implementar:

- Rodas giratórias.
- Rodas esterçáveis.
- Suspensão animada.
- Portas articuladas.
- Capô articulado.
- Porta-malas articulado.
- Guidão móvel.
- Volante móvel.
- Luzes funcionais.
- Painel funcional.

Não criar veículos compostos apenas por caixas.

## 40. FÍSICA DAS BICICLETAS

Implementar:

- Pedaladas.
- Velocidade variável.
- Marchas.
- Frenagem.
- Inércia.
- Inclinação.
- Subidas.
- Descidas.
- Aderência.
- Colisões.
- Estabilidade.
- Consumo de energia física.
- Influência do peso da carga.

Utilizar estabilização assistida para facilitar a condução.

Criar animação sincronizada entre pedais, rodas e pernas do personagem.

Bicicletas elétricas deverão possuir bateria e autonomia.

## 41. FÍSICA DAS MOTOCICLETAS

Implementar física veicular simplificada, porém convincente.

Incluir:

- Aceleração.
- Torque.
- Marchas.
- Rotação do motor.
- Frenagem.
- Inclinação em curvas.
- Suspensão.
- Transferência de peso aproximada.
- Aderência.
- Influência da chuva.
- Colisões.
- Quedas.
- Consumo de combustível.
- Peso da carga.
- Estabilidade assistida.

Criar opções de direção:

- Assistida.
- Equilibrada.
- Simulação avançada.

O personagem deverá inclinar-se junto com a motocicleta.

Implementar animações de troca de marcha, aceleração e frenagem.

## 42. FÍSICA DOS AUTOMÓVEIS

Implementar:

- Tração.
- Aceleração.
- Frenagem.
- Marchas.
- Suspensão.
- Diferentes massas.
- Aderência.
- Esterçamento.
- Freio de estacionamento.
- Marcha a ré.
- Consumo.
- Colisões.
- Influência da carga.

Utilizar modelo de rodas baseado em raycasting ou abordagem equivalente otimizada.

Criar câmeras internas com painéis funcionais.

## 43. SISTEMA MECÂNICO DOS VEÍCULOS

Cada veículo deverá possuir componentes com estado individual:

- Motor.
- Óleo.
- Pneus.
- Freios.
- Bateria.
- Transmissão.
- Suspensão.
- Sistema elétrico.
- Faróis.
- Tanque.
- Carroceria.
- Baú.
- Corrente, quando aplicável.

Implementar desgaste por:

- Distância percorrida.
- Tempo de utilização.
- Colisões.
- Sobrecarga.
- Condução agressiva.
- Falta de manutenção.
- Condições ambientais.

Componentes desgastados deverão afetar a jogabilidade.

Exemplos:

- Pneus desgastados reduzem aderência.
- Freios desgastados aumentam distância de frenagem.
- Motor danificado reduz desempenho.
- Bateria descarregada pode impedir partida.
- Suspensão danificada reduz conforto e estabilidade.

## 44. COMBUSTÍVEL E ENERGIA

Criar:

- Gasolina.
- Etanol quando compatível.
- Diesel.
- Energia elétrica.

Implementar:

- Capacidade do tanque.
- Consumo dinâmico.
- Preços regionais.
- Postos.
- Carregadores.
- Abastecimento parcial.
- Abastecimento completo.
- Autonomia estimada.
- Aviso de reserva.
- Falta de combustível.
- Serviço de assistência.

O jogador deverá poder comparar preços de combustível pelo celular.

Criar animação de abastecimento.

## 45. OFICINAS

Criar oficinas mecânicas interativas.

Serviços:

- Troca de óleo.
- Troca de pneus.
- Reparo de motor.
- Reparo de freios.
- Troca de bateria.
- Reparo de suspensão.
- Reparo elétrico.
- Funilaria.
- Pintura.
- Instalação de acessórios.
- Revisão completa.
- Reparo emergencial.

Implementar:

- Orçamento.
- Tempo de serviço.
- Qualidade da oficina.
- Disponibilidade de peças.
- Garantia fictícia.
- Histórico de manutenção.

Permitir serviços simples realizados pelo próprio jogador quando possuir ferramentas adequadas.

## 46. CONCESSIONÁRIAS E VEÍCULOS USADOS

Criar concessionárias e classificados.

Permitir:

- Comprar veículo novo.
- Comprar veículo usado.
- Vender veículo.
- Financiar.
- Alugar.
- Realizar test-drive.
- Inspecionar veículo.
- Consultar histórico.
- Negociar preço dentro de limites.
- Comparar atributos.

Veículos usados poderão apresentar:

- Quilometragem.
- Desgaste.
- Histórico de manutenção.
- Danos.
- Defeitos ocultos simulados.

Criar sistema de inspeção mecânica pré-compra.

## 47. PERSONALIZAÇÃO DE VEÍCULOS

Permitir modificar:

- Pintura.
- Acabamento.
- Adesivos.
- Rodas.
- Retrovisores.
- Bancos.
- Baús.
- Bagageiros.
- Suportes de celular.
- Faróis cosméticos.
- Acessórios.
- Placas fictícias.
- Identidade visual empresarial.

Criar padrões procedurais além de simples alterações de cor.

Implementar:

- Camuflagem.
- Faixas.
- Grafismos.
- Padrões geométricos.
- Acabamentos metálicos.
- Adesivos personalizados.
- Logotipos fictícios gerados por código.

## 48. SISTEMA DE TRÂNSITO

Criar inteligência artificial para veículos NPCs.

Utilizar grafo de faixas de trânsito.

Cada faixa deverá possuir:

- Direção.
- Velocidade permitida.
- Conexões.
- Pontos de parada.
- Regras de conversão.
- Prioridade.

Implementar:

- Respeito a semáforos.
- Respeito a cruzamentos.
- Distância entre veículos.
- Mudança de faixa.
- Ultrapassagem quando permitida.
- Frenagem.
- Estacionamento.
- Entrada e saída de vias.
- Reação a obstáculos.
- Reação a pedestres.
- Congestionamentos.
- Replanejamento de rotas.

Utilizar modelos de seguimento veicular e decisões simplificadas de mudança de faixa.

Evitar que veículos NPCs simplesmente atravessem outros veículos.

## 49. SEMÁFOROS E CRUZAMENTOS

Implementar semáforos com ciclos coordenados.

Estados:

- Verde.
- Amarelo.
- Vermelho.
- Travessia de pedestres.
- Intermitente em condições especiais.

Criar controladores de cruzamento.

Evitar deadlocks.

Permitir congestionamentos naturais em horários de pico.

Criar detecção de cruzamentos bloqueados.

Os NPCs deverão respeitar preferencialmente as regras, mas possuir pequenas variações comportamentais.

## 50. INTELIGÊNCIA ARTIFICIAL DOS PEDESTRES

Criar NPCs com:

- Nome.
- Residência.
- Trabalho.
- Rotina.
- Horários.
- Destinos.
- Preferências.
- Estado simplificado.
- Personalidade.

Implementar:

- Caminhada nas calçadas.
- Travessia de ruas.
- Espera em semáforos.
- Entrada em estabelecimentos.
- Saída de estabelecimentos.
- Ida ao trabalho.
- Retorno para casa.
- Compras.
- Alimentação.
- Interações sociais simplificadas.

Utilizar máquinas de estados, Utility AI e agendas diárias.

Não simular individualmente todos os NPCs do mundo infinito.

Utilizar diferentes níveis de simulação conforme distância.

## 51. ENTREGADORES NPCs

Criar entregadores controlados pela inteligência artificial.

Eles deverão:

- Ficar online.
- Receber ofertas.
- Aceitar ou recusar pedidos.
- Deslocar-se até restaurantes.
- Aguardar preparo.
- Coletar pedidos.
- Realizar entregas.
- Abastecer.
- Realizar manutenção.
- Descansar.
- Trabalhar em diferentes horários.
- Disputar demanda com o jogador.

Criar diferentes perfis:

- Iniciante.
- Casual.
- Profissional.
- Especialista.
- Entregador de longa distância.
- Entregador comercial.

Entregadores distantes deverão ser simulados estatisticamente, sem necessidade de renderização ou física completa.

## 52. SIMULAÇÃO DE VIDA

O personagem deverá possuir atributos:

- Saúde.
- Energia.
- Fome.
- Sede.
- Higiene.
- Estresse.
- Conforto.
- Condicionamento físico.

Atributos deverão variar gradualmente.

Evitar transformar o jogo em uma experiência excessivamente punitiva.

Permitir configurações:

- Simulação leve.
- Simulação equilibrada.
- Simulação avançada.

Implementar:

- Alimentação.
- Hidratação.
- Sono.
- Banho.
- Descanso.
- Recuperação.
- Atendimento médico.
- Compra de alimentos.
- Preparação simples de refeições.

O personagem poderá comer em restaurantes ou comprar alimentos para consumir em casa.

## 53. ACIDENTES E SAÚDE

Criar consequências não gráficas para acidentes.

Implementar:

- Quedas.
- Colisões.
- Danos ao veículo.
- Danos à encomenda.
- Redução de saúde.
- Atendimento médico.
- Tempo de recuperação.
- Custos.
- Seguro.
- Assistência.

Evitar violência gráfica.

Não encerrar permanentemente o mundo por um único acidente.

Permitir recuperação financeira e física.

## 54. SISTEMA DE MORADIAS

Criar progressão de imóveis.

Tipos:

- Quarto alugado.
- Kitnet.
- Casa popular.
- Casa com garagem.
- Apartamento.
- Casa de classe média.
- Cobertura.
- Casa de luxo.
- Propriedade rural.

Permitir:

- Alugar.
- Comprar.
- Financiar.
- Vender.
- Mudar de residência.
- Decorar.
- Guardar veículos.
- Guardar itens.
- Dormir.
- Cozinhar.
- Tomar banho.
- Carregar celular.
- Salvar o jogo.

Gerar interiores procedurais modulares.

## 55. MOBILIÁRIO E ELETRODOMÉSTICOS

Criar modelos procedurais de:

- Cama.
- Sofá.
- Mesa.
- Cadeiras.
- Guarda-roupa.
- Geladeira.
- Fogão.
- Micro-ondas.
- Televisão.
- Computador.
- Ventilador.
- Ar-condicionado.
- Estantes.
- Armários.
- Bancadas.
- Ferramentas.
- Carregadores.

Permitir posicionamento de móveis com validação de colisões.

Cada item poderá oferecer benefícios de conforto, armazenamento ou funcionalidade.

## 56. INVENTÁRIO

Implementar inventário baseado em capacidade.

Categorias:

- Alimentos.
- Bebidas.
- Ferramentas.
- Roupas.
- Documentos fictícios.
- Equipamentos.
- Peças.
- Acessórios.
- Encomendas.

Criar armazenamento separado para:

- Personagem.
- Mochila.
- Baú da moto.
- Porta-malas.
- Compartimento de carga.
- Residência.
- Empresa.

Considerar peso e volume.

Impedir duplicação de itens.

Permitir transferência entre compartimentos.

## 57. EQUIPAMENTOS DE ENTREGA

Criar equipamentos compráveis:

- Mochila básica.
- Mochila térmica.
- Mochila impermeável.
- Baú pequeno.
- Baú grande.
- Baú térmico.
- Capacete.
- Luvas.
- Capa de chuva.
- Suporte de celular.
- Power bank.
- Carregador veicular.
- Kit de ferramentas.
- Kit de reparo de pneus.
- Garrafa de água.
- Caixa de carga.
- Compartimentos refrigerados.

Cada equipamento deverá possuir utilidade real.

Equipamentos melhores deverão reduzir dificuldades, aumentar capacidade ou melhorar conservação das encomendas.

## 58. SISTEMA BANCÁRIO

Criar um banco fictício dentro do jogo.

Funcionalidades:

- Saldo.
- Extrato.
- Transferências entre jogadores.
- Pagamento de contas.
- Recebimento de entregas.
- Poupança.
- Financiamentos.
- Empréstimos.
- Parcelamentos.
- Histórico.
- Limite de crédito fictício.
- Pagamentos empresariais.

Implementar livro-razão financeiro.

Cada transação deverá possuir:

- Identificador.
- Origem.
- Destino.
- Valor.
- Data.
- Categoria.
- Descrição.

Utilizar transações atômicas e validação de saldo.

Não utilizar dinheiro real.

## 59. CONTAS E DESPESAS

Implementar:

- Aluguel.
- Água.
- Energia.
- Internet.
- Alimentação.
- Combustível.
- Manutenção.
- Parcelas.
- Seguros.
- Licenciamento fictício.
- Tributos simplificados.
- Despesas empresariais.

Criar calendário de vencimentos.

Enviar notificações pelo celular.

Permitir contas atrasadas, juros moderados e renegociação.

Evitar situações irreversíveis de dívida.

Criar opções de recuperação, como trabalhos temporários, aluguel de bicicleta e renegociação.

## 60. BALANCEAMENTO ECONÔMICO

Criar economia realista, mas divertida.

Valores iniciais de referência, sujeitos a testes:

- Saldo inicial: R$ 100.
- Bicicleta usada: R$ 350.
- Bicicleta melhor: R$ 900.
- Moto popular usada: R$ 3.500.
- Moto popular nova: R$ 7.500.
- Moto urbana 160: R$ 15.000.
- Moto 250: R$ 24.000.
- Carro popular: R$ 32.000.
- Furgão: R$ 65.000.
- Aluguel inicial: R$ 750 por mês do jogo.

Faixas sugeridas:

- Entrega curta: R$ 6 a R$ 10.
- Entrega média: R$ 10 a R$ 18.
- Entrega longa: R$ 18 a R$ 35.
- Entrega especial: R$ 35 a R$ 100.
- Contratos comerciais: valores proporcionais à carga e distância.

Não utilizar esses valores como preços reais.

Criar simulações automatizadas para testar a progressão.

O jogador deverá conseguir comprar a primeira motocicleta após um período razoável de gameplay, sem exigir dezenas de horas de repetição excessiva.

Utilizar parâmetros de economia centralizados.

## 61. SISTEMA DE FINANCIAMENTO

Permitir financiamento de:

- Motocicletas.
- Carros.
- Utilitários.
- Caminhões.
- Imóveis.
- Equipamentos empresariais.

Implementar:

- Entrada.
- Parcelas.
- Juros fictícios.
- Prazo.
- Análise de capacidade de pagamento.
- Histórico.
- Renegociação.
- Quitação antecipada.

Mostrar custo total antes de confirmar.

Não utilizar mecânicas de crédito real.

## 62. SISTEMA DE DOCUMENTAÇÃO E TRÂNSITO

Criar documentos fictícios:

- Identidade.
- Habilitação.
- Registro do veículo.
- Licenciamento.
- Seguro.
- Registro empresarial.

Implementar progressão de habilitação para diferentes categorias.

Criar testes simplificados de direção.

Implementar multas por infrações simuladas:

- Excesso de velocidade.
- Avançar semáforo.
- Estacionar em local proibido.
- Conduzir veículo sem documentação.
- Colisões provocadas.

Permitir desativar ou reduzir esse sistema em configurações de dificuldade.

## 63. POLÍCIA E FISCALIZAÇÃO

Criar veículos e personagens de fiscalização fictícios.

Implementar:

- Patrulhamento.
- Fiscalização de trânsito.
- Blitz.
- Abordagens administrativas.
- Verificação de documentos.
- Registro de multas.
- Assistência em acidentes.
- Controle de vias bloqueadas.

Não transformar o jogo em um simulador criminal.

O foco deverá permanecer na vida profissional e nas entregas.

## 64. EVENTOS ALEATÓRIOS

Criar um sistema de eventos contextuais.

Eventos possíveis:

- Pneu furado.
- Chuva intensa.
- Cliente ausente.
- Endereço incorreto.
- Restaurante atrasado.
- Pedido cancelado.
- Acidente de trânsito.
- Congestionamento.
- Blitz.
- Falta de combustível.
- Celular descarregado.
- Apagão.
- Alagamento.
- Rua interditada.
- Pedido danificado.
- Cliente generoso.
- Promoção.
- Evento esportivo.
- Festival.
- Feriado.
- Falta de ingredientes.
- Pane mecânica.
- Aumento temporário de combustível.
- Fechamento de estabelecimento.
- Roubo de veículo como evento abstrato, com possibilidade de recuperação ou seguro.

Utilizar probabilidades condicionais.

Evitar eventos negativos excessivamente frequentes.

Criar intervalos mínimos entre eventos críticos.

Permitir ajustar intensidade dos eventos.

## 65. SISTEMA DE SEGUROS

Criar seguros fictícios para:

- Motocicletas.
- Carros.
- Caminhões.
- Residências.
- Cargas.
- Empresas.

Implementar:

- Mensalidade.
- Cobertura.
- Franquia.
- Solicitação.
- Análise simplificada.
- Indenização.
- Assistência.
- Reboque.
- Histórico.

Não utilizar empresas reais.

## 66. APLICATIVOS ADICIONAIS DO CELULAR

Criar os seguintes aplicativos funcionais.

### GPS

Rotas, destinos, trânsito e busca.

### Banco

Saldo, extrato, pagamentos e financiamentos.

### Mensagens

Comunicação com clientes, restaurantes, empresas e amigos.

### Classificados

Compra e venda de veículos, equipamentos e imóveis.

### Imóveis

Aluguel, compra e mudança de residência.

### Clima

Previsão fictícia baseada no sistema climático.

### Oficina

Agendamento, orçamento e manutenção.

### Mercado

Compra de alimentos, bebidas e produtos domésticos.

### Empregos

Contratos temporários e oportunidades profissionais.

### Garagem

Localização e estado dos veículos.

### Empresa

Gestão empresarial.

### Câmera

Captura de imagens do próprio jogo, quando suportado.

### Configurações

Ajustes do celular virtual.

### Calendário

Contas, contratos, eventos e vencimentos.

Todos deverão compartilhar o mesmo estado de simulação.

## 67. SISTEMA DE PROGRESSÃO PROFISSIONAL

Criar evolução profissional sem fases obrigatórias.

Etapas sugeridas:

1. Entregador iniciante.
2. Ciclista profissional.
3. Motoboy independente.
4. Entregador experiente.
5. Entregador comercial.
6. Proprietário de frota.
7. Empresário de logística.
8. Proprietário de plataforma de entregas.

Implementar:

- Experiência.
- Reputação.
- Conquistas.
- Certificações fictícias.
- Contratos desbloqueáveis.
- Estatísticas.
- Metas opcionais.
- Recompensas cosméticas.

Não bloquear arbitrariamente veículos apenas por nível quando o jogador possuir dinheiro e requisitos necessários.

## 68. CONTRATOS COMERCIAIS

Permitir negociar contratos com:

- Restaurantes.
- Supermercados.
- Farmácias.
- Lojas.
- Distribuidoras.
- Empresas.
- Centros logísticos.
- Indústrias.

Tipos:

- Entregas diárias.
- Rotas fixas.
- Contratos semanais.
- Contratos mensais.
- Transporte refrigerado.
- Transporte de encomendas.
- Abastecimento de lojas.
- Entregas expressas.

Cada contrato deverá possuir:

- Remuneração.
- Prazo.
- Quantidade.
- Capacidade necessária.
- Frequência.
- Requisitos.
- Penalidades equilibradas.
- Possibilidade de renovação.

## 69. CRIAÇÃO DE EMPRESA

Permitir que o jogador funde sua própria empresa.

Criar sistema de:

- Nome.
- Logotipo procedural.
- Identidade visual.
- Registro fictício.
- Capital inicial.
- Conta empresarial.
- Endereço.
- Garagem.
- Funcionários.
- Frota.
- Contratos.
- Despesas.
- Receitas.
- Lucro.
- Expansão.

O jogador deverá poder continuar realizando entregas pessoalmente.

Não obrigar a abandonar a jogabilidade de direção após criar uma empresa.

## 70. CONTRATAÇÃO DE FUNCIONÁRIOS

Criar funcionários NPCs com:

- Nome.
- Experiência.
- Habilidade de direção.
- Pontualidade.
- Eficiência.
- Salário.
- Disponibilidade.
- Preferências.
- Satisfação.
- Histórico profissional.

Permitir:

- Contratar.
- Demitir.
- Treinar.
- Definir horários.
- Atribuir veículos.
- Atribuir rotas.
- Atribuir regiões.
- Atribuir contratos.
- Conceder bônus.
- Gerenciar descanso.

Funcionários próximos deverão existir fisicamente na cidade.

Funcionários distantes poderão ser simulados estatisticamente.

## 71. GERENCIAMENTO DE FROTA

Criar painel empresarial com:

- Veículos ativos.
- Veículos disponíveis.
- Veículos em manutenção.
- Motoristas.
- Combustível.
- Quilometragem.
- Custos.
- Rotas.
- Localização.
- Capacidade.
- Rentabilidade.
- Seguros.
- Histórico de manutenção.

Permitir automatizar:

- Abastecimento.
- Manutenção preventiva.
- Distribuição de veículos.
- Distribuição de rotas.
- Agendamento.
- Substituição de veículos.

O jogador deverá conseguir administrar a empresa pelo celular ou computador dentro do jogo.

## 72. CENTROS LOGÍSTICOS

Permitir alugar ou comprar:

- Pequena garagem.
- Escritório.
- Galpão.
- Centro de distribuição.
- Depósito.
- Centro logístico regional.

Implementar:

- Armazenamento.
- Recebimento de mercadorias.
- Expedição.
- Estacionamento.
- Docas.
- Funcionários.
- Capacidade operacional.
- Custos fixos.
- Expansão.

Criar movimentação de mercadorias simplificada, porém visualmente representada.

## 73. PLATAFORMA PRÓPRIA DE ENTREGAS

Na progressão avançada, permitir criar uma plataforma concorrente ao aplicativo inicial.

O jogador deverá definir:

- Nome do aplicativo.
- Logotipo.
- Cores.
- Região de atuação.
- Comissão.
- Tarifas.
- Remuneração de entregadores.
- Promoções.
- Benefícios.
- Requisitos de cadastro.

Implementar:

- Cadastro de restaurantes.
- Cadastro de entregadores NPCs.
- Aquisição de clientes.
- Reputação da plataforma.
- Concorrência.
- Custos operacionais.
- Marketing fictício.
- Suporte.
- Distribuição de pedidos.
- Expansão para outras cidades.

Criar painel de gestão com:

- Pedidos por dia.
- Usuários ativos.
- Restaurantes parceiros.
- Entregadores ativos.
- Receita.
- Despesas.
- Lucro.
- Tempo médio de entrega.
- Taxa de cancelamento.
- Satisfação.

O aplicativo próprio deverá ser utilizável pelo jogador e pelos amigos no multiplayer.

## 74. CONCORRÊNCIA ECONÔMICA

Criar empresas e plataformas NPCs.

Elas deverão possuir:

- Participação de mercado.
- Tarifas.
- Qualidade de serviço.
- Quantidade de entregadores.
- Restaurantes parceiros.
- Promoções.
- Capacidade operacional.

Simular concorrência de maneira equilibrada.

Evitar monopólios irreversíveis.

Criar oportunidades de atuação em regiões pouco atendidas.

## 75. HUD DO JOGO

Criar interface discreta e moderna.

Exibir quando necessário:

- Vida.
- Energia.
- Fome.
- Sede.
- Horário.
- Dia.
- Clima.
- Saldo.
- Minimap.
- Objetivo atual.
- Distância.
- Tempo restante.
- Notificações.
- Estado da encomenda.

Durante condução:

- Velocímetro.
- Marcha.
- Combustível.
- Rotação do motor.
- Faróis.
- Indicadores de direção.
- Estado do veículo.
- Navegação GPS.

Permitir personalização de escala e opacidade.

Não sobrecarregar a tela.

## 76. SISTEMA DE ÁUDIO PROCEDURAL

Utilizar exclusivamente Web Audio API e síntese procedural.

Não utilizar arquivos WAV, MP3 ou OGG externos.

Criar sons através de:

- Osciladores.
- Ruídos.
- Filtros.
- Envelopes.
- Modulação.
- Síntese granular procedural.
- Reverberação.
- Áudio espacial.

Sons obrigatórios:

- Motores de motocicletas.
- Motores de carros.
- Motores de caminhões.
- Bicicletas.
- Trocas de marcha.
- Aceleração.
- Desaceleração.
- Buzinas.
- Pneus.
- Frenagens.
- Colisões.
- Portas.
- Passos.
- Pedaladas.
- Chuva.
- Vento.
- Trovão.
- Pássaros.
- Trânsito.
- Semáforos.
- Campainhas.
- Restaurantes.
- Notificações.
- Interface.
- Pagamentos.
- Entregas concluídas.

O som do motor deverá variar conforme rotação, carga e velocidade.

Criar música ambiente original procedural para menus e momentos de descanso.

Implementar controle individual de volumes.

Respeitar as restrições de autoplay dos navegadores.

## 77. ILUMINAÇÃO E EFEITOS VISUAIS

Implementar:

- Luz solar.
- Luz lunar.
- Sombras.
- Iluminação ambiente.
- Iluminação de postes.
- Faróis.
- Lanternas.
- Luzes comerciais.
- Luzes internas.
- Céu procedural.
- Névoa.
- Partículas.
- Poeira.
- Chuva.
- Poças.
- Reflexos aproximados.
- Bloom seletivo.
- Tone mapping.
- Antialiasing.

Criar presets de qualidade.

Priorizar consistência visual em vez de efeitos pesados.

## 78. MULTIPLAYER PRIVADO

Implementar multiplayer cooperativo para até 16 jogadores por mundo como meta inicial.

O limite deverá ser configurável e validado por testes.

Permitir:

- Criar mundo privado.
- Gerar código de convite.
- Compartilhar link.
- Entrar por código.
- Configurar senha.
- Escolher seed.
- Escolher dificuldade.
- Escolher velocidade do tempo.
- Definir permissões.
- Salvar mundo.
- Reconectar.
- Expulsar jogadores pelo anfitrião.

Cada jogador deverá possuir:

- Personagem.
- Dinheiro.
- Inventário.
- Veículos.
- Residência.
- Conta no aplicativo.
- Reputação.
- Empresa.
- Estatísticas.

Todos deverão compartilhar a mesma cidade, clima, horário e economia regional.

## 79. COOPERAÇÃO ENTRE JOGADORES

Permitir:

- Trabalhar na mesma região.
- Realizar entregas simultâneas.
- Compartilhar localização.
- Criar equipes.
- Criar empresa conjunta.
- Dividir lucros.
- Emprestar veículos com autorização.
- Transferir dinheiro fictício.
- Compartilhar garagem.
- Contratar amigos.
- Realizar contratos cooperativos.
- Organizar comboios.
- Ajudar amigos sem combustível.
- Transportar encomendas em conjunto.
- Dividir despesas empresariais.

Implementar permissões para impedir acesso indevido aos bens de outros jogadores.

## 80. ARQUITETURA MULTIPLAYER

Utilizar servidor autoritativo Node.js.

O servidor deverá controlar:

- Estado econômico.
- Inventários.
- Pedidos.
- Pagamentos.
- Compras.
- Empresas.
- Contratos.
- Estado dos veículos.
- Propriedades.
- NPCs relevantes.
- Relógio.
- Clima.
- Validação de movimentação.

Implementar:

- Client-side prediction.
- Server reconciliation.
- Snapshot interpolation.
- Sincronização de entidades.
- Identificadores persistentes.
- Controle de frequência de pacotes.
- Reconexão.
- Timeout.
- Heartbeat.
- Validação de mensagens.
- Versionamento de protocolo.

Configuração inicial sugerida:

- Simulação de servidor entre 20 e 30 Hz.
- Snapshots entre 10 e 20 Hz.
- Renderização independente.
- Frequências adaptáveis conforme desempenho.

Utilizar área de interesse para transmitir somente entidades próximas ou relevantes.

Não transmitir o mundo inteiro para todos os jogadores.

## 81. SINCRONIZAÇÃO DO MUNDO PROCEDURAL

Servidor e clientes deverão utilizar:

- Mesma seed.
- Mesma versão do gerador.
- Mesmos identificadores determinísticos.
- Mesmas regras de geração.

Não transmitir todas as geometrias da cidade pela rede.

Transmitir:

- Seed.
- Versão.
- Estado regional.
- Alterações persistentes.
- Entidades dinâmicas.
- Propriedades.
- Eventos.

Cada cliente deverá reconstruir localmente as geometrias procedurais.

Validar compatibilidade de versões antes de permitir entrada no mundo.

## 82. MODO OFFLINE

O jogo deverá funcionar offline após carregamento e armazenamento inicial.

Implementar:

- Service Worker.
- Cache versionado.
- IndexedDB.
- Simulação local.
- NPCs locais.
- Economia local.
- Salvamento automático.
- Múltiplos mundos.
- Exportação de salvamento.
- Importação de salvamento.

O modo offline não deverá depender de servidor remoto.

Implementar PWA para instalação opcional na tela inicial do celular ou computador.

Não prometer armazenamento permanente quando o navegador puder remover dados locais.

Oferecer exportação de backups.

## 83. SALVAMENTO E PERSISTÊNCIA

Salvar:

- Seed.
- Versão do mundo.
- Personagem.
- Posição.
- Data.
- Horário.
- Clima.
- Dinheiro.
- Inventário.
- Veículos.
- Propriedades.
- Pedidos.
- Contratos.
- Empresas.
- Funcionários.
- Estatísticas.
- Configurações.
- Alterações de regiões.

Implementar:

- Salvamento automático.
- Salvamento manual.
- Backup.
- Versionamento de schema.
- Migração de salvamentos.
- Recuperação de falhas.
- Validação de integridade.

No multiplayer, persistir dados no servidor.

Evitar duplicação de pagamentos ou itens após desconexões.

## 84. SIMULAÇÃO EM DIFERENTES DISTÂNCIAS

Implementar níveis de simulação.

### Nível próximo

- Física completa.
- Animações.
- Trânsito detalhado.
- Pedestres.
- Interações.
- Renderização completa.

### Nível intermediário

- Física simplificada.
- Animações reduzidas.
- Atualizações menos frequentes.
- Navegação simplificada.

### Nível distante

- Simulação estatística.
- Eventos econômicos.
- Deslocamento abstrato.
- Pedidos e contratos.
- Sem renderização.
- Sem física individual.

### Regiões descarregadas

- Estado persistente.
- Atualização sob demanda.
- Avanço temporal agregado.

Essa arquitetura é obrigatória para permitir um mundo praticamente infinito.

## 85. OTIMIZAÇÃO GRÁFICA

Utilizar:

- InstancedMesh.
- LOD.
- Frustum culling.
- Occlusion culling aproximado.
- Object pooling.
- Spatial hashing.
- BVH quando necessário.
- Reutilização de materiais.
- Texture atlases procedurais.
- Agrupamento de malhas.
- Redução de draw calls.
- Cache de geometria.
- Geração assíncrona.
- Web Workers.
- Descarte de recursos GPU.
- Resolução dinâmica.
- Limitação adaptativa de partículas.

Evitar geração de grandes quantidades de objetos no thread principal.

Utilizar orçamentos por frame para criação e descarte de chunks.

## 86. OTIMIZAÇÃO MOBILE

Criar configurações específicas para celulares.

Reduzir quando necessário:

- Distância de renderização.
- Sombras.
- Resolução interna.
- Densidade de pedestres.
- Densidade de trânsito visual.
- Quantidade de partículas.
- Reflexos.
- Detalhamento de interiores.
- Qualidade de vegetação.

Implementar:

- Limite de FPS.
- Modo economia de bateria.
- Resolução adaptativa.
- Controle de uso de memória.
- Pausa adequada quando o aplicativo perder foco.
- Recuperação após perda de contexto WebGL.
- Gerenciamento de recursos em dispositivos com pouca memória.

Metas iniciais, condicionadas a testes:

- PC intermediário: 60 FPS.
- Celular intermediário: 30 FPS.
- Celular mais potente: até 60 FPS.

Não declarar metas atingidas sem benchmark.

## 87. CONFIGURAÇÕES

Criar menu de configurações.

Categorias:

- Gráficos.
- Áudio.
- Controles.
- Câmera.
- Interface.
- Acessibilidade.
- Jogabilidade.
- Dificuldade.
- Multiplayer.
- Armazenamento.

Presets gráficos:

- Muito baixo.
- Baixo.
- Médio.
- Alto.
- Ultra.

Implementar:

- Sensibilidade.
- Remapeamento.
- Campo de visão.
- Tamanho de texto.
- Legendas.
- Redução de movimento de câmera.
- Redução de efeitos luminosos.
- Contraste.
- Configurações para daltonismo.
- Volume individual.
- Interface touch personalizável.

## 88. SEGURANÇA E INTEGRIDADE

No multiplayer:

- Não confiar em valores financeiros enviados pelo cliente.
- Validar compras.
- Validar pagamentos.
- Validar inventários.
- Validar transferências.
- Validar propriedade de veículos.
- Validar estados de pedidos.
- Validar movimentação.
- Limitar frequência de mensagens.
- Sanitizar nomes.
- Sanitizar mensagens.
- Proteger contra duplicação de itens.
- Proteger contra pagamento duplicado.
- Controlar permissões empresariais.
- Registrar operações relevantes.

Não utilizar dinheiro real, apostas ou mecanismos financeiros reais.

## 89. TUTORIAL E EXPERIÊNCIA INICIAL

Criar tutorial interativo.

Ensinar:

- Movimentação.
- Câmera.
- Celular.
- Aplicativo.
- Aceitação de pedidos.
- GPS.
- Condução.
- Coleta.
- Entrega.
- Recebimento.
- Alimentação.
- Descanso.
- Manutenção.
- Pagamento de contas.

Utilizar instruções contextuais.

Permitir pular tutorial.

Criar seção de ajuda consultável pelo celular.

## 90. CONQUISTAS E ESTATÍSTICAS

Criar conquistas como:

- Primeira entrega.
- Dez entregas.
- Cem entregas.
- Mil entregas.
- Primeira motocicleta.
- Primeiro carro.
- Primeira casa.
- Primeira empresa.
- Primeiro funcionário.
- Primeiro contrato comercial.
- Primeira frota.
- Primeira plataforma própria.
- Um dia sem acidentes.
- Entregas em diferentes cidades.
- Avaliação máxima.
- Primeiro milhão fictício.

Registrar:

- Entregas realizadas.
- Entregas canceladas.
- Distância percorrida.
- Tempo trabalhado.
- Receita.
- Despesas.
- Lucro.
- Gorjetas.
- Acidentes.
- Combustível.
- Veículos adquiridos.
- Cidades visitadas.
- Empresas.
- Funcionários.

## 91. SISTEMA DE DIFICULDADE

Criar três configurações.

### Casual

- Menores despesas.
- Menor desgaste.
- Direção assistida.
- Prazos generosos.
- Menos eventos negativos.

### Equilibrado

- Economia moderada.
- Manutenção relevante.
- Prazos razoáveis.
- Simulação de vida moderada.
- Eventos variados.

### Simulação

- Despesas mais exigentes.
- Manutenção detalhada.
- Física menos assistida.
- Prazos mais rigorosos.
- Maior importância da gestão financeira.

Permitir personalização individual de sistemas.

## 92. FERRAMENTAS DE DESENVOLVIMENTO

Criar painel de depuração disponível somente em desenvolvimento.

Exibir:

- FPS.
- Tempo de frame.
- Draw calls.
- Triângulos.
- Chunks ativos.
- Memória estimada.
- Entidades.
- Veículos.
- Pedestres.
- Pedidos.
- Restaurantes.
- Estado econômico.
- Caminhos de navegação.
- Colisões.
- Estado de NPCs.
- Tickrate.
- Latência.
- Pacotes.

Criar comandos de desenvolvimento para:

- Teletransportar.
- Alterar horário.
- Alterar clima.
- Gerar pedidos.
- Gerar veículos.
- Testar economia.
- Testar regiões.
- Testar geração.
- Testar trânsito.
- Testar contratos.

Não disponibilizar esses comandos para jogadores comuns no multiplayer.

## 93. TESTES AUTOMATIZADOS

Implementar testes para:

- Geração determinística.
- Continuidade entre chunks.
- Conexões rodoviárias.
- Endereços.
- Navegação.
- Colisões.
- Física veicular.
- Trânsito.
- Pedestres.
- Geração de pedidos.
- Aceitação.
- Coleta.
- Entrega.
- Cancelamento.
- Pagamento.
- Gorjetas.
- Economia.
- Inventário.
- Compra de veículos.
- Financiamentos.
- Propriedades.
- Funcionários.
- Empresas.
- Persistência.
- Multiplayer.
- Reconexão.
- Permissões.
- Segurança.
- Funcionamento offline.

Criar testes de longa duração para verificar:

- Vazamentos de memória.
- Chunks que não são descarregados.
- Congestionamentos permanentes.
- NPCs presos.
- Pedidos impossíveis.
- Inflação excessiva.
- Duplicação de dinheiro.
- Empresas com lucro infinito por erro de simulação.

## 94. SIMULAÇÕES DE BALANCEAMENTO

Criar ferramentas headless para simular dias e meses do jogo sem renderização.

Executar diferentes perfis de jogadores:

- Casual.
- Entregador de bicicleta.
- Motoboy.
- Entregador de carro.
- Empresário.
- Proprietário de plataforma.

Medir:

- Receita.
- Despesas.
- Lucro.
- Tempo para adquirir veículos.
- Tempo para sair da moradia inicial.
- Tempo para criar empresa.
- Frequência de falência.
- Frequência de pedidos.
- Taxa de cancelamento.
- Viabilidade de contratos.

Ajustar economia com base nos resultados.

Não fabricar resultados de simulação.

## 95. ORDEM DE DESENVOLVIMENTO

Desenvolver em etapas verificáveis.

### Etapa 1 — Fundação

- Estrutura do projeto.
- Renderizador.
- Física.
- Personagem.
- Câmeras.
- Controles PC.
- Controles mobile.
- Interface inicial.

### Etapa 2 — Mundo procedural

- Terrenos.
- Chunks.
- Ruas.
- Quadras.
- Construções.
- Endereços.
- Carregamento assíncrono.

### Etapa 3 — Veículos

- Bicicleta.
- Motocicleta.
- Carro.
- Física.
- Animações.
- Entrada e saída.
- Câmeras veiculares.

### Etapa 4 — Entregas

- Smartphone.
- Aplicativo.
- Restaurantes.
- Pedidos.
- GPS.
- Coleta.
- Entrega.
- Pagamentos.

Ao final desta etapa deverá existir um ciclo completo de gameplay.

### Etapa 5 — Cidade viva

- Trânsito.
- Semáforos.
- Pedestres.
- Entregadores NPCs.
- Horários.
- Demanda.

### Etapa 6 — Simulação de vida

- Alimentação.
- Energia.
- Saúde.
- Moradias.
- Inventário.
- Contas.

### Etapa 7 — Economia e progressão

- Banco.
- Concessionárias.
- Oficinas.
- Combustível.
- Financiamentos.
- Veículos adicionais.
- Equipamentos.

### Etapa 8 — Eventos e ambientação

- Clima.
- Ciclo dia e noite.
- Eventos aleatórios.
- Áudio.
- Iluminação.
- Efeitos.

### Etapa 9 — Empresas

- Contratos.
- Funcionários.
- Frotas.
- Centros logísticos.
- Plataforma própria.

### Etapa 10 — Multiplayer

- Servidor.
- Salas.
- Sincronização.
- Persistência.
- Cooperação.
- Segurança.

A arquitetura multiplayer deverá ser considerada desde a primeira etapa, mesmo que a integração completa ocorra nesta fase.

### Etapa 11 — Finalização

- Otimização.
- Testes.
- Correções.
- PWA.
- Modo offline.
- Documentação.
- Build de produção.

## 96. CRITÉRIOS DE ACEITAÇÃO

O projeto somente poderá ser considerado completo quando for possível:

1. Abrir o jogo pelo navegador.
2. Criar um mundo com seed.
3. Criar personagem.
4. Explorar uma cidade tridimensional.
5. Viajar entre regiões.
6. Gerar novos chunks continuamente.
7. Alternar câmeras.
8. Jogar com teclado e mouse.
9. Jogar com controles touch.
10. Conduzir bicicleta.
11. Conduzir motocicleta.
12. Conduzir carro.
13. Utilizar o celular.
14. Receber ofertas.
15. Aceitar pedidos.
16. Utilizar GPS.
17. Coletar encomendas.
18. Entregar encomendas.
19. Receber pagamentos.
20. Receber avaliações.
21. Comprar equipamentos.
22. Comprar veículos.
23. Abastecer.
24. Realizar manutenção.
25. Alimentar o personagem.
26. Dormir.
27. Pagar contas.
28. Comprar ou alugar imóveis.
29. Interagir com NPCs.
30. Encontrar trânsito funcional.
31. Jogar sob diferentes condições climáticas.
32. Criar empresa.
33. Contratar funcionários.
34. Gerenciar frota.
35. Executar contratos comerciais.
36. Criar plataforma própria.
37. Salvar e carregar progresso.
38. Jogar offline após instalação do cache.
39. Criar sala privada.
40. Convidar amigos.
41. Jogar simultaneamente no mesmo mundo.
42. Cooperar economicamente.
43. Reconectar sem perder progresso.
44. Executar o jogo em computadores e celulares compatíveis.
45. Utilizar exclusivamente conteúdo audiovisual gerado por código.

## 97. ENTREGA TÉCNICA

Entregar:

- Código-fonte completo.
- Cliente web.
- Servidor multiplayer.
- Sistema procedural.
- Gerador de personagens.
- Gerador de veículos.
- Gerador de construções.
- Sistema de trânsito.
- Sistema de entregas.
- Sistema econômico.
- Aplicativos virtuais.
- Sistema empresarial.
- Modo offline.
- PWA.
- Testes.
- Documentação.
- Dockerfile.
- Docker Compose.
- Configurações de desenvolvimento.
- Configurações de produção.

Criar comandos equivalentes a:

```bash
npm install
npm run dev
npm run build
npm run start
npm run test
npm run test:e2e
npm run benchmark
```

O comando de desenvolvimento deverá iniciar cliente e servidor de maneira conveniente.

Documentar como acessar pelo celular conectado à mesma rede local.

Documentar como publicar o cliente web e o servidor multiplayer em infraestrutura compatível com WebSockets persistentes.

Utilizar HTTPS e WSS em produção.

## 98. INSTRUÇÕES FINAIS PARA O CODEX

Antes de iniciar:

1. Examinar o repositório existente.
2. Identificar dependências disponíveis.
3. Definir arquitetura.
4. Criar ROADMAP.md.
5. Criar PROGRESS.md.
6. Criar documentação de decisões técnicas.
7. Implementar a primeira etapa.

Não responder apenas com explicações.

Criar efetivamente os arquivos do projeto.

Executar comandos.

Testar.

Corrigir erros.

Manter o projeto funcional.

Registrar no PROGRESS.md:

- Funcionalidades concluídas.
- Funcionalidades parcialmente concluídas.
- Funcionalidades pendentes.
- Testes executados.
- Resultados reais.
- Bugs conhecidos.
- Limitações.
- Próximas tarefas.

Não remover requisitos silenciosamente.

Não considerar funcionalidades incompletas como concluídas.

Não interromper definitivamente o desenvolvimento após criar uma demonstração visual.

Caso os limites de execução impeçam concluir todas as etapas em uma sessão, finalizar a etapa atual em estado executável e registrar exatamente o ponto de continuação.

Priorizar inicialmente um ciclo completo e jogável de entrega, depois expandir os demais sistemas.

O objetivo final é criar um simulador de entregas, direção, vida e empreendedorismo em mundo aberto tridimensional praticamente infinito, desenvolvido exclusivamente por código, jogável offline e multiplayer privado em computadores e celulares.

Comece agora a implementação real do projeto NA CORRERIA — DELIVERY SIMULATOR.