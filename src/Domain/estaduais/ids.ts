/** Brazilian state championships live in `leagues/est_<uf>` (lower-case UF). */
export const ESTADUAL_PREFIX = "est_";
export const estadualSlugOf = (uf: string) => `${ESTADUAL_PREFIX}${uf.toLowerCase()}`;
export const isEstadualSlug = (slug: string) => /^est_[a-z]{2}$/.test(slug);
export const estadualStateOf = (slug: string) => slug.slice(ESTADUAL_PREFIX.length).toUpperCase();
