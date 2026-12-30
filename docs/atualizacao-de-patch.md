# Atualização de patch — checklist

Passo a passo para virar o BuildCerta WR de um patch para o outro
(ex.: 7.3i → 8.0, previsto para o começo de janeiro de 2027 —
confirmar a data e o conteúdo nas notas oficiais, nunca de memória).

Regra que vale para tudo aqui: **só entra o que as notas oficiais do
patch ou o cliente do jogo confirmam**. Nada de mudança, preço ou
troca de build inventada ou copiada de rumor. Se o patch não trocou
build nenhuma, `trocasDeBuild` fica `[]` e o bloco "o que mudou na
sua build" simplesmente não aparece — isso é o comportamento certo.

## 1. Conferir as notas oficiais

- [ ] Abrir as notas oficiais do patch novo no site do Wild Rift e
      guardar a URL: ela vira `mudancasPatch.fonte` nos dados.
- [ ] Anotar a data de publicação das notas: vira
      `mudancasPatch.publicadoEm` (`AAAA-MM-DD`) e `atualizadoEm`.
- [ ] Ler a lista inteira separando: campeões novos/removidos,
      ajustes de campeão, itens novos/removidos/renomeados, preços
      que mudaram e qualquer troca que afete build núcleo.

## 2. Atualizar campeões, itens e preços

Os dados são gerados por `scripts/gerar-dados.py` — edite o script e
regenere, não edite o JSON na mão.

- [ ] Campeões: entraram/saíram da lista, rotas mudaram, arquétipo
      ou traços (cura, escudo, CC, tanque, explosão, poke) mudaram.
- [ ] Itens: novos entram no catálogo com nome em pt-BR e explicação
      simples; removidos/renomeados saem de builds núcleo,
      situacionais, botas por problema e sobrevivência.
- [ ] Preços em ouro conferidos item a item (notas oficiais quando
      citam, cliente do jogo para o resto). Preço sem confirmação
      não entra.
- [ ] Balanceamento: substituir o conjunto do patch anterior pelo
      do patch novo em `BALANCEAMENTO_CAMPEOES` e
      `BALANCEAMENTO_ITENS` (os selos dizem "neste patch", então
      mudança velha não pode ficar marcada). Tipo é `buff`, `nerf`
      ou `ajuste`; resumo em linguagem simples, com o número quando
      a nota oficial traz número.
- [ ] Builds núcleo e situacionais afetadas pelas mudanças acima:
      se um item do núcleo foi nerfado/removido ou um item novo
      entra no lugar, ajustar o núcleo no script.

## 3. Registrar as trocas de build (`trocasDeBuild`)

Para cada campeão cuja build base trocou um item por causa do patch,
registrar uma troca em `mudancasPatch.trocasDeBuild`. É isso que faz
o bloco "o que mudou na sua build" aparecer antes da ordem de compra
para quem lembrava da build antiga.

Formato de cada troca:

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `campeaoId` | sim | id do campeão em `dados.campeoes` |
| `rotaId` | não | id em `dados.rotas`; sem rota, vale para todas. A rota precisa ser uma que o campeão joga |
| `patchAnterior` | sim | patch em que a build antiga valia (ex.: `"7.3i"`) |
| `patchAtual` | não | se vier, tem que ser o `dados.patch` novo (ex.: `"8.0"`) |
| `saiu` | sim | id em `dados.itens` do item que saiu da build |
| `entrou` | sim | id em `dados.itens` do item que entrou no lugar |
| `motivo` | sim | frase simples do porquê, para iniciante |

Exemplo **só de formato, com ids fictícios** — não cole como está e
não trate como mudança real do 8.0 (a validação rejeita id
inexistente, então ele nem passaria):

```json
{
  "campeaoId": "sivir",
  "rotaId": "dragao",
  "patchAnterior": "7.3i",
  "patchAtual": "8.0",
  "saiu": "item-antigo-exemplo",
  "entrou": "item-novo-exemplo",
  "motivo": "Exemplo de formato: o item novo rende mais agora."
}
```

- [ ] Cada troca registrada confere com a build que o motor monta
      hoje: o item que `entrou` está na ordem de compra atual do
      campeão/rota e o que `saiu` não está (a interface confere
      isso de novo e esconde troca que não bate, mas o registro
      certo é responsabilidade de quem atualiza).
- [ ] Nenhuma troca duplicada nem duas trocas tirando o mesmo item
      para lugares diferentes no mesmo campeão/rota.

> Atenção ao regenerar: `scripts/gerar-dados.py` monta
> `mudancasPatch` sem `trocasDeBuild`. Na virada, inclua o campo no
> dicionário `mudancasPatch` do script, senão a regeneração apaga as
> trocas registradas:
>
> ```python
> "trocasDeBuild": [
>   # trocas reais confirmadas, no formato da tabela acima;
>   # lista vazia se o patch não trocou build nenhuma
> ],
> ```
>
> Se esquecer, a conferência do passo 5 e os testes reprovam —
> `trocasDeBuild` ausente é erro, não passa em silêncio.

## 4. Gerar os dados do patch novo

- [ ] No `scripts/gerar-dados.py`: atualizar `dados.patch`,
      `atualizadoEm`, `mudancasPatch.fonte`, `publicadoEm`,
      balanceamento, `trocasDeBuild` (passo 3) e o destino para
      `src/data/patch-<patch-novo>.json`.
- [ ] Rodar `python3 scripts/gerar-dados.py` e conferir a saída
      (quantidade de campeões por rota).
- [ ] Trocar o import dos dados para o arquivo novo em `src/App.jsx`
      e nos testes (`grep -rn "patch-" src test` acha todos) e
      remover o JSON do patch antigo no mesmo PR, para não sobrar
      arquivo velho confundindo a próxima virada.
- [ ] Campeão ou item novo pede ícone: rodar
      `python3 scripts/gerar-icones.py` e conferir o mapa.

## 5. Conferir o changelog e rodar os testes

- [ ] `npm run conferir-patch` — valida fonte, data, selos de
      balanceamento e `trocasDeBuild` contra campeões/rotas/itens
      existentes. Erro aqui é para corrigir no script e regenerar,
      nunca para ignorar.
- [ ] `npm test` — suíte inteira verde, incluindo a validação do
      changelog e o bloco "o que mudou".
- [ ] `npm run lint` e `npm run build` sem erro.

## 6. Atualizar o selo de patch

- [ ] O selo "Verificado no patch X" da tela da build lê
      `dados.patch`: ele muda sozinho quando os dados novos entram.
      Confira que o número do selo é o do patch conferido nos
      passos acima — selo novo só depois de dados conferidos, nunca
      antecipado para "parecer atualizado".

## 7. Publicar e verificar produção

- [ ] Branch, PR descrevendo o que o patch mudou (com a fonte
      oficial) e merge na `main`.
- [ ] Em produção (buildcerta-wr.vercel.app): página carrega,
      imagens dos campeões/itens aparecem, selo mostra o patch novo.
- [ ] Montar a build de um campeão com troca registrada e conferir
      o bloco "o que mudou na sua build" antes da ordem de compra;
      campeão sem troca não mostra bloco nenhum.
- [ ] Conferir no celular (largura mobile), que é onde a maioria usa.
