import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_ARTICLES,
  DEFAULT_EDUCATION,
  DEFAULT_EXPERIENCE,
  DEFAULT_EXPLORATIONS,
  DEFAULT_PHOTOS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  loadFromStorage,
  saveToStorage,
} from "../lib/portfolioStorage";
import {
  getPortfolioData,
  getPortfolioSnapshot,
  importSupabaseImage,
  savePortfolioData,
  uploadPortfolioImage,
} from "../lib/portfolioApi";
import {
  normalizeArticle,
  normalizeExperience,
  normalizeExploration,
  normalizePhoto,
  normalizePortfolioData,
} from "../lib/portfolioMappers";
import { PortfolioDataContext } from "./PortfolioDataContext";

const STORAGE_KEYS = {
  projects: "esha_portfolio_projects_v1",
  articles: "esha_portfolio_articles_v1",
  profile: "esha_portfolio_profile_v1",
  education: "esha_portfolio_education_v1",
  explorations: "esha_portfolio_explorations_v1",
  experience: "esha_portfolio_experience_v1",
  photos: "esha_portfolio_photos_v1",
};

function loadLocalData() {
  return normalizePortfolioData({
    projects: loadFromStorage(STORAGE_KEYS.projects, DEFAULT_PROJECTS),
    articles: loadFromStorage(STORAGE_KEYS.articles, DEFAULT_ARTICLES),
    profile: loadFromStorage(STORAGE_KEYS.profile, DEFAULT_PROFILE),
    education: loadFromStorage(STORAGE_KEYS.education, DEFAULT_EDUCATION),
    explorations: loadFromStorage(STORAGE_KEYS.explorations, DEFAULT_EXPLORATIONS),
    experience: loadFromStorage(STORAGE_KEYS.experience, DEFAULT_EXPERIENCE),
    photos: loadFromStorage(STORAGE_KEYS.photos, DEFAULT_PHOTOS),
  });
}

