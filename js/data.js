import { BASE } from "./config.js";
async function json(url){const r=await fetch(url);if(!r.ok)throw new Error(`${r.status} ${url}`);return r.json()}
export async function loadCatalog(){try{const c=await json(`${BASE}data/catalog.json`);return c.apps||c}catch{return (await json(`${BASE}data/apps.json`)).apps.map(a=>({...a,source:"manual",hasManifest:false}))}}
export async function loadFeatured(){try{return await json(`${BASE}data/featured.json`)}catch{return []}}
export async function loadSettings(){try{return await json(`${BASE}data/settings.json`)}catch{return {categories:[],tabs:[]}}}
