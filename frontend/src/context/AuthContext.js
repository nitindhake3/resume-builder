import React, { createContext, useContext, useState, useEffect } from 'react';
import API from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        const restore = async () => {
            setLoading(true);
            try {
                if (!localStorage.getItem('token')) {
                    if (active) setUser(null);
                    return;
                }
                const { data } = await API.get('/api/auth/me');
                if (active) setUser(data);
            } catch (error) {
                if (active) {
                    setUser(null);
                    if (error.response?.status === 401) {
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                    }
                }
            } finally {
                if (active) setLoading(false);
            }
        };
        restore();
        const sync = (event) => { if (event.key === 'token' || !event.key) restore(); };
        window.addEventListener('storage', sync);
        return () => { active = false; window.removeEventListener('storage', sync); };
    }, []);

    const login = (userData, token) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    const googleLogin = async (googleData) => {
        const res = await API.post('/api/auth/google', googleData);
        login(res.data, res.data.token);
        return res.data;
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, googleLogin, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
