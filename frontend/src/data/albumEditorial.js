import jayVideoUrl from '../../../媒体素材/albums/videos/Jay.mp4?url'
import aiYouVideoUrl from '../../../媒体素材/albums/videos/哎呦，不错哦.mp4?url'
import bdjyVideoUrl from '../../../媒体素材/albums/videos/八度空间.mp4?url'
import fantasyVideoUrl from '../../../媒体素材/albums/videos/范特西.mp4?url'
import jingtanhaoVideoUrl from '../../../媒体素材/albums/videos/惊叹号.mp4?url'
import kuashidaiVideoUrl from '../../../媒体素材/albums/videos/跨时代.mp4?url'
import mojiezuoVideoUrl from '../../../媒体素材/albums/videos/魔杰座.mp4?url'
import qilixiangVideoUrl from '../../../媒体素材/albums/videos/七里香.mp4?url'
import shierVideoUrl from '../../../媒体素材/albums/videos/十二新作.mp4?url'
import wohenmangVideoUrl from '../../../媒体素材/albums/videos/我很忙.mp4?url'
import yehuimeiVideoUrl from '../../../媒体素材/albums/videos/叶惠美.mp4?url'
import yiranVideoUrl from '../../../媒体素材/albums/videos/依然范特西.mp4?url'
import bedtimeVideoUrl from '../../../媒体素材/albums/videos/周杰伦的床边故事.mp4?url'
import greatestVideoUrl from '../../../媒体素材/albums/videos/最伟大的作品.mp4?url'
import novemberVideoUrl from '../../../媒体素材/albums/videos/十一月的萧邦.mp4?url'
import sunChildVideoUrl from '../../../媒体素材/albums/videos/sun-child-mv-1080.mp4?url'
import { getAlbumStills } from '../utils/albumMedia'
import { buildVariedSongNote } from './albumSongNotes'
import { getSongPrompt } from './albumSongPrompts'

const ALBUM_VIDEO_SOURCES = {
  Jay: { videoUrl: jayVideoUrl, durationSeconds: 5 },
  范特西: { videoUrl: fantasyVideoUrl, durationSeconds: 9 },
  八度空间: { videoUrl: bdjyVideoUrl, durationSeconds: 7 },
  叶惠美: { videoUrl: yehuimeiVideoUrl, durationSeconds: 7 },
  七里香: { videoUrl: qilixiangVideoUrl, durationSeconds: 12 },
  依然范特西: { videoUrl: yiranVideoUrl, durationSeconds: 9 },
  我很忙: { videoUrl: wohenmangVideoUrl, durationSeconds: 8 },
  魔杰座: { videoUrl: mojiezuoVideoUrl, durationSeconds: 8 },
  跨时代: { videoUrl: kuashidaiVideoUrl, durationSeconds: 7 },
  惊叹号: { videoUrl: jingtanhaoVideoUrl, durationSeconds: 5.5 },
  十二新作: { videoUrl: shierVideoUrl, durationSeconds: 10 },
  '哎呦，不错哦': { videoUrl: aiYouVideoUrl, durationSeconds: 6 },
  十一月的萧邦: { videoUrl: novemberVideoUrl, durationSeconds: 4.7 },
  周杰伦的床边故事: { videoUrl: bedtimeVideoUrl, durationSeconds: 11 },
  最伟大的作品: { videoUrl: greatestVideoUrl, durationSeconds: 15 },
}

const ALBUM_TITLE_LAYOUTS = {
  最伟大的作品: 'bottom-right',
  周杰伦的床边故事: 'bottom-left',
  惊叹号: 'bottom-right',
  跨时代: 'upper-left',
  七里香: 'bottom-left',
  Jay: 'upper-right',
}

const SUN_CHILD_MEDIA = {
  mode: 'video',
  volume: 16,
  videoUrl: sunChildVideoUrl,
  caption: '官方 MV · 17 秒循环',
  frameLabel: '影像 / 声音 / 红色空间',
  navPrompt: '看看太阳之子的影像，再往下读专辑档案',
}

