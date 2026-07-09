import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- PERSISTENT FILE DATABASE SETUP ---
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "database.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface User {
  username: string;
  phone: string;
  fullName: string;
  bio: string;
  avatar: string;
  followers: string[];
  following: string[];
}

interface Comment {
  id: string;
  username: string;
  fullName: string;
  avatar: string;
  text: string;
  timestamp: string;
}

interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar: string;
  text: string;
  imageUrl?: string;
  category: string;
  timestamp: string;
  likes: string[]; // usernames of people who liked
  comments: Comment[];
}

interface Database {
  users: Record<string, User>;
  posts: Post[];
}

// Seed Initial cultural/religious data
const DEFAULT_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
];

const INITIAL_USERS: Record<string, User> = {
  "ahd_media": {
    username: "ahd_media",
    phone: "09120000001",
    fullName: "رسانه فرهنگی عهد",
    bio: "صفحه رسمی پرتال جهادی و فرهنگی عهد. بازتاب دهنده ارزش‌های مقاومت، شهدا و مکتب فاطمی.",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
    followers: ["seyyed_ali", "najaf_visitor"],
    following: ["seyyed_ali"]
  },
  "seyyed_ali": {
    username: "seyyed_ali",
    phone: "09120000002",
    fullName: "سید علی خامنه‌ای",
    bio: "اندیشه‌های ناب رهبر معظم انقلاب اسلامی، حضرت آیت‌الله سید علی حسینی خامنه‌ای.",
    avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150", // symbolic artistic pattern representation
    followers: ["ahd_media"],
    following: ["ahd_media"]
  }
};

const INITIAL_POSTS: Post[] = [
  {
    id: "post_1",
    username: "seyyed_ali",
    fullName: "سید علی خامنه‌ای",
    avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
    text: "فرهنگ، اساس کار ما است. جهاد تبیین یک فریضه قطعی و فوری است. هر یک از شما جوانان مؤمن باید کانون روشنگری و آگاهی‌بخشی در محیط خود باشید.",
    category: "leadership",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    likes: ["ahd_media"],
    comments: [
      {
        id: "comment_1",
        username: "ahd_media",
        fullName: "رسانه فرهنگی عهد",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
        text: "جانم فدای رهبر. ما عهد بسته‌ایم تا آخرین قطره خون در مسیر تبیین بمانیم.",
        timestamp: new Date(Date.now() - 3600000 * 1.8).toISOString()
      }
    ]
  },
  {
    id: "post_2",
    username: "ahd_media",
    fullName: "رسانه فرهنگی عهد",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
    text: "حماسه اربعین حسینی، بزرگترین همایش بین‌المللی آزادگان جهان و طلیعه تمدن نوین اسلامی است. قدم‌های عاشقانه زائران، زمینه‌ساز ظهور است. #الاربعین_مقدمه_الظهور",
    imageUrl: "https://images.unsplash.com/photo-1590073844006-33379778ae09?w=800", // religious landscape background / light representation
    category: "arbaeen",
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    likes: ["seyyed_ali"],
    comments: []
  },
  {
    id: "post_3",
    username: "ahd_media",
    fullName: "رسانه فرهنگی عهد",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
    text: "بزرگداشت یاد و خاطره شهدای گرانقدر مقاومت و سردار دلها شهید حاج قاسم سلیمانی. راه مقاومت با قدرت ادامه دارد و پرچم مبارزه با باطل هرگز بر زمین نخواهد افتاد.",
    imageUrl: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800", // majestic mountain peak reflecting resistance
    category: "epic",
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    likes: [],
    comments: []
  }
];

function readDB(): Database {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading database file, resetting to defaults", err);
  }
  
  const defaultDB: Database = { users: INITIAL_USERS, posts: INITIAL_POSTS };
  saveDB(defaultDB);
  return defaultDB;
}

function saveDB(db: Database) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to database file", err);
  }
}

// Initialize DB on boot
let db = readDB();

// --- GEMINI CLIENT INIT ---
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// --- API ENDPOINTS ---

// 1. Auth: Register
app.post("/api/auth/register", (req, res) => {
  const { phone, username, fullName, bio, avatar } = req.body;
  
  if (!phone || !username || !fullName) {
    return res.status(400).json({ error: "Missing required fields (phone, username, fullName)" });
  }

  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9__]/g, "");
  if (cleanUsername.length < 3) {
    return res.status(400).json({ error: "username_invalid" });
  }

  db = readDB();

  // Check duplicate username
  if (db.users[cleanUsername]) {
    return res.status(400).json({ error: "username_exists" });
  }

  // Check duplicate phone
  const phoneExists = Object.values(db.users).some(u => u.phone === phone.trim());
  if (phoneExists) {
    return res.status(400).json({ error: "phone_exists" });
  }

  const newUser: User = {
    username: cleanUsername,
    phone: phone.trim(),
    fullName: fullName.trim(),
    bio: bio ? bio.trim() : "",
    avatar: avatar || DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)],
    followers: [],
    following: []
  };

  db.users[cleanUsername] = newUser;
  saveDB(db);

  res.status(201).json(newUser);
});

