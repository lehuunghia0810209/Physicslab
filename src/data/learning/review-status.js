/** Review status of the learning content. The levels are never merged:
 *  1. program: the topic matches an outcome of the 2018 curriculum (data/thpt-program.js);
 *  2. internal: the physics and the key were checked by an independent calculation (tests);
 *  3. textbook: compared with a printed textbook. None yet: no textbook was available;
 *  4. teacher: approved by a physics teacher. None yet. */
export const REVIEW_LEVELS = Object.freeze({
  program: 'Phù hợp chương trình GDPT 2018',
  internal: 'Đã kiểm tra nội bộ',
  textbook: 'Đã đối chiếu SGK gốc',
  teacher: 'Đã được giáo viên duyệt'
});
/** INTERNAL VERIFIED, TEACHER REVIEW PENDING: these three were rewritten and need a teacher's eye first. */
export const TEACHER_REVIEW_PENDING = Object.freeze(['10-forces-q1', '11-damping-q2', '11-lens-extension-q2']);
/** Questions with teacher approval. Add an id only when a named teacher has approved it. */
export const TEACHER_APPROVED = Object.freeze([]);