const SUN_CHILD_ALBUM = {
  index: 'TRACK 01',
  label: 'BEFORE THE LIGHT',
  heading: '光之前',
  title: '光到来之前，\n先听见一张唱片的呼吸。',
  intro:
    '《太阳之子》是周杰伦睽违近四年的第十六张录音室专辑。十二首全新创作，加上送给歌迷的彩蛋《圣诞星》，把古典名画、黑色电影、中国风、摇滚与抒情装进十三个不同的画框。',
  quote: '太阳，所到之处即带来光。',
  navPrompt: '《太阳之子》的专辑档案，先读这一页',
  facts: [
    { label: '发行', value: '2026.03.25' },
    { label: '正篇', value: '12 TRACKS' },
    { label: '彩蛋', value: '圣诞星' },
    { label: '实体', value: '画框式装帧' },
  ],
  chapters: [
    {
      number: '01',
      label: 'THE NAME',
      title: '一场雨停下来之后',
      body:
        '“太阳之子”来自张学友对周杰伦的昵称。2023 年香港《嘉年华》演唱会遇上狂风暴雨，开唱后雨却停了；张学友送上芒果和手写卡片，把这个带着幸运意味的称号正式交给他。',
    },
    {
      number: '02',
      label: 'THE FRAMES',
      title: '十二首歌，十二幅画',
      body:
        '同名曲是名画与枪战交叠的悬疑史诗；《西西里》落下黑色电影的阴影；《那天下雨了》是一张被雨晕开的纯爱插画；《湘女多情》用工笔勾勒中国风。每一首歌都有自己的光线、颜色与画法。',
    },
    {
      number: '03',
      label: 'THE OBJECT',
      title: '一张可以收藏的光',
      body:
        '实体专辑把欧风古典雕花窗做成外盒，封面标准字与外框烫金；打开后是信封式封套、无框画封面、小画板、线圈歌词本，以及做成迷你黑胶形状的 CD。音乐不只用来听，也被做成一件可以保存的物件。',
    },
  ],
}