/** Moves the item with `id` one place up (-1) or down (+1) in a list. */
function moveItem(list, id, direction) {
  const from = list.findIndex((item) => item.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

const mediaMigrations = new Map();

function isSupabaseStorageImage(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      /^\/storage\/v1\/object\/(?:public|sign)\//.test(parsed.pathname);
  } catch {
    return false;
  }
}

function migrateImage(url) {
  if (typeof url !== "string") {
    return Promise.reject(new Error("A saved blog image URL is invalid."));
  }
  if (mediaMigrations.has(url)) return mediaMigrations.get(url);

  const migration = (async () => {
    if (url.startsWith("data:image/")) {
      const response = await fetch(url);
      if (!response.ok) throw new Error("A saved blog image could not be read for migration.");
      return uploadPortfolioImage(await response.blob());
    }
    if (isSupabaseStorageImage(url)) return importSupabaseImage(url);
    return url;
  })();

  mediaMigrations.set(url, migration);
  migration.catch(() => mediaMigrations.delete(url));
  return migration;
}

async function prepareSharedData(data) {
  const articles = await Promise.all(data.articles.map(async (article) => {
    const imageUrl = article.coverImage || article.image_url;
    if (!imageUrl) return article;

    const storedImageUrl = await migrateImage(imageUrl);
    if (storedImageUrl === imageUrl) return article;
    return {
      ...article,
      coverImage: storedImageUrl,
      ...(article.image_url ? { image_url: storedImageUrl } : {}),
    };
  }));
  return { ...data, articles };
}

export function PortfolioDataProvider({ children }) {
  const [data, setData] = useState(loadLocalData);
  const dataRef = useRef(data);
  const dirtyRef = useRef(false);
  const saveQueue = useRef(Promise.resolve());
  const [saveError, setSaveError] = useState("");
  // Saves in flight, and when the last one landed, for the admin's save indicator.
  const pendingSaves = useRef(0);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [dataReady, setDataReady] = useState(false);
  const [needsInitialization, setNeedsInitialization] = useState(false);

  const loadSharedData = useCallback(async () => {
    try {
      const result = await getPortfolioData();
      setNeedsInitialization(!result.initialized);
      // A brand-new store has no data yet: start from the published snapshot rather than
      // the built-in defaults, so the first admin save carries the current content over.
      const source = result.initialized
        ? result.data
        : await getPortfolioSnapshot().then((snapshot) => snapshot.data, () => null);
      if (source) {
        const shared = normalizePortfolioData(source);
        dataRef.current = shared;
        setData(shared);
        dirtyRef.current = false;
      }
      setSaveError("");
    } catch (error) {
      // No API here (static hosting): show the published snapshot instead of old defaults.
      try {
        const snapshot = await getPortfolioSnapshot();
        const shared = normalizePortfolioData(snapshot.data);
        dataRef.current = shared;
        setData(shared);
        dirtyRef.current = false;
        setNeedsInitialization(false);
        setSaveError("");
      } catch {
        setSaveError(error.message);
      }
    } finally {
      setDataReady(true);
    }
  }, []);

  useEffect(() => {
    loadSharedData();
  }, [loadSharedData]);

  useEffect(() => {
    for (const [key, storageKey] of Object.entries(STORAGE_KEYS)) {
      saveToStorage(storageKey, data[key]);
    }
  }, [data]);

  const commitData = useCallback((update) => {
    const next = update(dataRef.current);
    dataRef.current = next;
    dirtyRef.current = true;
    setData(next);
    pendingSaves.current += 1;
    setSaving(true);

    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(async () => {
        // Re-apply this change to the latest saved data rather than this tab's copy,
        // which may be stale (another tab or device may have saved since it loaded).
        // If someone saves in between, the server refuses (409) and we try again.
        for (let attempt = 0; ; attempt += 1) {
          const latest = await getPortfolioData();
          const merged = latest.initialized ? update(normalizePortfolioData(latest.data)) : next;
          const prepared = await prepareSharedData(merged);
          try {
            await savePortfolioData(prepared, latest.initialized ? latest.version : undefined);
          } catch (error) {
            if (error.status === 409 && attempt < 2) continue;
            throw error;
          }
          if (dataRef.current === next) {
            dataRef.current = prepared;
            setData(prepared);
          }
          return;
        }
      })
      .then(() => {
        if (dataRef.current === next) dirtyRef.current = false;
        setNeedsInitialization(false);
        setSaveError("");
        setLastSavedAt(new Date());
        return true;
      })
      .catch((error) => {
        setSaveError(error.message);
        return false;
      })
      .finally(() => {
        pendingSaves.current -= 1;
        if (pendingSaves.current === 0) setSaving(false);
      });
    return saveQueue.current;
  }, []);

  const initializeSharedData = useCallback(async () => {
    dirtyRef.current = true;
    try {
      const prepared = await prepareSharedData(dataRef.current);
      await savePortfolioData(prepared);
      dataRef.current = prepared;
      setData(prepared);
      dirtyRef.current = false;
      setNeedsInitialization(false);
      setSaveError("");
      return true;
    } catch (error) {
      setSaveError(error.message);
      return false;
    }
  }, []);

  const retrySharedData = useCallback(async () => {
    if (!dirtyRef.current) {
      await loadSharedData();
      return;
    }

    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(async () => {
        const prepared = await prepareSharedData(dataRef.current);
        await savePortfolioData(prepared);
        if (dirtyRef.current) {
          dataRef.current = prepared;
          setData(prepared);
          dirtyRef.current = false;
        }
      })
      .then(() => {
        dirtyRef.current = false;
        setNeedsInitialization(false);
        setSaveError("");
      })
      .catch((error) => setSaveError(error.message));
    await saveQueue.current;
  }, [loadSharedData]);

  const addProject = (project) => commitData((current) => ({
    ...current,
    projects: [{ ...project, id: `proj_${Date.now()}` }, ...current.projects],
  }));

  const updateProject = (id, fields) => commitData((current) => ({
    ...current,
    projects: current.projects.map((project) =>
      project.id === id ? { ...project, ...fields } : project
    ),
  }));

  const deleteProject = (id) => commitData((current) => ({
    ...current,
    projects: current.projects.filter((project) => project.id !== id),
  }));

  const addArticle = (article) => commitData((current) => ({
    ...current,
    articles: [normalizeArticle({ ...article, id: `art_${Date.now()}` }), ...current.articles],
  }));

  const updateArticle = (id, fields) => commitData((current) => ({
    ...current,
    articles: current.articles.map((article) =>
      article.id === id ? normalizeArticle({ ...article, ...fields, id }) : article
    ),
  }));

  const deleteArticle = (id) => commitData((current) => ({
    ...current,
    articles: current.articles.filter((article) => article.id !== id),
  }));

  const addExploration = (item) => commitData((current) => ({
    ...current,
    explorations: [normalizeExploration({ ...item, id: `exp_${Date.now()}` }), ...current.explorations],
  }));

  const updateExploration = (id, fields) => commitData((current) => ({
    ...current,
    explorations: current.explorations.map((item) =>
      item.id === id ? normalizeExploration({ ...item, ...fields, id }) : item
    ),
  }));

  const deleteExploration = (id) => commitData((current) => ({
    ...current,
    explorations: current.explorations.filter((item) => item.id !== id),
  }));

  const updateProfile = (fields) => commitData((current) => ({
    ...current,
    profile: { ...current.profile, ...fields },
  }));

  /** Replaces one built-in page photo (see lib/pageImages.js); `null` restores the original. */
  const updatePageImage = (key, value) => commitData((current) => {
    const pageImages = { ...(current.profile.pageImages || {}) };
    if (value) pageImages[key] = value;
    else delete pageImages[key];
    return { ...current, profile: { ...current.profile, pageImages } };
  });

  const addEducation =(education) => commitData((current) => ({
    ...current,
    education: [{ ...education, id: `edu_${Date.now()}` }, ...current.education],
  }));

  const updateEducation = (id, fields) => commitData((current) => ({
    ...current,
    education: current.education.map((item) => (item.id === id ? { ...item, ...fields, id } : item)),
  }));

  const deleteEducation = (id) => commitData((current) => ({
    ...current,
    education: current.education.filter((item) => item.id !== id),
  }));

  const addExperience = (item) => commitData((current) => ({
    ...current,
    experience: [normalizeExperience({ ...item, id: `xp_${Date.now()}` }), ...current.experience],
  }));

  const updateExperience = (id, fields) => commitData((current) => ({
    ...current,
    experience: current.experience.map((item) =>
      item.id === id ? normalizeExperience({ ...item, ...fields, id }) : item
    ),
  }));

  const deleteExperience = (id) => commitData((current) => ({
    ...current,
    experience: current.experience.filter((item) => item.id !== id),
  }));

  const moveExperience = (id, direction) => commitData((current) => ({
    ...current,
    experience: moveItem(current.experience, id, direction),
  }));

  const addPhoto = (photo) => commitData((current) => ({
    ...current,
    photos: [...current.photos, normalizePhoto({ ...photo, id: `photo_${Date.now()}` })],
  }));

  const updatePhoto = (id, fields) => commitData((current) => ({
    ...current,
    photos: current.photos.map((item) => (item.id === id ? normalizePhoto({ ...item, ...fields, id }) : item)),
  }));

  const deletePhoto = (id) => commitData((current) => ({
    ...current,
    photos: current.photos.filter((item) => item.id !== id),
  }));

  const movePhoto = (id, direction) => commitData((current) => {
    // Reorder within the photo's own page, leaving other pages' photos where they are.
    const page = current.photos.find((p) => p.id === id)?.page;
    const samePage = current.photos.filter((p) => p.page === page);
    const reordered = moveItem(samePage, id, direction);
    let i = 0;
    return { ...current, photos: current.photos.map((p) => (p.page === page ? reordered[i++] : p)) };
  });

  const resetAllData = () => commitData(() => normalizePortfolioData({
    projects: DEFAULT_PROJECTS,
    articles: DEFAULT_ARTICLES,
    profile: DEFAULT_PROFILE,
    education: DEFAULT_EDUCATION,
    explorations: DEFAULT_EXPLORATIONS,
    experience: DEFAULT_EXPERIENCE,
    photos: DEFAULT_PHOTOS,
  }));

  return (
    <PortfolioDataContext.Provider
      value={{
        ...data,
        dataReady,
        needsInitialization,
        saveError,
        saving,
        lastSavedAt,
        initializeSharedData,
        retrySharedData,
        addProject,
        updateProject,
        deleteProject,
        addArticle,
        updateArticle,
        deleteArticle,
        addExploration,
        updateExploration,
        deleteExploration,
        updateProfile,
        updatePageImage,
        addEducation,
        updateEducation,
        deleteEducation,
        addExperience,
        updateExperience,
        deleteExperience,
        moveExperience,
        addPhoto,
        updatePhoto,
        deletePhoto,
        movePhoto,
        resetAllData,
      }}
    >
      {saveError && (
        <div className="data-sync-alert" role="alert">
          <span>Shared data could not be synchronized: {saveError}</span>
          <button type="button" onClick={retrySharedData}>Retry</button>
        </div>
      )}
      {children}
    </PortfolioDataContext.Provider>
  );
}
