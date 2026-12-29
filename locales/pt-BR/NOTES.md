# Notas de português do Brasil (`pt-BR`)

## Situação

- Pacote completo com os cinco arquivos (`interface.json`, `countries.json`,
  `questions.json`, `facts.json` e `narration.json`) para **Adivinhe a
  Bandeira**.
- Todas as chaves estáveis, códigos de país, IDs de região e de idioma,
  marcadores e a distinção de capital/sede de governo (`ps`, `nr`, `ch`) foram
  preservados do espanhol. Nenhuma fala ou gravação em espanhol é usada como
  substituta.
- A narração usa uma única voz provisória, `pt0` (`Português do Brasil`), que
  não reutiliza IDs de voz espanhóis. Ainda não há arquivos de áudio gravados;
  os scripts precisam de revisão de pronúncia antes da produção.

## Decisões de pronúncia e narração

- As respostas de letra inicial e de quantidade de letras são derivadas do nome
  localizado de jogo em `countries.json` pelo runtime. Por exemplo, `de` é
  **Alemanha** (8 letras) e a capital de `eg` é **Cairo**, iniciada por **C**.
  Espaços, hífens e apóstrofos não contam.
- Os nomes das letras devem ser lidos em português do Brasil (`A` = “á”, `B` =
  “bê”, `C` = “cê”, `H` = “agá”, `L` = “éle”, `M` = “ême”, `N` = “êne”, `R` =
  “erre”, `S` = “esse”, `X` = “xis”, `Y` = “ípsilon”, `Z` = “zê”). O alfabeto
  fixo do manifesto inclui letras acentuadas que podem não aparecer como
  iniciais nos nomes atuais; revisar a leitura antes de gravar.
- Anos (`{year}`) devem ser lidos como anos do calendário (“mil novecentos e
  noventa e quatro”, “dois mil e vinte e três”). Números usam separadores
  `pt-BR`; por exemplo, `110.000` lê-se “cento e dez mil”.
- `km²` é mantido compacto na interface e nos cartões. Na locução, ler
  “quilômetros quadrados”.
- Domínios devem ser soletrados (por exemplo, `.br` = “ponto bê erre”), não
  lidos como palavras.
- A frase de moeda usa o modelo `A moeda é o {currency}.`; os nomes de moeda
  foram escritos para funcionar com o artigo masculino, incluindo
  `rufiyaa das Maldivas` e `paʻanga tonganês`. Revisar a naturalidade e a
  pronúncia dessas duas formas e de `ngultrum`, `lilangeni` e `tala`.
- `wrongTrue` e `wrongFalse` usam as palavras dos botões (`verdadeiro`/`falso`)
  em “A resposta é verdadeiro/falso.”, espelhando o esquema. Revisar se o time
  prefere uma formulação mais conversacional.

## Escolhas de nomes e aliases para revisão

- `mm`: nome canônico **Mianmar** (7 letras), com `Birmânia` como alias de
  busca. Confirmar a preferência editorial antes da gravação.
- `ci`: **Costa do Marfim**, com `Côte d'Ivoire` como alias.
- `cv`, `tr`, `by`, `cz`, `pw`, `sc`, `sz`, `md`, `kg` e `ke` têm formas
  alternativas de busca (por exemplo, `Tchéquia`/`República Tcheca`,
  `Belarus`/`Bielorrússia`, `Essuatíni`/`Eswatini`/`Suazilândia`). Confirmar as
  formas principais antes de publicar.
- `gq`: capital traduzida como **Cidade da Paz** (o espanhol traz `Ciudad de
  la Paz`). Confirmar se o nome oficial em português deve ser mantido assim ou
  em outra forma.
- `kw`: **Cidade do Kuwait**; `us`: **Washington** (com `EUA` e `Estados
  Unidos da América` nos aliases); `ki`: **Tarawa do Sul**; `ad`:
  **Andorra-a-Velha**; `bt`: **Thimbu**; `ge`: **Tbilisi**; `ua`:
  **Kiev**. São escolhas de estilo para revisão editorial.
- `ps` mantém a capital/seat **Ramallah**, `nr` mantém **Yaren** e `ch` mantém
  **Berna**; a interface usa **Sede do governo** para essas três entradas.
- Anomalias da fonte foram preservadas: `be` lista o ID de idioma `german` e
  `ch` lista `french`; `sz` mantém `Lobamba` como capital. Auditar com a fonte
  antes da publicação.

## Nomes de patrimônios e moedas para auditoria

- Os nomes dos patrimônios seguem, em geral, formas estabelecidas em português
  ou o nome próprio original quando não há tradução consagrada. Revisar com
  fluência contra a fonte da UNESCO, especialmente: `gm` (usado `Ilha Kunta
  Kinteh e sítios relacionados`, nome atual em inglês, enquanto o espanhol
  ainda traz a Ilha James), `tg` (`Koutammakou` em vez de `Kutammaku`), `py`
  (`Jesús de Tavarangue`), `st` (`As Roças de São Tomé e Príncipe...`),
  `ci` (`Cidade Histórica de Grand-Bassam`), `mh` (`Atol de Bikini`, forma
  curta), `sa` (`‘Uruq Bani Ma’arid`), `ne` (`Aïr` e `Ténéré`), `na` (`Mar de
  Areia do Namibe`), `vn` (`My Son`) e `ie` (`Skellig Michael`).
- Moedas para auditar: `mv` (`rufiyaa das Maldivas`), `to` (`paʻanga
  tonganês`), `ws` (`tala samoano`), `bt` (`ngultrum butanês`), `sz`
  (`lilangeni suazi`) e `gq` (`franco CFA da África Central`).
- `va` mantém `money: "euro"` para o fato alternativo de população ausente,
  assim como o espanhol. Os padrões de `null`/moeda coincidem com a referência.

## Pendências

- Ainda não existem gravações em `public/audio` para a voz `pt0`; a interface
  informará que a narração não está disponível até que gravações revisadas
  sejam produzidas com as chaves estáveis.
- Reexecutar `node --test localization.test.mjs` após qualquer alteração e
  revisar pronúncia, nomes de países/capitais, patrimônios e moedas com uma
  pessoa falante nativa antes da publicação.