const SUN_CHILD_TRACKS = {
  太阳之子: {
    order: 1,
    label: '名画悬疑史诗光',
    lyric: '谁弹奏着灰黑协奏曲',
    durationSeconds: 297,
    note:
      '导演先根据 DEMO 写出名画与枪战交错的 MV 剧本，方文山再依据初剪写词。三十幅名画被串成一条追捕吸血鬼的时空隧道，周杰伦则用更狂野的唱腔推开整张专辑。',
    prompt: '太阳之子，先看一幅会开枪的名画',
  },
  西西里: {
    order: 2,
    label: '黑色电影意象',
    lyric: '海风刮过了 无人的街道',
    durationSeconds: 229,
    note:
      '大编制古典弦乐与佛朗明哥吉他铺出宿命感。歌词像一篇黑帮文学，用柠檬树、火药、红酒与佩尔古萨湖，把西西里的夜色写成一场没有名字的告别。',
    prompt: '西西里，夜色里藏着一部黑色电影',
  },
  那天下雨了: {
    order: 3,
    label: '错过的纯爱雨渍画',
    lyric: '雪白的天空等待彩虹出现',
    durationSeconds: 223,
    note:
      '周杰伦用娓娓道来的第一人称，把六张插画串成一段错过：偶遇、幻想、毕业纪念册、书店、雨伞和老家。原本等待彩虹，最后只留下那个回不去的下雨天。',
    prompt: '那天下雨了，听完再想起一个人',
  },
  湘女多情: {
    order: 4,
    label: '多情中国风工笔画',
    lyric: '暮色已落地 檐下满园鸟啼',
    durationSeconds: 238,
    note:
      '故事发生在中国古代的湖南。热闹戏曲、满园鸟啼与沉默的倚窗人形成反差，落花、暮色和守候一起铺成一幅工笔长卷，写出中国风里克制而漫长的思念。',
    prompt: '湘女多情，等一幅工笔画慢慢展开',
  },
  谁稀罕: {
    order: 5,
    label: '逞强的洒脱喷漆画',
    lyric: '我知道我并没有他好',
    durationSeconds: 262,
    note:
      '一首用“讲反话”完成的分手情歌。副歌一开场就把情绪拉满，像在城市每个旧场景里喷上“谁稀罕”；嘴上潇洒，旋律却把不甘心全部说了出来。',
    prompt: '谁稀罕，把嘴硬留给这一首歌',
  },
  七月的极光: {
    order: 6,
    label: '浪漫极光印象派',
    lyric: '夕阳落在加油站的玻璃上',
    durationSeconds: 167,
    note:
      '夕阳落下，极光才真正亮起。电子合成器、碎拍与流动感像一场超现实公路旅行，把七月罕见的粉色极光写成爱情里最梦幻的一段光。',
    prompt: '七月的极光，现在出发刚刚好',
  },
  爱琴海: {
    order: 7,
    label: '恋恋南欧风情油画',
    lyric: '透明的瓶 闪烁着光',
    durationSeconds: 214,
    note:
      '不同于重逢，这是一首看着对方走远的风景画。蓝白房屋、伊亚教堂与海风都是背景，真正的主题是留在原地的人，和那些被潮水一点点冲散的纪念。',
    prompt: '邓紫棋也翻唱的爱琴海，了解一下吧',
  },
  'I Do': {
    order: 8,
    label: '永恒爱情雕塑',
    lyric: 'Baby 想像你在未来的画面',
    durationSeconds: 216,
    note:
      '电吉他开场，温暖的摇滚层层堆叠，最后落在坚定的鼓点上。方文山把无名指、红毯和誓言写成“从你和我变成我们”的瞬间，是整张专辑最直接的爱情祝福。',
    prompt: 'I Do，把爱情停在高光的一刻',
  },
  圣徒: {
    order: 9,
    label: '硬核摇滚叙事彩绘玻璃',
    lyric: '不屈是彩绘玻璃的光辉',
    durationSeconds: 175,
    note:
      '这是一封写给创作者的信仰宣言。HIP HOP 与史诗感编曲、枪支上膛的音效、彩绘玻璃般层层透出的光，把坚持艺术与守住内心写成一场硬核摇滚。',
    prompt: '圣徒，听见一束不肯熄灭的光',
  },
  女儿殿下: {
    order: 10,
    label: '鬼灵精怪放克蜡笔画',
    durationSeconds: 224,
    note:
      '放克节奏、爵士钢琴和女儿稚嫩的口白撞在一起。情绪可以下一秒崩溃，再下一秒撒娇，所有好气又好笑的亲子日常，都被写成一幅不受规则束缚的蜡笔画。',
    prompt: '女儿殿下，欢迎来到最可爱的失控现场',
  },
  淘金小镇: {
    order: 11,
    label: '十九世纪混现代淘金版画',
    lyric: '踩在坚硬的路不服也不喊苦',
    durationSeconds: 250,
    note:
      '口哨、酒馆、马蹄和矿坑组成一部西部短片。歌里的“淘金”也是追梦：没人能保证最后挖到什么，但只要还愿意上路，脚下那段不服输的路本身就是金。',
    prompt: '淘金小镇，跟着马蹄声往远方走',
  },
  乡间的路: {
    order: 12,
    label: '舒适悠闲民谣素描',
    durationSeconds: 202,
    note:
      '儿时的树、木屋、谷仓、草堆和一卡车玫瑰，把城市慢慢换成乡间。民谣、饶舌与合唱交替出现，像一层层颜料叠回青春，也把整张专辑稳稳落回路上。',
    prompt: '乡间的路，把这一张唱片慢慢听完',
  },
  圣诞星: {
    order: 13,
    label: '留给歌迷的彩蛋',
    durationSeconds: 181,
    note:
      '正篇结束之后留下的一束节日灯光。它像藏在画框背后的礼物，把整张专辑的炙热稍微调暗，换成更温柔、更适合独自重听的一点亮光。',
    prompt: '圣诞星，最后再收下一份礼物',
  },
}

