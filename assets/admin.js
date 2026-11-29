
const SUPABASE_URL = "https://jgwqadfygzyotrdcwews.supabase.co";
const KEY_STORAGE = "mj_supabase_publishable_key";

let supabaseClient = null;
let currentPhotos = [];
let currentPosts = [];
let currentVideos = [];

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const setupPanel = $("#setupPanel");
const dashboard = $("#dashboard");

const showMessage = (selector, message, good = false) => {
  const el = $(selector);
  el.textContent = message;
  el.style.color = good ? "#68745c" : "#9a6658";
};

function initClient(key) {
  if (!window.supabase || !key) {
    throw new Error("请先填写 Supabase Publishable / anon key。");
  }
  supabaseClient = window.supabase.createClient(SUPABASE_URL, key);
}

const storedKey = localStorage.getItem(KEY_STORAGE) || "";
$("#supabaseKey").value = storedKey;
$("#settingsKey").value = storedKey;

$("#saveKeyBtn").addEventListener("click", () => {
  const key = $("#supabaseKey").value.trim();

  if (!key) {
    showMessage("#loginMessage", "请先粘贴 Supabase 的公开 Publishable / anon key。");
    return;
  }

  localStorage.setItem(KEY_STORAGE, key);
  $("#settingsKey").value = key;

  try {
    initClient(key);
    showMessage("#loginMessage", "连接密钥已保存在当前浏览器，可以登录了。", true);
  } catch (e) {
    showMessage("#loginMessage", e.message);
  }
});

$("#updateKeyBtn").addEventListener("click", () => {
  const key = $("#settingsKey").value.trim();

  if (!key) {
    showMessage("#postMessage", "密钥不能为空。");
    return;
  }

  localStorage.setItem(KEY_STORAGE, key);
  initClient(key);
  alert("连接设置已更新，请退出后重新登录。");
});

async function verifyAdmin() {
  const { data, error } = await supabaseClient.rpc("is_journal_admin");

  if (error) throw error;
  if (data !== true) {
    throw new Error("这个账号尚未获得网站管理员权限。");
  }
}

async function enterDashboard() {
  setupPanel.classList.add("hidden");
  dashboard.classList.remove("hidden");
  $("#logoutBtn").classList.remove("hidden");

  await loadPhotos();
  await loadPosts();
  await loadVideos();
}

async function login() {
  try {
    const key = localStorage.getItem(KEY_STORAGE) || $("#supabaseKey").value.trim();

    if (!key) throw new Error("请先填写并保存 Supabase 公开密钥。");

    initClient(key);

    const email = $("#email").value.trim();
    const password = $("#password").value;

    if (!email || !password) {
      throw new Error("请输入管理员邮箱和密码。");
    }

    $("#loginBtn").disabled = true;
    showMessage("#loginMessage", "正在登录…", true);

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    await verifyAdmin();
    await enterDashboard();

    showMessage("#loginMessage", "登录成功。", true);
  } catch (e) {
    if (supabaseClient) {
      await supabaseClient.auth.signOut().catch(() => {});
    }
    showMessage("#loginMessage", e.message || "登录失败，请检查设置。");
  } finally {
    $("#loginBtn").disabled = false;
  }
}

$("#loginBtn").addEventListener("click", login);

$("#password").addEventListener("keydown", e => {
  if (e.key === "Enter") login();
});

$("#logoutBtn").addEventListener("click", async () => {
  if (supabaseClient) await supabaseClient.auth.signOut();

  dashboard.classList.add("hidden");
  setupPanel.classList.remove("hidden");
  $("#logoutBtn").classList.add("hidden");
});

function switchTab(name) {
  $$(".tab").forEach(t => {
    t.classList.toggle("active", t.dataset.tab === name);
  });

  $$(".tab-panel").forEach(p => p.classList.add("hidden"));

  $("#" + name + "Tab").classList.remove("hidden");

  if (name === "settings") {
    $("#settingsKey").value = localStorage.getItem(KEY_STORAGE) || "";
  }
}

$$(".tab").forEach(t => {
  t.addEventListener("click", () => switchTab(t.dataset.tab));
});

