import photos from '../../public/photo-credits.json';

// The landing page "issue": eight recipes taken from the seed database (dokumentacio/database/seed.sql).
// Matching here only counts the ticked ingredients; the app itself ranks by pantry, allergies and goals.

export type IssueRecipe = {
  title: string;
  kicker: string;
  time: number;
  kcal: number;
  ingredients: string[];
  dek: string;
  image: string;
  thumb: string;
  artist: string;
};

export const photoFor = (title: string) => {
  const photo = photos.find(item => item.title === title);
  if (!photo) throw new Error(`Hiányzó fotó: ${title}`);
  return {
    image: photo.url,
    thumb: photo.url.replace('w=1600', 'w=900'),
    artist: photo.artist,
  };
};

/** Credit for a database recipe's photo, when the catalogue has one. */
export const findPhoto = (title: string) => {
  const photo = photos.find(item => item.title === title);
  return photo ? { image: photo.url, artist: photo.artist } : null;
};

const recipe = (title: string, kicker: string, time: number, kcal: number, ingredients: string[], dek: string): IssueRecipe =>
  ({ title, kicker, time, kcal, ingredients, dek, ...photoFor(title) });

export const issueRecipes: IssueRecipe[] = [
  recipe('Shakshuka fetával', 'Egytál', 30, 430,
    ['Tojás', 'Paradicsom', 'Paprika', 'Vöröshagyma', 'Fokhagyma', 'Feta', 'Kenyér'],
    'Fűszeres paradicsomos ragu, benne buggyantott tojások. Egy serpenyő, kenyérrel az asztal közepén.'),
  recipe('Tagliatelle al limone parmezánnal', 'Tésztaétel', 20, 560,
    ['Tészta', 'Vaj', 'Citrom', 'Parmezán'],
    'Négy hozzávaló és egy kevés főzővíz. A citromos vaj a tésztán emulzióvá áll össze.'),
  recipe('Zöldspárga buggyantott tojással és parmezánnal', 'Zöldségfogás', 20, 290,
    ['Spárga', 'Tojás', 'Vaj', 'Citrom', 'Parmezán'],
    'Roppanós spárga, lágy tojás, citromos barna vaj. Tavaszi előétel húsz perc alatt.'),
  recipe('Burrata koktélparadicsommal és bazsalikomolajjal', 'Zöldségfogás', 15, 380,
    ['Burrata', 'Paradicsom', 'Bazsalikom', 'Kenyér'],
    'Nincs főzés, csak jó alapanyag: krémes burrata, édes paradicsom, zöld bazsalikomolaj.'),
  recipe('Vargányás rizottó', 'Rizottó', 40, 580,
    ['Rizs', 'Gomba', 'Salotta', 'Fehérbor', 'Vaj', 'Parmezán'],
    'Merőkanalanként adagolt alaplé, a végén hideg vaj és parmezán. Türelem, krémes eredmény.'),
  recipe('Miso-mázas lazac gyömbéres pak choi-jal', 'Halas étel', 25, 480,
    ['Lazac', 'Miso paszta', 'Gyömbér', 'Pak choi', 'Méz'],
    'A miso és a méz a sütőben karamellizálódik a lazacon. Hétköznapi vacsora, ünnepi látvány.'),
  recipe('Coq au vin', 'Főétel', 120, 560,
    ['Csirke', 'Vörösbor', 'Gomba', 'Fokhagyma', 'Szalonna', 'Salotta'],
    'Vörösborban lassan párolt csirkecomb. A vasárnap délutánt a sütő végzi el helyetted.'),
  recipe('Crème brûlée', 'Desszert', 60, 450,
    ['Tejszín', 'Tojás', 'Cukor', 'Vaníliarúd'],
    'Selymes vaníliás krém, a tetején üvegszerűre égetett cukorkéreg. A kanál hangja a lényeg.'),
];

export const issueCover = photoFor('Szarvasgombás tagliatelle');
export const issueInsets = [photoFor('Crème brûlée'), photoFor('Kacsamell meggymártással és zellerpürével')];
export const issueFridge = photoFor('Shakshuka fetával');

/** Ingredients a visitor can tick. Salt, pepper and oil count as basics. */
export const pantryChoices = [
  'Tojás', 'Paradicsom', 'Paprika', 'Vöröshagyma', 'Fokhagyma', 'Salotta', 'Vaj', 'Tejszín', 'Parmezán', 'Feta',
  'Burrata', 'Citrom', 'Bazsalikom', 'Spárga', 'Gomba', 'Tészta', 'Rizs', 'Kenyér', 'Lazac', 'Csirke', 'Fehérbor',
  'Vörösbor', 'Cukor',
];

export type IssueMatch = { recipe: IssueRecipe; have: number; missing: string[]; percent: number };

/** Deterministic: highest share of owned ingredients first, ties keep the issue order. */
export function matchIssue(owned: readonly string[]): IssueMatch[] {
  const ownedSet = new Set(owned);
  return issueRecipes
    .map((recipe, index) => {
      const missing = recipe.ingredients.filter(item => !ownedSet.has(item));
      const have = recipe.ingredients.length - missing.length;
      return { recipe, have, missing, percent: Math.round((have / recipe.ingredients.length) * 100), index };
    })
    .sort((a, b) => b.percent - a.percent || a.missing.length - b.missing.length || a.index - b.index)
    .map(({ index: _index, ...match }) => match);
}
