import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { motion, AnimatePresence } from 'framer-motion';

import { useGameStore } from '../store/gameStore';

import { LEVELS_SYSTEM, CURRICULUM_DATA } from '../data/curriculumData';
import MediaViewer from '../components/MediaViewer';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'svg'];
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'm4v'];
const AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg', 'm4a', 'aac'];
const VIDEO_FALLBACK_SRC = '/lesson-media/lesson2_nile_delta.webm';
const IMAGE_FALLBACK_SRC = '/lesson-media/egypt_map.svg';

const getPathExtension = (path = '') => {
  const cleanPath = String(path || '').split('?')[0].split('#')[0];
  const dotIndex = cleanPath.lastIndexOf('.');
  return dotIndex >= 0 ? cleanPath.slice(dotIndex + 1).toLowerCase() : '';
};

const getHomeMediaType = (media = {}) => {
  const explicitType = String(media.type || '').toLowerCase();
  if (['image', 'video', 'audio'].includes(explicitType)) return explicitType;
  const extension = getPathExtension(media.path || '');
  if (IMAGE_EXTENSIONS.includes(extension)) return 'image';
  if (VIDEO_EXTENSIONS.includes(extension)) return 'video';
  if (AUDIO_EXTENSIONS.includes(extension)) return 'audio';
  return 'file';
};

const hasArabicChars = (text = '') => /[\u0600-\u06FF]/.test(String(text || ''));
const hasLatinChars = (text = '') => /[A-Za-z]/.test(String(text || ''));