async function loadPhotos() {
  const { data, error } = await supabaseClient
    .from("photos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    $("#photoList").textContent = error.message;
    return;
  }

  currentPhotos = data || [];
  const groups = new Map();
  currentPhotos.forEach(photo => {
    const key = photo.group_id || photo.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(photo);
  });

  $("#photoList").innerHTML = groups.size
    ? [...groups.entries()].map(([groupId, photos]) => {
      const p = photos[0];
      const published = photos.every(photo => photo.is_published);
      return `
        <article class="photo-item">
          <img src="${escapeAttr(p.image_url)}.preview.webp" data-original-src="${escapeAttr(p.image_url)}" alt="">
          <div class="photo-item-info">
            <h4>${escapeHtml(p.title_zh || p.title_en || "未命名作品")}</h4>
            <div class="item-meta">
              ${escapeHtml(p.category || "未分类")} · ${photos.length} 张照片 · ${published ? "已展示" : "未全部展示"}
            </div>
            <div class="item-actions">
              <button data-photo-group-preview="${escapeAttr(groupId)}">生成/更新预览图</button>
              <button data-photo-group-toggle="${escapeAttr(groupId)}">${published ? "整组隐藏" : "整组展示"}</button>
              <button class="delete" data-photo-group-delete="${escapeAttr(groupId)}">删除整组</button>
            </div>
          </div>
        </article>
      `;
    }).join("")
    : "<p class='muted'>还没有摄影作品。上传第一组照片吧。</p>";

  $("#photoList").querySelectorAll("img[data-original-src]").forEach(image => {
    image.addEventListener("error", () => {
      if (image.dataset.fallbackUsed) return;
      image.dataset.fallbackUsed = "true";
      image.src = image.dataset.originalSrc;
    }, { once: true });
  });
}

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function escapeAttr(s = "") {
  return escapeHtml(s);
}

// 为摄影作品生成网页预览图；原始文件始终单独保留。
async function createPhotoPreview(file) {
  const bitmap = await createImageBitmap(file);
  const maxEdge = 2000;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error("无法生成照片预览图。")), "image/webp", 0.84);
  });
  return new File([blob], "preview.webp", { type: "image/webp" });
}

// ================================
// 照片上传：增加分阶段错误提示
// ================================

