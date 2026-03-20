import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get('rasa_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      Cookies.remove('rasa_token');
      if (typeof window !== 'undefined') window.location.href = '/auth/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──
export const authApi = {
  register: (data: any)      => api.post('/auth/register', data),
  login:    (data: any)      => api.post('/auth/login', data),
  me:       ()               => api.get('/auth/me'),
  update:   (data: FormData) => api.put('/auth/update-profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data: any)=> api.put('/auth/change-password', data),
  notifications:  ()         => api.get('/auth/notifications'),
  markRead:       ()         => api.put('/auth/notifications/read'),
};

// ── Recipes ──
export const recipeApi = {
  list:         (params?: any)  => api.get('/recipes', { params }),
  get:          (id: string, params?: any) => api.get(`/recipes/${id}`, { params }),
  create:       (data: FormData)=> api.post('/recipes', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:       (id: string, data: FormData) => api.put(`/recipes/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:       (id: string)    => api.delete(`/recipes/${id}`),
  like:         (id: string)    => api.post(`/recipes/${id}/like`),
  save:         (id: string)    => api.post(`/recipes/${id}/save`),
  pantryCheck:  (id: string, params?: any) => api.get(`/recipes/${id}/pantry-check`, { params }),
  getRatings:   (id: string, params?: any) => api.get(`/recipes/${id}/ratings`, { params }),
  getMyRating:  (id: string)    => api.get(`/recipes/${id}/ratings/mine`),
  rate:         (id: string, data: any) => api.post(`/recipes/${id}/ratings`, data),
  deleteRating: (id: string)    => api.delete(`/recipes/${id}/ratings`),
};

// ── Pantry ──
export const pantryApi = {
  list:         (params?: any)  => api.get('/pantry', { params }),
  add:          (data: any)     => api.post('/pantry', data),
  bulkAdd:      (items: any[])  => api.post('/pantry/bulk', { items }),
  update:       (id: string, data: any) => api.put(`/pantry/${id}`, data),
  restock:      (id: string, data: any) => api.put(`/pantry/${id}/restock`, data),
  delete:       (id: string)    => api.delete(`/pantry/${id}`),
  deduct:       (data: any)     => api.post('/pantry/deduct', data),
  shoppingList: ()              => api.get('/pantry/shopping-list'),
  expiryAlerts: (days?: number) => api.get('/pantry/expiry-alerts', { params: { days } }),
};

// ── Diet Plans ──
export const dietApi = {
  list:          ()             => api.get('/diet-plans'),
  create:        (data: any)    => api.post('/diet-plans', data),
  get:           (id: string)   => api.get(`/diet-plans/${id}`),
  summary:       (id: string)   => api.get(`/diet-plans/${id}/summary`),
  setMeal:       (id: string, data: any) => api.put(`/diet-plans/${id}/meal`, data),
  completeMeal:  (id: string, data: any) => api.put(`/diet-plans/${id}/meal/complete`, data),
  removeMeal:    (id: string, data: any) => api.delete(`/diet-plans/${id}/meal`, { data }),
  delete:        (id: string)   => api.delete(`/diet-plans/${id}`),
};

// ── Social ──
export const socialApi = {
  feed:          (params?: any) => api.get('/social/feed', { params }),
  explore:       (params?: any) => api.get('/social/explore', { params }),
  createPost:    (data: FormData) => api.post('/social/posts', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getPost:       (id: string)   => api.get(`/social/posts/${id}`),
  deletePost:    (id: string)   => api.delete(`/social/posts/${id}`),
  likePost:      (id: string)   => api.post(`/social/posts/${id}/like`),
  follow:        (userId: string) => api.post(`/social/follow/${userId}`),
  followers:     (userId: string) => api.get(`/social/followers/${userId}`),
  following:     (userId: string) => api.get(`/social/following/${userId}`),
  userPosts:     (username: string) => api.get(`/social/profile/${username}/posts`),
  getComments:   (refType: string, refId: string) => api.get(`/social/comments/${refType}/${refId}`),
  addComment:    (data: any)    => api.post('/social/comments', data),
  deleteComment: (id: string)   => api.delete(`/social/comments/${id}`),
};

// ── Providers ──
export const providerApi = {
  createProfile:  (data: any)   => api.post('/providers', data),
  getMe:          ()            => api.get('/providers/me'),
  updateMe:       (data: any)   => api.put('/providers/me', data),
  get:            (id: string)  => api.get(`/providers/${id}`),
  forRecipe:      (id: string, params?: any) => api.get(`/providers/for-recipe/${id}`, { params }),
  linkRecipe:     (recipeId: string) => api.post(`/providers/me/recipes/${recipeId}`),
  createRequest:  (data: any)   => api.post('/providers/requests', data),
  myRequests:     ()            => api.get('/providers/requests/mine'),
  incoming:       ()            => api.get('/providers/requests/incoming'),
  respond:        (id: string, data: any) => api.post(`/providers/requests/${id}/respond`, data),
  accept:         (id: string, responseId: string) => api.put(`/providers/requests/${id}/accept/${responseId}`),
  cancel:         (id: string)  => api.delete(`/providers/requests/${id}`),
};

// ── Chef ──
export const chefApi = {
  apply:        (data: any)     => api.post('/chef/apply', data),
  status:       ()              => api.get('/chef/status'),
  verified:     (params?: any)  => api.get('/chef/verified', { params }),
  applications: (params?: any)  => api.get('/chef/applications', { params }),
  approve:      (userId: string) => api.put(`/chef/applications/${userId}/approve`),
  reject:       (userId: string, data: any) => api.put(`/chef/applications/${userId}/reject`, data),
};

// ── Search ──
export const searchApi = {
  global:      (q: string, type?: string) => api.get('/search', { params: { q, type } }),
  recipes:     (params: any)  => api.get('/search/recipes', { params }),
  ingredients: (ingredients: string, matchType?: string) => api.get('/search/ingredients', { params: { ingredients, matchType } }),
  trending:    (params?: any) => api.get('/search/trending', { params }),
  suggestions: (q: string)    => api.get('/search/suggestions', { params: { q } }),
};

// ── Gamification ──
export const gamifyApi = {
  badges:      (userId?: string) => api.get(userId ? `/gamification/badges/${userId}` : '/gamification/badges'),
  leaderboard: (type?: string)   => api.get('/gamification/leaderboard', { params: { type } }),
  streak:      (userId?: string) => api.get(userId ? `/gamification/streak/${userId}` : '/gamification/streak'),
};
