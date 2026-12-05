"use client";

import { useEffect } from "react";
import {
    DEFAULT_PREFERENCES,
    type PreferenceTheme,
} from "@/src/lib/validations/preferences";

export const COZY_THEME_EVENT = "cozy-theme-change";

export function applyCozyThemeToShell(theme: PreferenceTheme) {
    if (typeof document === "undefined") {
        return;
    }

    const shell = document.getElementById("cozy-dashboard-shell");
    if (shell) {
        shell.setAttribute("data-theme", theme);
    }
}

export function resetCozyThemeShell() {
    applyCozyThemeToShell(DEFAULT_PREFERENCES.theme);
}

export function dispatchCozyThemeChange(theme: PreferenceTheme) {
    applyCozyThemeToShell(theme);

    if (typeof window === "undefined") {
        return;
    }

    window.dispatchEvent(
        new CustomEvent<PreferenceTheme>(COZY_THEME_EVENT, { detail: theme }),
    );
}

export function DashboardThemeSync({
    initialTheme,
}: {
    initialTheme: PreferenceTheme;
}) {
    useEffect(() => {
        applyCozyThemeToShell(initialTheme);
    }, [initialTheme]);

    useEffect(() => {
        const handleThemeChange = (event: Event) => {
            const customEvent = event as CustomEvent<PreferenceTheme>;
            if (customEvent.detail) {
                applyCozyThemeToShell(customEvent.detail);
            }
        };

        window.addEventListener(COZY_THEME_EVENT, handleThemeChange);
        return () => {
            window.removeEventListener(COZY_THEME_EVENT, handleThemeChange);
        };
    }, []);

    return null;
}