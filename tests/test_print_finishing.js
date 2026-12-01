const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const all = JSON.parse(fs.readFileSync(path.join(root, 'outputs/role_quiz/岗位学习考核题库.json'), 'utf8'));
const added = all.filter(q => q.id.startsWith('PRINT-'));
assert.equal(added.length, 32, '印刷工艺应同时进入学习和考试数据源');
assert.equal(new Set(added.map(q => q.id)).size, 32);
assert.equal(new Set(added.map(q => q.question)).size, 32);
for (const q of added) {
  assert.equal(q.role, '美工');
  assert.equal(q.bank, '美工题库');
  assert.equal(q.verificationStatus, 'verified');
  assert.equal(q.effectiveForFormalExam, true);
  assert.equal(q.sourceConflict, false);
  assert.equal(q.humanReviewStatus, 'approved');
  assert.equal(q[`option${q.answer}`], q.answerText);
  assert.equal(new Set('ABCD'.split('').map(l => q[`option${l}`])).size, 4);
  for (const field of ['steps','successChecks','commonMistakes','sourceReferences']) assert(q[field].length, `${q.id}: ${field}`);
  assert(q.learningScenario && q.standardAction && q.knowledgeTitle);
  assert(!q.questionImage, '含工艺标题的参考图不能用作识图考试以免泄题');
}
assert.deepEqual(Object.fromEntries('ABCD'.split('').map(l=>[l, added.filter(q=>q.answer===l).length])), {A:8,B:8,C:8,D:8});
// Exercise the actual learning entity builder: 32 questions must yield eight cards.
const app = fs.readFileSync(path.join(root,'app.js'),'utf8');
const start = app.indexOf('function learningScenario(');
const end = app.indexOf('function renderRuleLearningBlock(', start);
const context = {state:{filtered:added}};
vm.createContext(context);
vm.runInContext(app.slice(start,end) + '\nthis.cards = ruleLearningEntities();', context);
assert.equal(context.cards.length, 8);
assert(context.cards.every(card => card.questionCount === 4 && card.steps.length && card.action));
assert.deepEqual(Array.from(context.cards, c=>c.title), ['击凸与压凹','压纹','局部UV','逆向UV','逆向磨砂','覆膜：亮膜与哑膜','烫金与烫银','镭射压印']);
assert(context.cards.find(c=>c.title === '逆向磨砂').reason.includes('命名重叠'), '工艺适用边界必须进入在线学习卡，而非只留在手册');
// Exercise the server pool: none may leak into customer-service exams.
const {_test} = require('../api/cloud.js');
const payload = {mode:'role', bank:'美工题库'};
assert.equal(_test.examPool(added, payload, {role:'美工'}).length, 32);
assert.equal(_test.examPool(added, payload, {role:'客服'}).length, 0);
assert.equal(_test.selectExamQuestions(added, payload, 32).length, 32);
console.log('印刷工艺：8张岗位学习卡、32道正式题及岗位隔离检查通过');
