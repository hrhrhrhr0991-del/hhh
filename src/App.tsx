import React, { useState, useEffect } from "react";
import { 
  Shield, 
  Compass, 
  PlusCircle, 
  User, 
  Settings2, 
  Heart, 
  MessageCircle, 
  Send, 
  LogOut, 
  Globe, 
  Palette, 
  Search, 
  Users, 
  Wifi, 
  Battery, 
  Clock, 
  Sparkles, 
  CheckCircle, 
  ArrowRight,
  Bookmark,
  TrendingUp,
  Image as ImageIcon
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User as UserType, Post as PostType, Comment as CommentType, Language, Theme } from "./types";

const DICTIONARY = {
  fa: {
    dir: "rtl" as const,
    brand: "عهدِ نور",
    tagline: "جامعه رسانه‌ای حماسی و فرهنگی مقاومت",
    feed: "پیشخوان",
    explore: "اکسپلور",
    create: "انتشار",
    profile: "صفحه من",
    settings: "تنظیمات",
    login: "ورود به پرتال",
    register: "عضویت جهادی",
    phone: "شماره همراه",
    username: "نام کاربری (شناسه صفحه)",
    fullName: "نام و نام خانوادگی",
    bio: "معرفی کوتاه (بیو)",
    avatar: "تصویر نمایه (آواتار)",
    enterUsername: "شناسه کاربری دلخواه خود را وارد کنید...",
    enterPhone: "شماره همراه خود را وارد کنید...",
    enterFullName: "نام کامل خود را وارد کنید...",
    enterBio: "توضیح کوتاهی درباره خود یا پیج‌تان...",
    submitRegister: "ایجاد حساب کاربری جهادی",
    submitLogin: "ورود به حساب عهد",
    newMember: "عضو جدید هستید؟ ثبت نام کنید",
    alreadyRegistered: "قبلاً عضو شده‌اید؟ وارد شوید",
    writePost: "دلنوشته، شعر یا تحلیل فرهنگی خود را بنویسید...",
    postCategory: "دسته بندی موضوعی",
    postImage: "تصویر پیوست (آدرس لینک اختیاری)",
    selectCuratedImage: "انتخاب از گالری مذهبی و ایرانی عهد:",
    askGemini: "دستیار الهام‌بخش هوش مصنوعی (جمینی)",
    geminiPrompt: "جمینی! بر اساس موضوع انتخابی یک متن زیبا بساز",
    geminiGenerating: "در حال الهام‌گیری از کلام اندیشمندان...",
    publishBtn: "انتشار در شبکه عهد",
    followers: "دنبال‌کننده",
    following: "دنبال‌شونده",
    posts: "مطلب",
    noPosts: "هنوز مطلبی منتشر نشده است.",
    comments: "دیدگاه‌ها",
    writeComment: "افزودن دیدگاه...",
    submitComment: "تایید",
    follow: "دنبال کردن",
    unfollow: "لغو دنبال",
    theme: "پوسته نرم‌افزار",
    language: "زبان کاربری",
    allThemes: {
      light: "روشن (نورانی)",
      dark: "تیره (عاشورایی)",
      resistance: "سبز پایداری"
    },
    categories: {
      all: "همه موضوعات",
      general: "عمومی و فرهنگی",
      leadership: "سید علی خامنه‌ای / ولایت",
      arbaeen: "اربعین حسینی",
      epic: "مقاومت و شهدا",
      supplication: "مناجات و توسل"
    },
    logout: "خروج از حساب کاربری",
    stats: "آمار پرتال عهد",
    userPages: "کاربر فعال",
    systemStatus: "وضعیت اتصال: آنلاین و پایدار",
    searchPlaceholder: "جستجوی کاربر، هشتگ یا موضوع...",
    welcome: "خوش آمدید",
    errorUsernameExists: "نام کاربری تکراری است. لطفاً شناسه دیگری انتخاب کنید.",
    errorPhoneExists: "شماره تلفن قبلاً در سیستم ثبت شده است.",
    errorInvalidCreds: "اطلاعات ورود نادرست است یا شماره تلفن مطابقت ندارد.",
    errorFields: "لطفاً تمام فیلدها را با دقت پر کنید.",
    tributeText: "تکریم شهدای راه قدس و رهبری معظم انقلاب اسلامی، حضرت آیت‌الله سید علی خامنه‌ای.",
    arbaeenCountdown: "عهد ما با اباعبدالله الحسین و شهدای مقاومت جاودانه است.",
    viewProfile: "مشاهده شناسنامه مذهبی",
    back: "برگشت"
  },
  en: {
    dir: "ltr" as const,
    brand: "Ahd Portal",
    tagline: "The Epic & Cultural Media Platform of Resistance",
    feed: "Feed",
    explore: "Explore",
    create: "Publish",
    profile: "My Page",
    settings: "Settings",
    login: "Log In",
    register: "Join Portal",
    phone: "Mobile Number",
    username: "Username (Page ID)",
    fullName: "Full Name",
    bio: "Short Biography",
    avatar: "Profile Image",
    enterUsername: "Enter your username...",
    enterPhone: "Enter your mobile number...",
    enterFullName: "Enter your full name...",
    enterBio: "Write a short bio about yourself...",
    submitRegister: "Create Cultural Page",
    submitLogin: "Enter Ahd Portal",
    newMember: "New member? Register here",
    alreadyRegistered: "Already registered? Log in",
    writePost: "Write your heart-felt text, poem, or analysis...",
    postCategory: "Content Category",
    postImage: "Image Link (Optional)",
    selectCuratedImage: "Select from Curated Islamic/Iranian Gallery:",
    askGemini: "AI Spiritual Assistant (Gemini)",
    geminiPrompt: "Gemini! Inspire a beautiful caption on this topic",
    geminiGenerating: "Receiving spiritual inspiration...",
    publishBtn: "Publish to Ahd Network",
    followers: "Followers",
    following: "Following",
    posts: "Posts",
    noPosts: "No posts published yet.",
    comments: "Comments",
    writeComment: "Write a comment...",
    submitComment: "Send",
    follow: "Follow",
    unfollow: "Unfollow",
    theme: "Application Theme",
    language: "App Language",
    allThemes: {
      light: "Divine Light",
      dark: "Ashoora (Dark)",
      resistance: "Resistance Green"
    },
    categories: {
      all: "All Topics",
      general: "General Culture",
      leadership: "Leadership & Wilayah",
      arbaeen: "Arbaeen Journey",
      epic: "Epic Resistance & Martyrs",
      supplication: "Supplication & Supplicant"
    },
    logout: "Log Out of Account",
    stats: "Ahd Portal Statistics",
    userPages: "Active Members",
    systemStatus: "Connection: Secure & Online",
    searchPlaceholder: "Search users, hashtags, or topics...",
    welcome: "Welcome",
    errorUsernameExists: "Username already taken. Please try another.",
    errorPhoneExists: "Phone number is already registered in the system.",
    errorInvalidCreds: "Incorrect credentials or phone number mismatch.",
    errorFields: "Please fill in all required fields accurately.",
    tributeText: "In tribute to the Martyrs of Al-Quds & Supreme Leader Imam Seyyed Ali Khamenei.",
    arbaeenCountdown: "Our covenant with Imam Hussain (AS) and the martyrs is eternal.",
    viewProfile: "View Page",
    back: "Back"
  },
  ar: {
    dir: "rtl" as const,
    brand: "عهد النور",
    tagline: "المنصة الإعلامية الثقافية والجهادية للمقاومة",
    feed: "الرئيسية",
    explore: "استكشف",
    create: "نشر محتوى",
    profile: "صفحتي",
    settings: "الإعدادات",
    login: "تسجيل الدخول",
    register: "الانضمام للمقاومة",
    phone: "رقم الجوال",
    username: "اسم المستخدم (معرّف الصفحة)",
    fullName: "الاسم الكامل",
    bio: "نبذة تعريفية (السيرة)",
    avatar: "صورة الملف الشخصي",
    enterUsername: "أدخل معرّف الصفحة الخاص بك...",
    enterPhone: "أدخل رقم الجوال الخاص بك...",
    enterFullName: "أدخل اسمك الكامل...",
    enterBio: "اكتب نبذة قصيرة عنك أو عن صفحتك...",
    submitRegister: "إنشاء صفحة ثقافية",
    submitLogin: "الدخول إلى بوابة عهد",
    newMember: "عضو جديد؟ سجل هنا",
    alreadyRegistered: "مسجل بالفعل؟ سجل دخولك",
    writePost: "اكتب دلنوشتك، أو شعرك، أو تحليلك الثقافي...",
    postCategory: "فئة المحتوى",
    postImage: "رابط الصورة (اختياري)",
    selectCuratedImage: "اختر من معرض الصور الديني والوطني:",
    askGemini: "مساعد الذكاء الاصطناعي الروحي (جميني)",
    geminiPrompt: "جميني! ألهمنا بنص رائع عن هذا الموضوع",
    geminiGenerating: "جاري تلقي الإلهام الفكري والروحي...",
    publishBtn: "نشر في شبكة عهد",
    followers: "متابع",
    following: "متابعاً",
    posts: "مشاركة",
    noPosts: "لم يتم نشر أي مشاركات بعد.",
    comments: "التعليقات",
    writeComment: "إضافة تعليق...",
    submitComment: "إرسال",
    follow: "متابعة",
    unfollow: "إلغاء المتابعة",
    theme: "مظهر التطبيق",
    language: "لغة البوابة",
    allThemes: {
      light: "النور الإلهي (مضيء)",
      dark: "عاشوراء (داكن)",
      resistance: "أخضر المقاومة"
    },
    categories: {
      all: "جميع المواضيع",
      general: "العام والثقافة",
      leadership: "السيد علي الخامنئي / الولاية",
      arbaeen: "أربعينية الإمام الحسين",
      epic: "الملحمة والشهداء",
      supplication: "المناجاة والتوسل"
    },
    logout: "تسجيل الخروج",
    stats: "إحصائيات بوابة العهد",
    userPages: "الأعضاء النشطين",
    systemStatus: "حالة الاتصال: متصل وآمن",
    searchPlaceholder: "البحث عن مستخدم، هاشتاغ، أو موضوع...",
    welcome: "أهلاً بك",
    errorUsernameExists: "اسم المستخدم مسجل بالفعل. يرجى اختيار معرّف آخر.",
    errorPhoneExists: "رقم الهاتف مسجل بالفعل في النظام.",
    errorInvalidCreds: "بيانات الاعتماد غير صحيحة أو رقم الجوال غير متطابق.",
    errorFields: "يرجى ملء جميع الحقول المطلوبة بدقة.",
    tributeText: "تكريماً لشهداء القدس الأبرار وقائد الثورة الإسلامية الإمام السيد علي الخامنئي.",
    arbaeenCountdown: "عهدنا الحسيني والمقاوم مع كربلاء والشهداء خالد لا يزول.",
    viewProfile: "عرض الصفحة الشخصية",
    back: "عودة"
  }
};