$("#photoForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const fd = new FormData(form);
  const files = [...(form.elements.images.files || [])];
  const groupId = crypto.randomUUID();
  const uploadedPaths = [];
  let uploadStage = "准备上传照片";

  try {
    if (!files.length) throw new Error("请至少选择一张照片。");
    const invalid = files.find(file => !file.type.startsWith("image/") || file.size > 50 * 1024 * 1024);
    if (invalid) throw new Error("请检查所选文件：只能上传图片，且每张不超过 50 MB。");

    showMessage("#photoMessage", `准备上传 ${files.length} 张照片…`, true);
    const rows = [];

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `photos/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      uploadStage = `上传第 ${index + 1}/${files.length} 张照片`;
      showMessage("#photoMessage", `${uploadStage}…`, true);

      const { error: uploadError } = await supabaseClient.storage
        .from("journal-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;

      uploadedPaths.push(path);

      // 另外上传轻量预览图，原图不做任何压缩或覆盖。
      try {
        const previewFile = await createPhotoPreview(file);
        const previewPath = path + ".preview.webp";
        const { error: previewError } = await supabaseClient.storage
          .from("journal-images")
          .upload(previewPath, previewFile, { cacheControl: "3600", upsert: false });
        if (previewError) throw previewError;
        uploadedPaths.push(previewPath);
      } catch (previewError) {
        console.warn("预览图生成失败，将暂时使用原图展示：", previewError);
      }

      const { data: urlData } = supabaseClient.storage
        .from("journal-images")
        .getPublicUrl(path);

      rows.push({
        group_id: groupId,
        title_zh: fd.get("title_zh"),
        title_en: fd.get("title_en"),
        description_zh: fd.get("description_zh"),
        description_en: fd.get("description_en"),
        category: fd.get("category"),
        sort_order: Number(fd.get("sort_order") || 0),
        image_url: urlData.publicUrl,
        is_published: true
      });
    }

    uploadStage = "保存作品信息到数据库";
    const { error } = await supabaseClient.from("photos").insert(rows);
    if (error) throw error;

    form.reset();
    form.elements.sort_order.value = 0;
    showMessage("#photoMessage", `已成功上传并保存一组作品，共 ${rows.length} 张照片。`, true);
    await loadPhotos();
  } catch (err) {
    console.error("摄影作品上传错误：", err);
    if (uploadedPaths.length) {
      await supabaseClient.storage.from("journal-images").remove(uploadedPaths);
    }
    showMessage("#photoMessage", uploadStage + "失败：" + (err.message || "未知错误"));
  }
});

// 为已经上传的照片补生成预览图，不改动高清原图。
async function createPreviewsForGroup(groupId, button) {
  const group = currentPhotos.filter(photo => (photo.group_id || photo.id) === groupId);
  if (!group.length) return;
  button.disabled = true;
  try {
    for (let index = 0; index < group.length; index++) {
      const photo = group[index];
      showMessage("#photoMessage", "正在生成第 " + (index + 1) + "/" + group.length + " 张预览图…", true);
      const marker = "/storage/v1/object/public/journal-images/";
      const position = photo.image_url.indexOf(marker);
      if (position < 0) throw new Error("无法识别照片的存储路径。");
      const path = decodeURIComponent(photo.image_url.slice(position + marker.length));
      const response = await fetch(photo.image_url);
      if (!response.ok) throw new Error("原图下载失败，HTTP " + response.status);
      const previewFile = await createPhotoPreview(await response.blob());
      const previewPath = path + ".preview.webp";
      // 先删除可能存在的旧预览图，再以普通 INSERT 方式上传，避免 upsert 触发 UPDATE RLS。
      const { error: removeError } = await supabaseClient.storage
        .from("journal-images")
        .remove([previewPath]);
      if (removeError) throw removeError;

      const { error } = await supabaseClient.storage.from("journal-images").upload(
        previewPath,
        previewFile,
        { cacheControl: "3600", upsert: false, contentType: "image/webp" }
      );
      if (error) throw error;
    }
    showMessage("#photoMessage", "已为这组 " + group.length + " 张照片生成预览图，高清原图保持不变。", true);
    await loadPhotos();
  } catch (error) {
    showMessage("#photoMessage", "生成预览图失败：" + (error.message || "请稍后重试。"));
  } finally {
    button.disabled = false;
  }
}

// 摄影作品按组展示、隐藏或删除
$("#photoList").addEventListener("click", async e => {
  const preview = e.target.closest("[data-photo-group-preview]");
  const toggle = e.target.closest("[data-photo-group-toggle]");
  const del = e.target.closest("[data-photo-group-delete]");

  if (preview) {
    await createPreviewsForGroup(preview.dataset.photoGroupPreview, preview);
    return;
  }

  if (toggle) {
    const group = currentPhotos.filter(photo => (photo.group_id || photo.id) === toggle.dataset.photoGroupToggle);
    if (!group.length) return;
    const shouldPublish = !group.every(photo => photo.is_published);
    const { error } = await supabaseClient.from("photos")
      .update({ is_published: shouldPublish })
      .eq("group_id", toggle.dataset.photoGroupToggle);
    if (error) alert(error.message);
    else await loadPhotos();
  }

  if (del) {
    const group = currentPhotos.filter(photo => (photo.group_id || photo.id) === del.dataset.photoGroupDelete);
    if (!group.length || !confirm(`确定删除整组作品吗？这会删除其中的 ${group.length} 张照片及其数据库记录。`)) return;

    const paths = group.map(photo => {
      const marker = "/storage/v1/object/public/journal-images/";
      const position = photo.image_url.indexOf(marker);
      return position >= 0 ? decodeURIComponent(photo.image_url.slice(position + marker.length)) : null;
    }).filter(Boolean);
    const allPaths = paths.flatMap(path => [path, path + ".preview.webp"]);

    if (paths.length) {
      const { error: storageError } = await supabaseClient.storage.from("journal-images").remove(allPaths);
      if (storageError) {
        alert("删除图片文件失败：" + storageError.message);
        return;
      }
    }

    const { error } = await supabaseClient.from("photos").delete().eq("group_id", del.dataset.photoGroupDelete);
    if (error) alert(error.message);
    else await loadPhotos();
  }
});

$("#refreshPhotos").addEventListener("click", loadPhotos);

// 文章封面本地选择与预览
let coverPreviewObjectUrl = "";

function setCoverPreview(url) {
  const wrap = $("#coverPreviewWrap");
  const image = $("#coverPreview");
  if (!url) {
    image.removeAttribute("src");
    wrap.classList.add("hidden");
    return;
  }
  image.src = url;
  wrap.classList.remove("hidden");
}

function clearCoverPreview() {
  if (coverPreviewObjectUrl) {
    URL.revokeObjectURL(coverPreviewObjectUrl);
    coverPreviewObjectUrl = "";
  }
  setCoverPreview("");
}

$("#postForm").elements.cover_file.addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showMessage("#postMessage", "请选择图片文件。");
    e.target.value = "";
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    showMessage("#postMessage", "封面图片不能超过 50 MB，请选择较小的图片。");
    e.target.value = "";
    return;
  }
  if (coverPreviewObjectUrl) URL.revokeObjectURL(coverPreviewObjectUrl);
  coverPreviewObjectUrl = URL.createObjectURL(file);
  setCoverPreview(coverPreviewObjectUrl);
});

$("#removeCoverBtn").addEventListener("click", () => {
  $("#postForm").elements.cover_file.value = "";
  $("#postForm").elements.cover_image.value = "";
  clearCoverPreview();
});

// 文章富文本编辑器：后台编辑内容同步到原有数据库字段
const richEditors = [...document.querySelectorAll("[data-rich-editor]")];

function syncRichEditor(editor) {
  const name = editor.dataset.richEditor;
  const editable = editor.querySelector("[data-editor-content]");
  const source = $("#postForm").elements[name];
  source.value = editable.innerHTML;
}

function setRichEditorContent(name, value) {
  const editor = document.querySelector('[data-rich-editor="' + name + '"]');
  if (!editor) return;
  const editable = editor.querySelector("[data-editor-content]");
  const source = $("#postForm").elements[name];
  const raw = String(value || "");
  // 旧文章为纯文本时，按段落方式载入，保留原有换行。
  if (/<[a-z][\\s\\S]*>/i.test(raw)) {
    editable.innerHTML = raw;
  } else {
    editable.textContent = "";
    raw.split(/\\n\\s*\\n/).map(part => part.trim()).filter(Boolean).forEach(part => {
      const p = document.createElement("p");
      p.textContent = part;
      editable.appendChild(p);
    });
  }
  source.value = editable.innerHTML;
}

richEditors.forEach(editor => {
  const editable = editor.querySelector("[data-editor-content]");
  const name = editor.dataset.richEditor;
  const source = $("#postForm").elements[name];

  editable.addEventListener("input", () => syncRichEditor(editor));
  editor.querySelectorAll("[data-editor-command]").forEach(button => {
    button.addEventListener("click", () => {
      editable.focus();
      document.execCommand(button.dataset.editorCommand, false, null);
      syncRichEditor(editor);
    });
  });
  editor.querySelector("[data-editor-font]").addEventListener("change", event => {
    editable.focus();
    document.execCommand("fontName", false, event.target.value);
    syncRichEditor(editor);
  });
  editor.querySelector("[data-editor-size]").addEventListener("change", event => {
    editable.focus();
    document.execCommand("fontSize", false, event.target.value);
    syncRichEditor(editor);
  });
  editor.querySelector("[data-editor-color]").addEventListener("input", event => {
    editable.focus();
    document.execCommand("foreColor", false, event.target.value);
    syncRichEditor(editor);
  });
  source.value = "";
});

function syncAllRichEditors() {
  richEditors.forEach(syncRichEditor);
}

function clearRichEditors() {
  richEditors.forEach(editor => {
    editor.querySelector("[data-editor-content]").innerHTML = "";
    editor.querySelector("[data-editor-font]").value = "Arial";
    editor.querySelector("[data-editor-size]").value = "3";
    editor.querySelector("[data-editor-color]").value = "#303832";
    syncRichEditor(editor);
  });
}


// 文章正文插图：多选上传到 Supabase Storage，并插入当前光标位置
const editorImageRanges = new WeakMap();

richEditors.forEach(editor => {
  const editable = editor.querySelector("[data-editor-content]");
  const insertButton = editor.querySelector("[data-insert-image]");
  const fileInput = editor.querySelector(".article-image-input");
  if (!insertButton || !fileInput) return;

  insertButton.addEventListener("mousedown", () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount && editable.contains(selection.anchorNode)) {
      editorImageRanges.set(editor, selection.getRangeAt(0).cloneRange());
    } else {
      const range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
      editorImageRanges.set(editor, range);
    }
  });

  insertButton.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", async () => {
    const files = [...(fileInput.files || [])];
    fileInput.value = "";
    if (!files.length) return;

    const invalid = files.find(file => !/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type));
    if (invalid) {
      showMessage("#postMessage", "请只选择 JPG、PNG、WebP、GIF 或 AVIF 图片。");
      return;
    }
    const tooLarge = files.find(file => file.size > 50 * 1024 * 1024);
    if (tooLarge) {
      showMessage("#postMessage", "单张文章插图不能超过 50 MB，请压缩后再上传。");
      return;
    }

    insertButton.disabled = true;
    fileInput.disabled = true;
    let range = editorImageRanges.get(editor);
    if (!range || !editable.contains(range.startContainer)) {
      range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
    }

    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        showMessage("#postMessage", `正在上传文章插图 ${index + 1}/${files.length}…`, true);
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `article-images/${Date.now()}-${crypto.randomUUID()}.${ext}`;
        const { error } = await supabaseClient.storage.from("journal-images").upload(path, file, {
          cacheControl: "3600",
          upsert: false
        });
        if (error) throw error;
        const { data } = supabaseClient.storage.from("journal-images").getPublicUrl(path);

        const paragraph = document.createElement("p");
        paragraph.className = "article-image-paragraph";
        const image = document.createElement("img");
        image.src = data.publicUrl;
        image.alt = file.name.replace(/\.[^.]+$/, "");
        image.setAttribute("data-article-image", "true");
        image.loading = "lazy";
        paragraph.appendChild(image);

        editable.focus();
        if (!editable.contains(range.startContainer)) {
          range = document.createRange();
          range.selectNodeContents(editable);
          range.collapse(false);
        }
        range.deleteContents();
        range.insertNode(paragraph);
        range.setStartAfter(paragraph);
        range.collapse(true);
      }
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      syncRichEditor(editor);
      showMessage("#postMessage", `已插入 ${files.length} 张文章图片，可以继续编辑正文。`, true);
    } catch (error) {
      console.error("文章插图上传失败：", error);
      syncRichEditor(editor);
      showMessage("#postMessage", "文章插图上传失败：" + (error.message || "请稍后重试。"));
    } finally {
      insertButton.disabled = false;
      fileInput.disabled = false;
    }
  });
});

// ================================
// 文章管理
// ================================

// ================================
// YouTube 视频管理
// ================================

function parseYoutubeId(value) {
  const input = String(value || "").trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id || "") ? id : "";
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const id = url.searchParams.get("v") ||
        (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : "");
      return /^[a-zA-Z0-9_-]{11}$/.test(id || "") ? id : "";
    }
  } catch (_) {
    return "";
  }

  return "";
}

function youtubeWatchUrl(id) {
  return "https://www.youtube.com/watch?v=" + encodeURIComponent(id);
}

function resetVideoForm() {
  const form = $("#videoForm");
  form.reset();
  form.elements.id.value = "";
  form.elements.category.value = "Journal";
  form.elements.sort_order.value = "0";
  form.elements.is_published.checked = true;
  $("#videoFormTitle").textContent = "添加一个新视频";
  $("#cancelVideoEdit").classList.add("hidden");
}

async function loadVideos() {
  const { data, error } = await supabaseClient
    .from("videos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    $("#videoList").textContent = error.message;
    return;
  }

  currentVideos = data || [];

  $("#videoList").innerHTML = currentVideos.length
    ? currentVideos.map(v => {
      const title = v.title_zh || v.title_en || "未命名视频";
      const status = v.is_published ? "已发布" : "未发布";
      return `
        <article class="video-item">
          <img src="https://i.ytimg.com/vi/${encodeURIComponent(v.youtube_video_id)}/mqdefault.jpg" alt="">
          <div class="video-item-info">
            <h4>${escapeHtml(title)}</h4>
            <div class="item-meta">${escapeHtml(v.category || "未分类")} · ${status} · ID: ${escapeHtml(v.youtube_video_id)}</div>
            <div class="item-actions">
              <button data-video-edit="${escapeAttr(v.id)}">编辑</button>
              <button data-video-toggle="${escapeAttr(v.id)}">${v.is_published ? "从网站隐藏" : "展示在网站"}</button>
              <button class="delete" data-video-delete="${escapeAttr(v.id)}">删除</button>
              <a class="video-open-link" href="${escapeAttr(youtubeWatchUrl(v.youtube_video_id))}" target="_blank" rel="noopener">打开 YouTube ↗</a>
            </div>
          </div>
        </article>
      `;
    }).join("")
    : "<p class='muted'>还没有视频。粘贴 YouTube 链接，添加第一个视频吧。</p>";
}

$("#videoForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const fd = new FormData(form);
  const videoId = parseYoutubeId(fd.get("youtube_url"));

  if (!videoId) {
    showMessage("#videoMessage", "无法识别这个 YouTube 链接，请检查后再试。");
    return;
  }

  const payload = {
    youtube_video_id: videoId,
    title_zh: String(fd.get("title_zh") || "").trim(),
    title_en: String(fd.get("title_en") || "").trim(),
    description_zh: String(fd.get("description_zh") || "").trim(),
    description_en: String(fd.get("description_en") || "").trim(),
    category: String(fd.get("category") || "Journal").trim() || "Journal",
    sort_order: Number(fd.get("sort_order") || 0),
    is_published: fd.get("is_published") === "on"
  };

  try {
    showMessage("#videoMessage", "正在保存视频信息…", true);

    const id = String(fd.get("id") || "").trim();
    const result = id
      ? await supabaseClient.from("videos").update(payload).eq("id", id)
      : await supabaseClient.from("videos").insert(payload);

    if (result.error) throw result.error;

    resetVideoForm();
    showMessage("#videoMessage", "视频信息已保存。", true);
    await loadVideos();
  } catch (err) {
    showMessage("#videoMessage", err.message || "保存失败，请稍后重试。");
  }
});

$("#videoList").addEventListener("click", async e => {
  const edit = e.target.closest("[data-video-edit]");
  const toggle = e.target.closest("[data-video-toggle]");
  const del = e.target.closest("[data-video-delete]");

  if (edit) {
    const video = currentVideos.find(v => String(v.id) === edit.dataset.videoEdit);
    if (!video) return;

    const form = $("#videoForm");
    form.elements.id.value = video.id;
    form.elements.youtube_url.value = youtubeWatchUrl(video.youtube_video_id);
    form.elements.title_zh.value = video.title_zh || "";
    form.elements.title_en.value = video.title_en || "";
    form.elements.description_zh.value = video.description_zh || "";
    form.elements.description_en.value = video.description_en || "";
    form.elements.category.value = video.category || "Journal";
    form.elements.sort_order.value = video.sort_order ?? 0;
    form.elements.is_published.checked = Boolean(video.is_published);

    $("#videoFormTitle").textContent = "编辑这个视频";
    $("#cancelVideoEdit").classList.remove("hidden");
    switchTab("videos");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (toggle) {
    const video = currentVideos.find(v => String(v.id) === toggle.dataset.videoToggle);
    if (!video) return;

    const { error } = await supabaseClient
      .from("videos")
      .update({ is_published: !video.is_published })
      .eq("id", video.id);

    if (error) alert(error.message);
    else await loadVideos();
    return;
  }

  if (del) {
    const video = currentVideos.find(v => String(v.id) === del.dataset.videoDelete);
    if (!video || !confirm("确定删除这条视频记录吗？YouTube 上的原视频不会被删除。")) return;

    const { error } = await supabaseClient
      .from("videos")
      .delete()
      .eq("id", video.id);

    if (error) alert(error.message);
    else await loadVideos();
  }
});

$("#cancelVideoEdit").addEventListener("click", resetVideoForm);
$("#refreshVideos").addEventListener("click", loadVideos);

async function loadPosts() {
  const { data, error } = await supabaseClient
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("#postList").textContent = error.message;
    return;
  }

  currentPosts = data || [];

  $("#postList").innerHTML = currentPosts.length
    ? currentPosts.map(p => `
      <article class="post-item">
        <div>
          <h4>
            ${escapeHtml(p.title_zh || p.title_en || "未命名文章")}
            <span class="status-pill ${p.status === "published" ? "published" : ""}">
              ${p.status === "published" ? "已发布" : "草稿"}
            </span>
          </h4>
          <p>
            ${escapeHtml(p.category || "未分类")} ·
            ${new Date(p.created_at).toLocaleDateString()}
          </p>
        </div>
        <div class="item-actions">
          <button data-post-edit="${p.id}">编辑</button>
          <button class="delete" data-post-delete="${p.id}">删除</button>
        </div>
      </article>
    `).join("")
    : "<p class='muted'>还没有文章。写下第一篇随笔吧。</p>";
}

$("#postForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  syncAllRichEditors();
  if (!$("#postForm").elements.content_zh.value.replace(/<[^>]*>/g, "").trim()) {
    showMessage("#postMessage", "请填写中文正文。");
    return;
  }
  const fd = new FormData(form);
  const id = fd.get("id");

  const coverFile = fd.get("cover_file");
  let coverImageUrl = String(fd.get("cover_image") || "").trim();

  const payload = {
    title_zh: fd.get("title_zh"),
    title_en: fd.get("title_en"),
    excerpt_zh: fd.get("excerpt_zh"),
    excerpt_en: fd.get("excerpt_en"),
    content_zh: fd.get("content_zh"),
    content_en: fd.get("content_en"),
    category: fd.get("category"),
    cover_image: coverImageUrl,
    status: fd.get("status"),
    published_at: fd.get("status") === "published"
      ? new Date().toISOString()
      : null
  };

  try {
    if (coverFile && coverFile.size) {
      if (!coverFile.type.startsWith("image/")) {
        throw new Error("请选择有效的封面图片文件。");
      }
      if (coverFile.size > 50 * 1024 * 1024) {
        throw new Error("封面图片不能超过 50 MB，请选择较小的图片。");
      }

      showMessage("#postMessage", "正在上传文章封面…", true);
      const ext = (coverFile.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `covers/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabaseClient
        .storage
        .from("journal-images")
        .upload(path, coverFile, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabaseClient
        .storage
        .from("journal-images")
        .getPublicUrl(path);

      coverImageUrl = urlData.publicUrl;
      payload.cover_image = coverImageUrl;
    }

    showMessage("#postMessage", "正在保存文章…", true);
    const result = id
      ? await supabaseClient.from("posts").update(payload).eq("id", id)
      : await supabaseClient.from("posts").insert(payload);

    if (result.error) throw result.error;

    form.reset();
    clearRichEditors();
    form.elements.id.value = "";
    form.elements.cover_image.value = "";
    clearCoverPreview();

    $("#postFormTitle").textContent = "写一篇新的随笔";
    $("#cancelEdit").classList.add("hidden");

    showMessage("#postMessage", "文章已保存。", true);

    await loadPosts();

  } catch (err) {
    showMessage("#postMessage", err.message || "保存失败。");
  }
});

