
// Simple authentication service using localStorage
// In production, this would connect to a backend API

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

const AUTH_STORAGE_KEY = 'phishguard_auth';
const USER_STORAGE_KEY = 'phishguard_user';

export const authService = {
  // Sign up a new user
  signup: async (email: string, password: string, name: string): Promise<User> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Check if user already exists
    const existingUsers = getStoredUsers();
    if (existingUsers.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('User with this email already exists');
    }

    // Validate inputs
    if (!email || !email.includes('@')) {
      throw new Error('Please enter a valid email address');
    }
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    if (!name || name.trim().length < 2) {
      throw new Error('Please enter your name');
    }

    // Create new user
    const user: User = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      name: name.trim(),
      createdAt: Date.now()
    };

    // Store user (in production, this would be handled by backend)
    const users = [...existingUsers, user];
    localStorage.setItem('phishguard_users', JSON.stringify(users));
    
    // Store password hash (in production, never store passwords in localStorage)
    const passwordData = getStoredPasswords();
    passwordData[user.id] = password; // In production, this would be a hashed password
    localStorage.setItem('phishguard_passwords', JSON.stringify(passwordData));

    // Auto-login after signup
    localStorage.setItem(AUTH_STORAGE_KEY, 'true');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));

    return user;
  },

  // Login existing user
  login: async (email: string, password: string): Promise<User> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));

    if (!email || !password) {
      throw new Error('Please enter both email and password');
    }

    const users = getStoredUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check password (in production, this would verify a hashed password)
    const passwordData = getStoredPasswords();
    if (passwordData[user.id] !== password) {
      throw new Error('Invalid email or password');
    }

    // Set authentication state
    localStorage.setItem(AUTH_STORAGE_KEY, 'true');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));

    return user;
  },

  // Logout current user
  logout: (): void => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return localStorage.getItem(AUTH_STORAGE_KEY) === 'true';
  },

  // Get current user
  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem(USER_STORAGE_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
};

// Helper functions to manage stored users and passwords
function getStoredUsers(): User[] {
  const usersStr = localStorage.getItem('phishguard_users');
  if (!usersStr) return [];
  try {
    return JSON.parse(usersStr);
  } catch {
    return [];
  }
}

function getStoredPasswords(): Record<string, string> {
  const passwordsStr = localStorage.getItem('phishguard_passwords');
  if (!passwordsStr) return {};
  try {
    return JSON.parse(passwordsStr);
  } catch {
    return {};
  }
}
