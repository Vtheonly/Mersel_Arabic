import { renderMatchWidgetV2, renderListeningLab, renderGuidedCompositionLab, renderSpellingPhoneticsLab } from '../visualizations/domain-labs.js';
import { ARABIC_LETTERS } from './letter-pairs-data.js';
import { esc } from '../player.js';

// Short original companion scenes grouped by unit theme.
const scenes = [
  [/العائل|عائل/, 'زارت سلمى جدّتها. حملت إليها سلّة تفّاح. تقاسمتا التفّاح في الحديقة.', 'من زارت سلمى؟', 'جدّتها', 'معلّمتها'],
  [/مدرس/, 'دخل رامي القسم. وجد قلمًا تحت الطاولة. أعاده إلى صاحبه.', 'أين وجد القلم؟', 'تحت الطاولة', 'في الحقيبة'],
  [/الحي والقرية/, 'خرجت ليلى إلى ساحة الحيّ. رأت مقعدًا مكسورًا. طلبت من النجّار إصلاحه.', 'من يصلح المقعد؟', 'النجّار', 'الخبّاز'],
  [/رياض/, 'لبس أمين حذاءه. ركض مع رفاقه. شرب الماء بعد السباق.', 'متى شرب أمين؟', 'بعد السباق', 'قبل السباق'],
  [/الطبيعة|البيئة|التنمية/, 'حفرت مريم حفرة صغيرة. غرست فيها شتلة. سقتها بقليل من الماء.', 'ماذا غرست مريم؟', 'شتلة', 'زهرة مقطوفة'],
  [/التغذية/, 'غسل سمير يديه. أعدّ سلطة فواكه. قدّمها لإخوته.', 'ماذا أعدّ سمير؟', 'سلطة فواكه', 'حساء'],
  [/التواصل/, 'كتب سامي رسالة. أرسلها إلى صديقه. وصله الردّ في المساء.', 'متى وصل الردّ؟', 'في المساء', 'عند الفجر'],
  [/التراث|الموروث/, 'دخلنا ورشة الخزّاف. شكّل الطين بيديه. صنع إناءً جميلًا.', 'بماذا صنع الإناء؟', 'بالطين', 'بالورق'],
  [/القيم/, 'تعثّر طفل في الطريق. ساعده عمر على النهوض. شكره الطفل وابتسم.', 'لماذا شكر الطفل عمر؟', 'لأنّه ساعده', 'لأنّه سبقه'],
  [/الاجتماعية/, 'ذهب أبي إلى مكتب البريد. اشترى طابعًا. ألصقه على الظرف.', 'أين ألصق أبي الطابع؟', 'على الظرف', 'على الباب'],
  [/الهوية/, 'اجتمع التلاميذ في الساحة. رفعوا العلم الجزائريّ. عادوا إلى أقسامهم.', 'ماذا رفع التلاميذ؟', 'العلم', 'الكتب'],
  [/الثقافية/, 'زارت هدى معرض الكتاب. اختارت قصّة قصيرة. قرأتها لأخيها.', 'لمن قرأت هدى القصّة؟', 'لأخيها', 'لجارتها'],
  [/العلوم|الابتكار/, 'صنع ياسين قاربًا من الورق. وضعه في حوض الماء. لاحظ أنّ القارب يطفو.', 'ممّ صنع القارب؟', 'من الورق', 'من الحديد'],
  [/الرحلات|الأسفار/, 'ركبنا القطار صباحًا. عبرنا نفقًا طويلًا. وصلنا إلى المدينة عند الظهر.', 'كيف سافرنا؟', 'بالقطار', 'بالسيّارة']
];

export function sceneFor(lesson, R) {
  const unit = R[lesson.unitRef].label;
  const scene = scenes.find(([pattern]) => pattern.test(unit));
  if (!scene) return null;
  const [, story, q, ans, other] = scene;
  const sentences = story.match(/[^.]+\./g).map(s => s.trim());
  const opts = lesson.id.charCodeAt(lesson.id.length - 1) % 2 ? [ans, other] : [other, ans];
  return { title: 'تدريب حول «' + unit + '»', sentences,
    provenanceLabel: 'نصّ تدريبي من إعدادنا حول موضوع المقطع',
    question: { q, ans, opts, ok: 'أحسنت! حدّد الجملة التي دلّتك على الجواب.', bad: 'أعد قراءة الجمل وابحث عن الدليل.' } };
}

export function mountPractice(root, lesson, R, animation) {
  const scene = sceneFor(lesson, R);
  const strand = lesson.strandRef;
  if (animation.pairs) return renderMatchWidgetV2(root, animation.pairs);
  if (scene && ['strand.reading','strand.listening','strand.recitation'].includes(strand)) {
    return renderListeningLab(root, scene);
  }
  if (animation.source === 'letter-pair-custom') {
    const letters = animation.steps[0].words.map(w => w.text);
    root.innerHTML = '<div class="chip-row"></div><div></div>';
    for (const glyph of letters) {
      const button = document.createElement('button');
      button.className = 'btn sm';
      button.textContent = glyph;
      button.onclick = () => renderSpellingPhoneticsLab(root.lastElementChild,
        { glyph, pairWords: letters.map(c => ARABIC_LETTERS[c].ex), inspectWord: ARABIC_LETTERS[glyph].ex });
      root.firstElementChild.append(button);
    }
    root.querySelector('button').click();
    return;
  }
  const sample = animation.steps.find(s => new Set(s.words?.map(w => w.text)).size > 1);
  if (sample && strand !== 'strand.writing') {
    const words = sample.words;
    const target = words.findIndex(w => w.cls?.includes('is-spot'));
    const index = target < 0 ? words.length - 1 : target;
    const answer = words[index];
    const choices = [...new Set(words.map(w => w.text))].sort((a,b) => a.localeCompare(b,'ar'));
    root.innerHTML = '<h3>أكمل المثال من الذاكرة</h3><p class="muted">' + esc(sample.q) +
      '</p><div class="word-track">' + words.map((w,i) => '<strong class="wtile">' +
      (i === index ? '…' : esc(w.text)) + '</strong>').join('') + '</div><div class="chip-row">' +
      choices.map((word,i) => '<button class="btn" data-choice="' + i + '">' + esc(word) + '</button>').join('') +
      '</div><p role="status"></p>';
    root.querySelectorAll('[data-choice]').forEach(button => {
      button.onclick = () => {
        const correct = button.textContent === answer.text;
        root.lastElementChild.textContent = correct ? 'أحسنت! ' + answer.text + ' ' + (answer.role || '') :
          'حاول مجدّدًا. ' + (answer.role || sample.look || '');
        if (correct) {
          root.querySelectorAll('strong')[index].textContent = answer.text;
          root.querySelectorAll('button').forEach(b => b.disabled = true);
        }
      };
    });
    return;
  }
  const example = scene?.sentences[0] || 'قرأ أحمد كتابًا.';
  const target = example.slice(0,-1).split(' ').concat('.');
  renderGuidedCompositionLab(root, {prompt:'رتّب الكلمات ثم اقرأ الجملة. «' + example + '»',
    bank: [...target].reverse(), target });
}
