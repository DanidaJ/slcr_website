import { R2_PUBLIC_BASE } from "./media";

const PLACEHOLDER = "/images/Profile-Placeholder.png";

const PAST_PRESIDENT_PORTRAIT_BASE = `${R2_PUBLIC_BASE}/images/the-college/past-presidents`;

/** Public R2 URL for a past-president portrait stored as `{year}.{ext}`. */
export function pastPresidentPortraitUrl(filename: string): string {
  return `${PAST_PRESIDENT_PORTRAIT_BASE}/${filename}`;
}

/**
 * Legacy local/MongoDB paths → current R2 portraits.
 * Dr. K.M.C. De Silva has no new R2 file, so that local path is unchanged.
 */
const IMAGE_ALIASES: Record<string, string> = {
  "/images/past-presidents/Dr.-S.N.B.Talwatte.jpg":
    pastPresidentPortraitUrl("1980.png"),
  "/images/past-presidents/Dr.-A.W.Atukorale.jpg":
    pastPresidentPortraitUrl("1990.png"),
  "/images/past-presidents/Dr.-Mrs-P.Amarasinghe-1.jpg":
    pastPresidentPortraitUrl("1992.png"),
  "/images/past-presidents/Dr.-N.Jayaratne.jpg":
    pastPresidentPortraitUrl("1993.png"),
  "/images/past-presidents/Dr.-D.D.A-Jayamanne.jpg":
    pastPresidentPortraitUrl("1995.jpg"),
  "/images/past-presidents/Dr.-Mrs-U.Weerasinghe-1.jpg":
    pastPresidentPortraitUrl("1997.png"),
  "/images/past-presidents/Dr.-Thureirajah.jpg":
    pastPresidentPortraitUrl("1999.png"),
  "/images/past-presidents/Dr.-Mrs-G.Subasinghe.jpg":
    pastPresidentPortraitUrl("2000.png"),
  "/images/past-presidents/Dr.-Mrs.-I.-N.-A.-Gunarathne.jpg":
    pastPresidentPortraitUrl("2002.png"),
  "/images/past-presidents/Dr.-Mrs-K.Pathirane.jpg":
    pastPresidentPortraitUrl("2003.png"),
  "/images/past-presidents/Dr.-Mrs.-N.-Somaweera.jpg":
    pastPresidentPortraitUrl("2004.png"),
  "/images/past-presidents/Dr.-S.-V.-Alahakoon.jpg":
    pastPresidentPortraitUrl("2005.png"),
  "/images/past-presidents/Dr.-N.G.-Atulugama.jpg":
    pastPresidentPortraitUrl("2006.png"),
  "/images/past-presidents/Dr.-I.-N.-LEKAMGE.jpg":
    pastPresidentPortraitUrl("2007.png"),
  "/images/past-presidents/Dr.P.B.Hewavithana.jpg":
    pastPresidentPortraitUrl("2008.png"),
  "/images/past-presidents/Dr-Mrs-T.G.T.Rajapaksha.jpg":
    pastPresidentPortraitUrl("2009.png"),
  "/images/past-presidents/Dr.-Usaha-Samarasinghe.jpg":
    pastPresidentPortraitUrl("2010.png"),
  "/images/past-presidents/Dr.-S.H.-Munasinghe-.jpg":
    pastPresidentPortraitUrl("2011.jpg"),
  "/images/past-presidents/Brig.-Dr-D.T.N.Munasinghe.jpg":
    pastPresidentPortraitUrl("2012.jpg"),
  "/images/past-presidents/Dr.K.Samarawickrama.jpg":
    pastPresidentPortraitUrl("2013.png"),
  "/images/past-presidents/Dr.-Chandra-Sirigampala-1.jpg":
    pastPresidentPortraitUrl("2014.jpg"),
  "/images/past-presidents/Dr.-D.J.-Wickramarathna.jpg":
    pastPresidentPortraitUrl("2015.jpg"),
  "/images/Dr.-D.J.-Wickramarathna-138x150.jpg":
    pastPresidentPortraitUrl("2015.jpg"),
  "/images/past-presidents/Dr-Shanthini-Rosairo.jpg":
    pastPresidentPortraitUrl("2016.png"),
  "/images/Dr-Shanthini-Rosairo-138x150.jpg":
    pastPresidentPortraitUrl("2016.png"),
  "/images/past-presidents/DrASPallewatte.jpg":
    pastPresidentPortraitUrl("2017.png"),
  "/images/DrASPallewatte-138x150.jpg": pastPresidentPortraitUrl("2017.png"),
  "/images/past-presidents/Dr.-Prasad-De-Silva-1-768x1024-1.jpg":
    pastPresidentPortraitUrl("2018.png"),
  "/images/Dr.-Prasad-De-Silva-1-768x1024-1-138x150.jpg":
    pastPresidentPortraitUrl("2018.png"),
  "/images/past-presidents/Dr-Pandula-Hettiarachchi_pp.jpg":
    pastPresidentPortraitUrl("2019.jpg"),
  "/images/Dr-Pandula-Hettiarachchi-150x150.jpg":
    pastPresidentPortraitUrl("2019.jpg"),
  "/images/past-presidents/dr_jerrad_fernando.jpg":
    pastPresidentPortraitUrl("2020.png"),
  "/images/Dr_m_u_j_fernando.jpg": pastPresidentPortraitUrl("2020.png"),
  "/images/dr_wa_dileep_karunaratne-1-150x150.jpg":
    pastPresidentPortraitUrl("2021.jpg"),
  "/images/past-presidents/shantha_hettiarachchi.jpg":
    pastPresidentPortraitUrl("2022.jpg"),
  "/images/shantha_hettiarachchi-138x150.jpg":
    pastPresidentPortraitUrl("2022.jpg"),
  "/images/past-presidents/prof_harsha_dissanayake.jpg":
    pastPresidentPortraitUrl("2023.jpg"),
  "/images/prof_harsha_dissanayake-300x300.jpg":
    pastPresidentPortraitUrl("2023.jpg"),
  "/images/past-presidents/Dr-Sheahan-Waas.jpg":
    pastPresidentPortraitUrl("2024.jpg"),
};

const CACHE_VERSION =
  process.env.NEXT_PUBLIC_STATIC_IMAGE_VERSION ?? "2";

/** Resolve legacy DB paths and bust Next/browser cache for local static files. */
export function resolvePresidentImage(
  path: string | null | undefined
): string {
  if (!path?.trim()) return PLACEHOLDER;
  const resolved = IMAGE_ALIASES[path] ?? path;
  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    return resolved;
  }
  const sep = resolved.includes("?") ? "&" : "?";
  return `${resolved}${sep}v=${CACHE_VERSION}`;
}

export function isLocalStaticImage(path: string): boolean {
  const base = path.split("?")[0];
  return base.startsWith("/images/");
}
