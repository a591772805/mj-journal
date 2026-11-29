// =====================================================
// MJ's Journal - Main JavaScript
// =====================================================

const SUPABASE_URL = "https://jgwqadfygzyotrdcwews.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ialig0BTTCj0vzexuWovOA_WEkCc3PN";

const translations = {
  en: {
    topline:"A personal journal of images & thoughts", navPhoto:"Photography", navVideos:"Videos", navJournal:"Journal", navAbout:"About",
    heroEyebrow:"NOTES FROM AN ORDINARY LIFE", heroTitle:'A little space<br><em>to notice life.</em>',
    heroIntro:"Photographs, places I've wandered through, and thoughts that might otherwise disappear. Nothing grand — just moments worth keeping.",
    explore:"Explore the journal", heroCaption:"Somewhere between here and there", sideNote:"COLLECTING THE ORDINARY",
    introQuote:"“Maybe a life is made of small things we almost didn't notice.”",
    photoEyebrow:"THROUGH MY LENS", photoTitle:"Photography", viewAll:"View the collection",
    photo1:"A quiet morning", photo2:"The last light", photo3:"A path through green", photo4:"A road with no hurry",
    photoNote:"A few frames from places, days, and passing moments. More to come.",
    videosEyebrow:"MOMENTS IN MOTION", videosTitle:"Videos", videosNote:"A little more of the journey", videosLoading:"Loading videos…", videosEmpty:"No videos here just yet. More moments will find their way here soon.", videoPlay:"Play video",
    journalEyebrow:"WORDS THAT STAY", journalTitle:"The Journal", journalCount:"A FEW RECENT NOTES",
    categoryReflection:"LIFE & REFLECTION", categoryTravel:"PLACES & JOURNEYS",
    articleTitle:"Some days, doing nothing is also a way of moving forward.",
    articleExcerpt:"I used to feel that every day needed to produce something — a result, a plan, a little progress I could point to. Lately, I'm learning that not every quiet day is a wasted one...",
    article2Title:"The best part of a walk is often what wasn't on the map.",
    article2Excerpt:"A turn taken without thinking. A small shop with its door open. The afternoon light falling across an unfamiliar street...",
    readMore:"Read the note", aboutEyebrow:"A LITTLE ABOUT THIS PLACE", aboutTitle:"Hello, I'm MJ.",
    aboutP1:"This is my small corner of the internet — a place for photographs, everyday discoveries, and thoughts gathered along the way.",
    aboutP2:"I like unhurried walks, quiet roads, good light, and the feeling of being present in an ordinary moment. This journal is simply a way to keep a record of them.",
    closing:"Thank you for stopping by.<br>Take your time. Stay a little.", footerText:"A quiet record of an ordinary life.", privacy:"Privacy Policy", affiliate:"Affiliate Disclosure", backTop:"Back to top ↑"
  },
  zh: {
    topline:"记录影像，也记录生活里的想法", navPhoto:"摄影", navJournal:"随笔", navAbout:"关于",
    heroEyebrow:"一个普通人的生活手记", heroTitle:'留一点空间，<br><em>好好感受生活。</em>',
    heroIntro:"拍下走过的地方，记下那些不想轻易忘记的念头。没有什么宏大的主题，只是一些值得留下的日常。",
    explore:"开始浏览", heroCaption:"在路上，也在生活里", sideNote:"收集平凡日常",
    introQuote:"“生活也许就是由许多差点被忽略的小事组成的。”",
    photoEyebrow:"镜头里的片刻", photoTitle:"摄影", viewAll:"浏览全部照片",
    photo1:"安静的清晨", photo2:"一天中最后的光", photo3:"穿过绿意的小路", photo4:"不必着急的路",
    photoNote:"一些关于地方、日子和转瞬即逝的片刻。以后还会慢慢更新。",
    videosEyebrow:"流动的生活片刻", videosTitle:"视频", videosNote:"沿途更多值得留下的片段", videosLoading:"正在加载视频……", videosEmpty:"这里暂时还没有视频，更多片刻会慢慢放进来。", videoPlay:"播放视频",
    journalEyebrow:"那些想留下的话", journalTitle:"个人随笔", journalCount:"最近的一些记录",
    categoryReflection:"生活与思考", categoryTravel:"地方与旅途",
    articleTitle:"有些日子，什么都不做，也是在慢慢向前走。",
    articleExcerpt:"以前总觉得，每一天都应该留下些什么：一个结果、一份计划，或者一点看得见的进步。后来才慢慢明白，并不是每个安静的日子都被浪费了……",
    article2Title:"散步最有意思的部分，往往不在地图上。",
    article2Excerpt:"一个不经意的转弯，一家开着门的小店，一束刚好落在陌生街道上的午后阳光……",
    readMore:"阅读这篇随笔", aboutEyebrow:"关于这个小小的空间", aboutTitle:"你好，我是 MJ。",
    aboutP1:"这里是我在互联网上留出的一小块地方，用来放照片、记录日常里的发现，也写下沿途慢慢积累的想法。",
    aboutP2:"我喜欢不赶时间的散步、安静的道路、恰到好处的光线，也喜欢认真感受一个普通瞬间的感觉。这个网站，只是想把这些时刻好好保存下来。",
    closing:"谢谢你刚好路过。<br>不妨慢一点，再停留一会儿。", footerText:"一个普通人的生活记录。", privacy:"隐私政策", affiliate:"联盟营销披露", backTop:"回到顶部 ↑"
  }
};