// 2. Auth: Login
app.post("/api/auth/login", (req, res) => {
  const { phone, username } = req.body;

  if (!phone || !username) {
    return res.status(400).json({ error: "Please enter both Phone number and Username" });
  }

  const cleanUsername = username.trim().toLowerCase();
  db = readDB();

  const user = db.users[cleanUsername];
  if (!user || user.phone !== phone.trim()) {
    return res.status(401).json({ error: "invalid_credentials" });
  }

  res.json(user);
});

// 3. Posts: Get Feed
app.get("/api/posts", (req, res) => {
  db = readDB();
  res.json(db.posts);
});

// 4. Posts: Create
app.post("/api/posts", (req, res) => {
  const { username, text, imageUrl, category } = req.body;

  if (!username || !text) {
    return res.status(400).json({ error: "Username and text are required" });
  }

  db = readDB();
  const user = db.users[username.toLowerCase()];
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const newPost: Post = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: user.username,
    fullName: user.fullName,
    avatar: user.avatar,
    text: text.trim(),
    imageUrl: imageUrl ? imageUrl.trim() : undefined,
    category: category || "general",
    timestamp: new Date().toISOString(),
    likes: [],
    comments: []
  };

  // Prepend to show latest first
  db.posts.unshift(newPost);
  saveDB(db);

  res.status(201).json(newPost);
});

// 5. Posts: Toggle Like
app.post("/api/posts/:id/like", (req, res) => {
  const { id } = req.params;
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: "Username is required to like" });
  }

  db = readDB();
  const post = db.posts.find(p => p.id === id);
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  const userLower = username.toLowerCase();
  const likedIndex = post.likes.indexOf(userLower);

  if (likedIndex > -1) {
    // Unlike
    post.likes.splice(likedIndex, 1);
  } else {
    // Like
    post.likes.push(userLower);
  }

  saveDB(db);
  res.json({ liked: likedIndex === -1, likesCount: post.likes.length, likes: post.likes });
});

