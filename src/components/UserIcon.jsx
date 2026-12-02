import React, { useState, useEffect } from 'react';
import { Settings, LogOut, LogIn, UserPlus } from 'lucide-react';
import { Link } from "react-router-dom";
import { getMe } from '../api/authApi';
import { clearAuth, getToken } from '../api/authStorage';
import { useTranslation } from "react-i18next";

export default function UserDropdownMenu({ className = "right-0 top-14", onClose }) {
  const { t } = useTranslation();
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let profileUpdated = false;
    const handleProfileUpdated = (event) => {
      profileUpdated = true;
      setUserName(event.detail.userName);
      setUserEmail(event.detail.userEmail);
      setIsLoggedIn(true);
      setIsLoading(false);
    };
    window.addEventListener("account-profile-updated", handleProfileUpdated);
    const getUserData = async () => {
      // If no token exists, set unauthenticated state
      if (!getToken()) {
        setIsLoggedIn(false);
        setIsLoading(false);
        return;
      }

      try {
        const me = await getMe();

        if (!active || profileUpdated) return;
        setUserName(me.userName);
        setUserEmail(me.userEmail);
        setIsLoggedIn(true);
      } catch (error) {
        if (!active || profileUpdated) return;
        console.error("Failed to fetch user data:", error);
        // Remove invalid/expired token
        clearAuth();
        setIsLoggedIn(false);
      } finally {
        if (active && !profileUpdated) setIsLoading(false);
      }
    };

    getUserData();
    return () => {
      active = false;
      window.removeEventListener("account-profile-updated", handleProfileUpdated);
    };
  }, []);

  // Navigation / Action Handlers
  const handleLogout = () => {
    clearAuth();
    setIsLoggedIn(false);
    window.location.href = '/';
  };

  const handleLoginRedirect = () => {
    window.location.href = '/login';
  };

  const handleRegisterRedirect = () => {
    window.location.href = '/register';
  };

  return (
    <div className={`anim-pop absolute ${className} w-56 bg-white border border-gray-100 rounded-xl shadow-xl ring-1 ring-black/5 overflow-hidden font-lexend z-50`}>
      
      {/* 1. Loading State */}
      {isLoading ? (
        <div className="px-4 py-3 text-sm text-gray-500 text-center font-medium">
          {t("Loading...")}
        </div>
      ) : 

      /* 2. Authenticated State (Logged In) */
      isLoggedIn ? (
        <>
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900 truncate">
              {userName || t('User')}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {userEmail || ''}
            </p>
          </div>

          {/* Menu Items */}
          <div className="p-1.5 flex flex-col gap-0.5">
            <Link
              to="/settings"
              onClick={onClose}
              className="flex cursor-pointer items-center w-full gap-3 px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200 text-left"
            >
              <Settings className="w-4 h-4 text-gray-500" />
              {t("Settings")}
            </Link>
          </div>

          {/* Divider */}
          <div className="h-px bg-gray-100 my-0.5" />

          {/* Destructive Action (Logout) */}
          <div className="p-1.5">
            <button 
              type="button"
              onClick={handleLogout}
              className="flex cursor-pointer items-center w-full gap-3 px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 hover:text-red-700 transition-colors duration-200 text-left"
            >
              <LogOut className="w-4 h-4 text-red-500" />
              {t("Log out")}
            </button>
          </div>
        </>
      ) : (

      /* 3. Unauthenticated State (Not Logged In) */
        <div className="p-1.5 flex flex-col gap-0.5">
          <button 
            type="button"
            onClick={handleLoginRedirect}
            className="flex cursor-pointer items-center w-full gap-3 px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200 text-left"
          >
            <LogIn className="w-4 h-4 text-gray-500" />
            {t("Log in")}
          </button>

          <button 
            type="button"
            onClick={handleRegisterRedirect}
            className="flex cursor-pointer items-center w-full gap-3 px-3 py-2 text-sm font-medium text-indigo-600 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition-colors duration-200 text-left"
          >
            <UserPlus className="w-4 h-4 text-indigo-500" />
            {t("Register")}
          </button>
        </div>
      )}

    </div>
  );
}