let currentLang = localStorage.getItem("mj-language") || "en";
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("mj-language", lang);
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  $$("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (translations[lang][key]) el.innerHTML = translations[lang][key];
  });

  $("#languageToggle").textContent = lang === "zh" ? "EN / 中" : "中 / EN";

  // Update captions of photos loaded from Supabase.
  $$(".photo-card .photo-title").forEach(el => {
    el.textContent = lang === "zh" ? el.dataset.titleZh : el.dataset.titleEn;
  });

  document.title = lang === "zh"
    ? "MJ's Journal — 慢慢记录生活"
    : "MJ's Journal — Moments, quietly kept";
}

$("#languageToggle").addEventListener("click", () => {
  applyLanguage(currentLang === "en" ? "zh" : "en");
  loadVideos();
  loadArticles();
});
applyLanguage(currentLang);

$("#menuToggle").addEventListener("click", () => {
  $(".main-nav").classList.toggle("open");
});
$$(".main-nav a").forEach(a => {
  a.addEventListener("click", () => $(".main-nav").classList.remove("open"));
});

// =====================================================
// Photo gallery and lightbox
// =====================================================

const gallery = $("#gallery");
let cards = [];
let activePhoto = 0;
let activePhotos = [];
const lightbox = $("#lightbox");

function showPhoto(index) {
  if (!activePhotos.length) return;

  activePhoto = (index + activePhotos.length) % activePhotos.length;
  const photo = activePhotos[activePhoto];
  const caption = currentLang === "zh" ? photo.captionZh : photo.captionEn;

  const lightboxImage = $("#lightboxImage");
  lightboxImage.src = photo.url;
  lightboxImage.alt = caption || "";
  lightboxImage.decoding = "async";
  $("#lightboxCaption").textContent = `${activePhoto + 1} / ${activePhotos.length}${caption ? " · " + caption : ""}`;

  // 提前下载下一张高清原图，切换时尽量减少等待。
  const nextPhoto = activePhotos[(activePhoto + 1) % activePhotos.length];
  if (nextPhoto && nextPhoto.url) {
    const preload = new Image();
    preload.src = nextPhoto.url;
  }
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
}

