# Pesquisa da Academia do Bilhar

Pesquisa sobre os episódios da Academia do Bilhar. HTML, CSS e JavaScript puros, sem build, hospedada no GitHub Pages.

As respostas vão para um Google Apps Script, que guarda tudo numa planilha e manda um `.csv` com todas as respostas para o e-mail do dono dela.

## Ligar o recebimento

1. Crie uma planilha em [sheets.new](https://sheets.new), logado na conta que vai receber os e-mails.
2. Abra **Extensões > Apps Script**, apague o que estiver lá e cole o conteúdo de [`apps-script/Codigo.gs`](apps-script/Codigo.gs). Salve.
3. Escolha a função `testarEmail`, clique em **Executar** e autorize. Um e-mail de teste deve chegar.
4. Clique em **Implantar > Nova implantação**, tipo **App da Web**. Em "Executar como", escolha você. Em "Quem pode acessar", escolha **Qualquer pessoa** (não a opção "com Conta do Google").
5. Copie o endereço que termina em `/exec` e cole em `ENDERECO`, no começo do `script.js`.

Se mudar o `Codigo.gs` depois, use **Implantar > Gerenciar implantações > Editar > Nova versão**. Assim o endereço continua o mesmo.