const getHomeMediaTitle = (media = {}, ownerLesson = null) => {
  const rawTitle = String(media.title || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const noisyTitle = /^\d+(\s|\b)|\d{3,}.*1536x1087/i.test(rawTitle);
  if (rawTitle && !noisyTitle && (!hasLatinChars(rawTitle) || hasArabicChars(rawTitle))) return rawTitle;
  return ownerLesson?.title ? `من درس: ${ownerLesson.title}` : 'محتوى تعليمي';
};

const getHomeMediaDescription = (media = {}, ownerLesson = null) => {
  const rawDescription = String(media.description || '').trim();
  if (rawDescription) return rawDescription;
  const keyPoint = ownerLesson?.keyPoints?.[0];
  const objective = ownerLesson?.objectives?.[0];
  const summary = ownerLesson?.summary || ownerLesson?.description;
  return keyPoint || objective || summary || 'وسيط تعليمي يشرح فكرة من الدرس بطريقة بسيطة.';
};

const getHomeMediaTypeLabel = (type) => {
  if (type === 'video') return 'فيديو تعليمي';
  if (type === 'image') return 'صورة تعليمية';
  if (type === 'audio') return 'ملف صوتي';
  return 'ملف تعليمي';
};



export default function HomePage() {

  const navigate = useNavigate();
  const [selectedMedia, setSelectedMedia] = useState(null);

  const {

    playerName = 'بطلنا',

    totalPoints = 0,

    currentLevel = 1,

    earnedBadges = [],

    completedLessons = []

  } = useGameStore();



  const currentLevelData = LEVELS_SYSTEM.levels.find(l => l.id === currentLevel) || LEVELS_SYSTEM.levels[0];

  const progress = ((totalPoints - currentLevelData.minPoints) / (currentLevelData.maxPoints - currentLevelData.minPoints)) * 100;



  const menuItems = [

    { title: 'استكشف الخريطة', icon: '', path: '/map', color: 'from-pink-400 to-violet-400' },

    { title: 'الدروس', icon: '', path: '/lessons', color: 'from-sky-400 to-teal-400' },

    { title: 'جوائزي', icon: '', path: '/awards', color: 'from-amber-400 to-rose-400' }

  ];



  const platformDetails = [

    {

      title: 'ماذا ستتعلم؟',

      icon: '',

      items: [

        'تعرف تاريخ مصر وحضارتها بأسلوب مبسط وتفاعلي.',

        'خرائط ومعالم مهمة: النيل، الأهرام، المعابد والمدن الرئيسية.',

        'عادات وتقاليد وفنون مصر عبر عصورها.'

      ]

    },

    {

      title: 'آلية اللعب',

      icon: '',

      items: [

        'اختر موقعا على الخريطة لتفتح مهمة جديدة.',

        'اكتشف المحتوى عبر فيديوهات، صور، ومزايا تفاعلية.',

        'أجب عن الأسئلة واحصل على نقاط وجوائز.'

      ]

    },

    {

      title: 'ما يميز المنصة',

      icon: '',

      items: [

        'نظام مستويات وتقدم واضح لكل طالب.',

        'مكتبة رقمية متجددة تجمع المحتوى في مكان واحد.',

        'جوائز وشارات تشجع على الاستمرارية.'

      ]

    }

  ];



  const gettingStarted = [

    { step: '1', title: 'سجل اسمك', desc: 'خلي المرشد يعرفك ويتابع رحلتك.' },

    { step: '2', title: 'افتح الخريطة', desc: 'اختار معلم من الخريطة وابدأ المهمة.' },

    { step: '3', title: 'اكسب النقاط', desc: 'حل الأنشطة واستلم جوائزك.' }

  ];



  const totalLessons = CURRICULUM_DATA.lessons.length;

  const totalMedia = CURRICULUM_DATA.lessons.reduce((sum, lesson) => sum + (lesson.media?.length || 0), 0);

  const totalSecrets = CURRICULUM_DATA.lessons.reduce((sum, lesson) => sum + (lesson.secrets?.length || 0), 0);
  const curriculumScope = {
    gradeLabel: CURRICULUM_DATA.grade?.label || 'الصف الخامس الابتدائي',
    termLabel: CURRICULUM_DATA.term?.label || 'الفصل الدراسي الأول',
    unitLabel: `الوحدة ${CURRICULUM_DATA.unit?.number || 1}: ${CURRICULUM_DATA.unit?.title || 'الثروة المعدنية ومصادر الطاقة'}`
  };
  const curriculumPath = CURRICULUM_DATA.lessons.map((lesson, index) => ({
    id: lesson.id,
    title: lesson.title,
    icon: lesson.icon || '',
    index: index + 1,
    objectives: lesson.objectives?.length || 0,
    media: lesson.media?.length || 0
  }));

  const libraryMediaItems = CURRICULUM_DATA.lessons
    .flatMap((lesson) => (lesson.media || []).map((media) => ({
      media,
      ownerLesson: lesson,
      mediaType: getHomeMediaType(media),
      title: getHomeMediaTitle(media, lesson),
      description: getHomeMediaDescription(media, lesson)
    })))
    .slice(0, 8);



  return (

    <div data-tts-root className="kid-treasure-home min-h-screen p-4 md:p-8 relative overflow-hidden" style={{backgroundImage: 'linear-gradient(90deg, #87CEEB 0%, #FFB6E1 15%, #DDA0DD 30%, #98FB98 45%, #FFE4B5 60%, #87CEEB 75%, #FFB347 90%, #FF69B4 100%)'}}>
      <div className="magic-orbs">
        <span className="magic-orb orb-1" />
        <span className="magic-orb orb-2" />
        <span className="magic-orb orb-3" />
        <span className="magic-orb orb-4" />
      </div>

      {/* Magical Background Particles */}

      <div className="absolute inset-0 pointer-events-none overflow-hidden">

        {[...Array(20)].map((_, i) => (

          <motion.div

            key={i}

            animate={{

              y: [-100, 1000],

              x: [Math.random() * 2000, Math.random() * 2000],

              rotate: [0, 360],

              opacity: [0, 0.4, 0],

              scale: [0.5, 1.2, 0.5]

            }}

            transition={{

              duration: 15 + Math.random() * 25,

              repeat: Infinity,

              ease: "linear",

              delay: Math.random() * 10

            }}

            className="absolute text-3xl sparkle-effect"

            style={{ left: `${Math.random() * 100}%`, top: `-100px` }}

          >

            {['', '', '', '', '', ''][Math.floor(Math.random() * 6)]}

          </motion.div>

        ))}

      </div>



      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 relative z-10">

        {/* News Flash */}

        <div className="home-hud-strip bg-white/20 backdrop-blur-md rounded-full py-3 px-8 mb-12 text-white font-black flex items-center gap-4 overflow-hidden border-2 border-white/30">

          <span className="bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm shrink-0 shadow-lg">خبر عاجل </span>

          <div className="whitespace-nowrap animate-marquee">

            المنصة تم تحديثها بكل الدروس الجديدة! استكشف منجم السكري ونهر النيل دلوقتي.. بطلنا {playerName} جاهز للمغامرة؟ 

          </div>

        </div>



        {/* Header */}

        <motion.div

          initial={{ y: -50, opacity: 0 }}

          animate={{ y: 0, opacity: 1 }}

          className="home-hero text-center mb-16 relative"

        >

          <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-20 pointer-events-none">

            <span className="text-[200px] select-none"></span>

          </div>

          <h1 className="home-hero-title text-7xl md:text-8xl font-black text-white mb-6 drop-shadow-[0_10px_10px_rgba(0,0,0,0.3)]">

            الخرائط التعليمية الذكية

          </h1>

          <p className="home-hero-subtitle text-2xl md:text-3xl text-blue-100 font-bold bg-white/10 backdrop-blur-md inline-block px-8 py-3 rounded-full border border-white/20">

            أهلاً يا بطل، {playerName}! جاهز تستكشف كنوز مصر؟ 

          </p>

        </motion.div>



        <motion.div

          initial={{ y: -50, opacity: 0 }}

          animate={{ y: 0, opacity: 1 }}

          className="home-status-card bg-white rounded-3xl p-6 md:p-8 mb-10 shadow-2xl"

        >

          <div className="flex items-center justify-between flex-wrap gap-4">

            <div>

              <h1 className="text-4xl md:text-5xl font-black mb-2">

                أهلاً {playerName}! 

              </h1>

              <p className="text-xl text-gray-600">

                جاهز لاكتشاف كنوز مصر؟

              </p>

            </div>



            <div className="flex gap-4">

              <div className="bg-yellow-100 rounded-2xl p-4 text-center">

                <div className="text-4xl mb-1">{currentLevelData.emoji}</div>

                <p className="text-sm font-bold">المستوى {currentLevel}</p>

              </div>

              <div className="bg-purple-100 rounded-2xl p-4 text-center">

                <div className="text-4xl mb-1"></div>

                <p className="text-2xl font-black">{totalPoints}</p>

                <p className="text-xs">نقطة</p>

              </div>

            </div>

          </div>



          {/* Progress Bar */}

          <div className="mt-6">

            <div className="flex justify-between text-sm font-bold mb-2">

              <span>{currentLevelData.name}</span>

              <span>{Math.round(progress)}%</span>

            </div>

            <div className="progress-bar">

              <div

                className="progress-fill"

                style={{ width: `${progress}%` }}

              />

            </div>

          </div>

        </motion.div>

        <motion.section
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="home-curriculum-board mb-12 rounded-[36px] p-6 md:p-8 border-2 border-white/50 shadow-2xl"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
            <div className="text-right">
              <h2 className="text-3xl md:text-4xl font-black text-slate-800"> مسار المنهج الذكي</h2>
              <p className="text-slate-600 font-bold mt-1">تقسيم واضح: صف  فصل  وحدة  درس  نشاط.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black">{curriculumScope.gradeLabel}</span>
              <span className="px-4 py-2 rounded-full bg-indigo-100 text-indigo-700 text-xs font-black">{curriculumScope.termLabel}</span>
              <span className="px-4 py-2 rounded-full bg-amber-100 text-amber-700 text-xs font-black">{curriculumScope.unitLabel}</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {curriculumPath.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/lesson/${item.id}`)}
                className="home-curriculum-item text-right rounded-[26px] p-4 border border-slate-100 bg-white/95 interactive-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-black text-slate-800 text-base">{item.title}</h3>
                  <span className="text-2xl">{item.icon}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-black">
                  <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-700">الدرس {item.index}</span>
                  <span className="px-2 py-1 rounded-full bg-sky-100 text-sky-700">الأهداف: {item.objectives}</span>
                  <span className="px-2 py-1 rounded-full bg-pink-100 text-pink-700">الوسائط: {item.media}</span>
                </div>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Platform Details */}

        <motion.div

          initial={{ y: 50, opacity: 0 }}

          whileInView={{ y: 0, opacity: 1 }}

          viewport={{ once: true }}

          className="home-platform-board bg-white/95 rounded-[40px] p-8 md:p-12 mb-16 shadow-2xl border-2 border-white/40"

        >

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-10">

            <div className="text-right">

              <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-3">نظرة سريعة على المنصة</h2>

              <p className="text-lg md:text-xl text-slate-600 font-bold">محتوى منظم، رحلة واضحة، وتجربة ممتعة لكل بطل.</p>

            </div>

            <div className="flex gap-3 flex-wrap">

              <div className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">مناهج مظبوطة</div>

              <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">رحلة موجهة</div>

              <div className="bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">تجربة تفاعلية</div>

            </div>

          </div>



          <div className="grid lg:grid-cols-3 gap-6 mb-12">

            {platformDetails.map(detail => (

              <div key={detail.title} className="bg-white rounded-3xl p-6 border-2 border-slate-100 shadow-xl interactive-card">

                <div className="flex items-center gap-3 mb-4">

                  <span className="text-3xl">{detail.icon}</span>

                  <h3 className="text-2xl font-black text-slate-800">{detail.title}</h3>

                </div>

                <ul className="space-y-3 text-slate-600 font-bold leading-relaxed">

                  {detail.items.map(item => (

                    <li key={item} className="flex items-start gap-3">

                      <span className="text-emerald-500 mt-1">{''}</span>

                      <span>{item}</span>

                    </li>

                  ))}

                </ul>

              </div>

            ))}

          </div>



          <div className="bg-gradient-to-r from-slate-50 to-white rounded-3xl p-6 md:p-8 border border-slate-100">

            <h3 className="text-2xl font-black text-slate-800 mb-6">ابدأ في 3 خطوات</h3>

            <div className="grid md:grid-cols-3 gap-6">

              {gettingStarted.map((item, idx) => (

                <motion.div 
                  key={item.step} 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-white rounded-3xl p-5 shadow-lg border border-slate-100 interactive-card hover-lift animate-float-kids"
                >

                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-black text-lg mb-4 animate-bounce-scale">{item.step}</div>

                  <h4 className="text-lg font-black text-slate-800 mb-2">{item.title}</h4>

                  <p className="text-sm text-slate-600 font-bold leading-relaxed">{item.desc}</p>

                </motion.div>

              ))}

            </div>

          </div>

        </motion.div>



        

        <motion.div
          initial={{ y: 30, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          className="home-stats-board mb-16 bg-white/90 backdrop-blur-md rounded-[40px] p-8 md:p-12 border-2 border-white shadow-xl"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8">
            <div className="text-right">
              <h2 className="text-3xl md:text-4xl font-black text-slate-800 mb-2">أرقام سريعة عن المنصة</h2>
              <p className="text-slate-600 font-bold">كل رقم هنا يساعدك تتابع تقدمك بسهولة.</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <div className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">تعليم ممتع</div>
              <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">تقدم واضح</div>
              <div className="bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-black interactive-chip">محتوى ثري</div>
            </div>
          </div>
            <div className="grid md:grid-cols-3 gap-6 text-center">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm interactive-card">
                <div className="text-4xl font-black text-slate-800">{totalLessons}</div>
                <div className="text-sm text-slate-600 font-bold">عدد الدروس</div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm interactive-card">
                <div className="text-4xl font-black text-slate-800">{totalMedia}</div>
                <div className="text-sm text-slate-600 font-bold">وسائط تعليمية</div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm interactive-card">
                <div className="text-4xl font-black text-slate-800">{totalSecrets}</div>
                <div className="text-sm text-slate-600 font-bold">أسرار معرفية</div>
              </div>
            </div>
        </motion.div>













{/* Journey Progress */}



        <div className="home-journey mb-20">

          <h3 className="text-3xl font-black text-white mb-8 text-right flex items-center justify-end gap-3">

            <span></span>

            رحلتك في كنوز مصر

          </h3>

          <div className="overflow-x-auto pb-6 -mx-4 md:mx-0">

            <div className="relative h-28 min-w-[680px] md:min-w-0 flex items-center justify-between px-6 md:px-10">

              <div className="absolute top-1/2 left-0 w-full h-2 bg-white/20 -translate-y-1/2 rounded-full overflow-hidden">

                <motion.div

                  initial={{ width: 0 }}

                  whileInView={{ width: `${(earnedBadges.length / CURRICULUM_DATA.lessons.length) * 100}%` }}

                  className="h-full bg-yellow-400"

                />

              </div>

              {CURRICULUM_DATA.lessons.map((lesson, i) => (

                <motion.div

                  key={lesson.id}

                  whileHover={{ scale: 1.2 }}

                  onClick={() => navigate(`/lesson/${lesson.id}`)}

                  className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center text-3xl cursor-pointer shadow-xl border-4 ${completedLessons.includes(lesson.id) ? 'bg-emerald-400 border-white' : 'bg-white border-white/50'}`}

                >

                  {lesson.icon}

                  {completedLessons.includes(lesson.id) && (

                    <div className="absolute -top-2 -right-2 bg-yellow-400 text-[10px] w-6 h-6 rounded-full flex items-center justify-center border-2 border-white"></div>

                  )}

                  <div className="absolute top-16 md:top-20 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] md:text-xs font-black text-white bg-black/20 px-2 py-1 rounded-full">{lesson.title}</div>

                </motion.div>

              ))}

            </div>

          </div>

        </div>



        {/* Menu Grid */}

        <div className="grid md:grid-cols-3 gap-8 mb-20">

          {menuItems.map((item, index) => (

            <motion.button

              key={item.path}

              initial={{ scale: 0, y: 50 }}

              animate={{ scale: 1, y: 0 }}

              transition={{

                type: "spring",

                stiffness: 260,

                damping: 20,

                delay: index * 0.1

              }}

              whileHover={{

                scale: 1.08,

                rotate: [0, -2, 2, -2, 0],

                transition: { duration: 0.5 }

              }}

              whileTap={{ scale: 0.9 }}

              onClick={() => navigate(item.path)}

              className={`home-menu-button bg-gradient-to-br ${item.color} rounded-[40px] p-10 text-white shadow-[0_20px_50px_rgba(0,0,0,0.2)] hover:shadow-3xl transition-all border-b-8 border-black/20 relative overflow-hidden group`}

            >

              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />

              <div className="text-8xl mb-6 drop-shadow-2xl animate-bounce-kids group-hover:animate-tada">

                {item.icon}

              </div>

              <h2 className="text-4xl font-black tracking-tight">{item.title}</h2>

            </motion.button>

          ))}

        </div>



        {/* Digital Library Section */}

        <motion.div

          initial={{ y: 50, opacity: 0 }}

          whileInView={{ y: 0, opacity: 1 }}

          viewport={{ once: true }}

          className="home-library-board home-library-shell bg-white/10 backdrop-blur-xl rounded-[50px] p-12 border-2 border-white/20 shadow-2xl"

        >

          <div className="home-library-header flex flex-col md:flex-row items-center justify-between gap-8 mb-12">

            <div className="home-library-heading text-right">

              <h2 className="home-library-title text-5xl font-black text-white mb-4">المكتبة الرقمية </h2>

              <p className="home-library-subtitle text-xl text-blue-100 font-bold">كل فيديوهات وصور المنهج في مكان واحد!</p>

            </div>

            <div className="home-library-stats flex gap-4">

              <div className="home-library-stat bg-white/20 p-4 rounded-3xl text-white text-center min-w-[100px]">

                <div className="home-library-stat-value text-3xl font-black">15+</div>

                <div className="home-library-stat-label text-xs opacity-70">فيديو</div>

              </div>

              <div className="home-library-stat bg-white/20 p-4 rounded-3xl text-white text-center min-w-[100px]">

                <div className="home-library-stat-value text-3xl font-black">10+</div>

                <div className="home-library-stat-label text-xs opacity-70">خريطة</div>

              </div>

              <div className="home-library-stat bg-white/20 p-4 rounded-3xl text-white text-center min-w-[100px]">

                <div className="home-library-stat-value text-3xl font-black">5+</div>

                <div className="home-library-stat-label text-xs opacity-70">تسجيل</div>

              </div>

            </div>

          </div>



          <div className="home-library-grid grid grid-cols-2 md:grid-cols-4 gap-6">

            {libraryMediaItems.map(({ media, ownerLesson, mediaType, title, description }, i) => (

              <motion.button

                key={`${ownerLesson.id}-${media.path || title}-${i}`}

                type="button"

                initial={{ y: 26, opacity: 0, scale: 0.96 }}

                whileInView={{ y: 0, opacity: 1, scale: 1 }}

                viewport={{ once: true, amount: 0.2 }}

                transition={{ duration: 0.36, delay: i * 0.05 }}

                whileHover={{
                  y: -8,
                  scale: 1.03,
                  rotate: i % 2 === 0 ? 1.6 : -1.6
                }}

                whileTap={{ scale: 0.97 }}

                className="home-library-media-card bg-white rounded-3xl p-3 shadow-xl cursor-pointer group relative overflow-hidden min-h-[250px] flex flex-col text-right"

                onClick={() => {
                  setSelectedMedia({
                    ...media,
                    type: mediaType,
                    title,
                    description
                  });
                }}

                aria-label={title}

              >

                <div className={`home-library-media-preview ${mediaType} relative z-[2] overflow-hidden rounded-2xl aspect-video bg-slate-100`}>
                  {mediaType === 'image' ? (
                    <img
                      src={media.path}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                      onError={(event) => {
                        const image = event.currentTarget;
                        if (image.dataset.fallbackApplied === 'true') return;
                        image.dataset.fallbackApplied = 'true';
                        image.src = IMAGE_FALLBACK_SRC;
                      }}
                    />
                  ) : mediaType === 'video' ? (
                    <video
                      className="h-full w-full object-cover"
                      src={media.path}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onCanPlay={(event) => {
                        event.currentTarget.play().catch(() => {});
                      }}
                      onError={(event) => {
                        const player = event.currentTarget;
                        const currentSrc = player.currentSrc || player.src || '';
                        if (player.dataset.fallbackApplied === 'true' || currentSrc.includes(VIDEO_FALLBACK_SRC)) return;
                        player.dataset.fallbackApplied = 'true';
                        player.src = VIDEO_FALLBACK_SRC;
                        player.load();
                      }}
                    />
                  ) : (
                    <div className="home-library-media-file h-full w-full flex items-center justify-center">
                      <span>{getHomeMediaTypeLabel(mediaType)}</span>
                    </div>
                  )}
                  <span className={`home-library-media-badge ${mediaType}`}>
                    {getHomeMediaTypeLabel(mediaType)}
                  </span>
                </div>

                <p className="home-library-media-title mt-3 font-black text-slate-800 text-sm line-clamp-2">{title}</p>

                <p className="home-library-media-desc mt-2 text-xs font-bold leading-relaxed line-clamp-2">{description}</p>

                <div className="home-library-media-overlay absolute inset-0 bg-gradient-to-t from-purple-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              </motion.button>

            ))}

          </div>



          <div className="mt-12 text-center">

            <button

              onClick={() => navigate('/lessons')}

              className="home-library-cta bg-white text-purple-600 px-12 py-4 rounded-2xl font-black text-xl shadow-xl hover:shadow-white/20 transition-all hover:-translate-y-1"

            >

              عرض كل المحتوى التعليمي

            </button>

          </div>

        </motion.div>



        {/* Badges Preview */}

        {earnedBadges.length > 0 && (

          <motion.div

            initial={{ y: 50, opacity: 0 }}

            animate={{ y: 0, opacity: 1 }}

            className="home-badges-board bg-white rounded-3xl p-6 shadow-2xl"

          >

            <h3 className="text-2xl font-black mb-4 flex items-center gap-2">

              <span></span>

              آخر جوائزك

            </h3>

            <div className="flex gap-3 overflow-x-auto">

              {earnedBadges.slice(-5).map((badgeId, index) => {

                const badge = LEVELS_SYSTEM.badges.find(b => b.id === badgeId) || { name: badgeId, emoji: '' };

                return (

                  <motion.div

                    key={badgeId}

                    initial={{ scale: 0 }}

                    animate={{ scale: 1 }}

                    transition={{ delay: index * 0.1 }}

                    className="flex flex-col items-center gap-1 shrink-0 bg-slate-50 p-3 rounded-2xl border-2 border-slate-100 min-w-[80px]"

                  >

                    <span className="text-3xl">{badge.emoji}</span>

                    <span className="text-[10px] font-black text-slate-600 text-center">{badge.name}</span>

                  </motion.div>

                );

              })}

            </div>

          </motion.div>

        )}

        {/* Floating Guide Fact */}

        <motion.div

          animate={{ y: [0, -20, 0], rotate: [0, 5, -5, 0] }}

          transition={{ duration: 6, repeat: Infinity }}

          className="home-guide-float fixed bottom-40 left-6 md:left-8 z-50 hidden md:block bg-white/90 backdrop-blur-md p-6 rounded-[30px] shadow-2xl border-4 border-purple-200 max-w-xs cursor-pointer group hover:bg-white"

          onClick={() => alert(" نصيحة سحرية من زيكو: عشان تفتح الهدايا وتجمع نقط كتير، لازم تخلص كل الدروس وتستكشف الخريطة كلها! يلا يا بطل!")}

        >

          <div className="absolute -top-12 -right-4 text-6xl group-hover:scale-120 transition-transform"></div>

          <div className="text-right">

            <h4 className="font-black text-purple-600 mb-2">المرشد الذكي بيقولك:</h4>

            <p className="text-slate-700 font-bold text-sm">أهلاً يا بطل! هل تعلم أن مصر هي موطن التاريخ والطاقة؟ ابدأ رحلتك الآن!</p>

          </div>

          <div className="mt-4 flex justify-between items-center">

            <span className="text-[10px] bg-purple-100 text-purple-600 px-2 py-1 rounded-full font-black">اضغط لسر جديد</span>

            <div className="flex gap-1">

              {[1, 2, 3].map(i => <div key={i} className="w-1 h-1 bg-purple-200 rounded-full" />)}

            </div>

          </div>

        </motion.div>

        <AnimatePresence>
          {selectedMedia && (
            <MediaViewer
              item={selectedMedia}
              onClose={() => setSelectedMedia(null)}
            />
          )}
        </AnimatePresence>

      </div>

    </div>

  );

}