function bindPhotoEvents() {
  cards = Array.from(document.querySelectorAll(".photo-card"));
  cards.forEach(card => {
    card.addEventListener("click", () => {
      try {
        const grouped = JSON.parse(card.dataset.groupPhotos || "[]");
        activePhotos = grouped.length ? grouped : cards.map(item => ({
          url: item.dataset.full,
          captionZh: item.dataset.captionZh,
          captionEn: item.dataset.captionEn
        }));
      } catch (_) {
        activePhotos = cards.map(item => ({
          url: item.dataset.full,
          captionZh: item.dataset.captionZh,
          captionEn: item.dataset.captionEn
        }));
      }
      showPhoto(0);
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });
}

$("#lightboxClose").addEventListener("click", closeLightbox);
$("#lightboxPrev").addEventListener("click", () => showPhoto(activePhoto - 1));
$("#lightboxNext").addEventListener("click", () => showPhoto(activePhoto + 1));
lightbox.addEventListener("click", e => {
  if (e.target === lightbox) closeLightbox();
});

// Support keyboard navigation while the photo lightbox is open.
document.addEventListener("keydown", e => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    showPhoto(activePhoto + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    showPhoto(activePhoto - 1);
  } else if (e.key === "Escape") {
    closeLightbox();
  }
});

// =====================================================
// Load published photos from Supabase
// =====================================================

async function loadPhotos() {
  try {
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error("Supabase 客户端没有加载，请检查 index.html 中的 CDN 脚本。");
    }

    const supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );

    const { data, error } = await supabaseClient
      .from("photos")
      .select("id,group_id,title_zh,title_en,description_zh,description_en,image_url,category,is_published,sort_order,created_at")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      console.log("Supabase 中暂时没有已发布的照片，保留首页默认照片。");
      bindPhotoEvents();
      return;
    }

    gallery.innerHTML = "";

    const groups = new Map();
    data.forEach(photo => {
      const key = photo.group_id || photo.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(photo);
    });

    [...groups.values()].forEach((photos, index) => {
      const cover = photos[0];
      const titleZh = cover.title_zh || "";
      const titleEn = cover.title_en || titleZh || "Untitled";
      const captionZh = cover.description_zh || titleZh;
      const captionEn = cover.description_en || titleEn;
      const groupPhotos = photos.map(photo => ({
        url: photo.image_url,
        previewUrl: photo.image_url + ".preview.webp",
        captionZh: photo.description_zh || photo.title_zh || titleZh,
        captionEn: photo.description_en || photo.title_en || titleEn
      }));

      const card = document.createElement("button");
      card.type = "button";
      card.className = "photo-card";
      if (index === 0) card.classList.add("photo-large");
      if (index === 1) card.classList.add("photo-tall");
      card.dataset.groupPhotos = JSON.stringify(groupPhotos);
      card.dataset.full = cover.image_url;
      card.dataset.captionZh = captionZh;
      card.dataset.captionEn = captionEn;

      const img = document.createElement("img");
      img.src = cover.image_url + ".preview.webp";
      img.alt = titleZh || titleEn;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        if (img.dataset.fallbackUsed) return;
        img.dataset.fallbackUsed = "true";
        img.src = cover.image_url;
      }, { once: true });

      const caption = document.createElement("span");
      caption.className = "photo-caption";

      const number = document.createElement("b");
      number.textContent = String(index + 1).padStart(2, "0");

      const title = document.createElement("span");
      title.className = "photo-title";
      title.dataset.titleZh = titleZh;
      title.dataset.titleEn = titleEn;
      title.textContent = currentLang === "zh" ? titleZh : titleEn;

      const count = document.createElement("b");
      count.textContent = photos.length > 1 ? ` · ${photos.length} PHOTOS` : "";

      caption.appendChild(number);
      caption.appendChild(title);
      caption.appendChild(count);
      card.appendChild(img);
      card.appendChild(caption);
      gallery.appendChild(card);
    });

    bindPhotoEvents();
    console.log("Supabase 摄影作品加载成功，共 " + groups.size + " 组、" + data.length + " 张照片。");

  } catch (error) {
    console.error("照片加载失败：", error);
    // If loading fails, keep the original sample photos on the page.
    bindPhotoEvents();
  }
}

loadPhotos();


// =====================================================
// Load published YouTube videos from Supabase
// =====================================================

