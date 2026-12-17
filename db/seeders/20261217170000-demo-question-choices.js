'use strict';

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const [[question]] = await queryInterface.sequelize.query(
      "SELECT question_id FROM questions WHERE question_text = 'Which tiles form a matching pair?'"
    );
    if (!question) return;

    await queryInterface.bulkInsert('choices', [
      { question_id: question.question_id, choice_text: 'Matching tiles', is_correct: true, created_at: now },
      { question_id: question.question_id, choice_text: 'Random tiles', is_correct: false, created_at: now },
      { question_id: question.question_id, choice_text: 'A different color pair', is_correct: false, created_at: now },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "DELETE FROM choices WHERE question_id IN (SELECT question_id FROM questions WHERE question_text = 'Which tiles form a matching pair?')"
    );
  },
};
