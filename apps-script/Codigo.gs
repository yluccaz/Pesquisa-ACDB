/**
 * Recebe as respostas da pesquisa, guarda na planilha e manda um .csv
 * com todas elas para o e-mail do dono do script.
 *
 * Projeto avulso do Apps Script: a planilha é criada sozinha na primeira vez.
 */

const ABA = 'Respostas';
const LIMITE_DE_TEXTO = 10000;

const COLUNAS = [
  'nome',
  'antes_me_conhece',
  'antes_episodios_vistos',
  'antes_o_que_lembra',
  'reviu_agora',
  'depois_historia',
  'depois_por_que_foi_pra_casa',
  'depois_o_que_matou',
  'depois_onde_se_perdeu',
  'depois_ritmo_ep0',
  'depois_ritmo_ep1',
  'depois_qual_preferiu',
  'depois_veria_o_proximo',
];

function doPost(e) {
  const campos = e.parameter;
  // Campo escondido preenchido é robô. Responde ok para ele não insistir.
  if (campos.nao_preencher) return responder(true);
  if (!campos.nome || !campos.depois_historia) return responder(false);

  const trava = LockService.getScriptLock();
  try {
    trava.waitLock(20000);
    const memoria = CacheService.getScriptCache();
    const id = String(campos.id_do_envio || '').slice(0, 60);
    if (id && memoria.get(id)) return responder(true);

    const aba = abrirAba();
    const agora = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm:ss');
    aba.appendRow([agora, ...COLUNAS.map(c => campos[c])].map(comoTexto));
    SpreadsheetApp.flush();
    if (id) memoria.put(id, '1', 21600);

    // A resposta já está salva. Falha no e-mail não pode virar erro para quem respondeu.
    try {
      mandarEmail(campos.nome, aba);
    } catch (erro) {
      console.error('E-mail não enviado: ' + erro);
    }
    return responder(true);
  } catch (erro) {
    console.error(erro);
    return responder(false);
  } finally {
    trava.releaseLock();
  }
}

/** Rode esta função uma vez no editor para autorizar e conferir se o e-mail chega. */
function testarEmail() {
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  mandarEmail('teste', abrirAba());
  trava.releaseLock();
}

function abrirAba() {
  const guardado = PropertiesService.getScriptProperties();
  const id = guardado.getProperty('PLANILHA');
  const planilha = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Respostas da pesquisa ACDB');
  if (!id) guardado.setProperty('PLANILHA', planilha.getId());
  let aba = planilha.getSheetByName(ABA);
  if (!aba) {
    aba = planilha.insertSheet(ABA);
    aba.appendRow(['enviado_em', ...COLUNAS]);
    aba.setFrozenRows(1);
  }
  return aba;
}

/** O apóstrofo faz a planilha guardar como texto, sem virar fórmula nem data. */
function comoTexto(valor) {
  const texto = String(valor || '').slice(0, LIMITE_DE_TEXTO);
  return texto && "'" + texto;
}

function mandarEmail(nome, aba) {
  const limpo = String(nome).replace(/\s+/g, ' ').trim().slice(0, 80);
  const linhas = aba.getDataRange().getDisplayValues();
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: 'Nova resposta da pesquisa: ' + limpo,
    body: limpo + ' respondeu a pesquisa.\n\nO .csv em anexo tem todas as respostas até agora: ' + (linhas.length - 1) + '.',
    attachments: [Utilities.newBlob('', 'text/csv; charset=utf-8', 'respostas-pesquisa.csv').setDataFromString(montarCsv(linhas), 'UTF-8')],
  });
}

/** BOM e ponto e vírgula: o Excel em português abre com acentos e colunas certas. */
function montarCsv(linhas) {
  return '\ufeff' + linhas.map(l => l.map(celula).join(';')).join('\r\n') + '\r\n';
}

function celula(valor) {
  let texto = String(valor);
  // Impede que uma resposta vire fórmula ao abrir no Excel.
  if (/^[=+\-@\t\r]/.test(texto)) texto = "'" + texto;
  return '"' + texto.replace(/"/g, '""') + '"';
}

function responder(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}
