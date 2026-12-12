# SEI Batch

[![DOI da versão 0.3.1](https://zenodo.org/badge/DOI/10.5281/zenodo.25109814.svg)](https://doi.org/10.5281/zenodo.25109814)

[**Baixar SEI Batch v0.3.1 para instalação**](https://github.com/ivanpereiramarques/sei-batch/releases/download/v0.3.1/SEI_Batch_v0.3.1.zip) · [Notas da versão](https://github.com/ivanpereiramarques/sei-batch/releases/tag/v0.3.1) · [Manual](LEIA-ME.txt)

Órgãos públicos brasileiros usam o [Sistema Eletrônico de Informações (SEI)](https://www.gov.br/gestao/pt-br/assuntos/gestaoeinovacao/informacoes-sistemas-e-servicos-de-gestao/processo-eletronico-nacional/conteudo/SEI) para criar, assinar e encaminhar documentos em processos administrativos.

O **SEI Batch** é uma extensão de navegador para incluir vários PDFs no mesmo processo. Você revisa os dados em uma única fila. A extensão preenche o formulário do SEI, anexa cada PDF original como documento externo e procura o novo documento na árvore antes de passar ao seguinte.

Esta versão funciona em `https://sei.sgb.gov.br/`. O projeto é independente e não tem homologação oficial do Serviço Geológico do Brasil (SGB). Verifique as normas de TI da sua instituição antes de instalar e usar a extensão.

> [!IMPORTANT]
> **Incluir lote no processo aberto** salva os documentos no SEI sem pedir confirmação para cada arquivo. Antes de clicar, confira o número do processo, todos os PDFs, os metadados e o nível de acesso. Interromper o lote não desfaz um salvamento já iniciado.

## Demonstração

[![SEI Batch — quatro notas fiscais em um processo. Assista à demonstração com legendas em português e inglês.](docs/sei-batch.svg)](https://ivanpereiramarques.github.io/#sei-batch)

[**Assistir com legendas · 1 min 22 s**](https://ivanpereiramarques.github.io/#sei-batch) · [Baixar MP4](https://github.com/ivanpereiramarques/sei-batch/raw/refs/heads/main/docs/sei-batch.mp4) · [English subtitles](docs/sei-batch.en.vtt) · [Legendas em português](docs/sei-batch.pt-BR.vtt)

O vídeo mostra a revisão de quatro notas fiscais, o preenchimento automático do formulário e a confirmação dos quatro documentos no SEI. A gravação original está em tempo real. No site, escolha as legendas em português ou inglês no player.

**English** · Brazilian public agencies use SEI (*Sistema Eletrônico de Informações*, or Electronic Information System) to manage administrative case files. SEI Batch is an independent browser extension that works only on the Geological Survey of Brazil’s SEI site. The [demo with English subtitles](https://ivanpereiramarques.github.io/#sei-batch) shows how to review four invoices in one queue and file each PDF as a separate document in the same case.

## Instalação

1. Baixe o [ZIP da versão 0.3.1](https://github.com/ivanpereiramarques/sei-batch/releases/download/v0.3.1/SEI_Batch_v0.3.1.zip) e extraia a pasta para um local permanente.
2. Abra `chrome://extensions/`, `edge://extensions/` ou `brave://extensions/`. Desative versões anteriores do SEI Batch.
3. Ative **Modo do desenvolvedor** e escolha **Carregar sem compactação** (*Load unpacked*).
4. Selecione a pasta `sei_batch_v0.3.1` que contém `manifest.json` e recarregue a página do SEI.

## Como usar

1. Abra o processo de destino, expanda a árvore e feche eventuais formulários de inclusão.
2. Abra **SEI Batch v0.3.1** e arraste os PDFs para o painel. Arquivos idênticos entram uma vez na fila.
3. Revise o tipo, a data e o nome de cada documento na árvore. Verifique se o original é nato-digital e se a hipótese de acesso sugerida se aplica. Trate documentos digitalizados pelo fluxo manual do SEI.
4. Confira o processo e clique em **Incluir lote no processo aberto**. Mantenha a página aberta no mesmo processo.
5. Confira os documentos na árvore e, se precisar de um registro, selecione **Exportar relatório CSV** antes de recarregar a página.

| Situação | Como proceder |
| --- | --- |
| Um campo aparece em amarelo | Complete ou corrija a informação no painel. Revise também as sugestões já preenchidas. |
| O lote parou antes de salvar | Descarte o formulário pendente com **Voltar** no SEI. No mesmo processo, escolha **Retomar fila** e inicie a inclusão novamente. |
| O painel indica **Salvamento incerto** | Exporte o CSV e confira a árvore. Após recarregar, importe apenas os arquivos que faltam. |
| O painel indica possível duplicidade | Compare o tipo e o nome com os documentos já presentes. Essa verificação depende da árvore visível. |

## Leitura local e privacidade

O leitor procura texto em PDFs de até 25 MiB. Ele reconhece, por exemplo, datas de emissão de notas fiscais e datas de viagens em recibos da Uber. Datas conflitantes ficam para revisão. PDFs protegidos ou sem texto legível podem exigir preenchimento manual. Não há OCR.

A extensão lê os documentos no navegador. A inclusão envia os originais ao SEI pelo formulário nativo. O valor em reais é opcional, editável e serve apenas para a soma local e o relatório. A extensão não assina documentos, não tramita processos e não calcula RAC, RAD ou diárias.

A fila fica na memória da página. O CSV pode conter nomes de arquivos, identificadores do processo, valores e hashes SHA-256. Guarde-o em local autorizado. Ao relatar um problema, use exemplos fictícios e remova dados de pessoas e processos.

## Testes

O autor testou a versão 0.3.1. Para verificar o leitor com dados fictícios, execute `node --test tests/pdf-local.test.cjs` na raiz do repositório com Node.js 22. Os testes locais não acessam o SEI.

## Como citar

Marques, I. P. (2026). *SEI Batch* (v0.3.1) [Software]. Zenodo. [https://doi.org/10.5281/zenodo.25109814](https://doi.org/10.5281/zenodo.25109814)

Para citar o projeto como um todo, use o [DOI de todas as versões](https://doi.org/10.5281/zenodo.25109813).

**Ivan Pereira Marques** · [ORCID](https://orcid.org/0000-0001-7817-3831) · [Metadados de citação](CITATION.cff) · [GNU GPL versão 3 somente](LICENSE)