const ALBUM_CATALOG = {
  Jay: {
    volume: 1,
    label: 'FIRST VOICE',
    heading: '第一声',
    title: '一切，从一卷录音带开始。',
    quote: '没有既定路线，才有后来的宇宙。',
    legacy: '这张专辑把R&B、嘻哈与古典放进同一间录音室，也第一次完整写下“周杰伦式”的节奏与旋律。',
  },
  范特西: {
    volume: 2,
    label: 'FANTASY WORLD',
    heading: '幻想世界',
    title: '把想象力，写进每一首歌。',
    quote: '音乐不是逃离现实，而是换一种方式看世界。',
    legacy: '东方意象、家庭故事与天马行空的角色扮演同时出现，让华语流行的题材边界被重新打开。',
  },
  八度空间: {
    volume: 3,
    label: 'EIGHT DIMENSIONS',
    heading: '八度之间',
    title: '青春、亲情与东方意象，各有自己的音高。',
    quote: '一个人的成长，也可以有八个声部。',
    legacy: '这张专辑把说唱节奏、抒情旋律和东方想象放进同一张地图，保留了他早期创作最鲜活的速度。',
  },
  叶惠美: {
    volume: 4,
    label: 'IN THE NAME OF',
    heading: '以母之名',
    title: '一个名字，改写一种音乐语法。',
    quote: '复古不是回到过去，是让旧影像重新发声。',
    legacy: '《以父之名》的电影感与《晴天》的校园记忆并置，形成他创作生涯最重要的一次风格分岔。',
  },
  七里香: {
    volume: 5,
    label: 'SUMMER LETTER',
    heading: '盛夏来信',
    title: '夏日很长，一首歌刚好装下青春。',
    quote: '那年夏天没有结束，只是被写进了旋律。',
    legacy: '校园、夏日和东方诗意在同一张唱片里并行，抒情旋律的明亮与细腻达到新的平衡。',
  },
  十一月的萧邦: {
    volume: 6,
    label: 'NOVEMBER CHOPIN',
    heading: '十一月',
    title: '钢琴落下以前，深秋已经开始。',
    quote: '古典不是形式，是情绪的另一种呼吸。',
    legacy: '钢琴、弦乐与城市夜色的气质贯穿整张专辑，把萧邦式的古典想象转译成流行音乐。',
  },
  依然范特西: {
    volume: 7,
    label: 'STILL FANTASY',
    heading: '仍然幻想',
    title: '再次出发，把想象写得更辽阔。',
    quote: '中国风、说唱与旋律，可以在同一张唱片里相遇。',
    legacy: '《千里之外》《听妈妈的话》《菊花台》等作品同时展开宽阔题材，也把中国风带进新的流行语境。',
  },
  我很忙: {
    volume: 8,
    label: 'ON THE RUN',
    heading: '忙碌之间',
    title: '越忙的时候，越需要一首慢下来的歌。',
    quote: '轻快与抒情，是同一枚唱片的两面。',
    legacy: '这张专辑在轻快节奏与细腻情歌之间切换，留下了《青花瓷》《彩虹》等跨越时代的旋律。',
  },
  魔杰座: {
    volume: 9,
    label: 'CAPRICORN',
    heading: '音乐魔术',
    title: '当旋律开始变魔术。',
    quote: '魔术让物件消失，音乐让记忆重新出现。',
    legacy: '魔术、星座与音乐游戏互相嵌套，轻松俏皮的外壳里保留着他对旋律与叙事的精确控制。',
  },
  跨时代: {
    volume: 10,
    label: 'THE ERA',
    heading: '新的时代',
    title: '走过去，也把时代一起带走。',
    quote: '每一次变化，都是给旧声音换一个新坐标。',
    legacy: '电子、古典与流行元素继续融合，这张专辑标记出他音乐生涯中承前启后的重要阶段。',
  },
  惊叹号: {
    volume: 11,
    label: 'EXCLAMATION',
    heading: '惊叹号',
    title: '玩心正盛，节奏全开。',
    quote: '音乐最有趣的时候，是不按常理出牌。',
    legacy: '明快的电子色彩、轻盈玩心与抒情表达交替出现，让整张专辑像一组高饱和度的音乐拼贴。',
  },
  十二新作: {
    volume: 12,
    label: 'OPUS 12',
    heading: '十二新作',
    title: '十二首歌，十二种生活切片。',
    quote: '故事不必宏大，只要足够真实。',
    legacy: '爱情、古风、校园与日常题材在一张专辑中并行，形成结构完整、旋律密度很高的一次创作。',
  },
  '哎呦，不错哦': {
    volume: 13,
    label: 'A-YO',
    heading: '幽默开场',
    title: '先笑一下，再认真想念。',
    quote: '幽默是挫折里最优雅的礼貌。',
    legacy: '幽默叙事和抒情旋律同时出现，卓别林式视觉、复古节奏与深沉情歌共同组成一张有表情的唱片。',
  },
  周杰伦的床边故事: {
    volume: 14,
    label: 'BEDTIME STORIES',
    heading: '床边故事',
    title: '把童话、家庭和浪漫，讲到最后。',
    quote: '长大以后，仍需要有人为夜晚留一盏灯。',
    legacy: '童话、亲子关系与浪漫想象被装进同一张专辑，熟悉的周氏旋律开始拥有更柔软的家庭视角。',
  },
  最伟大的作品: {
    volume: 15,
    label: 'GREATEST WORKS',
    heading: '艺术壮游',
    title: '创作，是一场没有终点的远行。',
    quote: '把沿途遇见的风景，写成可以留下来的作品。',
    legacy: '艺术史、旅行和跨地域拍摄成为线索，这张专辑把音乐、影像与文学典故重新编织成一场壮游。',
  },
}

