---
name: prototipo-ao-codigo
description: Use quando o usuário quiser transformar um protótipo aprovado (Claude Design) em front-end real fiel, via arquivo de prompts em etapas (SDD + TDD) para Claude Code/Cowork.
---

# Do protótipo ao código

Objetivo: a tela implementada fica igual ao protótipo aprovado. O fluxo tem quatro partes, nesta ordem: perguntas sobre o projeto, protótipo no Claude Design com registro de decisões, prints dos estados, e arquivo de prompts em etapas seguindo SDD e TDD. Depois, quando o usuário trouxer os relatórios do Claude Code, a skill conduz as divergências (parte 5). Nada de PR, Git ou teste com dado real faz parte desta skill.

## Princípio

O protótipo aprovado e os prints são a fonte de verdade visual. A spec escrita descreve o protótipo em texto; os testes garantem estrutura, comportamento e acessibilidade; a comparação de capturas com os prints garante a aparência. Toda decisão visual é anotada e entra no prompt, para o Claude Code não decidir sozinho.

## 1. Perguntar só o que falta saber

Antes de qualquer coisa, descubra (lendo o repositório quando possível, perguntando só o que não der): tecnologia e framework; repositório e pasta; comandos de teste, lint, typecheck e e2e; quem acessa a tela (papéis); contrato/dados da tela; componentes compartilhados e tokens de design que já existem; se há spec formal (ex.: OpenSpec) e como validar; o que está fora do escopo. Se o usuário já deu tudo, não repita perguntas.

## 2. Protótipo no Claude Design, anotando cada decisão

- Crie o protótipo no tipo Design (frames .dc.html + canvas). Se o usuário disser que vai rodar o próprio prompt de Design, espere.
- Frames: tela normal clara e escura (largura fixa de desktop), estreita (celular), carregando, erro, vazio e variantes de componentes/textos que mudem. Sem barra de rolagem horizontal; colunas fluidas com mínimos.
- Mostre, receba os ajustes e itere. Mantenha um arquivo de decisões corrido: cada mudança pedida pelo usuário, com o motivo.
- Não mude escopo por conta própria (paginação, filtros, tema, ícones novos): pergunte.
- Não escreva prompt nenhum até o usuário dizer que o protótipo está aprovado.

## 3. Prints

Com o protótipo aprovado, entregue a lista numerada dos prints (um por frame, com nome de arquivo sugerido, ex.: 01-normal-claro, 02-normal-escuro, 03-estreita, 04-carregando, 05-erro, 06-vazio, 07-variantes), dizendo o que cada um mostra e como tirá-lo (frame aberto em tela cheia). Eles são anexados só nos prompts de spec e de Green visual.

## 4. Arquivo de prompts (.md), seguindo SDD e TDD

Gere um arquivo único, com o comando notepad para abri-lo. Estrutura: SDD (spec primeiro) e TDD (Red, Green, Refactor). Cada prompt tem cabeçalho em português com Modelo, Esforço, Por que (justifique a escolha), O que os testes cobrem, Sinal para trocar de modelo e Anexar. O texto colável (entre COLE A PARTIR DAQUI e FIM DO PROMPT) é em inglês, sem instruções de didática, e termina com STOP.

Prompts, um por vez, com parada entre eles:

1. Atualizar a spec para o protótipo (SDD). Sonnet Alto. Requisitos e cenários, tabela de tokens, lista de divergências; sem código. Anexa todos os prints.
2. Red. Sonnet Alto. Testes que falham pelo motivo certo, sem código de produção.
3. Green A, parte não visual. Sonnet Alto. Tipos, API, query, formatação, rota e menu.
4. Green B, parte visual. Opus Alto, apenas porque precisa decidir o que os testes não cobrem. Componentes, estilos, estados e comparação de capturas com os prints. Anexa todos os prints.
5. Refactor. Sonnet Médio. Sem mudança visual; comprovar com marcação renderizada idêntica antes e depois.
6. Consolidação. Sonnet Médio. Rodar as verificações completas e atualizar a documentação da change.

Blocos obrigatórios nos prompts:

- Lista dos prints na ordem e para que serve cada um. "Os prints são a fonte de verdade visual. Se um print e o texto/spec discordarem, ou se o código existente impedir algo, pare e liste a divergência com a opção que você recomenda; não escolha sozinho."
- Todas as decisões visuais anotadas na fase 2 (colunas, textos exatos, estados, tons, ordem) e o que está fora do escopo.
- Mapeamento para os tokens e componentes que o repositório já tem: não criar token novo; reportar cada mapeamento e o contraste calculado.
- Componentes compartilhados só de forma aditiva, com testes de guarda dos layouts existentes; não restilizar o que afeta outras telas nem mudar páginas existentes que o usuário disse manter.
- Testes não afirmam pixels; o layout é coberto por Playwright (overflow, tabela vs cartões, centralização, axe), incluindo simular barra de rolagem clássica de 17 px quando houver tabela larga, e a conta de que a largura mínima cabe.
- Comparação: capturas em pasta fora do repositório, por estado e tema, listando toda diferença restante.
- Não editar nem enfraquecer testes do Red; sem comandos de Git que mudem estado; parar ao fim de cada etapa.
- Dados do protótipo são maquete: regras da spec (formatos, textos) prevalecem; o relatório deve dizer onde isso gerou diferença.

## 5. Relatórios e divergências são decisão do usuário

A cada prompt, o Claude Code devolve um relatório. Ele mostra as diferenças entre o protótipo (os prints) e o que dá para implementar no código real (spec, componentes e tokens existentes, testes): cor sem token, largura que não cabe, texto do print diferente da spec, componente compartilhado que mudaria outras telas, e o que ficou diferente nas capturas. O Claude Code não escolhe sozinho. Quem decide é o usuário.

Quando o usuário trouxer o relatório: explique com didática em português (tabelas antes/depois), liste cada divergência com as opções e uma recomendação justificada, deixe claro que a decisão é dele, e depois dê uma mensagem curta em inglês para ele colar de volta no mesmo chat do Cowork com as decisões. Em seguida indique o próximo prompt do arquivo.