const CURATED_IMAGES = [
  {
    id: "img1",
    title: { fa: "مسیر بهشت (اربعین)", en: "Heavenly Path (Arbaeen)", ar: "طريق الجنة" },
    url: "https://images.unsplash.com/photo-1590073844006-33379778ae09?w=800"
  },
  {
    id: "img2",
    title: { fa: "شکوه ایمان مذهبی", en: "Islamic Spiritual Dome", ar: "جلال العمارة الإسلامية" },
    url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800"
  },
  {
    id: "img3",
    title: { fa: "پرچم جهاد و ایستادگی", en: "Mountain of Resistance", ar: "راية الجهاد والصمود" },
    url: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800"
  },
  {
    id: "img4",
    title: { fa: "طلوع پیروزی مستضعفین", en: "Dawn of the Oppressed", ar: "فجر انتصار المستضعفين" },
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800"
  },
  {
    id: "img5",
    title: { fa: "کتیبه عشق و ارادت", en: "Sacred Inscription", ar: "نقوش العهد والولاء" },
    url: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=800"
  },
  {
    id: "img6",
    title: { fa: "معنویت و هنر ایرانی", en: "Persian Architectural Art", ar: "الفن الإيراني العريق" },
    url: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800"
  }
];

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
  "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
  "https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=150"
];