async function loadVideos() {
  const videoGrid = $("#videoGrid");
  if (!videoGrid) return;

  try {
    const supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );

    const { data, error } = await supabaseClient
      .from("videos")
      .select("id,youtube_video_id,title_en,title_zh,description_en,description_zh,category,is_published,sort_order,created_at")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      videoGrid.innerHTML = '<p class="video-empty" data-i18n="videosEmpty">' +
        translations[currentLang].videosEmpty + '</p>';
      return;
    }

    videoGrid.innerHTML = "";

    data.forEach(video => {
      const videoId = String(video.youtube_video_id || "").trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return;

      const title = currentLang === "zh"
        ? (video.title_zh || video.title_en || "")
        : (video.title_en || video.title_zh || "");
      const description = currentLang === "zh"
        ? (video.description_zh || video.description_en || "")
        : (video.description_en || video.description_zh || "");

      const card = document.createElement("article");
      card.className = "video-card";

      const frame = document.createElement("div");
      frame.className = "video-frame";

      const cover = document.createElement("button");
      cover.type = "button";
      cover.className = "video-cover";
      cover.setAttribute("aria-label", (translations[currentLang].videoPlay || "Play video") + ": " + title);

      const image = document.createElement("img");
      image.src = "https://i.ytimg.com/vi/" + encodeURIComponent(videoId) + "/hqdefault.jpg";
      image.alt = title;
      image.loading = "lazy";

      const play = document.createElement("span");
      play.className = "video-play";
      play.setAttribute("aria-hidden", "true");
      play.textContent = "▶";

      cover.appendChild(image);
      cover.appendChild(play);
      cover.addEventListener("click", () => {
        const iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" +
          encodeURIComponent(videoId) + "?autoplay=1&rel=0";
        iframe.title = title || "MJ's Journal video";
        iframe.loading = "lazy";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allowFullscreen = true;
        frame.replaceChildren(iframe);
      });

      frame.appendChild(cover);

      const info = document.createElement("div");
      info.className = "video-info";

      const heading = document.createElement("h3");
      heading.textContent = title;

      const summary = document.createElement("p");
      summary.textContent = description;

      info.appendChild(heading);
      if (description) info.appendChild(summary);

      card.appendChild(frame);
      card.appendChild(info);
      videoGrid.appendChild(card);
    });

    if (!videoGrid.children.length) {
      videoGrid.innerHTML = '<p class="video-empty">' +
        translations[currentLang].videosEmpty + '</p>';
    }
  } catch (error) {
    console.error("视频加载失败：", error);
    videoGrid.innerHTML = '<p class="video-empty">' +
      (currentLang === "zh" ? "视频暂时无法加载，请稍后再试。" : "Videos are temporarily unavailable. Please try again later.") +
      '</p>';
  }
}

loadVideos();

// =====================================================
// Load published journal entries from Supabase
// =====================================================

let currentArticles = [];

