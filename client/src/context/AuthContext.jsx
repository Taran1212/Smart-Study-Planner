import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("studyPlannerUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("studyPlannerToken"));

  useEffect(() => {
    if (token) {
      localStorage.setItem("studyPlannerToken", token);
    } else {
      localStorage.removeItem("studyPlannerToken");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("studyPlannerUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("studyPlannerUser");
    }
  }, [user]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data);
      } catch {
        setToken(null);
        setUser(null);
      }
    };

    loadProfile();
  }, [token]);

  const authenticate = async (mode, formData) => {
    const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
    const response = await api.post(endpoint, formData);
    setToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const updateDailyAvailability = async (dailyAvailableHours) => {
    const response = await api.patch("/auth/preferences", { dailyAvailableHours });
    setUser(response.data.user);
    return response.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token),
        authenticate,
        updateDailyAvailability,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
