'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { deflateSync } = require('node:zlib');
require('../pdf-local.js');
const { analyze, extract, validDate } = globalThis.SEIBatchPDF;

// Minimal synthetic PDF objects for the text reader, without a real document.
function samplePDF(text, compressed) {
  const stream = Buffer.from('BT (' + text + ') Tj ET', 'latin1');
  const data = compressed ? deflateSync(stream) : stream;
  const filter = compressed ? '/Filter /FlateDecode ' : '';
  return new Blob([
    '%PDF-1.4\n1 0 obj\n<< /Type /Page /Contents 2 0 R >>\nendobj\n',
    '2 0 obj\n<< ' + filter + '/Length ' + data.length + ' >>\nstream\n',
    data, '\nendstream\nendobj\n%%EOF'
  ]);
}

for (const compressed of [false, true]) {
  test('NFS-e, valor líquido e data, FlateDecode=' + compressed, async () => {
    const pdf = samplePDF('NFS-e Hospedagem Data de Emissão 09/12/2026 ' +
      'Valor total do serviço R$ 500,00 Valor líquido da NFS-e R$ 456,78', compressed);
    const m = analyze(await extract(pdf), 'NF_Hotel_Exemplo.pdf');
    assert.equal(m.type, '339');
    assert.equal(m.date, '09/12/2026');
    assert.equal(m.amount, '456,78');
    assert.equal(m.tree, 'Hotel Exemplo');
    assert.equal(m.access, 'private');
  });
}

test('recibo usa data da viagem e ignora data da impressão', () => {
  const m = analyze('Impressão 11/12/2026 09:11 7 de dez. de 2026 08:15 ' +
    'Obrigado por viajar Total R$ 12,00 Pagamentos 07/12/2026 08:15', 'Viagem.pdf');
  assert.equal(m.type, '169');
  assert.equal(m.date, '07/12/2026');
  assert.equal(m.amount, '12,00');
});

test('datas de viagem e pagamento divergentes exigem revisão', () => {
  const m = analyze('07/12/2026 07:00 Obrigado por viajar Pagamentos 08/12/2026 08:00', 'A.pdf');
  assert.equal(m.date, '');
});

test('uma data no nome do arquivo é apenas uma sugestão', () => {
  const m = analyze('', 'Viagem_29-02-2024.pdf');
  assert.equal(m.date, '');
  assert.match(m.reason, /29\/02\/2024/);
  assert.equal(m.access, '');
  assert.equal(m.type, '');
});

test('rejeita datas inexistentes e aceita anos bissextos', () => {
  assert.equal(validDate('29/02/2025'), false);
  assert.equal(validDate('29/02/2024'), true);
  assert.equal(validDate('31/04/2026'), false);
});

test('dois valores líquidos diferentes ficam para revisão', () => {
  const m = analyze('Valor líquido do serviço 12,34 Valor líquido do serviço 23,45', 'A.pdf');
  assert.equal(m.amount, '');
});

test('PDF protegido, inválido ou acima do limite exige leitura manual', async () => {
  await assert.rejects(extract(new Blob(['%PDF-1.4\n/Encrypt 2 0 R'])), /protegido/);
  await assert.rejects(extract(new Blob(['abc'])), /inválido/);
  await assert.rejects(extract({ size: 25 * 1024 * 1024 + 1 }), /25 MB/);
});
