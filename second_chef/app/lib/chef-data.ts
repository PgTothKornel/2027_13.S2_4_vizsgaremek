import type { PantryItem, Recipe, ShoppingItem } from './demo-data';

export type Profile = {
  preference: string;
  allergyIds: number[];
  /** Ingredients the user does not want: recipes using them are not offered. */
  dislikedIds: number[];
  macros: [number, number, number, number];
};

export type ChefData = {
  userId: number;
  profile: Profile;
  pantry: PantryItem[];
  ingredients: { id: number; name: string }[];
  categories: { id: number; name: string }[];
  allergens: { id: number; name: string }[];
  recipes: Recipe[];
  recommendedIds: string[];
  /** How many recipes are hidden because they use a disliked ingredient. */
  hiddenByDislikes: number;
  /** Added by the API: the signed-in account (demo: it is the shared TEST_USER_ID account), or null for guests. */
  account?: { email: string; demo: boolean } | null;
  /** Added by the API for a signed-in account: its favourite recipe ids and shopping list. Null for guests. */
  saved?: SavedItems | null;
  /** Added by the API: guests may edit the shared demo account (GUEST_CAN_EDIT=1). */
  guestCanEdit?: boolean;
};

/** A swipe decision: liked, or not wanted. */
export type RatedRecipe = { id: string; liked: boolean };

export type SavedItems = { favorites: string[]; shopping: ShoppingItem[]; ratings: RatedRecipe[] };

export const defaultMacros: Profile['macros'] = [550, 35, 55, 20];