const GENERIC_ALBUM_PROFILE = {
  index: 'TRACK 01',
  label: 'ALBUM NOTES',
  heading: '唱片之前',
  title: '在旋律开始之前，\n先认识这张唱片。',
  intro:
    '从封面、声音到曲序，这一页把专辑放回它发生的年代与情绪里。先读档案，再沿着唱片纹路慢慢听。',
  quote: '一张唱片，一段完整的时间。',
  navPrompt: '专辑档案就在眼前，往下读读',
  facts: [],
  chapters: [
    {
      number: '01',
      label: 'THE ALBUM',
      title: '一张唱片的时间',
      body: '从创作背景到声音方向，这张专辑保留了属于它自己的时代、光线和情绪。',
    },
    {
      number: '02',
      label: 'THE LISTENING',
      title: '沿着曲序往下听',
      body: '每一首歌都有独立的手记。把文字放在足够大的位置，让下一首旋律有地方停下来。',
    },
  ],
}

function normalizeTitle(value) {
  return String(value || '').trim()
}

function buildSunChildTracks(songs) {
  return (songs || [])
    .map((song) => {
      const track = SUN_CHILD_TRACKS[song.title]

      return {
        ...song,
        ...track,
        note: track?.note || `收录自《太阳之子》的第 ${track?.order || 1} 首歌。`,
        prompt: track?.prompt || `${song.title}，这一首也值得停下来听听`,
      }
    })
    .sort((left, right) => {
      const leftOrder = left.order ?? Number.MAX_SAFE_INTEGER
      const rightOrder = right.order ?? Number.MAX_SAFE_INTEGER
      return leftOrder - rightOrder || Number(left.id) - Number(right.id)
    })
}

function buildGenericTracks(albumTitle, songs) {
  return (songs || []).map((song, index) => ({
    ...song,
    label: `曲目 ${String(index + 1).padStart(2, '0')}`,
    lyric: '',
    order: index + 1,
    note: buildVariedSongNote(
      song.title,
      {
        albumTitle,
        index,
        songs,
      },
    ),
    prompt: getSongPrompt(
      song.title,
      `${song.title}，把这一刻交给旋律慢慢展开`,
    ),
  }))
}

