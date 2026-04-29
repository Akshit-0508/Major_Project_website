export function getStoredAuthValue(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || "";
}

export function getAuthStorage() {
  return localStorage.getItem("access_token") ? localStorage : sessionStorage;
}

export function clearAuthStorage() {
  localStorage.clear();
  sessionStorage.clear();
}

export function storeAuthData(data, rememberMe = true) {
  const storage = rememberMe ? localStorage : sessionStorage;

  clearAuthStorage();
  storage.setItem("access_token", data.access_token || "");
  if (data.token_type) {
    storage.setItem("token_type", data.token_type);
  }
  storage.setItem("user_name", data.user_name || "");
  storage.setItem("user_picture", data.user_picture || "");

  return storage;
}