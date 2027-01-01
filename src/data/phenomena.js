/** What each experience asks the student, and the sheet of coloured paper its strand of physics is photographed on.
 * A question here must be one the bench itself can answer (docs/DESIGN.md). Colours: src/styles/tokens.css, [data-paper]. */
export const PAPER_LIGHT = Object.freeze({ mechanics: 'light', waves: 'light', electricity: 'light', magnetism: 'dark', optics: 'dark', thermal: 'light' });
/** Attributes that put an element on the paper of a strand. */
export const paper = strand => `data-paper="${strand}" data-light="${PAPER_LIGHT[strand]}"`;

/** `then` names the one thing that changes in the second picture of the instrument (scripts/cutouts.cjs, THEN). */
const P = (strand, question, then) => Object.freeze({ strand, question, then });
export const SIMULATION_QUESTIONS = Object.freeze({
  'projectile-motion': P('mechanics', 'Ném ở góc nào thì bóng bay xa nhất?', 'Góc 70°'),
  'inclined-plane': P('mechanics', 'Máng dốc bao nhiêu thì xe bắt đầu trượt?', 'Dốc 12°'),
  newton: P('mechanics', 'Kéo mạnh gấp đôi, xe có tăng tốc gấp đôi?', 'Lực gấp đôi'),
  friction: P('mechanics', 'Kéo bao nhiêu thì khối gỗ mới chịu nhúc nhích?', 'Kéo 15 N'),
  'work-energy': P('mechanics', 'Kéo thêm một mét, xe nhanh thêm bao nhiêu?', 'Lực gấp đôi'),
  'momentum-collision': P('mechanics', 'Hai xe va nhau, xe nào đổi vận tốc nhiều hơn?', 'Sau va chạm'),
  'spring-oscillation': P('waves', 'Kéo lệch xa hơn, một chu kì có dài hơn không?', 'Kéo lệch gấp đôi'),
  'simple-pendulum': P('waves', 'Dây dài gấp bốn, chu kì dài gấp mấy?', 'Dây dài gấp đôi'),
  'wave-on-string': P('waves', 'Khi nào sóng trên dây trông như đứng yên?', 'Sóng liên tục'),
  'electric-circuits': P('electricity', 'Mắc thêm một bóng nối tiếp, đèn sáng hơn hay tối đi?', 'Ngắt công tắc'),
  'electric-field': P('electricity', 'Đổi dấu một điện tích, đường sức uốn về đâu?', 'Hai điện tích cùng dấu'),
  'magnetic-field': P('magnetism', 'Từ trường mạnh lên, vòng bay của hạt to ra hay nhỏ lại?', 'Từ trường gấp đôi'),
  lens: P('optics', 'Đặt màn ở đâu thì ảnh hiện rõ nét?', 'Đưa vật lại gần'),
  'ideal-gas': P('thermal', 'Nén khí còn một nửa, áp suất tăng mấy lần?', 'Nén còn một nửa')
});
export const LAB_QUESTIONS = Object.freeze({
  'newton-second-law': P('mechanics', 'Gia tốc có tỉ lệ với lực kéo không?', 'Lực gấp đôi'),
  friction: P('mechanics', 'Hệ số ma sát nghỉ của khối gỗ là bao nhiêu?', 'Kéo 15 N'),
  'work-energy': P('mechanics', 'Công của các lực có bằng độ tăng động năng không?', 'Lực gấp đôi'),
  'momentum-collision': P('mechanics', 'Sau va chạm, tổng động lượng còn nguyên không?', 'Sau va chạm'),
  'projectile-motion': P('mechanics', 'Tầm xa đổi thế nào theo góc ném?', 'Góc 70°'),
  'inclined-plane': P('mechanics', 'Dốc thêm vài độ, gia tốc tăng bao nhiêu?', 'Dốc 55°'),
  archimedes: P('mechanics', 'Nước đẩy vật lên mạnh bao nhiêu?', 'Nhúng sâu hơn'),
  'hooke-law': P('mechanics', 'Treo nặng gấp đôi, lò xo có dãn gấp đôi?', 'Treo nặng gấp đôi'),
  'spring-oscillation': P('waves', 'Chu kì phụ thuộc khối lượng hay biên độ?', 'Kéo lệch gấp đôi'),
  'wave-speed': P('waves', 'Sóng chạy trên dây nhanh bao nhiêu?', 'Sóng chạy nhanh hơn'),
  'wave-interference': P('waves', 'Giữa hai nguồn sóng, chỗ nào nước đứng yên?', 'Hai nguồn ngược pha'),
  'ohms-law': P('electricity', 'Tăng điện áp, dòng điện tăng theo quy luật nào?', 'Ngắt công tắc'),
  'lorentz-force': P('magnetism', 'Lực từ lên hạt đổi thế nào khi từ trường mạnh lên?', 'Từ trường gấp đôi'),
  'electromagnetic-induction': P('magnetism', 'Quay nam châm nhanh hơn thì đèn có sáng hơn?', 'Quay nhanh gấp đôi'),
  'thin-lens': P('optics', 'Tiêu cự của thấu kính này là bao nhiêu?', 'Đưa vật lại gần'),
  'gas-law': P('thermal', 'Nén khí thì tích pV có đổi không?', 'Nén còn một nửa')
});
/** The instrument that stands for a chapter of the lessons: [strand, kind, id]. A chapter without a bench keeps only its colour. */
const CHAPTERS = {
  'Mở đầu': ['mechanics', 'lab', 'newton-second-law'], 'Động học': ['mechanics', 'sim', 'projectile-motion'], 'Động lực học': ['mechanics', 'sim', 'newton'], 'Công, năng lượng, công suất': ['mechanics', 'lab', 'work-energy'],
  'Động lượng': ['mechanics', 'sim', 'momentum-collision'], 'Biến dạng vật rắn': ['mechanics', 'lab', 'hooke-law'], 'Dao động': ['waves', 'sim', 'simple-pendulum'], 'Sóng': ['waves', 'lab', 'wave-interference'],
  'Trường điện': ['electricity', 'sim', 'electric-field'], 'Dòng điện, mạch điện': ['electricity', 'sim', 'electric-circuits'], 'Học liệu mở rộng': ['optics', 'lab', 'thin-lens'], 'Vật lí nhiệt': ['thermal', 'sim', 'ideal-gas'], 'Khí lí tưởng': ['thermal', 'lab', 'gas-law'],
  'Trường từ': ['magnetism', 'lab', 'electromagnetic-induction'], 'Vật lí hạt nhân và phóng xạ': ['optics']
};
export const chapter = topic => CHAPTERS[topic] || ['mechanics'];
/** The instrument cut out of its background, so it stands on any paper. Pointing at it shows `then` (src/app/second-look.js). */
export const cutout = (kind, id, { eager = false, className = '' } = {}) => {
  const then = (kind === 'lab' ? LAB_QUESTIONS : SIMULATION_QUESTIONS)[id]?.then;
  return `<img class="cutout ${className}" src="/cutouts/${kind}-${id}.webp" width="1120" height="630" alt="" ${then ? `data-then="${then}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