$("#postList").addEventListener("click", async e => {
  const edit = e.target.closest("[data-post-edit]");
  const del = e.target.closest("[data-post-delete]");

  if (edit) {
    const p = currentPosts.find(
      x => String(x.id) === edit.dataset.postEdit
    );

    if (!p) return;

    const f = $("#postForm");

    for (const k of [
      "id",
      "title_zh",
      "title_en",
      "excerpt_zh",
      "excerpt_en",
      "content_zh",
      "content_en",
      "category",
      "cover_image",
      "status"
    ]) {
      if (k === "content_zh" || k === "content_en") {
        setRichEditorContent(k, p[k] ?? "");
      } else {
        f.elements[k].value = p[k] ?? "";
      }
    }
    f.elements.cover_file.value = "";
    clearCoverPreview();
    if (p.cover_image) setCoverPreview(p.cover_image);

    $("#postFormTitle").textContent = "编辑这篇随笔";
    $("#cancelEdit").classList.remove("hidden");

    switchTab("posts");
    f.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (del) {
    const p = currentPosts.find(
      x => String(x.id) === del.dataset.postDelete
    );

    if (!p || !confirm("确定删除这篇文章吗？")) return;

    const { error } = await supabaseClient
      .from("posts")
      .delete()
      .eq("id", p.id);

    if (error) {
      alert(error.message);
    } else {
      await loadPosts();
    }
  }
});

$("#cancelEdit").addEventListener("click", () => {
  $("#postForm").reset();
  clearRichEditors();
  $("#postForm").elements.id.value = "";
  $("#postForm").elements.cover_image.value = "";
  clearCoverPreview();

  $("#postFormTitle").textContent = "写一篇新的随笔";
  $("#cancelEdit").classList.add("hidden");
});

$("#refreshPosts").addEventListener("click", loadPosts);

// ================================
// 恢复已有登录会话
// ================================

if (storedKey) {
  try {
    initClient(storedKey);

    supabaseClient.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        try {
          await verifyAdmin();
          await enterDashboard();
        } catch (e) {
          await supabaseClient.auth.signOut();
        }
      }
    });

  } catch (e) {
    console.error("恢复登录状态失败：", e);
  }
}

