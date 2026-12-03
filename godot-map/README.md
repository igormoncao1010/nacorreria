# Mapa editável de Na Correria para Godot

Projeto 3D em formato nativo do Godot 4. Abra a pasta **godot-map** pelo Project Manager e escolha `project.godot`. A cena inicial reúne as quatro cidades na grade regional 16×16.

## Cidades editáveis

Em `Cidades/`, abra qualquer cena para editar aquela cidade isoladamente. Cada construção é um nó `Node3D` com componentes `MeshInstance3D` nomeados (corpo, telhado, janelas, porta e placa); você pode selecionar o nó pai, duplicar com **Ctrl+D**, mover pelo gizmo e trocar cores/tamanhos no Inspector. Ruas, calçadas, faixas, semáforos e praças também ficam em grupos separados.

- Centro Novo: 200 casas e 150 prédios, organizados em núcleo comercial e bairros residenciais.
- Cidade Aurora, Cidade de Cima e Cidade do Sol: vias e construções distribuídas conforme a malha atual do jogo.
- `Prefabs/` contém `Casa_Pequena.tscn`, `Predio_Comercial.tscn` e `Quadra_Residencial.tscn` para arrastar para uma cidade ou duplicar.

## Montar bairros

Para agrupar uma quadra nova, duplique construções, selecione os nós e use **Ctrl+G** para agrupá-los em um novo `Node3D`. Salve o grupo como cena para reutilizar em outra cidade. O arquivo `Mapa_16x16.tscn` posiciona as cidades no mapa inteiro; abrir uma cena de `Cidades/` permite trabalhar numa cidade sem navegar pelo mapa todo.

As casas e prédios foram criados como primitivas editáveis do Godot. O mapa mantém os eixos das ruas e as quantidades solicitadas em Centro Novo, e não depende de addons.
