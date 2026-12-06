// ========================================================
// TRAVIO — PROTOTYPE DEMO AUTH & PROFILE SERVICE
// NOTE: This module simulates multi-user accounts and profiles
// in browser localStorage for frontend demonstration only.
// Client-side storage and hashing do NOT replace secure
// server-side authentication.
// ========================================================

const memoryStore = new Map();
const safeStorage = {
  getItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        let val = window.localStorage.getItem(key);
        if (val && typeof val === 'string' && val.includes('Raghav Verma')) {
          val = val.replace(/Raghav Verma/g, 'Raghav Bansal');
          try { window.localStorage.setItem(key, val); } catch { /* ignore */ }
        }
        return val;
      }
    } catch {
      // fallback
    }
    const memVal = memoryStore.get(key) || null;
    if (memVal && typeof memVal === 'string' && memVal.includes('Raghav Verma')) {
      return memVal.replace(/Raghav Verma/g, 'Raghav Bansal');
    }
    return memVal;
  },
  setItem(key, value) {
    let persisted = true;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (err) {
      persisted = false;
      console.warn(`Failed to persist ${key} to localStorage:`, err);
    }
    memoryStore.set(key, String(value));
    return persisted;
  },
  removeItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // fallback
    }
    memoryStore.delete(key);
  }
};

// Clear any legacy plaintext session password key left by older versions
safeStorage.removeItem('auth_password');

// Auto-migrate legacy display name if present
function migrateLegacyStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const val = window.localStorage.getItem(key);
      if (val && typeof val === 'string' && val.includes('Raghav Verma')) {
        window.localStorage.setItem(key, val.replace(/Raghav Verma/g, 'Raghav Bansal'));
      }
    }
  } catch {
    // ignore storage errors
  }
}
migrateLegacyStorage();

const ACCOUNTS_STORAGE_KEY = 'travio_accounts';
const ACTIVE_PROFILE_KEY = 'travio_user_profile';
const PROFILE_PREFIX = 'travio_profile_';
const DEMO_HASH_SALT = 'travio_demo_auth_v1';

/**
 * Deterministic digest used solely to avoid storing plaintext passwords
 * inside localStorage in this frontend prototype.
 */