async function loadArticles() {
  const journalList = $("#journalList");
  if (!journalList) return;

  try {
    const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    const { data, error } = await supabaseClient
      .from("posts")
      .select("id,title_zh,title_en,excerpt_zh,excerpt_en,content_zh,content_en,category,cover_image,status,published_at,created_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (error) throw error;
    currentArticles = data || [];

    // Keep the original sample journal entries visible until the first
    // published database article is added.
    if (!currentArticles.length && window.MJ_CONTENT && Array.isArray(window.MJ_CONTENT.articles)) {
      currentArticles = window.MJ_CONTENT.articles.map((item, index) => ({
        id: item.id || "sample-" + index,
        title_zh: item.title.zh,
        title_en: item.title.en,
        excerpt_zh: (item.paragraphs.zh || []).slice(0, 1).join(" "),
        excerpt_en: (item.paragraphs.en || []).slice(0, 1).join(" "),
        content_zh: (item.paragraphs.zh || []).join("\n\n"),
        content_en: (item.paragraphs.en || []).join("\n\n"),
        category: item.category[currentLang],
        created_at: "2026-11-29T00:00:00Z",
        cover_image: ""
      }));
    }

    journalList.innerHTML = "";

    if (!currentArticles.length) {
      const empty = document.createElement("p");
      empty.className = "journal-empty";
      empty.textContent = currentLang === "zh"
        ? "这里暂时还没有公开的随笔，新的记录会慢慢放进来。"
        : "No journal entries just yet. New notes will find their way here soon.";
      journalList.appendChild(empty);
      return;
    }

    currentArticles.forEach(post => {
      const title = currentLang === "zh" ? (post.title_zh || post.title_en || "") : (post.title_en || post.title_zh || "");
      const excerpt = currentLang === "zh" ? (post.excerpt_zh || post.excerpt_en || "") : (post.excerpt_en || post.excerpt_zh || "");
      const category = post.category || (currentLang === "zh" ? "生活记录" : "JOURNAL");
      const date = new Date(post.published_at || post.created_at || Date.now());

      const article = document.createElement("article");
      article.className = "journal-feature";

      const dateEl = document.createElement("div");
      dateEl.className = "journal-date";
      const day = document.createElement("span");
      day.textContent = String(date.getDate()).padStart(2, "0");
      const dash = document.createElement("span");
      dash.textContent = "—";
      const year = document.createElement("span");
      year.textContent = String(date.getFullYear());
      dateEl.append(day, dash, year);

      const content = document.createElement("div");
      content.className = "journal-content";
      const categoryEl = document.createElement("p");
      categoryEl.className = "category";
      categoryEl.textContent = category;
      const titleEl = document.createElement("h3");
      titleEl.textContent = title;
      const readButton = document.createElement("button");
      readButton.type = "button";
      readButton.className = "read-more";
      readButton.textContent = translations[currentLang].readMore;
      const arrow = document.createElement("span");
      arrow.textContent = "↗";
      readButton.appendChild(arrow);
      readButton.addEventListener("click", () => openArticle(post));

      content.append(categoryEl, titleEl);
      if (excerpt) {
        const excerptEl = document.createElement("p");
        excerptEl.textContent = excerpt;
        content.appendChild(excerptEl);
      }
      content.appendChild(readButton);

      const imageWrap = document.createElement("div");
      imageWrap.className = "journal-image";
      if (post.cover_image) {
        const image = document.createElement("img");
        image.src = post.cover_image;
        image.alt = title;
        image.loading = "lazy";
        imageWrap.appendChild(image);
      } else {
        imageWrap.classList.add("journal-image-empty");
        imageWrap.setAttribute("aria-hidden", "true");
      }

      article.append(dateEl, content, imageWrap);
      journalList.appendChild(article);
    });
  } catch (error) {
    console.error("随笔加载失败：", error);
    journalList.innerHTML = "";
    const message = document.createElement("p");
    message.className = "journal-empty";
    message.textContent = currentLang === "zh" ? "随笔暂时无法加载，请稍后再试。" : "Journal entries are temporarily unavailable. Please try again later.";
    journalList.appendChild(message);
  }
}


// 只渲染编辑器支持的文章标签，并严格限制图片来源和内联样式
function sanitizeArticleHtml(rawHtml) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(String(rawHtml || ""), "text/html");
  const fragment = document.createDocumentFragment();
  const allowedTags = new Set(["P","BR","STRONG","B","EM","I","U","SPAN","FONT","H2","H3","UL","OL","LI","BLOCKQUOTE","IMG"]);
  const allowedFonts = new Set(["Arial","Georgia","Times New Roman","Microsoft YaHei","Noto Sans SC"]);
  const safeColors = /^(#[0-9a-f]{3,8}|rgb\([\d\s,.%]+\)|rgba\([\d\s,.%]+\)|[a-z]{3,20})$/i;

  function copyNode(source, parent) {
    if (source.nodeType === Node.TEXT_NODE) {
      parent.appendChild(document.createTextNode(source.nodeValue || ""));
      return;
    }
    if (source.nodeType !== Node.ELEMENT_NODE) return;
    const tag = source.tagName;
    if (!allowedTags.has(tag)) {
      [...source.childNodes].forEach(child => copyNode(child, parent));
      return;
    }
    if (tag === "IMG") {
      const src = source.getAttribute("src") || "";
      const prefix = "https://jgwqadfygzyotrdcwews.supabase.co/storage/v1/object/public/journal-images/";
      if (!src.startsWith(prefix) || src.includes("..")) return;
      const image = document.createElement("img");
      image.src = src;
      image.alt = source.getAttribute("alt") || "";
      image.className = "article-inline-image";
      image.loading = "lazy";
      image.decoding = "async";
      parent.appendChild(image);
      return;
    }
    const clean = document.createElement(tag.toLowerCase());
    if (tag === "SPAN" || tag === "FONT") {
      const style = source.style;
      const color = (style.color || source.getAttribute("color") || "").trim();
      const size = style.fontSize.trim();
      const font = (style.fontFamily || source.getAttribute("face") || "").replace(/['"]/g, "").split(",")[0].trim();
      if (color && safeColors.test(color)) clean.style.color = color;
      if (/^(1[0-9]|[2-3][0-9]|4[0-8])px$/.test(size)) clean.style.fontSize = size;
      if (tag === "FONT" && /^[1-7]$/.test(source.getAttribute("size") || "")) {
        clean.style.fontSize = ["","10px","12px","14px","16px","18px","24px","32px"][Number(source.getAttribute("size"))];
      }
      if (allowedFonts.has(font)) clean.style.fontFamily = font;
    }
    [...source.childNodes].forEach(child => copyNode(child, clean));
    parent.appendChild(clean);
  }
  [...parsed.body.childNodes].forEach(node => copyNode(node, fragment));
  return fragment;
}

// 文章插图独立查看器，不影响首页摄影图库的灯箱状态
let articleImageViewer;
function openArticleImage(src, alt) {
  if (!articleImageViewer) {
    articleImageViewer = document.createElement("div");
    articleImageViewer.className = "article-image-viewer";
    articleImageViewer.setAttribute("aria-hidden", "true");
    articleImageViewer.innerHTML = '<button type="button" class="article-image-viewer-close" aria-label="Close image">×</button><img alt="">';
    document.body.appendChild(articleImageViewer);
    articleImageViewer.addEventListener("click", event => {
      if (event.target === articleImageViewer || event.target.closest(".article-image-viewer-close")) {
        articleImageViewer.classList.remove("open");
        articleImageViewer.setAttribute("aria-hidden", "true");
      }
    });
  }
  const image = articleImageViewer.querySelector("img");
  image.src = src;
  image.alt = alt || "";
  articleImageViewer.classList.add("open");
  articleImageViewer.setAttribute("aria-hidden", "false");
}
$("#modalBody").addEventListener("click", event => {
  const image = event.target.closest("img.article-inline-image");
  if (image) openArticleImage(image.src, image.alt);
});

function openArticle(article) {
  const title = currentLang === "zh" ? (article.title_zh || article.title_en || "") : (article.title_en || article.title_zh || "");
  const category = article.category || (currentLang === "zh" ? "生活记录" : "JOURNAL");
  const body = currentLang === "zh"
    ? (article.content_zh || article.content_en || article.excerpt_zh || article.excerpt_en || "")
    : (article.content_en || article.content_zh || article.excerpt_en || article.excerpt_zh || "");
  const date = new Date(article.published_at || article.created_at || Date.now());

  $("#modalCategory").textContent = category;
  $("#modalTitle").textContent = title;
  $("#modalDate").textContent = date.toLocaleDateString(currentLang === "zh" ? "zh-CN" : "en", {
    year: "numeric", month: "long", day: "numeric"
  }) + " · MJ";

  const modalBody = $("#modalBody");
  modalBody.replaceChildren();
  if (/<(?:p|br|strong|b|em|i|u|span|font|h[23]|ul|ol|li|blockquote|img)\b/i.test(body)) {
    modalBody.appendChild(sanitizeArticleHtml(body));
  } else {
    body.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean).forEach(part => {
      const paragraph = document.createElement("p");
      paragraph.textContent = part;
      modalBody.appendChild(paragraph);
    });
  }

  $("#articleModal").classList.add("open");
  $("#articleModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeArticle() {
  $("#articleModal").classList.remove("open");
  $("#articleModal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

loadArticles();

$("#modalClose").addEventListener("click", closeArticle);
$("#articleModal").addEventListener("click", e => {
  if (e.target === $("#articleModal")) closeArticle();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeLightbox();
    closeArticle();
    if (articleImageViewer) { articleImageViewer.classList.remove("open"); articleImageViewer.setAttribute("aria-hidden", "true"); }
  }
  if (lightbox.classList.contains("open") && e.key === "ArrowRight") {
    showPhoto(activePhoto + 1);
  }
  if (lightbox.classList.contains("open") && e.key === "ArrowLeft") {
    showPhoto(activePhoto - 1);
  }
});
