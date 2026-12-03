# Mapa editável de Na Correria para Godot

Abra esta pasta no Godot 4 escolhendo project.godot. Mapa_16x16.tscn coloca as quatro cidades no mapa regional; em Cidades/ cada cidade também pode ser aberta e editada isoladamente.

## Modelos

Casas, prédios, pontos públicos, estádio, árvores, parques e ruas são instâncias dos modelos 3D exportados em Models/. Selecione um nó, use Ctrl+D e mova pelo gizmo. Models/manifest.json relaciona os nomes aos GLBs.

Semáforos e postes continuam temporariamente montados com formas simples, conforme autorizado. O terreno é uma superfície básica para sustentar as cidades.

## Cidades e quadras

- Centro Novo: 300 casas e 148 prédios.
- Cidade Aurora: 150 casas e 300 prédios.
- Cidade de Cima: 275 casas e 70 prédios.
- Cidade do Sol: 275 casas e 70 prédios.
- Total: 1.000 casas.

Em cada cidade, os conjuntos ficam sob Edificios/Conjuntos; ruas, semáforos e praças têm grupos próprios. Prefabs/ contém modelos prontos de casa, prédio comercial e quadra residencial. Duplique uma quadra ou agrupe modelos em um Node3D para criar um bairro.