export function hashDemoPassword(password) {
  const input = `${DEMO_HASH_SALT}:${String(password || '')}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `demo_h1_${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

function buildDefaultAccounts() {
  return [
    {
      id: 'user_aarav',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      passwordHash: hashDemoPassword('password123'),
      role: 'user',
      phone: '+91 98765 43210',
      location: 'New Delhi, India',
      memberSince: 'Apr 2025',
      tagline: 'New places. Same me, happier.',
      preferredSeat: 'Window Seat',
      preferredClass: 'Economy',
      currency: 'INR (₹)',
      language: 'English',
      darkMode: true,
      avatar: '',
      tripsCount: 0,
      destinationsCount: 0,
      badgesCount: 0
    },
    {
      id: 'user_raghav',
      name: 'Raghav Bansal',
      email: 'raghav@travio.io',
      passwordHash: hashDemoPassword('password123'),
      role: 'user',
      phone: '',
      location: '',
      memberSince: 'Jan 2024',
      tagline: '',
      preferredSeat: 'Window Seat',
      preferredClass: 'Economy',
      currency: 'INR (₹)',
      language: 'English',
      darkMode: true,
      avatar: '',
      tripsCount: 0,
      destinationsCount: 0,
      badgesCount: 0
    }
  ];
}

export const DEFAULT_ACCOUNTS = buildDefaultAccounts();

// Predefined minimal geometric human vector avatars stored locally
export const PRESET_AVATARS = [
  { id: 'avatar_alex_navy', label: 'Alex', category: 'illustrations', url: '/images/avatars/avatar-alex-navy.svg' },
  { id: 'avatar_maya_terracotta', label: 'Maya', category: 'illustrations', url: '/images/avatars/avatar-maya-terracotta.svg' },
  { id: 'avatar_liam_sage', label: 'Liam', category: 'illustrations', url: '/images/avatars/avatar-liam-sage.svg' },
  { id: 'avatar_priya_lavender', label: 'Priya', category: 'illustrations', url: '/images/avatars/avatar-priya-lavender.svg' },
  { id: 'avatar_noah_blue', label: 'Noah', category: 'illustrations', url: '/images/avatars/avatar-noah-blue.svg' },
  { id: 'avatar_clara_cream', label: 'Clara', category: 'illustrations', url: '/images/avatars/avatar-clara-cream.svg' },
  { id: 'avatar_omar_grey', label: 'Omar', category: 'illustrations', url: '/images/avatars/avatar-omar-grey.svg' },
  { id: 'avatar_hana_blue', label: 'Hana', category: 'illustrations', url: '/images/avatars/avatar-hana-blue.svg' },
  { id: 'avatar_lucas_terracotta', label: 'Lucas', category: 'illustrations', url: '/images/avatars/avatar-lucas-terracotta.svg' },
  { id: 'avatar_ananya_lavender', label: 'Ananya', category: 'illustrations', url: '/images/avatars/avatar-ananya-lavender.svg' },
  { id: 'avatar_ethan_sage', label: 'Ethan', category: 'illustrations', url: '/images/avatars/avatar-ethan-sage.svg' },
  { id: 'avatar_zara_beige', label: 'Zara', category: 'illustrations', url: '/images/avatars/avatar-zara-beige.svg' },
  { id: 'avatar_sora_navy', label: 'Sora', category: 'illustrations', url: '/images/avatars/avatar-sora-navy.svg' },
  { id: 'avatar_david_cream', label: 'David', category: 'illustrations', url: '/images/avatars/avatar-david-cream.svg' }
];

const APPROVED_PRESET_AVATAR_URLS = new Set(PRESET_AVATARS.map((item) => item.url));
const VALID_UPLOADED_IMAGE_DATA_URL = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

export function isApprovedAvatarUrl(url) {
  const value = String(url || '').trim();
  if (!value) return true;
  return APPROVED_PRESET_AVATAR_URLS.has(value) || VALID_UPLOADED_IMAGE_DATA_URL.test(value);
}

export function sanitizeAvatarUrl(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  return isApprovedAvatarUrl(value) ? value : '';
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function sanitizeStoredAccounts(accounts) {
  let migrated = false;
  const cleaned = accounts.map((acc) => {
    if (!acc || typeof acc !== 'object') return acc;
    if ('password' in acc) {
      migrated = true;
      const { password: legacyPassword, ...rest } = acc;
      return {
        ...rest,
        passwordHash: acc.passwordHash || hashDemoPassword(legacyPassword),
        role: acc.role === 'user' ? 'user' : 'user'
      };
    }
    return acc;
  });
  return { cleaned, migrated };
}

export function getAllAccounts() {
  try {
    const raw = safeStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) {
      const defaults = buildDefaultAccounts();
      safeStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return buildDefaultAccounts();
    }
    const { cleaned, migrated } = sanitizeStoredAccounts(parsed);
    if (migrated) {
      safeStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return buildDefaultAccounts();
  }
}

function saveAllAccounts(accounts) {
  try {
    const { cleaned } = sanitizeStoredAccounts(accounts);
    return safeStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (err) {
    console.warn('Failed to save accounts:', err);
    return false;
  }
}

export function getAccountByEmail(email) {
  const norm = normalizeEmail(email);
  if (!norm) return null;
  const accounts = getAllAccounts();
  return accounts.find((a) => normalizeEmail(a.email) === norm) || null;
}

export function getInitials(name) {
  if (!name) return 'TR';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isAuthenticatedSession() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage?.getItem('travio_logged_out') === 'true') {
      return false;
    }
    const authEmail = normalizeEmail(safeStorage.getItem('auth_email'));
    return Boolean(authEmail);
  } catch {
    return false;
  }
}

export function getProfileByEmail(email) {
  const norm = normalizeEmail(email);
  if (!norm) return null;

  try {
    const userSpecificKey = `${PROFILE_PREFIX}${norm}`;
    const saved = safeStorage.getItem(userSpecificKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      let modified = false;
      if (parsed && (parsed.name === 'Raghav Verma' || (norm === 'raghav@travio.io' && parsed.name?.includes('Verma')))) {
        parsed.name = 'Raghav Bansal';
        modified = true;
      }
      if (parsed && parsed.avatar) {
        const sanitized = sanitizeAvatarUrl(parsed.avatar);
        if (sanitized !== parsed.avatar) {
          parsed.avatar = sanitized;
          modified = true;
        }
      }
      if (modified) {
        try { safeStorage.setItem(userSpecificKey, JSON.stringify(parsed)); } catch { /* ignore */ }
      }
      return parsed;
    }

    const account = getAccountByEmail(norm);
    if (account) {
      const initialProfile = {
        name: account.name,
        email: account.email,
        phone: account.phone || '',
        location: account.location || '',
        memberSince: account.memberSince || 'Oct 2026',
        tagline: account.tagline || '',
        preferredSeat: account.preferredSeat || 'Window Seat',
        preferredClass: account.preferredClass || 'Economy',
        currency: account.currency || 'INR (₹)',
        language: account.language || 'English',
        darkMode: account.darkMode !== false,
        avatar: sanitizeAvatarUrl(account.avatar),
        tripsCount: 0,
        destinationsCount: 0,
        badgesCount: 0
      };
      try { safeStorage.setItem(userSpecificKey, JSON.stringify(initialProfile)); } catch { /* ignore */ }
      return initialProfile;
    }
  } catch (err) {
    console.warn('Error reading user profile:', err);
  }

  return null;
}

/**
 * Gets the currently authenticated user profile, or null when logged out.
 */
export function getCurrentUser() {
  try {
    if (!isAuthenticatedSession()) {
      return null;
    }

    const authEmail = safeStorage.getItem('auth_email');
    if (authEmail) {
      const profile = getProfileByEmail(authEmail);
      if (profile) {
        if (profile.name === 'Raghav Verma' || (profile.email && profile.email.toLowerCase() === 'raghav@travio.io')) {
          profile.name = 'Raghav Bansal';
        }
        return profile;
      }
    }

    const rawActive = safeStorage.getItem(ACTIVE_PROFILE_KEY);
    if (rawActive) {
      const parsed = JSON.parse(rawActive);
      if (parsed && parsed.email) {
        parsed.avatar = sanitizeAvatarUrl(parsed.avatar);
        return parsed;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function saveUserProfile(updatedFields) {
  try {
    const current = getCurrentUser();
    const email = normalizeEmail(current?.email || updatedFields?.email);
    if (!email) return false;

    if ('avatar' in updatedFields && !isApprovedAvatarUrl(updatedFields.avatar)) {
      console.warn('Rejected unapproved avatar URL.');
      return false;
    }

    const userSpecificKey = `${PROFILE_PREFIX}${email}`;
    const existing = getProfileByEmail(email) || {};
    const nextAvatar = 'avatar' in updatedFields
      ? sanitizeAvatarUrl(updatedFields.avatar)
      : sanitizeAvatarUrl(existing.avatar);
    const merged = { ...existing, ...updatedFields, avatar: nextAvatar, email };
    const serialized = JSON.stringify(merged);

    const savedProfile = safeStorage.setItem(userSpecificKey, serialized);
    const savedActive = safeStorage.setItem(ACTIVE_PROFILE_KEY, serialized);
    if (!savedProfile || !savedActive) {
      return false;
    }

    const accounts = getAllAccounts();
    const accIndex = accounts.findIndex((a) => normalizeEmail(a.email) === email);
    if (accIndex !== -1) {
      accounts[accIndex] = {
        ...accounts[accIndex],
        name: merged.name || accounts[accIndex].name,
        phone: 'phone' in updatedFields ? merged.phone : accounts[accIndex].phone,
        location: 'location' in updatedFields ? merged.location : accounts[accIndex].location,
        avatar: 'avatar' in updatedFields ? nextAvatar : sanitizeAvatarUrl(accounts[accIndex].avatar)
      };
      saveAllAccounts(accounts);
    }

    notifyProfileChanged(merged);
    return true;
  } catch (err) {
    console.error('Failed to save user profile:', err);
    return false;
  }
}

function verifyPasswordHash(account, password) {
  if (!account || !password) return false;
  if (account.passwordHash) {
    return account.passwordHash === hashDemoPassword(password);
  }
  return account.password === password;
}

/**
 * Signs in an existing registered user account (no automatic account creation).
 */
export function loginUser(email, password) {
  const norm = normalizeEmail(email);
  if (!norm || !norm.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { success: false, error: 'Password is required.' };
  }

  const account = getAccountByEmail(norm);
  if (!account) {
    return {
      success: false,
      error: 'No account found with this email. Please create an account or use the Demo Account.'
    };
  }

  if (!verifyPasswordHash(account, password)) {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }

  return activateUserSession(account);
}

/**
 * Explicitly activates the pre-configured demo explorer account.
 */
export function loginDemoAccount() {
  const demoEmail = 'aarav.sharma@example.com';
  const demoAccount = getAccountByEmail(demoEmail) || buildDefaultAccounts()[0];
  return activateUserSession(demoAccount);
}

function activateUserSession(account) {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem('travio_logged_out');
    }
    safeStorage.setItem('auth_email', account.email);
    safeStorage.setItem('auth_role', account.role || 'user');
    safeStorage.removeItem('auth_password');

    const profile = getProfileByEmail(account.email);
    safeStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(profile));

    notifyProfileChanged(profile);
    return { success: true, user: profile };
  } catch {
    return { success: false, error: 'Failed to initialize session in browser.' };
  }
}

export function registerUser({ firstName, lastName, email, password }) {
  const norm = normalizeEmail(email);
  if (!norm || !norm.includes('@')) {
    return { success: false, error: 'A valid email address is required.' };
  }
  if (!password || String(password).length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' };
  }

  const existing = getAccountByEmail(norm);
  if (existing) {
    return { success: false, error: 'An account with this email already exists. Please log in.' };
  }

  const fullName = `${String(firstName || '').trim()} ${String(lastName || '').trim()}`.trim();
  if (!fullName) {
    return { success: false, error: 'First and last name are required.' };
  }

  const newAccount = {
    id: `user_${Date.now()}`,
    name: fullName,
    email: norm,
    passwordHash: hashDemoPassword(password),
    role: 'user',
    phone: '',
    location: '',
    memberSince: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    tagline: '',
    preferredSeat: 'Window Seat',
    preferredClass: 'Economy',
    currency: 'INR (₹)',
    language: 'English',
    darkMode: true,
    avatar: '',
    tripsCount: 0,
    destinationsCount: 0,
    badgesCount: 0
  };

  const accounts = getAllAccounts();
  accounts.push(newAccount);
  saveAllAccounts(accounts);

  return activateUserSession(newAccount);
}

export function resetPassword(email, newPassword) {
  const norm = normalizeEmail(email);
  if (!norm) return { success: false, error: 'Please enter your registered email address.' };

  const accounts = getAllAccounts();
  const accIndex = accounts.findIndex((a) => normalizeEmail(a.email) === norm);

  if (accIndex === -1) {
    return {
      success: false,
      error: 'We could not find an account with this email address. Please register or verify the spelling.'
    };
  }

  if (!newPassword || String(newPassword).length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' };
  }

  accounts[accIndex] = {
    ...accounts[accIndex],
    passwordHash: hashDemoPassword(newPassword)
  };
  delete accounts[accIndex].password;
  saveAllAccounts(accounts);
  safeStorage.removeItem('auth_password');

  return {
    success: true,
    message: `Password updated successfully for ${accounts[accIndex].name}. You can now log in.`
  };
}

export function logoutCurrentUser() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem('travio_logged_out', 'true');
    }
    safeStorage.removeItem('auth_email');
    safeStorage.removeItem('auth_role');
    safeStorage.removeItem('auth_password');
    safeStorage.removeItem(ACTIVE_PROFILE_KEY);
    notifyProfileChanged(null);
  } catch (err) {
    console.warn('Error during logout:', err);
  }
}

function notifyProfileChanged(profile) {
  try {
    window.dispatchEvent(new CustomEvent('travio_profile_updated', { detail: profile }));
  } catch {
    // ignore
  }
}
