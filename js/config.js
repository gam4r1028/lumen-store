const baseTag = document.querySelector("base");
export const BASE = new URL(baseTag?.href || "./", document.location.href).pathname.replace(/\/?$/, "/");
export const API_BASE = "";
