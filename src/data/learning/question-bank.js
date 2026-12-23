import { GRADE10_QUESTIONS } from './grade10.js';
import { GRADE10_MECHANICS_QUESTIONS } from './grade10-mechanics.js';
import { GRADE11_QUESTIONS } from './grade11.js';
import { GRADE12_QUESTIONS } from './grade12.js';
import { TRUE_FALSE_UPGRADES } from './true-false-upgrades.js';
import { REVIEWED_QUESTIONS } from './reviewed-questions.js';
import { FOUR_OPTION_QUESTIONS } from './four-option-questions.js';
import { reviewExplanation } from './explanation-review.js';
import { NEW_QUESTIONS } from './new-questions.js';

const common=(id,lessonId,grade,level,prompt,explanation,review)=>({id,lessonId,grade,level,prompt,explanation,review});
const baseQuestionBank=Object.freeze([
 ...GRADE10_QUESTIONS,
 ...GRADE10_MECHANICS_QUESTIONS,
 ...GRADE11_QUESTIONS,
 ...GRADE12_QUESTIONS,
 {...common('n3-single-inertia','newton-discovery',10,'thông hiểu','Khi hợp lực lên vật bằng 0, kết luận nào luôn đúng?','Theo định luật I, gia tốc bằng 0 nên vận tốc không đổi; vận tốc có thể bằng 0 hoặc khác 0.','Định luật I Newton.'),type:'single',options:[{id:'a',text:'Vật luôn đứng yên.'},{id:'b',text:'Vận tốc của vật không đổi.'},{id:'c',text:'Vật luôn chuyển động nhanh dần.'}],answer:'b'},
 {"id":"n3-tf-forces","lessonId":"newton-discovery","grade":10,"level":"vận dụng","type":"true-false","version":2,"prompt":"Xe đẩy 2 kg đang chạy theo chiều dương với vận tốc 4 m/s. Trong 2 s tiếp theo, lực kéo ngang 6 N theo chiều dương và lực cản 2 N theo chiều âm không đổi. Các lực đứng cân bằng. Đánh giá từng nhận định.","explanation":"Chọn xe làm vật xét: hợp lực ngang 6−2=4 N, a=4/2=2 m/s². Sau 2 s, v=4+2×2=8 m/s. Lực và phản lực thuộc hai vật khác nhau.","review":"Đối chiếu giả thiết và tính riêng từng nhận định.","statements":[{"id":"a","text":"Lực xe tác dụng lên tay và lực tay tác dụng lên xe đặt lên hai vật khác nhau.","answer":true,"explanation":"Cặp tương tác theo định luật III Newton tác dụng lên hai vật khác nhau."},{"id":"b","text":"Gia tốc của xe bằng 3 m/s².","answer":false,"explanation":"Phải trừ lực cản: a=(6−2)/2=2 m/s², không dùng riêng lực kéo."},{"id":"c","text":"Xe có vận tốc 4 m/s nên hợp lực tác dụng lên xe phải bằng 0.","answer":false,"explanation":"Vận tốc ở một thời điểm không xác định hợp lực; hợp lực quyết định gia tốc."},{"id":"d","text":"Sau 2 s, vận tốc của xe bằng 8 m/s.","answer":true,"explanation":"Gia tốc không đổi: v=4+2×2=8 m/s."}]},
 {...common('n3-num-basic','newton-discovery',10,'vận dụng','Một vật khối lượng không đổi 6 kg chịu hợp lực có độ lớn 18 N trong hệ quy chiếu quán tính. Tính độ lớn gia tốc theo m/s².','a = ΣF/m = 18/6 = 3 m/s².','Công thức ΣF = ma.'),type:'numeric',version:2,answer:3,tolerance:{absolute:.01},unit:'m/s²',formula:'a=ΣF/m',verification:{op:'divide',values:[18,6]}},
 {...common('n3-num-friction','newton-discovery',10,'vận dụng','Vật khối lượng không đổi 4 kg chuyển động trên mặt phẳng ngang trong hệ quy chiếu quán tính. Lực kéo ngang 20 N và ma sát 8 N ngược chiều kéo; các lực đứng cân bằng. Tính độ lớn gia tốc theo m/s².','ΣF = 20 − 8 = 12 N; a = 12/4 = 3 m/s².','Chọn chiều dương và tính hợp lực trước.'),type:'numeric',version:2,answer:3,tolerance:{absolute:.01},unit:'m/s²',formula:'a=(F-f)/m',verification:{op:'differenceDivide',values:[20,8,4]}},
 {...common('n3-short-resultant','newton-discovery',10,'nhận biết','Đại lượng vectơ bằng tổng tất cả lực ngoài tác dụng lên vật gọi là gì?','Đó là hợp lực (hay lực tổng hợp).','Khái niệm hợp lực.'),type:'short',accepted:['hợp lực','lực tổng hợp']},
 {...common('w3-single-medium','wave-discovery',11,'thông hiểu','Sóng cơ truyền gì dọc dây?','Các phần tử dây dao động quanh vị trí cân bằng; trạng thái dao động và năng lượng lan truyền, không phải vật chất của dây.','Bản chất truyền sóng.'),type:'single',version:2,options:[{id:'a',text:'Vật chất của dây.'},{id:'b',text:'Dao động và năng lượng.'},{id:'c',text:'Khối lượng từ nguồn đến đầu dây.'}],answer:'b'},
 {...common('w3-num-speed','wave-discovery',11,'vận dụng','Sóng có f = 2 Hz và λ = 3 m. Tính tốc độ truyền.','v = fλ = 2 × 3 = 6 m/s.','Hệ thức v = fλ.'),type:'numeric',answer:6,tolerance:{absolute:.01},unit:'m/s',formula:'v=fλ',verification:{op:'mul',values:[2,3]}},
 {"id":"w3-tf-phase","lessonId":"wave-discovery","grade":11,"level":"vận dụng","type":"true-false","version":2,"prompt":"Đồ thị là ảnh chụp sóng điều hòa truyền trên dây tại một thời điểm. Nguồn dao động 5 Hz; môi trường không đổi. Đọc tọa độ hai đỉnh được đánh dấu rồi đánh giá các nhận định.","explanation":"Ảnh không gian cho λ=0,80−0,20=0,60 m; tần số cho T=1/5=0,20 s. Tốc độ truyền v=fλ=3 m/s, khác tốc độ dao động của phần tử dây.","review":"Đối chiếu giả thiết và tính riêng từng nhận định.","statements":[{"id":"a","text":"Hai đỉnh liên tiếp cách nhau 0,60 m.","answer":true,"explanation":"Hiệu tọa độ hai đỉnh là bước sóng λ=0,60 m."},{"id":"b","text":"Chu kì của nguồn bằng 0,20 s.","answer":true,"explanation":"T=1/f=1/5=0,20 s."},{"id":"c","text":"Một đỉnh và đáy kề nhau cách nhau 0,60 m.","answer":false,"explanation":"Khoảng đỉnh–đáy kề nhau là λ/2=0,30 m."},{"id":"d","text":"Tốc độ truyền sóng bằng 3 m/s.","answer":true,"explanation":"v=fλ=5×0,60=3 m/s."}],"figure":{"src":"/learning/wave-snapshot.svg","alt":"Ảnh chụp li độ u theo vị trí x: hai đỉnh liên tiếp tại x=0,20 m và x=0,80 m; nguồn có tần số 5 Hz. Trục ngang có đơn vị mét, mỗi vạch nhỏ cách nhau 0,10 m."}},
 {...common('w3-num-wavelength','wave-discovery',11,'vận dụng','Sóng truyền với v = 4 m/s và f = 8 Hz. Tính bước sóng.','λ = v/f = 4/8 = 0,5 m.','Biến đổi λ = v/f.'),type:'numeric',answer:.5,tolerance:{absolute:.005},unit:'m',formula:'λ=v/f',verification:{op:'div',values:[4,8]}},
 {...common('w3-short-node','wave-discovery',11,'nhận biết','Trên phương truyền sóng, khoảng cách giữa hai điểm gần nhau nhất dao động cùng pha gọi là gì?','Đó là bước sóng.','Định nghĩa bước sóng.'),type:'short',version:2,accepted:['bước sóng','bước sóng cơ']},
 {...common('g3-single-kelvin','ideal-gas-discovery',12,'thông hiểu','Vì sao phải dùng nhiệt độ kelvin trong tỉ số của các định luật khí?','Kelvin lấy độ không tuyệt đối làm mốc 0 nên các tỉ số nhiệt độ phản ánh đúng tỉ lệ nhiệt động; độ Celsius có mốc lệch nên không dùng trực tiếp.','Nhiệt độ tuyệt đối.'),type:'single',version:2,options:[{id:'a',text:'Vì mốc 0 K là độ không tuyệt đối nên tỉ số nhiệt độ có ý nghĩa vật lí.'},{id:'b',text:'Vì mọi nhiệt kế chỉ đo kelvin.'},{id:'c',text:'Vì độ C và kelvin có cùng mốc 0.'}],answer:'a'},
 {...common('g3-num-isochoric','ideal-gas-discovery',12,'vận dụng','Một lượng khí xác định trong bình kín, cứng có p₁ = 100 kPa, T₁ = 300 K. Tăng đến T₂ = 600 K. Tính p₂.','Đẳng tích: p₂ = p₁T₂/T₁ = 200 kPa.','Quá trình đẳng tích.'),type:'numeric',version:2,answer:200,tolerance:{absolute:.5},unit:'kPa',formula:'p₂=p₁T₂/T₁',verification:{op:'ratio',values:[100,600,300]}},
 {"id":"g3-tf-model","lessonId":"ideal-gas-discovery","grade":12,"level":"vận dụng","type":"true-false","version":2,"prompt":"Một lượng khí lí tưởng kín có p₁=100 kPa, V₁=3,0 L, T₁=300 K. Pít-tông đưa khí đến trạng thái cân bằng có V₂=2,0 L, T₂=400 K. Áp suất là áp suất tuyệt đối. Đánh giá từng nhận định.","explanation":"Lượng khí không đổi nên p₁V₁/T₁=p₂V₂/T₂. Suy ra p₂=100×3×400/(300×2)=200 kPa. Quá trình không đẳng nhiệt vì T thay đổi.","review":"Đối chiếu giả thiết và tính riêng từng nhận định.","statements":[{"id":"a","text":"Mô hình bỏ qua thể tích riêng của các phân tử so với thể tích khí.","answer":true,"explanation":"Đó là giả thiết của mô hình khí lí tưởng."},{"id":"b","text":"Có thể thay 300 K và 400 K bằng nhiệt độ Celsius tương ứng trong tỉ số T₂/T₁.","answer":false,"explanation":"Phương trình trạng thái dùng nhiệt độ tuyệt đối; phép cộng mốc làm đổi tỉ số."},{"id":"c","text":"Áp suất cuối bằng 200 kPa.","answer":true,"explanation":"p₂=p₁V₁T₂/(T₁V₂)=200 kPa."},{"id":"d","text":"Có thể dùng riêng p₁V₁=p₂V₂ cho hai trạng thái này.","answer":false,"explanation":"Boyle yêu cầu T không đổi; ở đây 300 K khác 400 K."}]},
 {...common('g3-num-boyle','ideal-gas-discovery',12,'vận dụng','Một lượng khí xác định đẳng nhiệt có p₁ = 100 kPa, V₁ = 3 L; nén đến p₂ = 150 kPa. Tính V₂.','V₂ = p₁V₁/p₂ = 100×3/150 = 2 L.','Định luật Boyle.'),type:'numeric',version:2,answer:2,tolerance:{absolute:.01},unit:'L',formula:'V₂=p₁V₁/p₂',verification:{op:'ratio',values:[100,3,150]}},
 {...common('g3-short-temperature','ideal-gas-discovery',12,'nhận biết','Nhiệt độ đo từ mốc 0 tuyệt đối gọi là gì?','Đó là nhiệt độ tuyệt đối, đơn vị kelvin.','Thang nhiệt độ Kelvin.'),type:'short',accepted:['nhiệt độ tuyệt đối']}
]);
// Editorial decisions for these exact prompts after reading the operation required.
// Ratios inferred from one supplied relation are understanding; explicit arithmetic remains application.
const understandingIds=new Set([
 '10-intro-q5','10-kinematics-q5','10-momentum-q5','10-circular-q5','10-deformation-q5',
 '11-osc-q5','11-osc-energy-q5','11-damping-q5','11-standing-q5','11-interf-q5',
 '11-field-q5','11-potential-q5','11-capacitor-q5','11-current-q5','11-electric-power-q5',
 '11-source-q5','11-circuit-q5','11-lens-extension-q5','11-gravity-elective-q5',
 '12-thermal-q5','12-phase-q5','12-specific-heat-q5','12-calorimetry-q5','12-isothermal-q5',
 '12-isochoric-q5','12-magnet-q5','12-induction-q5','12-magnetic-force-q5','12-nuclear-q5'
]);
const recallIds=new Set(['10-acceleration-q5','12-atom-q5','12-half-life-q5','12-quantum-elective-q5']);
// 2.6 review: same knowledge, clearer wording. A changed prompt or option raises the version so old scores stay history.
const reviewed={
 '10-forces-q1':q=>({...q,version:2,prompt:'Hai lực cùng phương, ngược chiều cùng tác dụng lên một vật. Độ lớn hợp lực được tính thế nào?',options:q.options.map((option,i)=>({...option,text:['Bằng tổng độ lớn hai lực','Bằng hiệu độ lớn hai lực (lấy giá trị dương)','Luôn bằng 0'][i]})),explanation:'F = |F₁ − F₂|, cùng chiều với lực lớn hơn; chỉ bằng 0 khi hai lực có độ lớn bằng nhau.'}),
 '10-equilibrium-q3':q=>({...q,version:2}),
 '10-acceleration-q4':q=>({...q,accepted:[...q.accepted,'gia tốc tức thời']}),
 '12-nuclear-q4':q=>({...q,version:2,prompt:'Đơn vị SI của hoạt độ phóng xạ có kí hiệu Bq. Đơn vị này tên là gì?',explanation:'Đó là becquerel: 1 Bq ứng với một phân rã trong mỗi giây.'}),
 // Textbook exercises convert with 273 as well as 273,15; both readings are right.
 '12-temperature-q3':q=>({...q,tolerance:{absolute:.16}}),
 // Three significant figures (3,31×10⁻¹⁹ J) is a correct rounding of 3,313×10⁻¹⁹ J.
 '12-quantum-elective-q3':q=>({...q,tolerance:{absolute:5e-22}})
};
export const QUESTION_BANK=Object.freeze([...baseQuestionBank.map(question=>{
 const upgrade=TRUE_FALSE_UPGRADES[question.id];
 if(!upgrade)return question;
 if(question.type!=='true-false'||question.statements.length!==2)throw new Error(`Câu đúng/sai không khớp dữ liệu nâng cấp: ${question.id}`);
 const statements=question.statements.map(statement=>upgrade.replacements?.[statement.id]||statement);
 return {...question,version:upgrade.version??((question.version||1)+1),level:upgrade.level||question.level,prompt:upgrade.prompt,statements:[...statements,...upgrade.statements]};
}).map(question=>understandingIds.has(question.id)?{...question,level:'thông hiểu'}:recallIds.has(question.id)?{...question,level:'nhận biết'}:question).map(question=>reviewed[question.id]?.(question)??question).map(question=>REVIEWED_QUESTIONS[question.id]?.(question)??question).map(question=>reviewExplanation(FOUR_OPTION_QUESTIONS[question.id]?.(question)??question)),...NEW_QUESTIONS]);
export const questionsForLesson=id=>QUESTION_BANK.filter(q=>q.lessonId===id);
