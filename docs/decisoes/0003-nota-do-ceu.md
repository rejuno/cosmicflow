# 0003. A nota do céu multiplica, em vez de somar

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A primeira fórmula **somava** as nuvens (70%) e a escuridão (30%). Com o céu 80% coberto e sem Lua, a nota era 4,4, "céu médio". O cliente iria até lá e quase não veria estrelas.

Os testes passavam, porque conferiam a conta, e não se ela fazia sentido para quem usa.

## As opções

| Noite | Somar (antes) | **Multiplicar** |
|---|:---:|:---:|
| Limpa, sem Lua | 10 | **10** |
| Limpa, Lua cheia a noite toda | 7 | **5,5** |
| 50% de nuvens, sem Lua | 6,5 | **5,7** |
| 80% de nuvens, sem Lua | 4,4 | **2,8** |
| 100% de nuvens, sem Lua | 3 | **0** |

Também pensamos em multiplicar com um peso menor para a Lua. Mais noites ficariam "boas", mas o cliente poderia se decepcionar com o céu claro.

## A escolha

Nuvem é cortina: se está fechada, não importa se o quarto está escuro.

```text
nota = 10 × (parte do céu sem nuvens)^0,8 × (1 − 0,45 × Lua)
```

"Lua" é a parte iluminada vezes a parte da noite em que ela está no céu.

| Faixa | Nota |
|---|---|
| Bom | 7 ou mais |
| Médio | de 4 até 6,9 |
| Fechado | abaixo de 4 |

Os pesos e os limites ficam só em `backend/src/domain/skyScore.ts`, e a API devolve a nota e a faixa juntas. Com o mesmo céu, a demonstração e o servidor dão a mesma nota.

## O que perdemos

- Uma noite limpa de Lua cheia vira "céu médio", mesmo sendo bonita para ver a Lua.
- É um **modelo simples**, não ciência exata. Os pesos foram escolhidos por bom senso, sem medir o céu. Poluição luminosa, umidade e altura das nuvens ficam de fora.
- A demonstração não calcula quanto tempo a Lua fica no céu: ela conta a Lua a noite toda.

## Quando rever

Quando houver relatórios dos guias suficientes para comparar a nota com o céu que apareceu.
