export const DEFAULT_API_URL = import.meta.env.VITE_API_URL ?? `http://${window.location.hostname}:5000`;

// Dynamically fetch and set API URL in LocalStorage for hot switching
export function getApiBaseUrl() {
  try {
    const customUrl = localStorage.getItem("cyscom_api_gateway_url");
    if (customUrl) return customUrl.replace(/\/$/, "");
  } catch (e) {
    console.warn("Failed to load custom API URL from storage:", e);
  }
  return DEFAULT_API_URL.replace(/\/$/, "");
}

export function setApiBaseUrl(url) {
  if (!url) {
    localStorage.removeItem("cyscom_api_gateway_url");
    return;
  }
  // Validate protocol
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    throw new Error("Invalid protocol. Must begin with http:// or https://");
  }
  localStorage.setItem("cyscom_api_gateway_url", url.trim());
}

export function getAuthToken() {
  try {
    return sessionStorage.getItem("cyscom_admin_token") || localStorage.getItem("cyscom_admin_token");
  } catch (e) {
    return null;
  }
}

export function setSessionToken(token, user) {
  if (token && user) {
    sessionStorage.setItem("cyscom_admin_token", token);
    sessionStorage.setItem("cyscom_admin_current_user", JSON.stringify(user));
    // Also mirror to localStorage for event-desks persistent sessions
    localStorage.setItem("cyscom_admin_token", token);
    localStorage.setItem("cyscom_admin_current_user", JSON.stringify(user));
  } else {
    sessionStorage.removeItem("cyscom_admin_token");
    sessionStorage.removeItem("cyscom_admin_current_user");
    localStorage.removeItem("cyscom_admin_token");
    localStorage.removeItem("cyscom_admin_current_user");
  }
}

export function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem("cyscom_admin_current_user") || localStorage.getItem("cyscom_admin_current_user");
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

// Unified client query helper
export async function apiRequest(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const token = getAuthToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${baseUrl}${cleanPath}`, { ...options, headers });

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(payload.message || payload.error || `HTTP error! Status: ${response.status}`);
  }

  return response.json();
}
