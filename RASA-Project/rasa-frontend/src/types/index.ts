// ── User ──
export interface User {
  _id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  bio: string;
  country: string;
  role: 'user' | 'chef' | 'admin';
  isVerifiedChef: boolean;
  chefVerifyStatus: 'none' | 'pending' | 'approved' | 'rejected';
  followers: User[];
  following: User[];
  savedRecipes: string[];
  preferences: {
    dietType: string;
    allergies: string[];
    spiceLevel: 'mild' | 'medium' | 'spicy';
    cuisines: string[];
  };
  healthGoals: {
    dailyCalories: number;
    proteinTarget: number;
    carbTarget: number;
    fatTarget: number;
    goal: 'maintain' | 'loseWeight' | 'gainMuscle' | 'eatHealthier';
  };
  notifications: Notification[];
  followerCount?: number;
  followingCount?: number;
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: 'lowStock' | 'expiry' | 'follow' | 'like' | 'comment' | 'dietReminder' | 'chefVerified';
  message: string;
  isRead: boolean;
  link: string;
  createdAt: string;
}

// ── Recipe ──
export interface Ingredient {
  name: string;
  baseQty: number;
  unit: string;
  pricePerBase: number;
  isSpice: boolean;
  category: string;
  substitutes: { name: string; note: string }[];
  spiceVariants?: {
    mild?: { qty: number; extraIngredients: string[] };
    medium?: { qty: number; extraIngredients: string[] };
    spicy?: { qty: number; extraIngredients: string[] };
  };
}

export interface ScaledIngredient {
  name: string;
  scaledQty: number;
  unit: string;
  pricePerBase: number;
  scaledPrice: number;
  isSpice: boolean;
  category: string;
  substitutes: { name: string; note: string }[];
}

export interface Step {
  stepNumber: number;
  title: string;
  description: string;
  timerSeconds: number;
  tip?: string;
}

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface Recipe {
  _id: string;
  title: string;
  description: string;
  author: User;
  coverImage: string;
  cuisine: string;
  region: string;
  category: string;
  dietType: string[];
  prepTime: number;
  cookTime: number;
  totalTime: number;
  difficulty: 'easy' | 'medium' | 'hard';
  baseServings: number;
  defaultSpiceLevel: 'mild' | 'medium' | 'spicy';
  spiceLevelNotes: { mild: string; medium: string; spicy: string };
  ingredients: Ingredient[];
  steps: Step[];
  nutrition: Nutrition;
  videos: { youtubeId: string; title: string; duration: string }[];
  likes: string[];
  likeCount: number;
  ratingsAvg: number;
  ratingsCount: number;
  saves: number;
  tags: string[];
  viewCount: number;
  createdAt: string;
}

export interface ScaledRecipe {
  recipe: Recipe;
  scaled: {
    persons: number;
    spiceLevel: 'mild' | 'medium' | 'spicy';
    ingredients: ScaledIngredient[];
    fullCost: number;
    nutrition: Nutrition;
    spiceLevelNote: string;
  };
}

// ── Pantry ──
export interface PantryItem {
  _id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  preferredQty: number;
  expiryDate?: string;
  expiryAlertDays: number;
  purchasePrice: number;
  isLow: boolean;
  isExpired: boolean;
  notes: string;
  lastRestocked: string;
}

// ── Diet Plan ──
export interface MealSlot {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  recipe?: Recipe;
  customMeal?: string;
  servings: number;
  spiceLevel: 'mild' | 'medium' | 'spicy';
  isCompleted: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DayPlan {
  date: string;
  dayNumber: number;
  meals: MealSlot[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  notes: string;
}

export interface DietPlan {
  _id: string;
  title: string;
  startDate: string;
  endDate: string;
  duration: number;
  goals: {
    dailyCalories: number;
    proteinTarget: number;
    carbTarget: number;
    fatTarget: number;
    goal: string;
    dietType: string;
    defaultSpiceLevel: 'mild' | 'medium' | 'spicy';
  };
  days: DayPlan[];
  adherencePercent: number;
  isActive: boolean;
}

// ── Social ──
export interface Post {
  _id: string;
  author: User;
  type: 'post' | 'short' | 'story';
  caption: string;
  images: string[];
  videoUrl: string;
  linkedRecipe?: Recipe;
  likes: string[];
  likeCount: number;
  viewCount: number;
  createdAt: string;
}

export interface Comment {
  _id: string;
  author: User;
  content: string;
  refType: 'Recipe' | 'Post';
  refId: string;
  parentComment?: string;
  likes: string[];
  isEdited: boolean;
  replies?: Comment[];
  createdAt: string;
}

// ── Rating ──
export interface Rating {
  _id: string;
  user: User;
  recipe: string;
  overall: number;
  taste?: number;
  difficulty?: number;
  costAccuracy?: number;
  review: string;
  images: string[];
  createdAt: string;
}

// ── Provider ──
export interface Provider {
  _id: string;
  user: User;
  name: string;
  type: 'restaurant' | 'homeChef' | 'caterer' | 'streetFood';
  bio: string;
  avatar: string;
  location: { address: string; city: string; country: string };
  servedRecipes: Recipe[];
  services: { dineIn: boolean; takeaway: boolean; delivery: boolean; virtual: boolean; mealKit: boolean };
  ratingsAvg: number;
  cuisines: string[];
  isVerified: boolean;
}

export interface RecipeRequest {
  _id: string;
  user: User;
  recipe: Recipe;
  location: { city: string; country: string };
  serviceType: string;
  servings: number;
  spiceLevel: string;
  dietaryNotes: string;
  budget?: number;
  status: 'open' | 'inProgress' | 'fulfilled' | 'cancelled' | 'expired';
  responses: {
    _id: string;
    provider: Provider;
    message: string;
    price?: number;
    availableDate?: string;
    status: 'pending' | 'accepted' | 'declined';
  }[];
  createdAt: string;
}

// ── API Response ──
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
  page?: number;
  pages?: number;
}
