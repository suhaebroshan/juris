import { ChatSession, UserProfile } from '../types';

const KEYS = {
    USERS: 'juris_users_db_v2', // Stores Record<username, UserData>
    CURRENT_USER_ID: 'juris_active_uid_v2'
};

interface UserRecord extends UserProfile {
    password: string; // Stored in plain text for this local mock DB
}

// --- Auth Methods ---

export const registerUser = (username: string, password: string, name: string, barNumber: string): UserProfile => {
    const users = getAllUsers();
    
    if (users[username]) {
        throw new Error("Counsel is already registered.");
    }

    const newUser: UserRecord = {
        id: Date.now().toString(),
        username,
        password,
        name,
        barNumber: barNumber || 'PENDING'
    };

    users[username] = newUser;
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    return { id: newUser.id, username: newUser.username, name: newUser.name, barNumber: newUser.barNumber };
};

export const loginUser = (username: string, password: string): UserProfile => {
    const users = getAllUsers();
    const user = users[username];

    if (!user || user.password !== password) {
        throw new Error("Invalid credentials.");
    }

    return { id: user.id, username: user.username, name: user.name, barNumber: user.barNumber };
};

export const logoutUser = () => {
    localStorage.removeItem(KEYS.CURRENT_USER_ID);
};

export const getCurrentUser = (): UserProfile | null => {
    const uid = localStorage.getItem(KEYS.CURRENT_USER_ID);
    if (!uid) return null;
    
    const users = getAllUsers();
    // Find user by ID (inefficient for DB but fine for localStorage mock)
    const userRecord = Object.values(users).find(u => u.id === uid);
    if (!userRecord) return null;

    return { id: userRecord.id, username: userRecord.username, name: userRecord.name, barNumber: userRecord.barNumber };
};

export const saveCurrentUserSession = (user: UserProfile) => {
    localStorage.setItem(KEYS.CURRENT_USER_ID, user.id);
};

// --- Session Methods (User Scoped) ---

const getSessionKey = (userId: string) => `juris_sessions_v2_${userId}`;

export const saveUserSessions = (userId: string, sessions: ChatSession[]) => {
    localStorage.setItem(getSessionKey(userId), JSON.stringify(sessions));
};

export const getUserSessions = (userId: string): ChatSession[] => {
    const data = localStorage.getItem(getSessionKey(userId));
    if (!data) return [];
    
    return JSON.parse(data, (key, value) => {
        if (key === 'timestamp' || key === 'updatedAt') {
            return new Date(value);
        }
        return value;
    });
};

// --- Helpers ---

const getAllUsers = (): Record<string, UserRecord> => {
    const data = localStorage.getItem(KEYS.USERS);
    return data ? JSON.parse(data) : {};
};
