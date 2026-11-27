
const SUPABASE_URL = "https://jgwqadfygzyotrdcwews.supabase.co";
const KEY_STORAGE = "mj_supabase_publishable_key";

let supabaseClient = null;
let currentPhotos = [];
let currentPosts = [];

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

  $("#photoList").innerHTML = currentPhotos.length
    ? currentPhotos.map(p => `
      <article class="photo-item">
        <img src="${escapeAttr(p.image_url)}" alt="">
        <div class="photo-item-info">
          <h4>${escapeHtml(p.title_zh || p.title_en || "未命名照片")}</h4>
          <div class="item-meta">
            ${escapeHtml(p.category || "未分类")} · ${p.is_published ? "已展示" : "未展示"}
          </div>
          <div class="item-actions">
            <button data-photo-toggle="${p.id}">
              ${p.is_published ? "从网站隐藏" : "展示在网站"}
            </button>
            <button class="delete" data-photo-delete="${p.id}">删除</button>
          </div>
        </div>
      </article>
    `).join("")
    : "<p class='muted'>还没有照片。上传第一张照片吧。</p>";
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

// ================================
// 照片上传：增加分阶段错误提示
// ================================

$("#photoForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const fd = new FormData(form);
  const file = fd.get("image");

  let uploadStage = "准备上传图片";

  try {
    if (!file || !file.size) {
      throw new Error("请选择一张照片。");
    }

    if (file.size > 50 * 1024 * 1024) {
      throw new Error("照片超过 50 MB，请压缩后再上传。");
    }

    showMessage("#photoMessage", "正在上传照片…", true);

    const ext = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const path = `photos/${Date.now()}-${crypto.randomUUID()}.${ext}`;

    // 第一步：上传图片到 Storage
    uploadStage = "上传图片到 Storage";

    const { error: uploadError } = await supabaseClient
      .storage
      .from("journal-images")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabaseClient
      .storage
      .from("journal-images")
      .getPublicUrl(path);

    const payload = {
      title_zh: fd.get("title_zh"),
      title_en: fd.get("title_en"),
      description_zh: fd.get("description_zh"),
      description_en: fd.get("description_en"),
      category: fd.get("category"),
      sort_order: Number(fd.get("sort_order") || 0),
      image_url: urlData.publicUrl,
      is_published: true
    };

    // 第二步：保存照片信息到数据库
    uploadStage = "保存照片信息到 photos 数据表";

    const { error } = await supabaseClient
      .from("photos")
      .insert(payload);

    if (error) {
      // 数据库写入失败时，尝试清理刚上传的图片
      await supabaseClient.storage
        .from("journal-images")
        .remove([path]);

      throw error;
    }

    form.reset();
    form.elements.sort_order.value = 0;

    showMessage("#photoMessage", "照片已上传并保存。", true);
    await loadPhotos();

  } catch (err) {
    console.error("照片上传错误：", err);

    showMessage(
      "#photoMessage",
      uploadStage + "失败：" + (err.message || "未知错误")
    );
  }
});

// ================================
// 照片展示、隐藏和删除
// ================================

$("#photoList").addEventListener("click", async e => {
  const toggle = e.target.closest("[data-photo-toggle]");
  const del = e.target.closest("[data-photo-delete]");

  if (toggle) {
    const p = currentPhotos.find(
      x => String(x.id) === toggle.dataset.photoToggle
    );

    if (!p) return;

    const { error } = await supabaseClient
      .from("photos")
      .update({ is_published: !p.is_published })
      .eq("id", p.id);

    if (error) {
      alert(error.message);
    } else {
      await loadPhotos();
    }
  }

  if (del) {
    const p = currentPhotos.find(
      x => String(x.id) === del.dataset.photoDelete
    );

    if (!p || !confirm("确定删除这张照片记录吗？")) return;

    const { error } = await supabaseClient
      .from("photos")
      .delete()
      .eq("id", p.id);

    if (error) {
      alert(error.message);
    } else {
      await loadPhotos();
    }
  }
});

$("#refreshPhotos").addEventListener("click", loadPhotos);

// ================================
// 文章管理
// ================================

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
  const fd = new FormData(form);
  const id = fd.get("id");

  const payload = {
    title_zh: fd.get("title_zh"),
    title_en: fd.get("title_en"),
    excerpt_zh: fd.get("excerpt_zh"),
    excerpt_en: fd.get("excerpt_en"),
    content_zh: fd.get("content_zh"),
    content_en: fd.get("content_en"),
    category: fd.get("category"),
    cover_image: fd.get("cover_image"),
    status: fd.get("status"),
    published_at: fd.get("status") === "published"
      ? new Date().toISOString()
      : null
  };

  try {
    const result = id
      ? await supabaseClient.from("posts").update(payload).eq("id", id)
      : await supabaseClient.from("posts").insert(payload);

    if (result.error) throw result.error;

    form.reset();
    form.elements.id.value = "";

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
      f.elements[k].value = p[k] ?? "";
    }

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
  $("#postForm").elements.id.value = "";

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

