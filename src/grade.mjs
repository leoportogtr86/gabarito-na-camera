import { isQuestionCount, OPTIONS } from './layout.mjs';

export function interpret(fills) {
  const accepted = OPTIONS.filter((_, i) => fills[i] >= .48);
  const faint = OPTIONS.filter((_, i) => fills[i] >= .18 && fills[i] < .48);
  if (accepted.length > 1) return { state: 'multiple', answer: '', candidates: accepted };
  if (faint.length) return { state: 'uncertain', answer: '', candidates: [...accepted, ...faint] };
  if (accepted.length === 1) return { state: 'marked', answer: accepted[0], candidates: accepted };
  return { state: 'blank', answer: '-', candidates: [] };
}

export function grade(key, answers) {
  if (!isQuestionCount(key.length) || answers.length !== key.length) throw new Error('Cartão incompatível.');
  const missing = key.filter(value => !OPTIONS.includes(value) && value !== '*').length;
  let hits = 0, pending = 0, annulled = 0;
  key.forEach((expected, i) => {
    if (expected === '*') { annulled++; return; }
    if (!answers[i]) pending++;
    else if (expected && expected === answers[i]) hits++;
  });
  return { hits, pending, missing, annulled, grade: missing || pending ? null : (hits + annulled) * 10 / key.length };
}

export function csv(key, answers) {
  if (grade(key, answers).grade === null) throw new Error('Correção incompleta.');
  const weight = (10 / key.length).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
  const rows = key.map((expected, i) => [
    i + 1, expected === '*' ? 'Anulada' : expected, answers[i] === '-' ? 'Em branco' : answers[i],
    expected === '*' || expected === answers[i] ? weight : '0'
  ].join(';'));
  return '\uFEFFQuestão;Gabarito;Resposta;Pontos\r\n' + rows.join('\r\n') + '\r\n';
}