function buildCatalogProfile(album, title, songs) {
  const catalog = ALBUM_CATALOG[title] || {
    volume: 0,
    label: 'ALBUM NOTES',
    heading: '唱片之前',
    title: '在旋律开始之前，\n先认识这张唱片。',
    quote: '一张唱片，一段完整的时间。',
    legacy: '从创作背景到声音方向，这张专辑保留了属于它自己的时代、光线和情绪。',
  }
  const songTitles = (songs || []).map((song) => song.title).filter(Boolean)
  const openingSongs = songTitles.slice(0, 3).join('、') || '收录曲目'
  const middleSong =
    songTitles[Math.floor(songTitles.length / 2)] || openingSongs
  const closingSong = songTitles.at(-1) || middleSong

  return {
    index: `VOL. ${String(catalog.volume).padStart(2, '0')}`,
    label: catalog.label,
    heading: catalog.heading,
    title: catalog.title,
    intro: album?.description || catalog.legacy,
    quote: catalog.quote,
    navPrompt: `《${title}》的专辑档案，先读这一页`,
    facts: [
      {
        label: '发行',
        value: album?.releaseDate
          ? String(album.releaseDate).replaceAll('-', '.')
          : '日期待补',
      },
      { label: '收录', value: `${songs?.length || 0} TRACKS` },
      { label: '载体', value: '录音室专辑' },
      { label: '编号', value: `NO. ${String(catalog.volume).padStart(2, '0')}` },
    ],
    chapters: [
      {
        number: '01',
        label: 'THE BEGINNING',
        title: `${title}的起点`,
        body: album?.description || catalog.legacy,
      },
      {
        number: '02',
        label: 'THE SEQUENCE',
        title: '沿着曲序，听见一条完整路线',
        body: `从《${openingSongs}》到《${closingSong}》，再把《${middleSong}》放回整张唱片的中间，曲序会比单曲更完整地保留这张专辑的情绪走向。`,
      },
      {
        number: '03',
        label: 'THE AFTERLIGHT',
        title: '为什么今天还值得重听',
        body: catalog.legacy,
      },
    ],
  }
}

function buildPlaceholderMedia(album, title, coverUrl) {
  const catalog = ALBUM_CATALOG[title]
  return {
    mode: 'placeholder',
    volume: catalog?.volume || 0,
    posterUrl: coverUrl,
    images: getAlbumStills(title, 7),
    caption: 'MV 影像位 · 等待视频素材',
    frameLabel: catalog?.label || 'ALBUM VISUAL',
    navPrompt: `《${title}》的影像位先留在这里，往下看看专辑档案`,
    placeholderTitle: 'MV 影像位已预留',
    placeholderNote: '当前专辑mv模块素材还在搜集，后续会陆续补充。',
  }
}

function buildVideoMedia(title, coverUrl) {
  const source = ALBUM_VIDEO_SOURCES[title]
  const catalog = ALBUM_CATALOG[title]
  const duration = `${source.durationSeconds} 秒`

  return {
    mode: 'video',
    volume: catalog?.volume || 0,
    videoUrl: source.videoUrl,
    posterUrl: coverUrl,
    caption: `专辑 MV 片段 · ${duration}循环`,
    frameLabel: catalog?.label || 'ALBUM VISUAL',
    navPrompt: `看看《${title}》的影像，再往下读专辑档案`,
  }
}

export function getAlbumExperience(album, songs, coverUrl) {
  const title = normalizeTitle(album?.title)
  const isSunChild = title === '太阳之子'
  const catalog = ALBUM_CATALOG[title]
  const profile = isSunChild
    ? SUN_CHILD_ALBUM
    : buildCatalogProfile(album, title, songs)
  const media = isSunChild
    ? {
        ...SUN_CHILD_MEDIA,
        posterUrl: coverUrl,
      }
    : ALBUM_VIDEO_SOURCES[title]
      ? buildVideoMedia(title, coverUrl)
      : buildPlaceholderMedia(album, title, coverUrl)

  return {
    isSunChild,
    titleLayout: ALBUM_TITLE_LAYOUTS[title] || '',
    media,
    headline:
      isSunChild
        ? '太阳落下之前，声音先亮起来。'
        : catalog?.title || album?.description || '让这张唱片重新转动。',
    story:
      album?.description
      || '这张专辑的完整背景还在整理中。先从曲目开始，沿着唱片纹路慢慢听。',
    profile,
    tracks:
      isSunChild
        ? buildSunChildTracks(songs)
        : buildGenericTracks(title, songs),
  }
}
