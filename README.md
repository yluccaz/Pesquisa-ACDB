# Pesquisa da Academia do Bilhar

Pesquisa sobre os episódios da Academia do Bilhar. HTML, CSS e JavaScript puros, sem build, hospedada no GitHub Pages.

As respostas vão para um Google Apps Script, que guarda tudo numa planilha e manda um `.csv` com todas as respostas para o e-mail do dono do script.

## Ligar o recebimento

1. Abra [script.new](https://script.new), logado na conta que vai receber os e-mails. Apague o que estiver lá, cole o conteúdo de [`apps-script/Codigo.gs`](apps-script/Codigo.gs) e salve.
2. Escolha a função `testarEmail`, clique em **Executar** e autorize. A planilha é criada sozinha no Drive e um e-mail de teste deve chegar.
3. Clique em **Implantar > Nova implantação**, tipo **App da Web**. Em "Executar como", escolha você. Em "Quem pode acessar", escolha **Qualquer pessoa** (não a opção "com Conta do Google").
4. Copie o endereço que termina em `/exec` e cole em `ENDERECO`, no começo do `script.js`.

Se mudar o `Codigo.gs` depois, use **Implantar > Gerenciar implantações > Editar > Nova versão**. Assim o endereço continua o mesmo.
