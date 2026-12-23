/* The 3D part is big, so it is fetched once, when the roadmap is first opened. */
const fetchWorld = () => import('./world/world.js');
let loading = null;

export function loadWorld() {
  loading ??= fetchWorld()
    .then(async (m) => {
      await m.loadSignFonts();
      return m.createWorld();
    })
    .catch((error) => {
      loading = null; // try again next time
      throw error;
    });
  return loading;
}

/* Fetches the files early, for example when the pointer is over the button */
export const prefetchRoadmap = () => Promise.all([import('./RoadmapPage.jsx'), fetchWorld()]);
