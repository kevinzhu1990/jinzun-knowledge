const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const sourcePath = 'sources/internal_training/2026-12-01/印刷工艺学习卡.json';
const payload = JSON.parse(fs.readFileSync(path.join(root, sourcePath), 'utf8'));
const file = path.join(root, 'outputs/role_quiz/岗位学习考核题库.json');
const before = JSON.parse(fs.readFileSync(file, 'utf8'));
const letters = 'ABCD';
const questions = payload.cards.flatMap((card, cardIndex) => card.questions.map((raw, index) => {
  const [question, options, explanation] = raw;
  if (options.length !== 4 || new Set(options).size !== 4) throw new Error(`${card.id}: invalid options`);
  const answerIndex = (cardIndex + index) % 4;
  const ordered = options.slice(1);
  ordered.splice(answerIndex, 0, options[0]);
  const id = `PRINT-${String(cardIndex + 1).padStart(2, '0')}-${index + 1}`;
  return {
    id, bank: '美工题库', role: '美工', module: '包装印刷工艺', platform: '通用',
    type: '单选题', difficulty: index < 2 ? '基础' : '应用', riskPriority: '中', riskLevel: 'practice', mandatory: false,
    knowledgeId: card.id, knowledgePoint: card.title, knowledgeTitle: card.title,
    learningScenario: card.learningScenario, standardAction: card.standardAction,
    steps: card.steps, successChecks: card.successChecks, commonMistakes: card.commonMistakes,
    prerequisites: ['已确认承印材料、目标效果与供应商可实现工艺'],
    exceptions: ['实际材料或工艺组合有变化时，先与供应商重新确认并打样，不直接照搬旧参数'],
    question, ...Object.fromEntries(ordered.map((value,i)=>[`option${letters[i]}`,value])),
    answer: letters[answerIndex], answerText: options[0], explanation: `${card.explanation} ${explanation}`,
    source: payload.metadata.sourceTitle, sourceTitle: payload.metadata.sourceTitle,
    sourceId: payload.metadata.sourceId, sourceType: 'internal_sop', sourceLevel: 'C', answerBasis: 'internal_sop',
    sourceSection: card.sourceSection, sourceClause: `${card.id}：${card.standardAction}`,
    sourceUrl: `https://kevinzhu1990.github.io/jinzun-knowledge/assets/training/print-finishing/20261201/${card.image}`,
    sourceReferences: [
      {url:`https://kevinzhu1990.github.io/jinzun-knowledge/assets/training/print-finishing/20261201/${card.image}`,section:`${card.sourceSection}（原图含待辨析表述，以学习卡为准）`},
      ...(cardIndex === 3 || cardIndex === 4 ? [payload.metadata.references[1]] : cardIndex === 5 ? [payload.metadata.references[2]] : cardIndex === 6 ? [payload.metadata.references[0]] : cardIndex === 7 ? [payload.metadata.references[3]] : []),
    ],
    verificationStatus: 'verified', effectiveForFormalExam: true, humanReviewStatus: 'approved', sourceConflict: false, semanticDuplicate: false,
    reviewedAt: '2026-12-01', importBatch: '20261201-print-finishing1',
    reviewNote: '用户明确要求加入学习与考试；已按所供原图逐题核对工艺与答案，并排除无条件环保、防伪及性能承诺；不代表任何金尊SKU已采用该工艺。',
    note: '参考图只用于学习溯源；不将含标题原图作为识图考试题。',
  };
}));
if (questions.length !== 32) throw new Error('Expected 32 authored print finishing questions');
const next = [...before.filter(q => !String(q.id).startsWith('PRINT-')), ...questions];
const check = process.argv.includes('--check');
function writeOrCheck(target, text) {
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== text) throw new Error(`Generated print training is stale: ${target}`);
  } else fs.writeFileSync(target, text);
}
writeOrCheck(file, JSON.stringify(next, null, 2) + '\n');
const doc = ['# 设计美工：印刷与印后工艺', '', '8组学习卡，32道单选题；归属：美工题库。', '', '## 资料边界', '', ...payload.metadata.sourceBoundary.map(x=>`- ${x}`), ''];
for (const card of payload.cards) {
  doc.push(`## ${card.title}`, '', `场景：${card.learningScenario}`, '', `要点：${card.standardAction}`, '', card.explanation, '', '操作与验收：', '', ...card.steps.map((x,i)=>`${i+1}. ${x}`), '', ...card.successChecks.map(x=>`- ${x}`), '', `常见误区：${card.commonMistakes.join('；')}`, '', `原始参考：[${card.sourceSection}](../../assets/training/print-finishing/20261201/${card.image})`, '');
}
doc.push('## 补充核验来源', '', ...payload.metadata.references.map(x=>`- [${x.section}](${x.url})`), '');
fs.mkdirSync(path.join(root,'docs/training'), {recursive:true});
writeOrCheck(path.join(root,'docs/training/美工印刷工艺学习手册.md'), doc.join('\n'));
console.log(JSON.stringify({cards:payload.cards.length,added:questions.length,roleQuestions:next.length}));
