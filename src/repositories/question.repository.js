const { Op } = require('sequelize');
const { Question, Choice, sequelize } = require('../models');

function findAndCountBySet(setId, { limit, offset, sort = 'question_id', order = 'asc', search }) {
  const where = { set_id: setId };
  if (search) where.question_text = { [Op.iLike]: `%${search}%` };
  return Question.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sort, order.toUpperCase()]],
    distinct: true,
    include: [{ model: Choice, as: 'choices', order: [['choice_id', 'ASC']] }],
  });
}

function findById(id) {
  return Question.findByPk(id, {
    include: [{ model: Choice, as: 'choices', order: [['choice_id', 'ASC']] }],
  });
}

async function createWithChoices(setId, questionText, choices) {
  return sequelize.transaction(async (transaction) => {
    const question = await Question.create(
      { set_id: setId, question_text: questionText, answer: choices.find((choice) => choice.is_correct).choice_text },
      { transaction }
    );
    const createdChoices = await Choice.bulkCreate(
      choices.map((choice) => ({
        question_id: question.question_id,
        choice_text: choice.choice_text,
        is_correct: choice.is_correct,
      })),
      { transaction, returning: true }
    );
    await question.reload({
      include: [{ model: Choice, as: 'choices' }],
      transaction,
    });
    return question;
  });
}

async function updateWithChoices(question, changes) {
  return sequelize.transaction(async (transaction) => {
    await question.update(changes.questionText ? { question_text: changes.questionText } : {}, { transaction });
    if (changes.choices) {
      await Choice.destroy({ where: { question_id: question.question_id }, transaction });
      const choices = await Choice.bulkCreate(
        changes.choices.map((choice) => ({
          question_id: question.question_id,
          choice_text: choice.choice_text,
          is_correct: choice.is_correct,
        })),
        { transaction, returning: true }
      );
      const correct = choices.find((choice) => choice.is_correct);
      await question.update({ answer: correct.choice_text }, { transaction });
    }
    await question.reload({
      include: [{ model: Choice, as: 'choices' }],
      transaction,
    });
    return question;
  });
}

async function remove(question) {
  return question.destroy();
}

module.exports = { findAndCountBySet, findById, createWithChoices, updateWithChoices, remove };