export default function App() {
  // App Config States
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem("ahd_lang") as Language) || "fa";
  });
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem("ahd_theme") as Theme) || "resistance";
  });

  const t = DICTIONARY[lang];

  // Auth States
  const [currentUser, setCurrentUser] = useState<UserType | null>(() => {
    const saved = localStorage.getItem("ahd_current_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [isAuthMode, setIsAuthMode] = useState<"login" | "register">("register");
  
  // Auth Form Fields
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState(PRESET_AVATARS[0]);
  const [authError, setAuthError] = useState("");

  // Navigation: "feed" | "explore" | "create" | "profile" | "settings"
  const [activeTab, setActiveTab] = useState<"feed" | "explore" | "create" | "profile" | "settings">("feed");
  
  // Posts Feed & Interaction
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Create Post Fields
  const [postText, setPostText] = useState("");
  const [postCategory, setPostCategory] = useState("general");
  const [postImageUrl, setPostImageUrl] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);

  // Profile View modal
  const [selectedProfileUsername, setSelectedProfileUsername] = useState<string | null>(null);
  const [selectedProfileData, setSelectedProfileData] = useState<{
    user: UserType;
    posts: PostType[];
    followersCount: number;
    followingCount: number;
  } | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // System dynamic status
  const [currentTime, setCurrentTime] = useState("");
  const [userCommentText, setUserCommentText] = useState<Record<string, string>>({});

  // Synchronize dynamic clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString(lang === "fa" ? "fa-IR" : lang === "ar" ? "ar-SA" : "en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  // Synchronize local storage with configs
  useEffect(() => {
    localStorage.setItem("ahd_lang", lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("ahd_theme", theme);
  }, [theme]);

  // Load feed posts
  const fetchPosts = async () => {
    setLoadingPosts(true);
    try {
      const res = await fetch("/api/posts");
      if (res.ok) {
        const data = await res.json();
        setPosts(data);
      }
    } catch (err) {
      console.error("Failed to load posts", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Handle user login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!phone.trim() || !username.trim()) {
      setAuthError(t.errorFields);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, username })
      });

      if (res.ok) {
        const user = await res.json();
        setCurrentUser(user);
        localStorage.setItem("ahd_current_user", JSON.stringify(user));
        // Reset and redirect
        setPhone("");
        setUsername("");
        setActiveTab("feed");
        fetchPosts();
      } else {
        const data = await res.json();
        if (data.error === "invalid_credentials") {
          setAuthError(t.errorInvalidCreds);
        } else {
          setAuthError(data.error || "Login failed");
        }
      }
    } catch (err) {
      setAuthError("Server Connection Error");
    }
  };

  // Handle user registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!phone.trim() || !username.trim() || !fullName.trim()) {
      setAuthError(t.errorFields);
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          username,
          fullName,
          bio,
          avatar
        })
      });

      if (res.ok) {
        const user = await res.json();
        setCurrentUser(user);
        localStorage.setItem("ahd_current_user", JSON.stringify(user));
        // Reset and redirect
        setPhone("");
        setUsername("");
        setFullName("");
        setBio("");
        setActiveTab("feed");
        fetchPosts();
      } else {
        const data = await res.json();
        if (data.error === "username_exists") {
          setAuthError(t.errorUsernameExists);
        } else if (data.error === "phone_exists") {
          setAuthError(t.errorPhoneExists);
        } else {
          setAuthError(data.error || "Registration failed");
        }
      }
    } catch (err) {
      setAuthError("Server Connection Error");
    }
  };

  // Handle logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("ahd_current_user");
    setSelectedProfileUsername(null);
    setSelectedProfileData(null);
    setActiveTab("feed");
  };

  // Submit dynamic post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!postText.trim()) return;

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: currentUser.username,
          text: postText,
          imageUrl: postImageUrl,
          category: postCategory
        })
      });

      if (res.ok) {
        setPostText("");
        setPostImageUrl("");
        setPostCategory("general");
        fetchPosts();
        setActiveTab("feed");
      }
    } catch (err) {
      console.error("Error creating post", err);
    }
  };

  // Ask Gemini Assistant for Text
  const askGeminiForInspiration = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: postCategory,
          language: lang
        })
      });
      if (res.ok) {
        const data = await res.json();
        setPostText(data.text);
      }
    } catch (err) {
      console.error("AI Generation Error", err);
    } finally {
      setAiGenerating(false);
    }
  };

  // Like a post
  const handleLikePost = async (postId: string) => {
    if (!currentUser) {
      setIsAuthMode("login");
      setActiveTab("profile");
      return;
    }

    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: currentUser.username })
      });

      if (res.ok) {
        // Optimistically update or just reload
        const data = await res.json();
        setPosts(prev => 
          prev.map(p => {
            if (p.id === postId) {
              return { ...p, likes: data.likes };
            }
            return p;
          })
        );
        // Also update selected profile state if open
        if (selectedProfileData) {
          setSelectedProfileData(prev => {
            if (!prev) return null;
            return {
              ...prev,
              posts: prev.posts.map(p => {
                if (p.id === postId) {
                  return { ...p, likes: data.likes };
                }
                return p;
              })
            };
          });
        }
      }
    } catch (err) {
      console.error("Error liking post", err);
    }
  };

  // Comment on a post
  const handleCommentSubmit = async (postId: string) => {
    if (!currentUser) {
      setIsAuthMode("login");
      setActiveTab("profile");
      return;
    }

    const commentText = userCommentText[postId];
    if (!commentText || !commentText.trim()) return;

    try {
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: currentUser.username,
          text: commentText
        })
      });

      if (res.ok) {
        const newComment = await res.json();
        setPosts(prev =>
          prev.map(p => {
            if (p.id === postId) {
              return { ...p, comments: [...p.comments, newComment] };
            }
            return p;
          })
        );
        // Update profile post if selected
        if (selectedProfileData) {
          setSelectedProfileData(prev => {
            if (!prev) return null;
            return {
              ...prev,
              posts: prev.posts.map(p => {
                if (p.id === postId) {
                  return { ...p, comments: [...p.comments, newComment] };
                }
                return p;
              })
            };
          });
        }
        // Clear comment box
        setUserCommentText(prev => ({ ...prev, [postId]: "" }));
      }
    } catch (err) {
      console.error("Error commenting", err);
    }
  };

  // View individual Profile
  const fetchUserProfile = async (targetUsername: string) => {
    setLoadingProfile(true);
    setSelectedProfileUsername(targetUsername);
    try {
      const res = await fetch(`/api/users/${targetUsername}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedProfileData(data);
      }
    } catch (err) {
      console.error("Failed to load user profile", err);
    } finally {
      setLoadingProfile(false);
    }
  };

  // Follow/Unfollow profile
  const handleFollowUser = async (targetUsername: string) => {
    if (!currentUser) {
      setIsAuthMode("login");
      setActiveTab("profile");
      return;
    }

    try {
      const res = await fetch(`/api/users/${targetUsername}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentUsername: currentUser.username })
      });

      if (res.ok) {
        const data = await res.json();
        // Update user state locally
        setCurrentUser(prev => {
          if (!prev) return null;
          const following = [...prev.following];
          const idx = following.indexOf(targetUsername);
          if (idx > -1) {
            following.splice(idx, 1);
          } else {
            following.push(targetUsername);
          }
          const updated = { ...prev, following };
          localStorage.setItem("ahd_current_user", JSON.stringify(updated));
          return updated;
        });

        // Update selected profile data representation
        if (selectedProfileData && selectedProfileData.user.username === targetUsername) {
          setSelectedProfileData(prev => {
            if (!prev) return null;
            const followers = [...prev.user.followers];
            const idx = followers.indexOf(currentUser.username);
            if (idx > -1) {
              followers.splice(idx, 1);
            } else {
              followers.push(currentUser.username);
            }
            return {
              ...prev,
              user: { ...prev.user, followers },
              followersCount: data.followersCount,
              followingCount: data.followingCount
            };
          });
        }
      }
    } catch (err) {
      console.error("Error following user", err);
    }
  };

  // Filter posts based on category and search query
  const filteredPosts = posts.filter(post => {
    const matchesCategory = activeCategoryFilter === "all" || post.category === activeCategoryFilter;
    const searchLower = searchQuery.toLowerCase().trim();
    if (!searchLower) return matchesCategory;

    const matchesSearch = 
      post.fullName.toLowerCase().includes(searchLower) ||
      post.username.toLowerCase().includes(searchLower) ||
      post.text.toLowerCase().includes(searchLower) ||
      post.category.toLowerCase().includes(searchLower);

    return matchesCategory && matchesSearch;
  });

  // Calculate dynamic stats for settings page
  const totalUsersCount = 4 + posts.reduce((acc, p) => acc + (p.comments?.length || 0), 0);

  // Define theme classes for CSS
  const getThemeContainerClass = () => {
    if (theme === "dark") return "bg-[#1c0c0e] text-stone-100 selection:bg-red-950 selection:text-white";
    if (theme === "resistance") return "bg-[#12231b] text-stone-100 selection:bg-emerald-950 selection:text-white";
    return "bg-[#f8f5f0] text-slate-900 selection:bg-emerald-100";
  };

  const getThemeCardClass = () => {
    if (theme === "dark") return "bg-[#2b1619] border border-red-950/40 shadow-xl shadow-black/20 rounded-3xl";
    if (theme === "resistance") return "bg-[#183124] border border-emerald-950/40 shadow-xl shadow-black/20 rounded-3xl";
    return "bg-white border border-slate-200/85 shadow-sm shadow-slate-200/40 rounded-3xl";
  };

  const getThemeHeaderClass = () => {
    if (theme === "dark") return "bg-[#2b1619]/95 border-b border-red-950/40 backdrop-blur-md shadow-sm";
    if (theme === "resistance") return "bg-[#183124]/95 border-b border-emerald-950/40 backdrop-blur-md shadow-sm";
    return "bg-white/95 border-b border-slate-200/80 backdrop-blur-md shadow-sm";
  };

  const getThemeInputClass = () => {
    if (theme === "dark") return "bg-[#160a0c] border border-red-950/50 text-stone-100 placeholder:text-stone-500 focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none rounded-xl";
    if (theme === "resistance") return "bg-[#0e1c15] border border-emerald-950/50 text-stone-100 placeholder:text-stone-500 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none rounded-xl";
    return "bg-[#fdfbf7] border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-[#1b4332] focus:ring-1 focus:ring-[#1b4332] outline-none rounded-xl";
  };

  const getThemeButtonClass = () => {
    if (theme === "dark") return "bg-red-700 hover:bg-red-800 text-white font-bold transition-all hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-red-950/20 rounded-full";
    if (theme === "resistance") return "bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition-all hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-emerald-950/20 rounded-full";
    return "bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold transition-all hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-emerald-950/10 rounded-full";
  };

  const getThemeTextHighlight = () => {
    if (theme === "dark") return "text-red-400";
    if (theme === "resistance") return "text-emerald-400";
    return "text-[#1b4332]";
  };

  const isRTL = t.dir === "rtl";

  return (
    <div className={`min-h-screen w-full flex items-center justify-center p-0 sm:p-6 bg-slate-100 dark:bg-slate-950 transition-colors duration-500 font-sans`} dir={t.dir}>
      
      {/* Visual background art for atmosphere */}
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-200/50 via-emerald-100/10 to-red-100/10 dark:from-slate-950 dark:via-stone-950 dark:to-slate-900 pointer-events-none z-0" />
      
      {/* Outer framing for desktop view / Beautiful interactive smartphone simulation */}
      <div 
        id="phone_frame"
        className={`w-full h-screen sm:h-[860px] sm:max-w-md sm:rounded-[36px] sm:border-8 sm:border-stone-800/95 overflow-hidden flex flex-col relative z-10 transition-all duration-300 ${getThemeContainerClass()}`}
      >
        
        {/* Dynamic Mobile Status Bar Mock */}
        <div className={`h-8 px-5 flex items-center justify-between text-xs font-medium z-30 select-none border-b ${theme === 'light' ? 'bg-slate-100/80 border-slate-200/60 text-slate-600' : 'bg-black/20 border-white/5 text-stone-400'}`}>
          <div className="flex items-center gap-1.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <Clock size={12} className="opacity-80" />
            <span className="font-mono tracking-wider">{currentTime}</span>
          </div>
          <div className="flex items-center gap-1.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <span className="font-semibold text-[10px] tracking-wide uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">5G</span>
            <Wifi size={13} className="opacity-80" />
            <Battery size={13} className="opacity-80" />
          </div>
        </div>

        {/* Ahd Application Header */}
        <header className={`h-16 px-4 flex items-center justify-between select-none z-20 ${getThemeHeaderClass()}`}>
          <div className="flex items-center gap-2" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme === 'light' ? 'bg-[#e9f5ed] text-[#1b4332]' : 'bg-emerald-950/40 text-emerald-500 border border-emerald-800/20'}`}>
              <Shield size={18} className="animate-pulse" />
            </div>
            <div>
              <h1 className={`text-base font-black tracking-tight ${theme === 'light' ? 'font-serif text-[#1b4332]' : 'font-sans text-stone-100'}`}>{t.brand}</h1>
              <p className="text-[9px] opacity-70 font-sans tracking-tight">{t.tagline.slice(0, 32)}...</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            {/* Quick Lang badge selector */}
            <button 
              id="lang_switch_btn"
              onClick={() => setLang(prev => prev === "fa" ? "ar" : prev === "ar" ? "en" : "fa")}
              className="text-[10px] uppercase font-bold py-1 px-2 rounded-md bg-stone-500/10 border border-stone-500/20 flex items-center gap-1"
            >
              <Globe size={10} />
              <span>{lang}</span>
            </button>
            
            {/* Logged in indicator */}
            {currentUser && (
              <div 
                id="header_profile_dot"
                onClick={() => { setSelectedProfileUsername(null); setSelectedProfileData(null); setActiveTab("profile"); }}
                className="cursor-pointer relative"
              >
                <img src={currentUser.avatar} alt="Profile" className="w-8 h-8 rounded-full border border-emerald-600 object-cover" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-stone-900 rounded-full" />
              </div>
            )}
          </div>
        </header>

        {/* Tribute/Cultural Info Ticker Banner */}
        <div className={`py-1.5 px-4 text-[10px] text-center font-medium border-b overflow-hidden text-ellipsis whitespace-nowrap ${
          theme === 'light' ? 'bg-[#fefce8] border-yellow-200/50 text-yellow-800 font-serif italic' : 'bg-amber-500/10 border-amber-500/10 text-amber-500'
        }`}>
          {activeTab === "feed" ? t.tributeText : t.arbaeenCountdown}
        </div>

        {/* Main Workspace content area with scroll support */}
        <main className="flex-1 overflow-y-auto px-4 py-3 relative z-10">
          
          {/* Detailed Profile View Modal / Sub-screen overlay inside the mock smartphone */}
          <AnimatePresence>
            {selectedProfileUsername && (
              <motion.div 
                initial={{ opacity: 0, x: isRTL ? -100 : 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isRTL ? -100 : 100 }}
                className={`absolute inset-0 z-40 p-4 overflow-y-auto ${getThemeContainerClass()}`}
              >
                <button 
                  id="profile_back_btn"
                  onClick={() => { setSelectedProfileUsername(null); setSelectedProfileData(null); }}
                  className="mb-4 flex items-center gap-1.5 text-xs opacity-80 py-1.5 px-3 rounded-lg bg-stone-500/10 font-medium"
                  style={{ flexDirection: isRTL ? 'row' : 'row-reverse' }}
                >
                  <ArrowRight size={14} className={isRTL ? "" : "rotate-180"} />
                  <span>{t.back}</span>
                </button>

                {loadingProfile ? (
                  <div className="h-40 flex items-center justify-center text-xs opacity-70">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500 mr-2"></div>
                    <span>{t.loading}</span>
                  </div>
                ) : selectedProfileData ? (
                  <div id="profile_details_view" className="space-y-4">
                    {/* Upper profile header card */}
                    <div className={`p-4 rounded-2xl ${getThemeCardClass()} text-center relative overflow-hidden`}>
                      <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-r from-emerald-950/30 to-amber-950/30" />
                      <div className="relative mt-4">
                        <img 
                          src={selectedProfileData.user.avatar} 
                          alt="Avatar" 
                          className="w-20 h-20 rounded-full border-4 border-emerald-800 object-cover mx-auto" 
                        />
                        <h2 className="text-lg font-bold mt-2">{selectedProfileData.user.fullName}</h2>
                        <p className="text-xs opacity-60 font-mono">@{selectedProfileData.user.username}</p>
                        
                        {/* Bio box */}
                        <p className="text-xs mt-2.5 px-2 py-2 bg-stone-500/5 rounded-xl border border-stone-500/10 italic text-stone-300">
                          {selectedProfileData.user.bio || "یا فاطمه الزهراء (س)"}
                        </p>

                        {/* Interactive Follow button if it is not current user */}
                        {currentUser && currentUser.username !== selectedProfileData.user.username && (
                          <button
                            id="profile_follow_btn"
                            onClick={() => handleFollowUser(selectedProfileData.user.username)}
                            className={`mt-3 py-1.5 px-6 rounded-full text-xs transition-all ${
                              currentUser.following.includes(selectedProfileData.user.username)
                                ? "bg-stone-700 text-stone-200"
                                : getThemeButtonClass()
                            }`}
                          >
                            {currentUser.following.includes(selectedProfileData.user.username) ? t.unfollow : t.follow}
                          </button>
                        )}
                      </div>

                      {/* Followers & Posts stats row */}
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-stone-500/10 text-center">
                        <div>
                          <p className="text-base font-bold font-mono">{selectedProfileData.posts.length}</p>
                          <p className="text-[10px] opacity-60">{t.posts}</p>
                        </div>
                        <div>
                          <p className="text-base font-bold font-mono">{selectedProfileData.followersCount}</p>
                          <p className="text-[10px] opacity-60">{t.followers}</p>
                        </div>
                        <div>
                          <p className="text-base font-bold font-mono">{selectedProfileData.followingCount}</p>
                          <p className="text-[10px] opacity-60">{t.following}</p>
                        </div>
                      </div>
                    </div>

                    {/* This user's individual posts list */}
                    <div className="space-y-3">
                      {selectedProfileData.posts.length === 0 ? (
                        <p className="text-xs text-center opacity-60 py-6">{t.noPosts}</p>
                      ) : (
                        selectedProfileData.posts.map(post => (
                          <div key={post.id} className={`p-4 rounded-xl ${getThemeCardClass()} space-y-3`}>
                            {/* Header */}
                            <div className="flex items-center gap-2" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                              <img src={post.avatar} className="w-8 h-8 rounded-full object-cover" alt="" />
                              <div>
                                <h4 className="text-xs font-bold">{post.fullName}</h4>
                                <p className="text-[10px] opacity-50 font-mono">@{post.username}</p>
                              </div>
                            </div>
                            {/* Text */}
                            <p className="text-xs whitespace-pre-line leading-relaxed">{post.text}</p>
                            {/* Optional attachment */}
                            {post.imageUrl && (
                              <img src={post.imageUrl} className="w-full h-40 object-cover rounded-lg border border-stone-500/10" alt="Attachment" />
                            )}
                            {/* Bottom actions summary */}
                            <div className="flex items-center justify-between pt-2 border-t border-stone-500/5 text-[10px] opacity-80" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                              <button 
                                onClick={() => handleLikePost(post.id)}
                                className={`flex items-center gap-1 ${post.likes.includes(currentUser?.username || "") ? getThemeTextHighlight() : ""}`}
                              >
                                <Heart size={12} fill={post.likes.includes(currentUser?.username || "") ? "currentColor" : "none"} />
                                <span>{post.likes.length}</span>
                              </button>
                              <div className="flex items-center gap-1">
                                <MessageCircle size={12} />
                                <span>{post.comments.length}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ACTIVE SCREEN RENDERER */}
          
          {/* 1. FEED SCREEN */}
          {activeTab === "feed" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {/* Dynamic quick category banner filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 select-none no-scrollbar">
                {(["all", "leadership", "arbaeen", "epic", "supplication"] as const).map(catKey => (
                  <button
                    key={catKey}
                    onClick={() => setActiveCategoryFilter(catKey)}
                    className={`whitespace-nowrap text-[10px] font-black py-1 px-2.5 rounded-full transition-all border ${
                      activeCategoryFilter === catKey 
                        ? (theme === 'light' ? 'bg-[#1b4332] border-[#1b4332] text-white shadow-sm' : 'bg-emerald-700 border-emerald-700 text-white')
                        : (theme === 'light' ? 'bg-white border-slate-200 text-slate-700 hover:bg-[#e9f5ed]/50 hover:text-[#1b4332] hover:border-[#1b4332]/30' : 'bg-stone-500/10 border-stone-500/10 hover:bg-stone-500/20')
                    }`}
                  >
                    {t.categories[catKey]}
                  </button>
                ))}
              </div>

              {/* Feed Posts */}
              {loadingPosts ? (
                <div className="py-20 text-center text-xs opacity-70">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500 mx-auto mb-2"></div>
                  <span>{t.loading}</span>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="text-center py-20">
                  <Bookmark size={28} className="mx-auto opacity-30 mb-2" />
                  <p className="text-xs opacity-60">{t.noPosts}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPosts.map(post => {
                    const isLikedByMe = currentUser ? post.likes.includes(currentUser.username) : false;
                    return (
                      <motion.div 
                        id={`post_card_${post.id}`}
                        key={post.id} 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-4 rounded-2xl ${getThemeCardClass()} space-y-3.5`}
                      >
                        {/* Post Author info header */}
                        <div className="flex items-center justify-between" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                          <div 
                            className="flex items-center gap-2 cursor-pointer" 
                            style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}
                            onClick={() => fetchUserProfile(post.username)}
                          >
                            <img src={post.avatar} alt="Avatar" className="w-9 h-9 rounded-full object-cover border border-stone-500/10" />
                            <div>
                              <div className="flex items-center gap-1" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                                <h3 className="text-xs font-bold leading-tight">{post.fullName}</h3>
                                {post.username === "seyyed_ali" && (
                                  <CheckCircle size={10} className="text-blue-500" />
                                )}
                              </div>
                              <p className="text-[9px] opacity-50 font-mono">@{post.username}</p>
                            </div>
                          </div>
                          
                          <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full uppercase bg-stone-500/10 opacity-75`}>
                            {t.categories[post.category as keyof typeof t.categories] || post.category}
                          </span>
                        </div>

                        {/* Post text */}
                        <p className={`text-xs whitespace-pre-line leading-relaxed break-words ${theme === 'light' ? 'font-serif text-[13px] italic text-slate-800' : 'font-sans'}`}>
                          {post.text}
                        </p>

                        {/* Optional Attached Cultural Image */}
                        {post.imageUrl && (
                          <div className="relative group overflow-hidden rounded-xl border border-stone-500/10">
                            <img 
                              src={post.imageUrl} 
                              alt="Attachment" 
                              className="w-full h-44 object-cover transition-transform duration-500 hover:scale-105" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                          </div>
                        )}

                        {/* Relative Timestamp */}
                        <div className="text-[8px] opacity-40 font-mono text-right">
                          {new Date(post.timestamp).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </div>

                        {/* Interactive Like/Comments triggers summary */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-stone-500/5 text-[10px]" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                          <button 
                            id={`like_btn_${post.id}`}
                            onClick={() => handleLikePost(post.id)}
                            className={`flex items-center gap-1.5 transition-colors font-medium ${isLikedByMe ? getThemeTextHighlight() : "opacity-80 hover:opacity-100"}`}
                          >
                            <Heart size={14} fill={isLikedByMe ? "currentColor" : "none"} className={isLikedByMe ? "scale-110" : ""} />
                            <span>{post.likes.length}</span>
                          </button>

                          <div className="flex items-center gap-1.5 opacity-80">
                            <MessageCircle size={14} />
                            <span>{post.comments.length}</span>
                          </div>
                        </div>

                        {/* Comment section collapsible inline */}
                        <div className="space-y-2.5 pt-2 border-t border-stone-500/5">
                          {post.comments.length > 0 && (
                            <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                              {post.comments.map(c => (
                                <div key={c.id} className="text-[11px] p-2 rounded-lg bg-stone-500/5 space-y-0.5">
                                  <div className="flex items-center justify-between" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                                    <span 
                                      onClick={() => fetchUserProfile(c.username)}
                                      className="font-bold cursor-pointer hover:underline"
                                    >
                                      {c.fullName}
                                    </span>
                                    <span className="text-[8px] opacity-40 font-mono">
                                      {new Date(c.timestamp).toLocaleTimeString(lang === "fa" ? "fa-IR" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                  </div>
                                  <p className="opacity-85 leading-relaxed">{c.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Write Comment Box */}
                          <div className="flex gap-1.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                            <input 
                              id={`comment_input_${post.id}`}
                              type="text" 
                              placeholder={t.writeComment}
                              value={userCommentText[post.id] || ""}
                              onChange={e => setUserCommentText(prev => ({ ...prev, [post.id]: e.target.value }))}
                              onKeyDown={e => { if (e.key === "Enter") handleCommentSubmit(post.id); }}
                              className={`flex-1 text-[11px] px-3 py-1.5 rounded-lg ${getThemeInputClass()}`}
                            />
                            <button 
                              id={`comment_submit_${post.id}`}
                              onClick={() => handleCommentSubmit(post.id)}
                              className={`p-1.5 rounded-lg ${getThemeButtonClass()} flex items-center justify-center`}
                            >
                              <Send size={11} className={isRTL ? "rotate-180" : ""} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* 2. EXPLORE SCREEN (Bento categories + Community Search) */}
          {activeTab === "explore" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {/* Modern search bar */}
              <div className="relative">
                <Search size={16} className={`absolute top-3.5 ${isRTL ? 'right-3' : 'left-3'} opacity-50`} />
                <input 
                  id="search_box"
                  type="text" 
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className={`w-full text-xs py-3.5 ${isRTL ? 'pr-9 pl-4' : 'pl-9 pr-4'} rounded-2xl ${getThemeInputClass()}`}
                />
              </div>

              {/* Bento Quick-view Topics */}
              <div className="grid grid-cols-2 gap-2.5">
                <div 
                  onClick={() => { setActiveCategoryFilter("leadership"); setActiveTab("feed"); }}
                  className="h-24 rounded-2xl bg-gradient-to-br from-indigo-950 to-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between cursor-pointer group hover:border-slate-600 transition-all"
                >
                  <TrendingUp size={16} className="text-blue-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.categories.leadership}</h4>
                    <p className="text-[8px] text-slate-400 font-mono">#{t.brand}</p>
                  </div>
                </div>

                <div 
                  onClick={() => { setActiveCategoryFilter("arbaeen"); setActiveTab("feed"); }}
                  className="h-24 rounded-2xl bg-gradient-to-br from-amber-950 to-orange-950 border border-amber-900/40 p-3.5 flex flex-col justify-between cursor-pointer group hover:border-amber-600 transition-all"
                >
                  <Bookmark size={16} className="text-amber-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.categories.arbaeen}</h4>
                    <p className="text-[8px] text-amber-400/80 font-mono">#کربلاء</p>
                  </div>
                </div>

                <div 
                  onClick={() => { setActiveCategoryFilter("epic"); setActiveTab("feed"); }}
                  className="h-24 rounded-2xl bg-gradient-to-br from-red-950 to-stone-900 border border-red-900/30 p-3.5 flex flex-col justify-between cursor-pointer group hover:border-red-600 transition-all"
                >
                  <Shield size={16} className="text-red-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.categories.epic}</h4>
                    <p className="text-[8px] text-red-400/80 font-mono">#مقاومت</p>
                  </div>
                </div>

                <div 
                  onClick={() => { setActiveCategoryFilter("supplication"); setActiveTab("feed"); }}
                  className="h-24 rounded-2xl bg-gradient-to-br from-emerald-950 to-stone-900 border border-emerald-900/30 p-3.5 flex flex-col justify-between cursor-pointer group hover:border-emerald-600 transition-all"
                >
                  <Sparkles size={16} className="text-emerald-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.categories.supplication}</h4>
                    <p className="text-[8px] text-emerald-400/80 font-mono">#مناجات</p>
                  </div>
                </div>
              </div>

              {/* List of active users to follow */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold px-1 opacity-80">{t.userPages}</h3>
                
                <div className="space-y-2.5">
                  <div 
                    onClick={() => fetchUserProfile("seyyed_ali")}
                    className={`p-3 rounded-xl ${getThemeCardClass()} flex items-center justify-between cursor-pointer hover:bg-stone-500/5 transition-all`}
                    style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}
                  >
                    <div className="flex items-center gap-2.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                      <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150" className="w-10 h-10 rounded-full object-cover" alt="" />
                      <div>
                        <div className="flex items-center gap-1" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                          <h4 className="text-xs font-bold">سید علی خامنه‌ای</h4>
                          <CheckCircle size={10} className="text-blue-500" />
                        </div>
                        <p className="text-[9px] opacity-60">@seyyed_ali</p>
                      </div>
                    </div>
                    <span className="text-[10px] py-1 px-2.5 rounded-full bg-stone-500/10 font-bold">{t.viewProfile}</span>
                  </div>

                  <div 
                    onClick={() => fetchUserProfile("ahd_media")}
                    className={`p-3 rounded-xl ${getThemeCardClass()} flex items-center justify-between cursor-pointer hover:bg-stone-500/5 transition-all`}
                    style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}
                  >
                    <div className="flex items-center gap-2.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                      <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150" className="w-10 h-10 rounded-full object-cover" alt="" />
                      <div>
                        <h4 className="text-xs font-bold">رسانه فرهنگی عهد</h4>
                        <p className="text-[9px] opacity-60">@ahd_media</p>
                      </div>
                    </div>
                    <span className="text-[10px] py-1 px-2.5 rounded-full bg-stone-500/10 font-bold">{t.viewProfile}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 3. CREATE / PUBLISH SCREEN (With Gemini assistance + curated image gallery) */}
          {activeTab === "create" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {!currentUser ? (
                <div className={`p-6 rounded-2xl ${getThemeCardClass()} text-center space-y-4`}>
                  <Shield size={36} className="mx-auto text-amber-500 opacity-80" />
                  <p className="text-xs opacity-75">{t.alreadyRegistered}</p>
                  <button 
                    onClick={() => { setIsAuthMode("login"); setActiveTab("profile"); }}
                    className={`py-2 px-6 rounded-xl w-full text-xs font-bold ${getThemeButtonClass()}`}
                  >
                    {t.login}
                  </button>
                </div>
              ) : (
                <form id="create_post_form" onSubmit={handleCreatePost} className="space-y-4">
                  
                  {/* Category selector */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold opacity-80">{t.postCategory}</label>
                    <select
                      id="post_category_select"
                      value={postCategory}
                      onChange={e => setPostCategory(e.target.value)}
                      className={`w-full text-xs p-3 rounded-xl ${getThemeInputClass()}`}
                    >
                      <option value="general">{t.categories.general}</option>
                      <option value="leadership">{t.categories.leadership}</option>
                      <option value="arbaeen">{t.categories.arbaeen}</option>
                      <option value="epic">{t.categories.epic}</option>
                      <option value="supplication">{t.categories.supplication}</option>
                    </select>
                  </div>

                  {/* Gemini AI writing help block */}
                  <div className="p-3 rounded-xl bg-gradient-to-tr from-stone-900/50 via-emerald-950/20 to-stone-900/50 border border-emerald-900/30 space-y-2">
                    <div className="flex items-center justify-between" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400">
                        <Sparkles size={12} />
                        <span>{t.askGemini}</span>
                      </div>
                      <span className="text-[8px] opacity-60 font-mono">Gemini 3.5 Flash</span>
                    </div>
                    <p className="text-[9px] opacity-70 leading-relaxed">{t.geminiPrompt}</p>
                    <button
                      id="ai_assist_btn"
                      type="button"
                      disabled={aiGenerating}
                      onClick={askGeminiForInspiration}
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-emerald-800/30 hover:bg-emerald-800/50 border border-emerald-700/40 text-emerald-300 flex items-center justify-center gap-1.5 transition-all"
                    >
                      {aiGenerating ? (
                        <>
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-emerald-400"></div>
                          <span>{t.geminiGenerating}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} className="animate-pulse" />
                          <span>{t.askGemini}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Textarea */}
                  <div className="space-y-1.5">
                    <textarea 
                      id="post_textarea"
                      rows={5}
                      placeholder={t.writePost}
                      value={postText}
                      onChange={e => setPostText(e.target.value)}
                      className={`w-full text-xs p-3 rounded-xl resize-none ${getThemeInputClass()}`}
                    />
                  </div>

                  {/* Attached Image URL input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold opacity-80">{t.postImage}</label>
                    <input 
                      id="post_image_url_input"
                      type="url" 
                      placeholder="https://example.com/image.jpg"
                      value={postImageUrl}
                      onChange={e => setPostImageUrl(e.target.value)}
                      className={`w-full text-xs p-3 rounded-xl ${getThemeInputClass()}`}
                    />
                  </div>

                  {/* Preloaded Gallery Selection */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold opacity-80 flex items-center gap-1" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                      <ImageIcon size={11} />
                      <span>{t.selectCuratedImage}</span>
                    </p>
                    
                    <div className="grid grid-cols-3 gap-1.5 max-h-32 overflow-y-auto p-1 border border-stone-500/10 rounded-xl">
                      {CURATED_IMAGES.map(item => (
                        <div 
                          key={item.id}
                          onClick={() => setPostImageUrl(item.url)}
                          className={`cursor-pointer group relative rounded-lg overflow-hidden border-2 h-14 transition-all ${
                            postImageUrl === item.url ? "border-emerald-500 scale-95" : "border-transparent opacity-80 hover:opacity-100"
                          }`}
                        >
                          <img src={item.url} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-1 text-center">
                            <span className="text-[7px] text-white font-medium leading-tight">
                              {item.title[lang]}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button 
                    id="post_submit_btn"
                    type="submit"
                    className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all ${getThemeButtonClass()}`}
                  >
                    {t.publishBtn}
                  </button>

                </form>
              )}
            </motion.div>
          )}

          {/* 4. PROFILE SCREEN (Registration & login controls + Page view) */}
          {activeTab === "profile" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {/* Not Logged In screen */}
              {!currentUser ? (
                <div className="space-y-4">
                  {/* Mode selector */}
                  <div className="grid grid-cols-2 gap-1 bg-stone-500/10 p-1 rounded-xl">
                    <button 
                      id="toggle_register_btn"
                      type="button"
                      onClick={() => { setIsAuthMode("register"); setAuthError(""); }}
                      className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${isAuthMode === "register" ? 'bg-stone-800 text-white shadow-sm' : 'opacity-70'}`}
                    >
                      {t.register}
                    </button>
                    <button 
                      id="toggle_login_btn"
                      type="button"
                      onClick={() => { setIsAuthMode("login"); setAuthError(""); }}
                      className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${isAuthMode === "login" ? 'bg-stone-800 text-white shadow-sm' : 'opacity-70'}`}
                    >
                      {t.login}
                    </button>
                  </div>

                  {/* Auth Error alert */}
                  {authError && (
                    <div id="auth_error_box" className="p-3 text-[11px] font-bold text-center bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl">
                      {authError}
                    </div>
                  )}

                  {/* Registration form */}
                  {isAuthMode === "register" ? (
                    <form id="register_form" onSubmit={handleRegisterSubmit} className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.fullName}</label>
                        <input 
                          id="reg_full_name"
                          type="text" 
                          required
                          placeholder={t.enterFullName}
                          value={fullName}
                          onChange={e => setFullName(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl ${getThemeInputClass()}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.phone}</label>
                        <input 
                          id="reg_phone"
                          type="tel" 
                          required
                          placeholder={t.enterPhone}
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl font-mono ${getThemeInputClass()}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.username}</label>
                        <input 
                          id="reg_username"
                          type="text" 
                          required
                          placeholder={t.enterUsername}
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl font-mono ${getThemeInputClass()}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.bio}</label>
                        <input 
                          id="reg_bio"
                          type="text" 
                          placeholder={t.enterBio}
                          value={bio}
                          onChange={e => setBio(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl ${getThemeInputClass()}`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold opacity-80">{t.avatar}</label>
                        <div className="grid grid-cols-6 gap-2 p-1 bg-stone-500/5 rounded-xl border border-stone-500/10">
                          {PRESET_AVATARS.map((avUrl, index) => (
                            <img
                              id={`avatar_choice_${index}`}
                              key={avUrl}
                              src={avUrl}
                              alt=""
                              onClick={() => setAvatar(avUrl)}
                              className={`w-10 h-10 rounded-full object-cover cursor-pointer border-2 transition-all ${
                                avatar === avUrl ? "border-emerald-500 scale-110" : "border-transparent opacity-75 hover:opacity-100"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <button 
                        id="reg_submit_btn"
                        type="submit"
                        className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all ${getThemeButtonClass()}`}
                      >
                        {t.submitRegister}
                      </button>
                    </form>
                  ) : (
                    /* Login form */
                    <form id="login_form" onSubmit={handleLoginSubmit} className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.username}</label>
                        <input 
                          id="login_username"
                          type="text" 
                          required
                          placeholder={t.enterUsername}
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl font-mono ${getThemeInputClass()}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-80">{t.phone}</label>
                        <input 
                          id="login_phone"
                          type="tel" 
                          required
                          placeholder={t.enterPhone}
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                          className={`w-full text-xs p-3 rounded-xl font-mono ${getThemeInputClass()}`}
                        />
                      </div>

                      <button 
                        id="login_submit_btn"
                        type="submit"
                        className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all ${getThemeButtonClass()}`}
                      >
                        {t.submitLogin}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                /* Authenticated user's profile card screen */
                <div id="user_profile_dashboard" className="space-y-4">
                  
                  <div className={`p-4 rounded-2xl ${getThemeCardClass()} text-center relative overflow-hidden`}>
                    <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-r from-emerald-950/20 to-amber-950/20" />
                    
                    <div className="relative mt-4">
                      <img src={currentUser.avatar} alt="Avatar" className="w-20 h-20 rounded-full border-4 border-emerald-700 object-cover mx-auto" />
                      <h2 className="text-base font-bold mt-2">{currentUser.fullName}</h2>
                      <p className="text-[10px] opacity-60 font-mono">@{currentUser.username}</p>
                      
                      <p className="text-xs mt-2 px-2 py-1.5 bg-stone-500/5 rounded-xl border border-stone-500/10 italic">
                        {currentUser.bio || "راه شهیدان مقاومت ادامه دارد..."}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-stone-500/10">
                      <div className="text-center">
                        <p className="text-sm font-bold font-mono">{currentUser.followers.length}</p>
                        <p className="text-[9px] opacity-60">{t.followers}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-bold font-mono">{currentUser.following.length}</p>
                        <p className="text-[9px] opacity-60">{t.following}</p>
                      </div>
                    </div>

                    <button 
                      id="logout_action_btn"
                      onClick={handleLogout}
                      className="mt-4 w-full py-2.5 rounded-xl bg-stone-500/10 hover:bg-red-500/15 text-xs text-red-400 font-bold flex items-center justify-center gap-1.5 border border-red-500/10 transition-colors"
                    >
                      <LogOut size={13} />
                      <span>{t.logout}</span>
                    </button>
                  </div>

                  {/* Personal posts segment */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold px-1 opacity-80">{t.profile}</h3>
                    
                    {posts.filter(p => p.username === currentUser.username).length === 0 ? (
                      <div className="p-8 text-center text-xs opacity-50 border border-dashed border-stone-500/25 rounded-xl">
                        {t.noPosts}
                      </div>
                    ) : (
                      posts.filter(p => p.username === currentUser.username).map(post => (
                        <div key={post.id} className={`p-4 rounded-xl ${getThemeCardClass()} space-y-2`}>
                          <p className="text-xs leading-relaxed">{post.text}</p>
                          {post.imageUrl && (
                            <img src={post.imageUrl} className="w-full h-32 object-cover rounded-lg border border-stone-500/10" alt="" />
                          )}
                          <div className="flex items-center gap-3 pt-2 text-[10px] opacity-60">
                            <span className="flex items-center gap-1">
                              <Heart size={11} fill="currentColor" />
                              <span>{post.likes.length}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageCircle size={11} />
                              <span>{post.comments.length}</span>
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </div>
              )}
            </motion.div>
          )}

          {/* 5. SETTINGS SCREEN */}
          {activeTab === "settings" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {/* Language selection card */}
              <div className={`p-4 rounded-2xl ${getThemeCardClass()} space-y-3`}>
                <h3 className="text-xs font-bold flex items-center gap-1.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                  <Globe size={15} />
                  <span>{t.language}</span>
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  {(["fa", "ar", "en"] as const).map(langKey => (
                    <button
                      id={`lang_select_btn_${langKey}`}
                      key={langKey}
                      onClick={() => setLang(langKey)}
                      className={`text-[11px] font-bold py-2 px-1 rounded-xl border transition-all ${
                        lang === langKey 
                          ? (theme === 'light' ? 'bg-[#e9f5ed] border-[#1b4332] text-[#1b4332] shadow-sm' : 'bg-emerald-950/40 border-emerald-700 text-emerald-400 shadow-sm')
                          : 'bg-stone-500/5 border-stone-500/10 hover:bg-stone-500/10'
                      }`}
                    >
                      {langKey === "fa" ? "فارسی" : langKey === "ar" ? "العربية" : "English"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme selection card */}
              <div className={`p-4 rounded-2xl ${getThemeCardClass()} space-y-3`}>
                <h3 className="text-xs font-bold flex items-center gap-1.5" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                  <Palette size={15} />
                  <span>{t.theme}</span>
                </h3>

                <div className="flex flex-col gap-2">
                  {(["resistance", "dark", "light"] as const).map(themeKey => (
                    <button
                      id={`theme_select_btn_${themeKey}`}
                      key={themeKey}
                      onClick={() => setTheme(themeKey)}
                      className={`flex items-center justify-between text-xs font-bold py-2.5 px-4 rounded-xl border transition-all ${
                        theme === themeKey 
                          ? (theme === 'light' ? 'bg-[#e9f5ed] border-[#1b4332] text-[#1b4332] shadow-sm' : 'bg-emerald-950/40 border-emerald-700 text-emerald-400 shadow-sm')
                          : 'bg-stone-500/5 border-stone-500/10 hover:bg-stone-500/10'
                      }`}
                      style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}
                    >
                      <span>{t.allThemes[themeKey]}</span>
                      <div className="flex items-center gap-1">
                        <span className={`w-3 h-3 rounded-full ${
                          themeKey === "resistance" ? "bg-emerald-700" : themeKey === "dark" ? "bg-red-800" : "bg-[#1b4332]"
                        }`} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Server-side app and persistence statistics dashboard */}
              <div className={`p-4 rounded-2xl bg-stone-500/5 border border-stone-500/10 space-y-3`}>
                <h3 className="text-[11px] font-bold uppercase opacity-60 tracking-wider">{t.stats}</h3>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                    <span className="opacity-70">{t.userPages}</span>
                    <span className="font-mono font-bold">{totalUsersCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                    <span className="opacity-70">{t.posts}</span>
                    <span className="font-mono font-bold">{posts.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium" style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
                    <span className="opacity-70">API Model</span>
                    <span className="font-mono font-bold text-emerald-500">Gemini 3.5 Flash</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-stone-500/10 flex items-center justify-center gap-1.5 text-[9px] text-emerald-400 font-bold">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{t.systemStatus}</span>
                </div>
              </div>
            </motion.div>
          )}

        </main>

        {/* Dynamic Navigation Bar Mock */}
        <nav className={`h-16 border-t select-none z-20 flex items-center justify-around px-2 ${
          theme === "dark" ? "bg-slate-900 border-slate-800" : theme === "resistance" ? "bg-stone-900 border-emerald-950/20" : "bg-white/95 border-slate-200/80 backdrop-blur-md"
        }`}>
          {[
            { id: "feed", label: t.feed, icon: Compass },
            { id: "explore", label: t.explore, icon: Search },
            { id: "create", label: t.create, icon: PlusCircle },
            { id: "profile", label: t.profile, icon: User },
            { id: "settings", label: t.settings, icon: Settings2 }
          ].map(tab => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            const activeColor = theme === "light" ? "text-[#1b4332]" : "text-emerald-500";
            
            return (
              <button
                id={`nav_tab_${tab.id}`}
                key={tab.id}
                onClick={() => { setSelectedProfileUsername(null); setSelectedProfileData(null); setActiveTab(tab.id as any); }}
                className="flex flex-col items-center justify-center gap-1 h-full flex-1 transition-all"
              >
                <div className={`p-1 rounded-lg transition-transform ${isActive ? "scale-110 " + activeColor : "opacity-60 hover:opacity-100"}`}>
                  <IconComponent size={18} />
                </div>
                <span className={`text-[9px] font-black leading-none ${isActive ? activeColor : "opacity-50"}`}>{tab.label}</span>
              </button>
            );
          })}
        </nav>

      </div>
    </div>
  );
}
