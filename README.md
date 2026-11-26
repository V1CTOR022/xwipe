# Xwipe

Extensão para Chrome, Edge e Firefox que apaga seus posts, respostas e retweets do X pela interface, direto do seu perfil.

- Velocidade lenta, normal, rápida ou ajustável
- Filtro por período (mais antigos que 1 mês, 6 meses, 1 ano ou uma data)
- Aviso de confirmação e botão Parar
- Painel de progresso na própria página
- Português, inglês, espanhol e russo
- Sem coleta de dados. Veja a [política de privacidade](PRIVACY.md)

## Instalar (a partir do código)

**Chrome / Edge**
1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` (ou `edge://extensions`) e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta do projeto.

**Firefox**
1. Abra `about:debugging#/runtime/this-firefox`.
2. Clique em **Carregar extensão temporária** e escolha o `manifest.json`.

## Usar
1. Abra seu perfil em `x.com/seu_usuario` (aba **Posts**) e depois repita em **Respostas**.
2. Clique no ícone da extensão, escolha a velocidade e o período e clique em **Iniciar**.
3. Confirme o aviso. **A exclusão é irreversível.** Use **Parar** quando quiser.

## Limites
- A timeline do X só carrega cerca de 3.200 posts. Para os mais antigos, é preciso usar o arquivo de dados do X.
- Mantenha o intervalo em 2,5 s ou mais para evitar bloqueio temporário da conta.
- Se o X mudar a estrutura da página (`data-testid`), os seletores em `content.js` precisam ser ajustados.
- Não é afiliado ao X Corp. O uso é por sua conta e risco, e a automação pode ir contra os termos do X.

## Autor
[@vargaskoss](https://x.com/vargaskoss)

## Licença
[MIT](LICENSE)