// 6. Posts: Comment
app.post("/api/posts/:id/comment", (req, res) => {
  const { id } = req.params;
  const { username, text } = req.body;

  if (!username || !text) {
    return res.status(400).json({ error: "Username and text are required to comment" });
  }

  db = readDB();
  const post = db.posts.find(p => p.id === id);
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  const commenter = db.users[username.toLowerCase()];
  if (!commenter) {
    return res.status(404).json({ error: "User not found" });
  }

  const newComment: Comment = {
    id: `comment_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: commenter.username,
    fullName: commenter.fullName,
    avatar: commenter.avatar,
    text: text.trim(),
    timestamp: new Date().toISOString()
  };

  post.comments.push(newComment);
  saveDB(db);

  res.status(201).json(newComment);
});

// 7. Users: Profile Data
app.get("/api/users/:username", (req, res) => {
  const { username } = req.params;
  db = readDB();

  const user = db.users[username.toLowerCase()];
  if (!user) {
    return res.status(404).json({ error: "Profile not found" });
  }

  // Get only this user's posts
  const userPosts = db.posts.filter(p => p.username === user.username);

  res.json({
    user,
    posts: userPosts,
    followersCount: user.followers.length,
    followingCount: user.following.length
  });
});

// 8. Users: Toggle Follow
app.post("/api/users/:targetUsername/follow", (req, res) => {
  const { targetUsername } = req.params;
  const { currentUsername } = req.body;

  if (!currentUsername) {
    return res.status(400).json({ error: "currentUsername is required" });
  }

  const sourceUser = currentUsername.toLowerCase();
  const targetUser = targetUsername.toLowerCase();

  if (sourceUser === targetUser) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  db = readDB();
  const sourceObj = db.users[sourceUser];
  const targetObj = db.users[targetUser];

  if (!sourceObj || !targetObj) {
    return res.status(404).json({ error: "Source or target user not found" });
  }

  const followingIndex = sourceObj.following.indexOf(targetUser);
  const followerIndex = targetObj.followers.indexOf(sourceUser);

  let following = false;
  if (followingIndex > -1) {
    // Unfollow
    sourceObj.following.splice(followingIndex, 1);
    if (followerIndex > -1) targetObj.followers.splice(followerIndex, 1);
  } else {
    // Follow
    sourceObj.following.push(targetUser);
    targetObj.followers.push(sourceUser);
    following = true;
  }

  saveDB(db);
  res.json({
    following,
    followersCount: targetObj.followers.length,
    followingCount: targetObj.following.length
  });
});

// 9. AI: Spirit Companion Generator using Gemini 3.5 Flash
app.post("/api/ai/generate", async (req, res) => {
  const { category, language } = req.body;

  if (!ai) {
    return res.json({
      text: getDefaultInspiration(category || "supplication", language || "fa")
    });
  }

  try {
    const langNames = {
      fa: "Persian (Farsi)",
      en: "English",
      ar: "Arabic"
    };

    const prompts = {
      leadership: `Write a short spiritual and epic reflection quote about leadership, wilayat, resilience, and standing steadfast in faith, with a touch of tribute to the great guidance of Islamic scholars and martyrs of truth. Language: ${langNames[language || "fa"]}. Keep it emotional, highly elegant, suitable for a spiritual social media caption, max 2-3 sentences. Do not use generic filler.`,
      arbaeen: `Write a beautiful, deeply touching and poetic caption about the epic spiritual march of Arbaeen, walking towards Imam Hussain (AS), representing unity and ultimate divine love. Language: ${langNames[language || "fa"]}. Format as a rich social media quote with a fitting spiritual hashtag at the end. Max 3 sentences.`,
      epic: `Write a highly motivational, epic, and poetic statement about epic resistance (Jihad), martyrdom, defending the oppressed, and the dawn of absolute truth. Language: ${langNames[language || "fa"]}. Create a strong atmosphere of honor, valor, and devotion. Max 3 sentences.`,
      supplication: `Write a deep, whispering personal prayer or mystical supplication (مناجات) expressing love for the Creator, seeking inner light, strength, and divine guidance in times of hardship. Language: ${langNames[language || "fa"]}. Ensure it sounds incredibly gentle, poetic, and spiritually pure. Max 2-3 sentences.`
    };

    const targetPrompt = prompts[category as keyof typeof prompts] || prompts.supplication;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: targetPrompt,
      config: {
        temperature: 0.85
      }
    });

    const generatedText = response.text || getDefaultInspiration(category || "supplication", language || "fa");
    res.json({ text: generatedText.trim() });

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    // Fallback gracefully
    res.json({
      text: getDefaultInspiration(category || "supplication", language || "fa"),
      isFallback: true
    });
  }
});

function getDefaultInspiration(category: string, lang: string): string {
  const fallback = {
    fa: {
      leadership: "در مسیر ولایت و حقیقت، خستگی معنا ندارد. با عهدی که با شهدا بسته‌ایم، گام‌هایمان استوارتر و دلمان روشن‌تر است. راه ما راه نور است و فرجام آن پیروزی پیروان حق خواهد بود.",
      arbaeen: "عمود به عمود، با هر قطره اشک و هر تپش قلب، عهد خود را با اباعبدالله الحسین تجدید می‌کنیم. پیاده‌روی اربعین مشق با هم بودن در رکاب نور و مظهر کمال انسانیت است. #الی_طریق_الکربلا",
      epic: "مقاومت درخت تناوری است که ریشه در خاک ایمان دارد و شاخه‌هایش رو به آسمان مجد و شهادت قد کشیده‌اند. هیچ طوفانی قادر به از جا کندن این باور ابدی نیست.",
      supplication: "معبود من! در این دنیای پر هیاهو، قلبم را به نور آرامش خود روشن ساز و توانی ده تا همواره در خدمت هدایتت بمانم و عهدم را با تو به شایستگی وفا کنم."
    },
    en: {
      leadership: "On the path of guidance and truth, weariness has no meaning. Armed with our covenant with the martyrs, our steps are firmer and our hearts brighter than ever. The dawn of light is near.",
      arbaeen: "Pillar by pillar, with every teardrop and heartbeat, we renew our covenant with Imam Hussain (AS). The Arbaeen march is a timeless spiritual journey of unity and love. #ArbaeenWalk",
      epic: "Resistance is a mighty tree rooted in faith, with branches reaching the heavens of honor and martyrdom. No storm can ever shake this eternal conviction.",
      supplication: "My Lord! In this tumultuous world, illuminate my soul with Your tranquil light and grant me the strength to fulfill my eternal covenant with You."
    },
    ar: {
      leadership: "على طريق الولاية والحق، لا معنى للتعب. بالعهد الذي قطعناه للشهداء الأبرار، خطواتنا أثبت وقلوبنا أنور. طريقنا طريق النور وعاقبته النصر.",
      arbaeen: "عموداً بعد عمود، ومع كل دمعة ونبضة قلب، نجدد العهد مع سيد الشهداء أبا عبدالله الحسین (ع). المسيرة الأربعينية هي معراج العشق الإلهي والوحدة الإنسانية. #طريق_كربلاء",
      epic: "المقاومة شجرة طيبة أصلها ثابت في أرض الإيمان وفرعها في سمو الكرامة والشهادة. لن تزعزع العواصف هذا اليقين الأبدي والمقدس.",
      supplication: "إلهي! في هذا العالم المليء بالضجيج، أنر قلبي بنور سكينتك واجعلني من الأوفياء لعهدك، وثبّت قلبي على طاعتك وحسن عبادتك."
    }
  };

  const l = fallback[lang as keyof typeof fallback] || fallback.fa;
  return l[category as keyof typeof l] || l.supplication;
}

// --- VITE DEV MIDDLEWARE / STATIC SERVING ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Ahd Fullstack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
